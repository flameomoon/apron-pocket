/** What this build includes. Mirrors LATER in src/config.ts, and is worked out before anything is bundled. */
module.exports = () => ({ LATER: process.env.EXPO_PUBLIC_SHOW_LATER === '1' });
