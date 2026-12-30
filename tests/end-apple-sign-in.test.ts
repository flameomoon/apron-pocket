import { generateKeyPairSync, verify } from 'node:crypto';
import { expect, it } from 'vitest';
import { endAppleSignIn } from '../supabase/functions/end-apple-sign-in/index';

const pair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const secret = pair.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
const keys = { team: 'TEAM', key: 'KEY', secret };
const ask = (body: unknown) => new Request('https://x.example', { method: 'POST', body: JSON.stringify(body) });
const apple = (answers: Record<string, Response>) => {
  const sent: { url: string; form: URLSearchParams }[] = [];
  const send = (async (url: string, init: RequestInit) => { sent.push({ url, form: init.body as URLSearchParams }); return answers[new URL(url).pathname]!; }) as unknown as typeof fetch;
  return { sent, send };
};

it.each([secret, secret.replace(/\n/g, '\\n'), secret.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')])('trades the code, then ends the connection', async (pasted) => {
  const { sent, send } = apple({ '/auth/token': Response.json({ refresh_token: 'r' }), '/auth/revoke': new Response() });
  const answer = await endAppleSignIn(ask({ code: 'c' }), { ...keys, secret: pasted }, send, 1000);
  expect([answer.status, await answer.json()]).toEqual([200, { ended: true }]);
  expect(sent.map((s) => s.url)).toEqual(['https://appleid.apple.com/auth/token', 'https://appleid.apple.com/auth/revoke']);
  expect(Object.fromEntries(sent[0]!.form)).toMatchObject({ client_id: 'app.apronpocket.ios', grant_type: 'authorization_code', code: 'c' });
  expect(Object.fromEntries(sent[1]!.form)).toMatchObject({ client_id: 'app.apronpocket.ios', token: 'r', token_type_hint: 'refresh_token' });
  const [head, claims, signature] = sent[1]!.form.get('client_secret')!.split('.') as [string, string, string];
  const read = (text: string) => JSON.parse(Buffer.from(text, 'base64url').toString());
  expect(read(head)).toEqual({ alg: 'ES256', kid: 'KEY' });
  expect(read(claims)).toEqual({ iss: 'TEAM', iat: 1000, exp: 1300, aud: 'https://appleid.apple.com', sub: 'app.apronpocket.ios' });
  expect(verify('sha256', Buffer.from(`${head}.${claims}`), { key: pair.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
});

it('never says it ended when it did not', async () => {
  const used = apple({ '/auth/token': Response.json({ error: 'invalid_grant' }, { status: 400 }) });
  expect((await endAppleSignIn(ask({ code: 'c' }), keys, used.send)).status).toBe(502);
  expect(used.sent).toHaveLength(1);
  const refused = apple({ '/auth/token': Response.json({ refresh_token: 'r' }), '/auth/revoke': new Response(null, { status: 400 }) });
  expect((await endAppleSignIn(ask({ code: 'c' }), keys, refused.send)).status).toBe(502);
  expect((await endAppleSignIn(ask({ code: 'c' }), {}, refused.send)).status).toBe(503);
  expect((await endAppleSignIn(ask({ code: 'c' }), { ...keys, secret: 'nonsense' }, refused.send)).status).toBe(502);
  expect((await endAppleSignIn(ask({}), keys, refused.send)).status).toBe(400);
});
