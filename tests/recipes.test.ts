import { beforeEach, describe, expect, it } from 'vitest';
import { previewBackend } from '../src/data/preview';
import { sameSections, saveNew, stillThere } from '../src/data/filing';
import { addedText, amountText, emptyForm, fromForm, hasLooseAmount, isEmptyForm, isMany, toForm } from '../src/data/recipes';
import type { Backend, RecipeDraft } from '../src/data/types';
import { creditForLink, webAddress } from '../src/import/link';

const credit = { from: 'website', name: 'example.com', url: 'https://example.com/soup' } as const;
const soup: RecipeDraft = {
  name: 'Lentil soup', total: 40, prep: null, serves: 4, stove: true, oven: false, pots: '1 pot', ovenF: null,
  ingredients: [{ name: 'Lentils', amount: '1½', measure: 'cup' }], steps: ['Simmer.'], credit,
};

describe('the form', () => {
  it('gives back the same recipe it was opened with', () => expect(fromForm(toForm(soup), credit)).toEqual(soup));
  it('drops empty rows, and leaves missing details empty instead of 0', () => {
    expect(fromForm({ ...emptyForm(), name: '  Toast ', total: '0', ovenF: '350', pots: '1 pan' }, null)).toEqual({
      name: 'Toast', total: null, prep: null, serves: null, stove: false, oven: false, pots: '', ovenF: null, ingredients: [], steps: [], credit: null,
    });
  });
  it('notices an amount with no ingredient', () => {
    const form = { ...emptyForm(), ingredients: [{ name: ' ', amount: '2', measure: 'cup' as const }] };
    expect(hasLooseAmount(form)).toBe(true);
    expect(isEmptyForm(form)).toBe(false);
    expect(isEmptyForm(emptyForm())).toBe(true);
  });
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
  it('says when it was added', () => {
    const now = new Date(2026, 11, 28, 18);
    expect(addedText(new Date(2026, 11, 28, 1).toISOString(), now)).toBe('Added today');
    expect(addedText(new Date(2026, 11, 12).toISOString(), now)).toBe('Added Dec 12');
    expect(addedText(new Date(2025, 11, 12).toISOString(), now)).toBe('Added Dec 12, 2025');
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
  it('opens a kitchen saved before recipes existed', async () => {
    raw = raw!.replace(',"recipes":[]', '');
    expect((await kitchen()).recipes).toEqual([]);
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
