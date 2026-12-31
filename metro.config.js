const { getDefaultConfig } = require('expo/metro-config');
const has = require('./tools/version')();

const config = getDefaultConfig(__dirname);
config.cacheVersion = `${config.cacheVersion ?? ''}${JSON.stringify([has, process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY])}`;
// Screens this build doesn't offer. See tools/leave-out-later.js.
config.resolver.blockList = [
  config.resolver.blockList ?? [],
  has.LATER ? /\/app\/tiktok\.tsx$/ : /\/app\/(\(home\)\/friends|visit|bring-in)\.tsx$/,
  has.EMAIL_SIGN_IN ? [] : /\/app\/(create-account|forgot-password|check-email|new-password)\.tsx$/,
].flat();
module.exports = config;
