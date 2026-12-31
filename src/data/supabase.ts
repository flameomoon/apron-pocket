import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type AuthError, type PostgrestError, type User } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { LATER } from '../config';
import { tidy } from './sections';
import { AppError, type Backend, type Credit, type Decision, type Ingredient, type Invite, type Kitchen, type Problem, type RecipeDraft, type Role, type SectionColor } from './types';

const codes: Record<string, Problem | undefined> = {
  otp_expired: 'wrong-code', email_not_confirmed: 'confirm-first', over_email_send_rate_limit: 'slow-down', over_request_rate_limit: 'slow-down',
  email_address_invalid: 'bad-email', email_address_not_authorized: 'bad-email', weak_password: 'weak-password', same_password: 'same-password',
};

function fail(error: AuthError | PostgrestError, otherwise: Problem = 'unknown'): never {
  const status = 'status' in error ? error.status : undefined;
  if (error.name === 'AuthRetryableFetchError' || status === 0 || /network request failed|failed to fetch/i.test(error.message)) {
    throw new AppError('offline');
  }
  if (error.code === 'invalid_credentials') throw new AppError('wrong-login');
  if (error.code === 'user_already_exists' || error.code === 'email_exists') throw new AppError('email-taken');
  const known = codes[error.code ?? ''];
  if (known) throw new AppError(known);
  const invite = ({ IN001: 'invite-over', IN002: 'already-in', IN003: 'has-kitchen' } as const)[error.code ?? ''];
  throw new AppError(invite ?? otherwise);
}

type RecipeRow = {
  id: string; name: string; total_minutes: number | null; prep_minutes: number | null; serves: number | null;
  stove: boolean; oven: boolean; pots: string; oven_f: number | null; ingredients: Ingredient[]; steps: string[];
  credit: Credit | null; created_at: string; last_made: string | null; photo_path: string | null; recipe_sections: { section_id: string }[];
};
type KitchenRow = {
  id: string; name: string; recipes: RecipeRow[];
  sections: { id: string; name: string; color: SectionColor; position: number }[];
};

const kitchenFrom = (kitchen: KitchenRow, links: Map<string, string>): Kitchen => ({
  id: kitchen.id,
  name: kitchen.name,
  sections: [...kitchen.sections].sort((a, b) => a.position - b.position).map(({ id, name, color }) => ({ id, name, color })),
  recipes: [...kitchen.recipes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((r) => ({
    id: r.id, name: r.name, total: r.total_minutes, prep: r.prep_minutes, serves: r.serves,
    stove: r.stove, oven: r.oven, pots: r.pots, ovenF: r.oven_f, ingredients: r.ingredients, steps: r.steps,
    credit: r.credit, photo: (r.photo_path && links.get(r.photo_path)) || null, addedAt: r.created_at, lastMade: r.last_made, sectionIds: r.recipe_sections.map((s) => s.section_id),
  })),
});

const usesApple = (user: User) => ((user.app_metadata.providers as string[] | undefined) ?? []).includes('apple');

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

  type Bucket = 'dish-photos' | 'profile-photos';
  const files = (bucket: Bucket) => db.storage.from(bucket);
  const wentWrong = (error: { message: string }): never => { throw new AppError(/network request failed|failed to fetch/i.test(error.message) ? 'offline' : 'unknown'); };

  // Links to private photos last a week. If none can be made, loading fails rather than showing dishes as if they had no photo.
  const photoLinks = async (bucket: Bucket, paths: string[]) => {
    if (paths.length === 0) return new Map<string, string>();
    const { data, error } = await files(bucket).createSignedUrls(paths, 7 * 24 * 60 * 60);
    if (error) return wentWrong(error);
    return new Map(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
  };
  const upload = async (bucket: Bucket, folder: string, picture: string) => {
    const path = `${folder}/${Crypto.randomUUID()}.jpg`;
    const bytes = Uint8Array.from(atob(picture.slice(picture.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    const { error } = await files(bucket).upload(path, bytes.buffer, { contentType: 'image/jpeg' });
    if (error) wentWrong(error);
    return path;
  };
  /** Tidies up a photo nothing points to anymore. What's saved is already right, so a failure here isn't shown. */
  const discard = async (bucket: Bucket, path: string | null) => { if (path) await files(bucket).remove([path]).catch(() => {}); };
  const empty = async (bucket: Bucket, folder: string) => {
    const { data, error } = await files(bucket).list(folder, { limit: 10000 });
    if (error) return wentWrong(error);
    if (data.length === 0) return;
    const { error: stuck } = await files(bucket).remove(data.map((f) => `${folder}/${f.name}`));
    if (stuck) wentWrong(stuck);
  };

  return {
    isPreview: false,

    async load() {
      const { data: { session }, error } = await db.auth.getSession();
      if (error) fail(error);
      if (!session) return { person: null, kitchen: null, visiting: [] };
      const [person, memberships] = await Promise.all([
        db.from('people').select('name, photo_path').eq('id', session.user.id).single<{ name: string; photo_path: string | null }>(),
        db.from('memberships')
          .select('role, kitchens(id, name, sections(id, name, color, position), recipes(id, name, total_minutes, prep_minutes, serves, stove, oven, pots, oven_f, ingredients, steps, credit, created_at, last_made, photo_path, recipe_sections(section_id)))')
          .eq('person_id', session.user.id).order('created_at')
          .returns<{ role: Role; kitchens: KitchenRow }[]>(),
      ]);
      if (person.error) fail(person.error);
      if (memberships.error) fail(memberships.error);
      const face = person.data.photo_path;
      const [links, faces] = await Promise.all([
        photoLinks('dish-photos', memberships.data.flatMap((m) => m.kitchens.recipes.flatMap((r) => r.photo_path ?? []))),
        photoLinks('profile-photos', face ? [face] : []),
      ]);
      const mine = memberships.data.find((m) => m.role === 'cook');
      return {
        person: { id: session.user.id, name: person.data.name, email: session.user.email ?? '', apple: usesApple(session.user), photo: (face && faces.get(face)) || null },
        kitchen: mine ? kitchenFrom(mine.kitchens, links) : null,
        visiting: memberships.data.filter((m) => m.role === 'guest').map((m) => kitchenFrom(m.kitchens, links)),
      };
    },

    async signUp(name, email, password) {
      const { data, error } = await db.auth.signUp({ email: tidy(email), password, options: { data: { name: tidy(name) } } });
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

      if (!LATER) throw new AppError('provider-unfinished');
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

    async sendCode(email, why) {
      check(why === 'reset' ? await db.auth.resetPasswordForEmail(tidy(email)) : await db.auth.resend({ type: 'signup', email: tidy(email) }));
    },
    async enterCode(email, code, why) {
      check(await db.auth.verifyOtp({ email: tidy(email), token: code, type: why === 'reset' ? 'recovery' : 'email' }));
    },
    async setPassword(password) {
      check(await db.auth.updateUser({ password }));
    },
    async changeMe({ name, photo }) {
      const { data: { session }, error } = await db.auth.getSession();
      if (error) fail(error);
      if (!session) throw new AppError('unknown');
      const id = session.user.id;
      const before = await db.from('people').select('photo_path').eq('id', id).single<{ photo_path: string | null }>();
      if (before.error) fail(before.error);
      const old = before.data.photo_path;
      const kept = photo?.startsWith('https:') ?? false;
      const next = kept ? old : photo ? await upload('profile-photos', id, photo) : null;
      const saved = await db.from('people').update({ name: tidy(name), photo_path: next }).eq('id', id).select('id').single();
      if (saved.error) { if (!kept) await discard('profile-photos', next); fail(saved.error); }
      if (!kept) await discard('profile-photos', old);
    },
    async signOut() {
      check(await db.auth.signOut({ scope: 'local' }));
    },
    async deleteAccount() {
      const { data: { session } } = await db.auth.getSession();
      let left = false;
      if (session && usesApple(session.user)) {
        // Apple wants the connection ended too. That needs a fresh code, so Apple asks them to confirm before anything is deleted.
        // If it can't be ended, the account is still deleted and they're told how to end it themselves.
        try {
          const { authorizationCode: code } = await AppleAuthentication.signInAsync();
          const { data, error } = await db.functions.invoke<{ ended: boolean }>('end-apple-sign-in', { body: { code } });
          left = !!error || !data?.ended;
        } catch (e) {
          if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancelled';
          left = true;
        }
      }
      // The only cook takes the kitchen with them, and its photos can't be reached afterwards, so they go first.
      const { data: cooks, error } = await db.from('memberships').select('kitchen_id').eq('role', 'cook');
      if (error) fail(error);
      if (cooks.length === 1) await empty('dish-photos', cooks[0]!.kitchen_id as string);
      if (session) await empty('profile-photos', session.user.id);
      check(await db.rpc('delete_my_account'));
      await db.auth.signOut({ scope: 'local' });
      return left ? 'apple-left' : 'done';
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
    async changeSection(sectionId, { name, color }) {
      const { error } = await db.from('sections').update({ name: tidy(name), color }).eq('id', sectionId).select('id').single();
      if (error) fail(error, error.code === '23505' ? 'section-exists' : 'unknown');
    },
    async orderSections(kitchenId, sectionIds) {
      check(await db.rpc('order_sections', { kitchen: kitchenId, section_ids: sectionIds }));
    },
    async removeSection(sectionId) {
      check(await db.from('sections').delete().eq('id', sectionId));
    },
    async addRecipe(kitchenId, recipe) {
      const photo = recipe.photo ? await upload('dish-photos', kitchenId, recipe.photo) : null;
      const { data, error } = await db.from('recipes').insert({ kitchen_id: kitchenId, ...recipeRow(recipe), credit: recipe.credit, photo_path: photo }).select('id').single();
      if (error) { await discard('dish-photos', photo); fail(error); }
      return data.id as string;
    },
    async changeRecipe(recipeId, recipe) {
      const before = await db.from('recipes').select('kitchen_id, photo_path').eq('id', recipeId).single<{ kitchen_id: string; photo_path: string | null }>();
      if (before.error) fail(before.error);
      const old = before.data.photo_path;
      // A link means the saved photo wasn't touched. Only a picture just picked is sent.
      const kept = recipe.photo?.startsWith('https:') ?? false;
      const photo = kept ? old : recipe.photo ? await upload('dish-photos', before.data.kitchen_id, recipe.photo) : null;
      // Asking for the row back turns "someone removed it" into an error instead of a silent nothing.
      const { error } = await db.from('recipes').update({ ...recipeRow(recipe), photo_path: photo }).eq('id', recipeId).select('id').single();
      if (error) { if (!kept) await discard('dish-photos', photo); fail(error); }
      if (!kept) await discard('dish-photos', old);
    },
    async setRecipeSections(recipeId, sectionIds) {
      check(await db.rpc('set_recipe_sections', { recipe: recipeId, section_ids: sectionIds }));
    },
    async removeRecipe(recipeId) {
      const { data, error } = await db.from('recipes').delete().eq('id', recipeId).select('photo_path').maybeSingle<{ photo_path: string | null }>();
      if (error) fail(error);
      await discard('dish-photos', data?.photo_path ?? null);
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

    async people(kitchenId) {
      const { data, error } = await db.from('memberships').select('role, people(id, name)').eq('kitchen_id', kitchenId).order('created_at')
        .returns<{ role: Role; people: { id: string; name: string } }[]>();
      if (error) fail(error);
      return data.map((m) => ({ ...m.people, role: m.role }));
    },
    async makeInvite(kitchenId, role) {
      const { data, error } = await db.rpc('make_invite', { kitchen: kitchenId, as_role: role });
      if (error) fail(error);
      return data as string;
    },
    async lookAtInvite(code) {
      const { data, error } = await db.rpc('look_at_invite', { invite_code: code }).single<{ kitchen_name: string; invited_by: string; as_role: Role }>();
      if (error) fail(error);
      return { kitchen: data.kitchen_name, from: data.invited_by, role: data.as_role } satisfies Invite;
    },
    async acceptInvite(code) {
      const { data, error } = await db.rpc('accept_invite', { invite_code: code });
      if (error) fail(error);
      return data as string;
    },
    async removeGuest(kitchenId, personId) {
      check(await db.from('memberships').delete().eq('kitchen_id', kitchenId).eq('person_id', personId));
    },
    async removeCook(kitchenId, personId) {
      check(await db.rpc('remove_cook', { kitchen: kitchenId, person: personId }));
    },
    async startDeciding(kitchenId, recipeIds) {
      check(await db.rpc('start_deciding', { kitchen: kitchenId, recipe_ids: recipeIds }));
    },
    async decision(kitchenId) {
      const { data, error } = await db.rpc('decision_now', { kitchen: kitchenId });
      if (error) fail(error);
      return data as Decision | null;
    },
    async chooseDinner(decisionId, recipeId) {
      check(await db.rpc('choose_dinner', { decision: decisionId, recipe: recipeId }));
    },
    async pullTwoMore(decisionId) {
      check(await db.rpc('pull_two_more', { decision: decisionId }));
    },
    async stopDeciding(decisionId) {
      check(await db.rpc('stop_deciding', { decision: decisionId }));
    },
  };
}
