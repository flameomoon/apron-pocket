// The name and tagline. "name" in app.json is the one under the icon on the phone.
export const APP_NAME = 'Apron Pocket';
export const TAGLINE = 'Keep dinner ideas in your pocket.';

// Both values are safe to ship inside the app: the database's own rules decide what each person can see.
// Without them the app runs in preview mode and keeps everything on the device.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
