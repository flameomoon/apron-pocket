import { expect, test, vi } from 'vitest';

const kept = new Map<string, string>();
let wait = 40;
// Each write takes less time than the one before, so without taking turns the oldest would land last.
const slowly = (work: () => void) => new Promise<void>((done) => { wait -= 10; setTimeout(() => { work(); done(); }, wait); });
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => slowly(() => { kept.set(k, v); }),
    removeItem: (k: string) => slowly(() => { kept.delete(k); }),
  },
}));

import { emptyForm } from '../src/data/recipes';
import { forgetWriting, keepWriting, unfinished } from '../src/data/writing';

test('the newest letter typed is the one that is kept', async () => {
  wait = 40;
  for (const name of ['T', 'Te', 'Tes']) keepWriting('k', { ...emptyForm(), name });
  expect((await unfinished('k'))?.name).toBe('Tes');
});
test('a saved recipe does not come back as unfinished', async () => {
  wait = 40;
  keepWriting('k', { ...emptyForm(), name: 'Soup' });
  await forgetWriting('k');
  expect(await unfinished('k')).toBeNull();
});
