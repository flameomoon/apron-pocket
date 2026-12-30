import { beforeEach, expect, it } from 'vitest';
import { inviteText, readCode, showCode } from '../src/data/invites';
import { previewBackend } from '../src/data/preview';
import type { Backend, RecipeDraft } from '../src/data/types';

const toast: RecipeDraft = { name: 'Toast', total: 5, prep: null, serves: null, stove: false, oven: false, pots: '', ovenF: null, ingredients: [], steps: [], credit: null, photo: null };
let saved: Map<string, string>;
let app: Backend;
let kitchenId: string;
beforeEach(async () => {
  saved = new Map();
  app = previewBackend({ getItem: async (k) => saved.get(k) ?? null, setItem: async (k, v) => void saved.set(k, v) });
  await app.signUp('Alex', 'alex@example.com', 'x');
  await app.createKitchen('Two Forks');
  await app.addRecipe('', toast);
  kitchenId = (await app.load()).kitchen!.id;
});
const switchTo = async (name: string) => {
  await app.signOut();
  await app.logIn(`${name}@example.com`, 'x').catch(() => app.signUp(name, `${name}@example.com`, 'x'));
};

it('finds the code in a message, or however it was typed', () => {
  expect(readCode(inviteText('KITCHEN-TABLE', 'guest', 'ABCDE23456'))).toBe('ABCDE23456');
  expect(readCode(' abcde 23456 ')).toBe('ABCDE23456');
  expect(showCode('ABCDE23456')).toBe('ABCDE-23456');
});

it('lets one guest look, and take nothing over', async () => {
  const code = await app.makeInvite(kitchenId, 'guest');
  await switchTo('sam');
  expect(await app.lookAtInvite(code)).toEqual({ kitchen: 'Two Forks', from: 'Alex', role: 'guest' });
  await app.acceptInvite(code);
  const { kitchen, visiting } = await app.load();
  expect(kitchen).toBeNull();
  expect(visiting[0]!.recipes[0]!.name).toBe('Toast');
  await expect(app.removeRecipe(visiting[0]!.recipes[0]!.id)).rejects.toThrow();
  await expect(app.makeInvite(kitchenId, 'cook')).rejects.toThrow();
  await expect(app.lookAtInvite(code)).rejects.toMatchObject({ problem: 'invite-over' });
  await switchTo('alex');
  const sam = (await app.people(kitchenId)).find((p) => p.role === 'guest')!;
  await app.removeGuest(kitchenId, sam.id);
  await switchTo('sam');
  expect((await app.load()).visiting).toEqual([]);
});

it('lets two cooks share a kitchen, which stays when one leaves', async () => {
  const code = await app.makeInvite(kitchenId, 'cook');
  await switchTo('sam');
  await app.acceptInvite(code);
  await app.addRecipe('', { ...toast, name: 'Soup' });
  await switchTo('alex');
  expect((await app.load()).kitchen!.recipes).toHaveLength(2);
  await app.deleteAccount();
  await switchTo('sam');
  expect((await app.load()).kitchen!.recipes).toHaveLength(2);
});

it('lets one cook take the other out, for good', async () => {
  const code = await app.makeInvite(kitchenId, 'cook');
  await switchTo('sam');
  await app.acceptInvite(code);
  await app.addRecipe('', { ...toast, name: 'Soup' });
  const wayBack = await app.makeInvite(kitchenId, 'cook');
  const me = (await app.load()).person!.id;
  await expect(app.removeCook(kitchenId, me)).rejects.toThrow();
  await switchTo('alex');
  await app.removeCook(kitchenId, me);
  expect((await app.load()).kitchen!.recipes).toHaveLength(2);
  await switchTo('sam');
  expect((await app.load()).kitchen).toBeNull();
  await expect(app.acceptInvite(wayBack)).rejects.toMatchObject({ problem: 'invite-over' });
  await expect(app.removeCook(kitchenId, 'x')).rejects.toThrow();
});

it('keeps one kitchen each', async () => {
  const code = await app.makeInvite(kitchenId, 'cook');
  await expect(app.acceptInvite(code)).rejects.toMatchObject({ problem: 'already-in' });
  await switchTo('sam');
  await app.createKitchen('Mine');
  await expect(app.acceptInvite(code)).rejects.toMatchObject({ problem: 'has-kitchen' });
});

it('opens what was saved before kitchens could be shared', async () => {
  saved.set('preview-v1', JSON.stringify({ current: 'a', accounts: [{ person: { id: 'a', name: 'Old', email: 'o@example.com' }, kitchen: { id: 'k', name: 'Old Table', sections: [] } }] }));
  const now = await app.load();
  expect([now.person!.name, now.kitchen!.name, now.kitchen!.recipes]).toEqual(['Old', 'Old Table', []]);
});
