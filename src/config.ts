// RecipiTab is a trial name. These lines, plus "name" in app.json, are the only places it is set.
export const APP_NAME = 'RecipiTab';
export const TAGLINE = 'Keep tabs on what’s cooking.';

// Both values are safe to ship inside the app: the database's own rules decide what each person can see.
// Without them the app runs in preview mode and keeps everything on the device.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
