import { expect, it } from 'vitest';
import { cardFacts, choose, deal, inPocket, pullTwoMore, seenBy } from '../src/data/deciding';
import { previewBackend } from '../src/data/preview';
import type { Kitchen, Recipe, RecipeDraft } from '../src/data/types';

const dishes = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, lastMade: null as string | null }));

it('settles on dinner when both choose the same', () => {
  let t = deal('x', 'alex', dishes);
  t = choose(choose(t, 'first', t.cards[1]), 'second', t.cards[1]);
  expect(t.kept).toBe(1);
});

it('settles a split by luck, and a late or second tap changes nothing', () => {
  for (const luck of [0.1, 0.9]) {
    let t = deal('x', 'alex', dishes);
    t = choose(t, 'first', t.cards[0]);
    expect(choose(t, 'first', t.cards[1]).first).toBe(0);
    t = choose(t, 'second', t.cards[1], () => luck);
    expect(t.kept).toBe(luck < 0.5 ? 0 : 1);
    expect(choose(t, 'second', t.cards[0])).toBe(t);
  }
});

it('pulls two new ones once, and clears the other choice', () => {
  const t = deal('x', 'alex', dishes);
  const chosen = choose(t, 'first', t.cards[0]);
  expect(pullTwoMore(chosen, 'first')).toBe(chosen);
  const more = pullTwoMore(chosen, 'second');
  expect(more.first).toBeNull();
  expect(new Set([...t.cards, ...more.cards]).size).toBe(4);
  expect(pullTwoMore(more, 'second')).toBe(more);
  expect(choose(more, 'first', t.cards[0])).toBe(more);
  expect(seenBy(deal('x', 'alex', dishes.slice(0, 3)), 'first').more).toBe(false);
});

it('leaves what was made this week for last', () => {
  const now = Date.now();
  const made = dishes.map((d, n) => ({ ...d, lastMade: n < 3 ? new Date(now - 86_400_000).toISOString() : null }));
  expect([...deal('x', 'alex', made).cards].sort()).toEqual(['d', 'e']);
});

it('hides a choice until both are in', () => {
  let t = deal('x', 'alex', dishes);
  t = choose(t, 'first', t.cards[1]);
  expect(seenBy(t, 'second')).toMatchObject({ mine: null, theirs: null, kept: null });
  t = choose(t, 'second', t.cards[1]);
  expect(seenBy(t, 'second')).toMatchObject({ mine: 1, theirs: 1, kept: 1 });
});

it('goes with the first person when the other is happy with either, whoever answers first', () => {
  const t = deal('x', 'alex', dishes);
  const either = choose(t, 'second', null);
  expect(either.kept).toBeNull();
  expect(seenBy(either, 'first').either).toBe(false);
  expect(choose(either, 'first', t.cards[1]).kept).toBe(1);
  expect(choose(choose(t, 'first', t.cards[0]), 'second', null).kept).toBe(0);
});

it('picks from everything, quick ones, or any of the sections picked', () => {
  const r = (id: string, total: number | null, sectionIds: string[] = []) => ({ id, total, sectionIds }) as Recipe;
  const kitchen = { recipes: [r('a', 20), r('b', 30, ['s']), r('c', null, ['s']), r('d', 10, ['t', 's'])] } as Kitchen;
  const names = (of: Parameters<typeof inPocket>[1]) => inPocket(kitchen, of).map((x) => x.id).join('');
  expect([names({}), names({ quick: true }), names({ sectionIds: ['s'] }), names({ sectionIds: ['t'] }), names({ sectionIds: ['t', 's'], quick: true }), names({ sectionIds: [] })]).toEqual(['abcd', 'ad', 'bcd', 'd', 'd', 'abcd']);
});

it('leaves out details nobody gave', () => {
  expect(cardFacts({ total: null, ingredients: [], lastMade: null } as unknown as Recipe)).toEqual({ time: null, ingredients: null, made: 'Not made yet' });
});

it('lets two cooks in one kitchen decide, and nobody else', async () => {
  const saved = new Map<string, string>();
  const app = previewBackend({ getItem: async (k) => saved.get(k) ?? null, setItem: async (k, v) => void saved.set(k, v) });
  const dish = (name: string): RecipeDraft => ({ name, total: 5, prep: null, serves: null, stove: false, oven: false, pots: '', ovenF: null, ingredients: [], steps: [], credit: null, photo: null });
  await app.signUp('Alex', 'alex@example.com', 'x');
  await app.createKitchen('Two Forks');
  const recipes = [await app.addRecipe('', dish('Toast')), await app.addRecipe('', dish('Soup'))];
  const home = (await app.load()).kitchen!.id;
  const [cook, guest] = [await app.makeInvite(home, 'cook'), await app.makeInvite(home, 'guest')];
  await app.startDeciding(home, recipes);
  const { id, cards } = (await app.decision(home))!;
  await app.chooseDinner(id, cards[0]);
  await app.signUp('Gus', 'gus@example.com', 'x');
  await app.acceptInvite(guest);
  expect(await app.decision(home)).toBeNull();
  await app.signUp('Sam', 'sam@example.com', 'x');
  await app.acceptInvite(cook);
  expect(await app.decision(home)).toMatchObject({ mine: null, theirs: null });
  await app.chooseDinner(id, cards[0]);
  expect((await app.decision(home))!.kept).toBe(0);
  await app.stopDeciding(id);
  expect(await app.decision(home)).toBeNull();
});
