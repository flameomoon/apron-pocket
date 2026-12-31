// The name and tagline. "name" in app.json is the one under the icon on the phone.
export const APP_NAME = 'Apron Pocket';
export const TAGLINE = 'Keep dinner ideas in your pocket.';

// Shown in Settings. These are public.
export const HELP_PAGE = 'https://flameomoon.io/work/apron-pocket/';
export const PRIVACY_PAGE = 'https://flameomoon.io/work/apron-pocket/privacy-policy';
export const CONTACT_EMAIL = 'flameomoonstudio@gmail.com';

// Both values are safe to ship inside the app: the database's own rules decide what each person can see.
// Without them the app runs in preview mode and keeps everything on the device.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/**
 * Version 1 leaves out what isn't finished: the Kitchens tab and guests, Google and email sign-in, sharing what was
 * cooked, and bringing in recipes from photos, files, websites and TikTok. All of it is still in this
 * repository, but tools/leave-out-later.js keeps it out of the app. EXPO_PUBLIC_SHOW_LATER=1 brings it back.
 */
export const LATER = process.env.EXPO_PUBLIC_SHOW_LATER === '1';

/**
 * Making an account with an email, for testing. An App Store build has a server and isn't a development build, so it
 * only lets people who already have such an account log in, which Apple's reviewers need.
 */
export const EMAIL_SIGN_IN = LATER || !SUPABASE_URL || process.env.NODE_ENV !== 'production';
