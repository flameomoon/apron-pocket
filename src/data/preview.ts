import { sameName, tidy } from './sections';
import { AppError, type Backend, type Kitchen, type Person, type Snapshot } from './types';

export interface Store {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type Account = { person: Person; kitchen: Kitchen | null };
type Saved = { accounts: Account[]; current: string | null };

const KEY = 'preview-v1';

/**
 * Stands in for the server until one is connected. Everything stays on this device.
 * Passwords are never stored or checked, so any password opens an account made here.
 */
export function previewBackend(store: Store): Backend {
  const read = async (): Promise<Saved> => {
    const raw = await store.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : { accounts: [], current: null };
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
  const open = async (name: string, email: string) => {
    const saved = await read();
    const account = find(saved, email) ?? { person: { id: id(), name: tidy(name), email: tidy(email) }, kitchen: null };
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
    async signOut() {
      await write({ ...(await read()), current: null });
    },
    async deleteAccount() {
      const saved = await read();
      await write({ accounts: saved.accounts.filter((a) => a.person.id !== saved.current), current: null });
    },
    createKitchen: (name) => change((a) => { a.kitchen ??= { id: id(), name: tidy(name), sections: [] }; }),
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
    }),
  };
}
