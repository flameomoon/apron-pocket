const version = require('./tools/version');

module.exports = (api) => {
  const has = version();
  api.cache.using(() => JSON.stringify(version()));
  return {
    presets: [require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] })],
    plugins: [[require.resolve('./tools/leave-out-later'), has]],
  };
};
