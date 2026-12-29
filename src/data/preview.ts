import { sameName, tidy } from './sections';
import { AppError, type Backend, type Kitchen, type Person, type Snapshot } from './types';

export interface Store {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type CookedOnce = { id: string; recipeId: string; at: string; shared: boolean };
type Account = { person: Person; kitchen: Kitchen | null; cooked?: CookedOnce[] };
type Saved = { accounts: Account[]; current: string | null };

const KEY = 'preview-v1';

/**
 * Stands in for the server until one is connected. Everything stays on this device.
 * Passwords are never stored or checked, so any password opens an account made here.
 */
export function previewBackend(store: Store): Backend {
  const read = async (): Promise<Saved> => {
    const raw = await store.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Saved) : { accounts: [], current: null };
    // Fills in what kitchens saved by an earlier version don't have yet.
    for (const { person, kitchen } of saved.accounts) {
      person.photo ??= null;
      if (!kitchen) continue;
      kitchen.recipes ??= [];
      for (const r of kitchen.recipes) { r.lastMade ??= null; r.photo ??= null; }
    }
    return saved;
  };
  const write = (saved: Saved) => store.setItem(KEY, JSON.stringify(saved));
  const id = () => Math.random().toString(36).slice(2, 10);
  const find = (saved: Saved, email: string) => saved.accounts.find((a) => sameName(a.person.email, email));
  const change = async (edit: (account: Account) => void) => {
    const saved = await read();
    const account = saved.accounts.find((a) => a.person.id === saved.current);
    if (!account) throw new AppError('unknown');
    edit(account);
    await write(saved);
  };
  const kitchenOf = (account: Account) => {
    if (!account.kitchen) throw new AppError('unknown');
    return account.kitchen;
  };
  const recipeOf = (account: Account, recipeId: string) => {
    const recipe = kitchenOf(account).recipes.find((r) => r.id === recipeId);
    if (!recipe) throw new AppError('unknown');
    return recipe;
  };
  const open = async (name: string, email: string) => {
    const saved = await read();
    const account = find(saved, email) ?? { person: { id: id(), name: tidy(name), email: tidy(email), photo: null }, kitchen: null };
    if (!saved.accounts.includes(account)) saved.accounts.push(account);
    saved.current = account.person.id;
    await write(saved);
  };

  return {
    isPreview: true,
    async load(): Promise<Snapshot> {
      const saved = await read();
      const account = saved.accounts.find((a) => a.person.id === saved.current);
      return { person: account?.person ?? null, kitchen: account?.kitchen ?? null };
    },
    async signUp(name, email) {
      if (find(await read(), email)) throw new AppError('email-taken');
      await open(name, email);
      return 'done';
    },
    async logIn(email) {
      if (!find(await read(), email)) throw new AppError('wrong-login');
      await open('', email);
    },
    async continueWith(provider) {
      await open('Preview cook', `${provider}@preview.example`);
      return 'done';
    },
    async sendReset() {},
    async openResetLink() {},
    async setPassword() {},
    changeMe: (me) => change((a) => { Object.assign(a.person, { name: tidy(me.name), photo: me.photo }); }),
    async signOut() {
      await write({ ...(await read()), current: null });
    },
    async deleteAccount() {
      const saved = await read();
      await write({ accounts: saved.accounts.filter((a) => a.person.id !== saved.current), current: null });
    },
    createKitchen: (name) => change((a) => { a.kitchen ??= { id: id(), name: tidy(name), sections: [], recipes: [] }; }),
    renameKitchen: (_, name) => change((a) => { kitchenOf(a).name = tidy(name); }),
    addSections: (_, sections) => change((a) => {
      const kitchen = kitchenOf(a);
      for (const s of sections) {
        if (kitchen.sections.some((x) => sameName(x.name, s.name))) throw new AppError('section-exists');
        kitchen.sections.push({ id: id(), name: tidy(s.name), color: s.color });
      }
    }),
    removeSection: (sectionId) => change((a) => {
      const kitchen = kitchenOf(a);
      kitchen.sections = kitchen.sections.filter((s) => s.id !== sectionId);
      for (const r of kitchen.recipes) r.sectionIds = r.sectionIds.filter((s) => s !== sectionId);
    }),
    async addRecipe(_, recipe) {
      const added = id();
      await change((a) => { kitchenOf(a).recipes.unshift({ ...recipe, id: added, sectionIds: [], addedAt: new Date().toISOString(), lastMade: null }); });
      return added;
    },
    changeRecipe: (recipeId, recipe) => change((a) => {
      const now = recipeOf(a, recipeId);
      Object.assign(now, recipe, { credit: now.credit });
    }),
    setRecipeSections: (recipeId, sectionIds) => change((a) => { recipeOf(a, recipeId).sectionIds = sectionIds; }),
    removeRecipe: (recipeId) => change((a) => {
      const kitchen = kitchenOf(a);
      kitchen.recipes = kitchen.recipes.filter((r) => r.id !== recipeId);
      a.cooked = a.cooked?.filter((c) => c.recipeId !== recipeId);
    }),
    async cookedIt(recipeId) {
      const once = { id: id(), recipeId, at: new Date().toISOString(), shared: false };
      await change((a) => {
        recipeOf(a, recipeId).lastMade = once.at;
        (a.cooked ??= []).push(once);
      });
      return once.id;
    },
    shareCooked: (cookedId) => change((a) => {
      const once = a.cooked?.find((c) => c.id === cookedId);
      if (!once) throw new AppError('unknown');
      once.shared = true;
    }),
    undoCooked: (cookedId) => change((a) => {
      const once = a.cooked?.find((c) => c.id === cookedId);
      if (!once) return;
      a.cooked = a.cooked!.filter((c) => c !== once);
      recipeOf(a, once.recipeId).lastMade = a.cooked.filter((c) => c.recipeId === once.recipeId).at(-1)?.at ?? null;
    }),
  };
}
