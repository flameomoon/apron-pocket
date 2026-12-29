import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type AuthError, type PostgrestError } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { tidy } from './sections';
import { AppError, type Backend, type Credit, type Ingredient, type Problem, type RecipeDraft, type SectionColor } from './types';

function fail(error: AuthError | PostgrestError, otherwise: Problem = 'unknown'): never {
  const status = 'status' in error ? error.status : undefined;
  if (error.name === 'AuthRetryableFetchError' || status === 0 || /network request failed|failed to fetch/i.test(error.message)) {
    throw new AppError('offline');
  }
  if (error.code === 'invalid_credentials') throw new AppError('wrong-login');
  if (error.code === 'user_already_exists' || error.code === 'email_exists') throw new AppError('email-taken');
  throw new AppError(otherwise);
}

type RecipeRow = {
  id: string; name: string; total_minutes: number | null; prep_minutes: number | null; serves: number | null;
  stove: boolean; oven: boolean; pots: string; oven_f: number | null; ingredients: Ingredient[]; steps: string[];
  credit: Credit | null; created_at: string; last_made: string | null; recipe_sections: { section_id: string }[];
};
type KitchenRow = {
  id: string; name: string; recipes: RecipeRow[];
  sections: { id: string; name: string; color: SectionColor; position: number }[];
};

const recipeRow = (r: RecipeDraft) => ({
  name: r.name, total_minutes: r.total, prep_minutes: r.prep, serves: r.serves,
  stove: r.stove, oven: r.oven, pots: r.pots, oven_f: r.ovenF, ingredients: r.ingredients, steps: r.steps,
});

export function supabaseBackend(url: string, key: string): Backend {
  const db = createClient(url, key, {
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
  });

  const check = ({ error }: { error: AuthError | PostgrestError | null }, otherwise?: Problem) => {
    if (error) fail(error, otherwise);
  };

  return {
    isPreview: false,

    async load() {
      const { data: { session }, error } = await db.auth.getSession();
      if (error) fail(error);
      if (!session) return { person: null, kitchen: null };
      const [person, membership] = await Promise.all([
        db.from('people').select('name').eq('id', session.user.id).single(),
        db.from('memberships')
          .select('kitchens(id, name, sections(id, name, color, position), recipes(id, name, total_minutes, prep_minutes, serves, stove, oven, pots, oven_f, ingredients, steps, credit, created_at, last_made, recipe_sections(section_id)))')
          .eq('person_id', session.user.id).eq('role', 'cook')
          .maybeSingle<{ kitchens: KitchenRow }>(),
      ]);
      if (person.error) fail(person.error);
      if (membership.error) fail(membership.error);
      const kitchen = membership.data?.kitchens;
      return {
        person: { id: session.user.id, name: person.data.name, email: session.user.email ?? '' },
        kitchen: kitchen
          ? {
              id: kitchen.id,
              name: kitchen.name,
              sections: [...kitchen.sections].sort((a, b) => a.position - b.position).map(({ id, name, color }) => ({ id, name, color })),
              recipes: [...kitchen.recipes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((r) => ({
                id: r.id, name: r.name, total: r.total_minutes, prep: r.prep_minutes, serves: r.serves,
                stove: r.stove, oven: r.oven, pots: r.pots, ovenF: r.oven_f, ingredients: r.ingredients, steps: r.steps,
                credit: r.credit, addedAt: r.created_at, lastMade: r.last_made, sectionIds: r.recipe_sections.map((s) => s.section_id),
              })),
            }
          : null,
      };
    },

    async signUp(name, email, password) {
      const { data, error } = await db.auth.signUp({
        email: tidy(email), password,
        options: { data: { name: tidy(name) }, emailRedirectTo: Linking.createURL('/log-in') },
      });
      if (error) fail(error);
      // Supabase answers with an empty identity list when the email already has an account.
      if (data.user && data.user.identities?.length === 0) throw new AppError('email-taken');
      return data.session ? 'done' : 'confirm-email';
    },

    async logIn(email, password) {
      check(await db.auth.signInWithPassword({ email: tidy(email), password }));
    },

    async continueWith(provider) {
      if (provider === 'apple') {
        const nonce = Crypto.randomUUID();
        let credential: AppleAuthentication.AppleAuthenticationCredential;
        try {
          credential = await AppleAuthentication.signInAsync({
            requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
            nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce),
          });
        } catch (e) {
          if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancelled';
          throw new AppError('provider-unfinished');
        }
        if (!credential.identityToken) throw new AppError('provider-unfinished');
        const { data, error } = await db.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken, nonce });
        if (error) fail(error, 'provider-unfinished');
        // Apple gives the name only the first time someone signs in, so it is saved right away.
        const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
        if (name) check(await db.from('people').update({ name }).eq('id', data.user.id));
        return 'done';
      }

      const redirectTo = Linking.createURL('/');
      const { data, error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
      if (error) fail(error, 'provider-unfinished');
      const result = await WebBrowser.openAuthSessionAsync(data.url!, redirectTo);
      if (result.type !== 'success') return 'cancelled';
      const code = Linking.parse(result.url).queryParams?.code;
      if (typeof code !== 'string') throw new AppError('provider-unfinished');
      check(await db.auth.exchangeCodeForSession(code), 'provider-unfinished');
      return 'done';
    },

    async sendReset(email) {
      check(await db.auth.resetPasswordForEmail(tidy(email), { redirectTo: Linking.createURL('/new-password') }));
    },
    async openResetLink(code) {
      check(await db.auth.exchangeCodeForSession(code), 'link-expired');
    },
    async setPassword(password) {
      check(await db.auth.updateUser({ password }));
    },
    async signOut() {
      check(await db.auth.signOut({ scope: 'local' }));
    },
    async deleteAccount() {
      check(await db.rpc('delete_my_account'));
      await db.auth.signOut({ scope: 'local' });
    },

    async createKitchen(name) {
      check(await db.rpc('create_kitchen', { kitchen_name: tidy(name) }));
    },
    async renameKitchen(kitchenId, name) {
      check(await db.from('kitchens').update({ name: tidy(name) }).eq('id', kitchenId));
    },
    async addSections(kitchenId, sections) {
      const { error } = await db.from('sections').insert(sections.map((s) => ({ kitchen_id: kitchenId, name: tidy(s.name), color: s.color })));
      if (error) fail(error, error.code === '23505' ? 'section-exists' : 'unknown');
    },
    async removeSection(sectionId) {
      check(await db.from('sections').delete().eq('id', sectionId));
    },
    async addRecipe(kitchenId, recipe) {
      const { data, error } = await db.from('recipes').insert({ kitchen_id: kitchenId, ...recipeRow(recipe), credit: recipe.credit }).select('id').single();
      if (error) fail(error);
      return data.id as string;
    },
    async changeRecipe(recipeId, recipe) {
      // Asking for the row back turns "someone removed it" into an error instead of a silent nothing.
      check(await db.from('recipes').update(recipeRow(recipe)).eq('id', recipeId).select('id').single());
    },
    async setRecipeSections(recipeId, sectionIds) {
      check(await db.rpc('set_recipe_sections', { recipe: recipeId, section_ids: sectionIds }));
    },
    async removeRecipe(recipeId) {
      check(await db.from('recipes').delete().eq('id', recipeId));
    },
    async cookedIt(recipeId) {
      const { data, error } = await db.rpc('cooked_it', { recipe: recipeId });
      if (error) fail(error);
      return data as string;
    },
    async shareCooked(cookedId) {
      check(await db.from('cooked').update({ shared: true }).eq('id', cookedId).select('id').single());
    },
    async undoCooked(cookedId) {
      check(await db.from('cooked').delete().eq('id', cookedId));
    },
  };
}
