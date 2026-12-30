import { transformSync } from '@babel/core';
import { expect, it } from 'vitest';

const build = (code: string, later: boolean) => transformSync(code, { babelrc: false, configFile: false, filename: 'x.js', plugins: [['./tools/leave-out-later.js', { LATER: later, EMAIL_SIGN_IN: true }]] })!.code!;
const code = `import { A } from './a';
import { B, C } from './b';
import './effect';
import { LATER, NAME } from '../src/config';
const x = LATER ? A : B;
const y = !LATER && C;
if (LATER) A(); else B(NAME);
if (LATER) A();`;

it('drops what version 1 leaves out, and what only it used', () => {
  expect(build(code, false).replace(/\n+/g, '\n')).toBe(`import { B, C } from './b';
import './effect';
import { NAME } from '../src/config';
const x = B;
const y = C;
B(NAME);`);
});
it('keeps it when it is wanted', () => {
  expect(build(code, true)).toContain('const x = A;');
  expect(build(code, true)).toContain('const y = false;');
});
it('leaves other files alone', () => {
  const other = `import { LATER } from './mine';\nLATER ? 1 : 2;`;
  expect(build(other, false)).toBe(other);
});
