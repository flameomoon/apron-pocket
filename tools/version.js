/** What this build includes. Mirrors LATER and EMAIL_SIGN_IN in src/config.ts, and is worked out before anything is bundled. */
module.exports = () => {
  const LATER = process.env.EXPO_PUBLIC_SHOW_LATER === '1';
  const EMAIL_SIGN_IN = LATER || !process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.NODE_ENV !== 'production';
  return { LATER, EMAIL_SIGN_IN };
};
