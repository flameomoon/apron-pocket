import { beforeEach, describe, expect, it } from 'vitest';
import { previewBackend } from '../src/data/preview';
import { sameSections, saveNew, stillThere } from '../src/data/filing';
import { amountText, emptyForm, emptyIngredient, fromForm, hasLooseAmount, inOrder, isEmptyForm, isMany, madeText, toForm, type Order } from '../src/data/recipes';
import { search } from '../src/data/search';
import type { Backend, Recipe, RecipeDraft } from '../src/data/types';
import { creditForLink, webAddress } from '../src/import/link';

const credit = { from: 'website', name: 'example.com', url: 'https://example.com/soup' } as const;
const soup: RecipeDraft = {
  name: 'Lentil soup', total: 40, prep: null, serves: 4, stove: true, oven: false, pots: '1 pot', ovenF: null,
  ingredients: [{ name: 'Lentils', amount: '1½', measure: 'cup' }], steps: ['Simmer.'], credit, photo: 'data:image/jpeg;base64,AA==',
};

describe('the form', () => {
  it('gives back the same recipe it was opened with', () => expect(fromForm(toForm(soup), credit)).toEqual(soup));
  it('drops empty rows, and leaves missing details empty instead of 0', () => {
    expect(fromForm({ ...emptyForm(), name: '  Toast ', total: '0', ovenF: '350', pots: '1 pan' }, null)).toEqual({
      name: 'Toast', total: null, prep: null, serves: null, stove: false, oven: false, pots: '', ovenF: null, ingredients: [], steps: [], credit: null, photo: null,
    });
  });
  it('notices an amount with no ingredient', () => {
    const form = { ...emptyForm(), ingredients: [{ name: ' ', amount: '2', measure: 'cup' as const }] };
    expect(hasLooseAmount(form)).toBe(true);
    expect(isEmptyForm(form)).toBe(false);
    expect(isEmptyForm(emptyForm())).toBe(true);
  });
});

it('saves an amount with no measure by itself', () => {
  const form = { ...emptyForm(), name: 'Eggs', ingredients: [{ ...emptyIngredient(), name: 'Eggs', amount: '2' }] };
  expect(fromForm(form, null).ingredients.map(amountText)).toEqual(['2']);
});
it('lists recipes by name, newest or quickest, with unknown times last', () => {
  const r = (name: string, total: number | null, addedAt: string) => ({ name, total, addedAt }) as Recipe;
  const all = [r('Soup', 40, '2026-01-02'), r('apple pie', null, '2026-01-03'), r('Bread', null, '2026-01-01'), r('Curry', 25, '2026-01-04')];
  const names = (order: Order) => inOrder(all, order).map((x) => x.name).join();
  expect([names('name'), names('new'), names('quick')]).toEqual(['apple pie,Bread,Curry,Soup', 'Curry,apple pie,Soup,Bread', 'Curry,Soup,apple pie,Bread']);
});

describe('words on the page', () => {
  it('picks cup or cups', () => {
    expect(['1', '1/2', '½', '¾', '', 'some'].map(isMany)).toEqual(Array(6).fill(false));
    expect(['2', '1½', '1 1/2', '2-3', '1.5', '1–2'].map(isMany)).toEqual(Array(6).fill(true));
  });
  it('writes amounts plainly, and leaves a missing one blank', () => {
    const say = (amount: string, measure: 'cup' | 'whole' | 'taste' | 'handful') => amountText({ name: 'x', amount, measure });
    expect([say('2', 'cup'), say('1', 'handful'), say('3', 'whole'), say('', 'cup'), say('', 'taste')]).toEqual(['2 cups', '1 handful', '3', '', 'to taste']);
  });
  it('says when it was last made, or added if nobody has cooked it', () => {
    const addedText = (addedAt: string, at: Date) => madeText({ addedAt, lastMade: null }, at);
    const now = new Date(2026, 11, 28, 18);
    expect(addedText(new Date(2026, 11, 28, 1).toISOString(), now)).toBe('Added today');
    expect(addedText(new Date(2026, 11, 12).toISOString(), now)).toBe('Added Dec 12');
    expect(addedText(new Date(2025, 11, 12).toISOString(), now)).toBe('Added Dec 12, 2025');
    expect(madeText({ addedAt: now.toISOString(), lastMade: new Date(2026, 11, 12).toISOString() }, now)).toBe('Last made Dec 12');
  });
});

describe('links', () => {
  it('accepts web addresses with or without https, and nothing else', () => {
    expect(webAddress(' example.com/soup ')?.href).toBe('https://example.com/soup');
    expect(['soup', 'lemon pasta.com', 'javascript:alert(1)', 'file:///etc', ''].map(webAddress)).toEqual(Array(5).fill(null));
  });
  it('credits the site or the creator', async () => {
    expect(await creditForLink('website', 'www.example.com/soup')).toEqual({ from: 'website', name: 'example.com', url: 'https://www.example.com/soup' });
    expect(await creditForLink('tiktok', 'tiktok.com/@some.cook/video/123?x=1')).toEqual({ from: 'tiktok', name: '@some.cook', url: 'https://www.tiktok.com/@some.cook/video/123' });
    expect(await creditForLink('tiktok', 'example.com/@some.cook')).toBeNull();
  });
});

describe('saved recipes', () => {
  let app: Backend;
  let raw: string | null;
  beforeEach(async () => {
    raw = null;
    app = previewBackend({ getItem: async () => raw, setItem: async (_, v) => { raw = v; } });
    await app.continueWith('apple');
    await app.createKitchen('Two Forks');
    await app.addSections('', [{ name: 'Soups', color: 'blue' }]);
  });
  const kitchen = async () => (await app.load()).kitchen!;

  it('adds, sorts, changes and removes one, and its credit never changes', async () => {
    const id = await app.addRecipe('', soup);
    const section = (await kitchen()).sections[0]!.id;
    await app.setRecipeSections(id, [section]);
    await app.changeRecipe(id, { ...soup, name: 'Red lentil soup', credit: null });
    expect((await kitchen()).recipes).toMatchObject([{ id, name: 'Red lentil soup', credit, sectionIds: [section] }]);
    await app.removeSection(section);
    expect((await kitchen()).recipes).toMatchObject([{ id, sectionIds: [] }]);
    await app.removeRecipe(id);
    expect((await kitchen()).recipes).toEqual([]);
  });
  it('keeps the last made date right through undoing', async () => {
    const id = await app.addRecipe('', soup);
    const made = async () => (await kitchen()).recipes[0]!.lastMade;
    expect(await made()).toBeNull();
    const first = await app.cookedIt(id);
    const firstAt = await made();
    expect(firstAt).not.toBeNull();
    await app.undoCooked(await app.cookedIt(id));
    expect(await made()).toBe(firstAt);
    await app.shareCooked(first);
    await app.undoCooked(first);
    expect(await made()).toBeNull();
    await expect(app.shareCooked(first)).rejects.toMatchObject({ problem: 'unknown' });
  });
  it('opens a kitchen saved before recipes existed', async () => {
    raw = raw!.replace(',"recipes":[]', '');
    expect((await kitchen()).recipes).toEqual([]);
    await app.addRecipe('', { ...soup, photo: null });
    raw = raw!.replace(',"photo":null', '').replace(',"lastMade":null', '');
    expect((await kitchen()).recipes[0]).toMatchObject({ photo: null, lastMade: null });
  });
});

describe('filing a new recipe', () => {
  let backend: Backend;
  const kitchen = async () => (await backend.load()).kitchen!;
  beforeEach(async () => {
    const store = new Map<string, string>();
    backend = previewBackend({ getItem: async (k) => store.get(k) ?? null, setItem: async (k, v) => void store.set(k, v) });
    await backend.signUp('Alex', 'alex@example.com', 'longenough');
    await backend.createKitchen('Two Forks');
    await backend.addSections((await kitchen()).id, [{ name: 'Baking', color: 'orange' }, { name: 'Soups', color: 'blue' }]);
  });
  it('puts it in the section it was started from', async () => {
    const [baking] = (await kitchen()).sections;
    await saveNew(backend, await kitchen(), soup, baking!.id);
    expect((await kitchen()).recipes[0]!.sectionIds).toEqual([baking!.id]);
  });
  it('leaves it unfiled without a section, or when that section is gone', async () => {
    await saveNew(backend, await kitchen(), soup);
    await saveNew(backend, await kitchen(), soup, 'gone');
    expect((await kitchen()).recipes.map((r) => r.sectionIds)).toEqual([[], []]);
  });
  it('does not fail once the recipe is saved, so it is never saved twice', async () => {
    const now = await kitchen();
    await saveNew({ ...backend, setRecipeSections: () => Promise.reject(new Error('offline')) }, now, soup, now.sections[0]!.id);
    expect((await kitchen()).recipes).toHaveLength(1);
  });
  it('compares sections in any order, and forgets removed ones', async () => {
    expect([sameSections(['a', 'b'], ['b', 'a']), sameSections(['a'], ['a', 'b'])]).toEqual([true, false]);
    const now = await kitchen();
    expect(stillThere(now, [now.sections[1]!.id, 'gone'])).toEqual([now.sections[1]!.id]);
  });
});

describe('search', () => {
  const dish = (id: string, name: string, sectionIds: string[], ...ingredients: string[]): Recipe =>
    ({ ...soup, id, name, sectionIds, addedAt: '', lastMade: null, ingredients: ingredients.map((n) => ({ name: n, amount: '', measure: 'cup' })) });
  const all = {
    sections: [{ id: 's', name: 'Chicken', color: 'blue' as const }],
    recipes: [dish('1', 'Rigatoni', ['s'], 'Tomatoes', 'Arugula'), dish('2', 'Chicken curry', []), dish('3', 'Sautéed greens', [], 'Chicken stock')],
  };
  const ids = (typed: string) => search(all, typed).map((h) => h.recipe.id);
  it('finds names first, then sections, then ingredients', () => expect(ids('chick')).toEqual(['2', '1', '3']));
  it('says which ingredient matched', () => expect(search(all, 'arug')).toMatchObject([{ recipe: { id: '1' }, through: 'Arugula' }]));
  it('needs every word, and ignores accents and capitals', () => {
    expect(ids('RIGATONI tomato')).toEqual(['1']);
    expect(ids('rigatoni beef')).toEqual([]);
    expect(ids('sauteed')).toEqual(['3']);
  });
  it('shows everything until something is typed', () => expect(ids('  ')).toEqual(['1', '2', '3']));
});
