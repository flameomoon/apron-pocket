const version = require('./tools/version');
const needsServer = require('./tools/needs-server');

module.exports = (api) => {
  // Expo says which platform a file is for, and whether this is a development build.
  needsServer({ platform: api.caller((c) => c?.platform), isDev: api.caller((c) => c?.isDev) }, process.env);
  const has = version();
  api.cache.using(() => JSON.stringify(version()));
  return {
    presets: [require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] })],
    plugins: [[require.resolve('./tools/leave-out-later'), has]],
  };
};
