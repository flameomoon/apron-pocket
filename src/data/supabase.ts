import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type AuthError, type PostgrestError } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { tidy } from './sections';
import { AppError, type Backend, type Problem, type SectionColor } from './types';

function fail(error: AuthError | PostgrestError, otherwise: Problem = 'unknown'): never {
  const status = 'status' in error ? error.status : undefined;
  if (error.name === 'AuthRetryableFetchError' || status === 0 || /network request failed|failed to fetch/i.test(error.message)) {
    throw new AppError('offline');
  }
  if (error.code === 'invalid_credentials') throw new AppError('wrong-login');
  if (error.code === 'user_already_exists' || error.code === 'email_exists') throw new AppError('email-taken');
  throw new AppError(otherwise);
}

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
          .select('kitchens(id, name, sections(id, name, color, position))')
          .eq('person_id', session.user.id).eq('role', 'cook')
          .maybeSingle<{ kitchens: { id: string; name: string; sections: { id: string; name: string; color: SectionColor; position: number }[] } }>(),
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
  };
}
