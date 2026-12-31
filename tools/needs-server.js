/**
 * Stops an iPhone release build that has no server. It would run in preview mode, where accounts are made up and
 * nothing leaves the phone, so it must never reach the App Store. Development builds and the web preview are fine.
 */
module.exports = ({ platform, isDev }, env) => {
  if (platform !== 'ios' || isDev !== false) return;
  const missing = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error(`This build has no server, so accounts wouldn't work. Fill in ${missing.join(' and ')} in .env.local, then build again.`);
};
