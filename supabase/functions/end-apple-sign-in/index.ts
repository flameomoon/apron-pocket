/**
 * Ends someone's Sign in with Apple connection when they delete their account, which Apple asks apps to do.
 * The app sends a one-time code that Apple gave it moments earlier. Nothing is stored or logged.
 *
 * Runs on Supabase, not in the app. The three values it needs are kept in Supabase's Edge Function secrets:
 * APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY (everything in the .p8 file). Never put them in this repository.
 */
const APP_ID = 'app.apronpocket.ios';
const APPLE = 'https://appleid.apple.com';

export type Keys = { team?: string; key?: string; secret?: string };

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const part = (value: object) => base64url(new TextEncoder().encode(JSON.stringify(value)));

/** The short-lived pass that proves to Apple who is asking. */
async function pass(keys: Required<Keys>, now: number) {
  // Works however the file was pasted: with or without its first and last lines, and with line breaks lost or written as \n.
  const der = Uint8Array.from(atob(keys.secret.replace(/-----[^-]+-----/g, '').replace(/\\n|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const text = `${part({ alg: 'ES256', kid: keys.key.trim() })}.${part({ iss: keys.team.trim(), iat: now, exp: now + 300, aud: APPLE, sub: APP_ID })}`;
  const signed = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text));
  return `${text}.${base64url(new Uint8Array(signed))}`;
}

export async function endAppleSignIn(request: Request, keys: Keys, send: typeof fetch = fetch, now = Math.floor(Date.now() / 1000)): Promise<Response> {
  const answer = (status: number, ended: boolean) => Response.json({ ended }, { status });
  if (request.method !== 'POST') return answer(405, false);
  const code = await request.json().then((body) => body?.code, () => null);
  if (typeof code !== 'string' || !code || code.length > 2000) return answer(400, false);
  if (!keys.team || !keys.key || !keys.secret) return answer(503, false);
  try {
    const asApp = { client_id: APP_ID, client_secret: await pass(keys as Required<Keys>, now) };
    const ask = (path: string, form: Record<string, string>) => send(`${APPLE}${path}`, { method: 'POST', body: new URLSearchParams({ ...asApp, ...form }) });
    const traded = await ask('/auth/token', { grant_type: 'authorization_code', code });
    const token = traded.ok ? (await traded.json()).refresh_token : null;
    if (typeof token !== 'string') return answer(502, false);
    const ended = await ask('/auth/revoke', { token, token_type_hint: 'refresh_token' });
    return ended.ok ? answer(200, true) : answer(502, false);
  } catch { return answer(502, false); }
}

type Server = { serve(handler: (request: Request) => Promise<Response>): void; env: { get(name: string): string | undefined } };
const server = (globalThis as { Deno?: Server }).Deno;
server?.serve((request) => endAppleSignIn(request, { team: server.env.get('APPLE_TEAM_ID'), key: server.env.get('APPLE_KEY_ID'), secret: server.env.get('APPLE_PRIVATE_KEY') }));
