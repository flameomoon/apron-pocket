import { beforeEach, describe, expect, it } from 'vitest';
import { previewBackend } from '../src/data/preview';
import { nextColor, sameName, tidy, withColors } from '../src/data/sections';
import type { Backend } from '../src/data/types';

let saved: Map<string, string>;
let app: Backend;
const start = () => previewBackend({ getItem: async (k) => saved.get(k) ?? null, setItem: async (k, v) => void saved.set(k, v) });
beforeEach(() => { saved = new Map(); app = start(); });

describe('getting in', () => {
  it('goes from a new account to a kitchen with sections, and survives a restart', async () => {
    await app.signUp(' Alex ', 'alex@example.com', 'long enough');
    await app.createKitchen('  Two   Forks ');
    const { kitchen } = await app.load();
    await app.addSections(kitchen!.id, withColors(['Baking', 'Soups'], []));
    const after = await start().load();
    expect(after.person?.name).toBe('Alex');
    expect(after.kitchen?.name).toBe('Two Forks');
    expect(after.kitchen?.sections.map((s) => [s.name, s.color])).toEqual([['Baking', 'orange'], ['Soups', 'blue']]);
  });
  it('never writes a password down', async () => {
    await app.signUp('Alex', 'alex@example.com', 'my-secret-words');
    expect([...saved.values()].join()).not.toContain('my-secret-words');
  });
  it('waits for the emailed code before opening a new account', async () => {
    app = previewBackend({ getItem: async (k) => saved.get(k) ?? null, setItem: async (k, v) => void saved.set(k, v) }, true);
    expect(await app.signUp('Alex', 'alex@example.com', 'long enough')).toBe('confirm-email');
    expect((await app.load()).person).toBeNull();
    await app.enterCode('alex@example.com', '123456', 'confirm');
    expect((await app.load()).person?.name).toBe('Alex');
  });
  it('says so when an email is taken or unknown', async () => {
    await app.signUp('Alex', 'alex@example.com', 'long enough');
    await expect(app.signUp('Al', 'ALEX@example.com', 'long enough')).rejects.toMatchObject({ problem: 'email-taken' });
    await app.signOut();
    await expect(app.logIn('sam@example.com', 'x')).rejects.toMatchObject({ problem: 'wrong-login' });
  });
  it('keeps the kitchen after signing out and back in, and erases it on delete', async () => {
    await app.signUp('Alex', 'alex@example.com', 'long enough');
    await app.createKitchen('Two Forks');
    await app.signOut();
    expect((await app.load()).person).toBeNull();
    await app.logIn('alex@example.com', 'x');
    expect((await app.load()).kitchen?.name).toBe('Two Forks');
    await app.deleteAccount();
    expect([...saved.values()].join()).not.toContain('alex@example.com');
  });
});

describe('sections', () => {
  it('refuses two with the same name and removes one', async () => {
    await app.continueWith('apple');
    await app.createKitchen('Two Forks');
    await app.addSections('', [{ name: 'Soups', color: 'blue' }]);
    await expect(app.addSections('', [{ name: ' soups', color: 'peach' }])).rejects.toMatchObject({ problem: 'section-exists' });
    const { kitchen } = await app.load();
    await app.removeSection(kitchen!.sections[0]!.id);
    expect((await app.load()).kitchen?.sections).toEqual([]);
  });
  it('renames, recolors and reorders them, and keeps their recipes', async () => {
    await app.continueWith('apple');
    await app.createKitchen('Two Forks');
    await app.addSections('', withColors(['Baking', 'Soups', 'Tacos'], []));
    const ids = (await app.load()).kitchen!.sections.map((s) => s.id);
    await app.changeSection(ids[0]!, { name: ' baking ', color: 'green' });
    await expect(app.changeSection(ids[0]!, { name: 'SOUPS', color: 'green' })).rejects.toMatchObject({ problem: 'section-exists' });
    await app.orderSections('', [ids[2]!, ids[0]!]);
    expect((await app.load()).kitchen!.sections.map((s) => [s.name, s.color])).toEqual([['Tacos', 'peach'], ['baking', 'green'], ['Soups', 'blue']]);
  });
  it('gives each new folder the next color', () => {
    expect(nextColor([])).toBe('orange');
    expect(nextColor(Array(5).fill({ color: 'orange' }))).toBe('orange');
    expect(tidy('  a  b ')).toBe('a b');
    expect(sameName('Baking', ' baking ')).toBe(true);
  });
});

describe('about you', () => {
  it('keeps a new name and photo, can remove the photo, and leaves other accounts alone', async () => {
    await app.signUp('Alex', 'alex@example.com', 'long enough');
    expect((await app.load()).person).toMatchObject({ name: 'Alex', photo: null });
    await app.changeMe({ name: '  Alex  P ', photo: 'data:image/jpeg;base64,x' });
    expect((await start().load()).person).toMatchObject({ name: 'Alex P', email: 'alex@example.com', photo: 'data:image/jpeg;base64,x' });
    await app.signOut();
    await app.signUp('Sam', 'sam@example.com', 'long enough');
    expect((await app.load()).person?.photo).toBe(null);
    await app.signOut();
    await app.logIn('alex@example.com', 'long enough');
    await app.changeMe({ name: 'Alex P', photo: null });
    expect((await app.load()).person?.photo).toBe(null);
  });
  it('opens accounts saved before photos existed', async () => {
    saved.set('preview-v1', JSON.stringify({ accounts: [{ person: { id: 'a', name: 'Alex', email: 'alex@example.com' }, kitchen: null }], current: 'a' }));
    expect((await app.load()).person?.photo).toBe(null);
  });
});
