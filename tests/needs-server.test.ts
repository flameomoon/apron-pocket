import { createRequire } from 'node:module';
import { expect, test } from 'vitest';

const needsServer = createRequire(import.meta.url)('../tools/needs-server');
const filled = { EXPO_PUBLIC_SUPABASE_URL: 'https://made-up.example', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'made-up' };

test('an iPhone release build needs both server settings', () => {
  const release = { platform: 'ios', isDev: false };
  expect(() => needsServer(release, {})).toThrow('.env.local');
  expect(() => needsServer(release, { ...filled, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ' ' })).toThrow('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  expect(() => needsServer(release, filled)).not.toThrow();
});

test('development builds and the web preview work without a server', () => {
  expect(() => needsServer({ platform: 'ios', isDev: true }, {})).not.toThrow();
  expect(() => needsServer({ platform: 'web', isDev: false }, {})).not.toThrow();
});
