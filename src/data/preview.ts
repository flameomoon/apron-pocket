import { sameName, tidy } from './sections';
import { choose, deal, pullTwoMore, seenBy, type Side, type Table } from './deciding';
import { INVITE_DAYS, INVITE_LETTERS } from './invites';
import { AppError, type Backend, type Kitchen, type Person, type Role, type Snapshot } from './types';

export interface Store {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type CookedOnce = { id: string; recipeId: string; at: string; shared: boolean };
type Membership = { kitchenId: string; personId: string; role: Role };
type Saved = {
  people: Person[]; kitchens: Kitchen[]; members: Membership[]; current: string | null; cooked: CookedOnce[];
  invites: { code: string; kitchenId: string; role: Role; madeBy: string; until: number }[];
  deciding?: (Table & { kitchenId: string })[];
};
/** How it was saved before kitchens could be shared. */
type Before = { accounts: { person: Person; kitchen: Kitchen | null; cooked?: CookedOnce[] }[]; current: string | null };

const KEY = 'preview-v1';

function upToDate(saved: Saved | Before): Saved {
  if (!('accounts' in saved)) return saved;
  const homes = saved.accounts.flatMap((a) => (a.kitchen ? [{ person: a.person, kitchen: a.kitchen }] : []));
  return {
    people: saved.accounts.map((a) => a.person), current: saved.current, invites: [], cooked: saved.accounts.flatMap((a) => a.cooked ?? []),
    kitchens: homes.map(({ kitchen }) => kitchen),
    members: homes.map(({ person, kitchen }) => ({ kitchenId: kitchen.id, personId: person.id, role: 'cook' })),
  };
}

/**
 * Stands in for the server until one is connected. Everything stays on this device.
 * Passwords are never stored or checked, so any password opens an account made here.
 * No email is sent either. With `asksForCode`, a new account waits for a code as the real one does, and any code will do.
 * Invites work between accounts made on the same device.
 */
export function previewBackend(store: Store, asksForCode = false): Backend {
  let waiting: { name: string; email: string } | null = null;
  const read = async (): Promise<Saved> => {
    const raw = await store.getItem(KEY);
    if (!raw) return { people: [], kitchens: [], members: [], invites: [], cooked: [], current: null };
    const saved = upToDate(JSON.parse(raw));
    // Fills in what was saved by an earlier version without these.
    for (const p of saved.people) p.photo ??= null;
    for (const k of saved.kitchens) for (const r of (k.recipes ??= [])) { r.lastMade ??= null; r.photo ??= null; }
    return saved;
  };
  const write = (saved: Saved) => store.setItem(KEY, JSON.stringify(saved));
  const id = () => Math.random().toString(36).slice(2, 10);
  const find = (saved: Saved, email: string) => saved.people.find((p) => sameName(p.email, email));
  const roleIn = (saved: Saved, kitchenId: string) => saved.members.find((m) => m.personId === saved.current && m.kitchenId === kitchenId)?.role;
  const ownKitchen = (saved: Saved) => saved.kitchens.find((k) => roleIn(saved, k.id) === 'cook') ?? null;
  const change = async <T>(edit: (saved: Saved) => T): Promise<T> => {
    const saved = await read();
    if (!saved.people.some((p) => p.id === saved.current)) throw new AppError('unknown');
    const result = edit(saved);
    await write(saved);
    return result;
  };
  const kitchenOf = (saved: Saved) => {
    const kitchen = ownKitchen(saved);
    if (!kitchen) throw new AppError('unknown');
    return kitchen;
  };
  const recipeOf = (saved: Saved, recipeId: string) => {
    const recipe = kitchenOf(saved).recipes.find((r) => r.id === recipeId);
    if (!recipe) throw new AppError('unknown');
    return recipe;
  };
  const inviteOf = (saved: Saved, code: string) => {
    const invite = saved.invites.find((i) => i.code === code && i.until > Date.now());
    if (!invite) throw new AppError('invite-over');
    return invite;
  };
  const sideOf = (saved: Saved, t: Table): Side | null => (t.startedBy === saved.current ? 'first' : !t.joinedBy || t.joinedBy === saved.current ? 'second' : null);
  const answer = (decisionId: string, how: (table: Table, side: Side) => Table) => change((a) => {
    const at = a.deciding?.findIndex((d) => d.id === decisionId) ?? -1;
    const table = a.deciding?.[at];
    const side = table && roleIn(a, table.kitchenId) === 'cook' ? sideOf(a, table) : null;
    if (!table || !side) throw new AppError('unknown');
    a.deciding![at] = { ...table, ...how(table, side), joinedBy: side === 'second' ? a.current : table.joinedBy };
  });
  const open = async (name: string, email: string) => {
    const saved = await read();
    const person = find(saved, email) ?? { id: id(), name: tidy(name), email: tidy(email), photo: null };
    if (!saved.people.includes(person)) saved.people.push(person);
    saved.current = person.id;
    await write(saved);
  };

  return {
    isPreview: true,
    async load(): Promise<Snapshot> {
      const saved = await read();
      return {
        person: saved.people.find((p) => p.id === saved.current) ?? null,
        kitchen: ownKitchen(saved),
        visiting: saved.kitchens.filter((k) => roleIn(saved, k.id) === 'guest'),
      };
    },
    async signUp(name, email) {
      if (find(await read(), email)) throw new AppError('email-taken');
      if (asksForCode) { waiting = { name, email }; return 'confirm-email'; }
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
    async sendCode() {},
    async enterCode(email, _code, why) {
      if (why === 'confirm' && waiting) await open(waiting.name, waiting.email);
      else if (find(await read(), email)) await open('', email);
      waiting = null;
    },
    async setPassword() {},
    changeMe: (me) => change((a) => { Object.assign(a.people.find((p) => p.id === a.current)!, { name: tidy(me.name), photo: me.photo }); }),
    async signOut() {
      await write({ ...(await read()), current: null });
    },
    async deleteAccount() {
      const saved = await read();
      const members = saved.members.filter((m) => m.personId !== saved.current);
      // A shared kitchen stays with the other cook. A kitchen with no cook left goes too.
      const kitchens = saved.kitchens.filter((k) => members.some((m) => m.kitchenId === k.id && m.role === 'cook'));
      const stays = (x: { kitchenId: string }) => kitchens.some((k) => k.id === x.kitchenId);
      const recipes = new Set(kitchens.flatMap((k) => k.recipes.map((r) => r.id)));
      await write({
        cooked: saved.cooked.filter((c) => recipes.has(c.recipeId)),
        people: saved.people.filter((p) => p.id !== saved.current), current: null, kitchens,
        members: members.filter(stays), invites: saved.invites.filter((i) => i.madeBy !== saved.current && stays(i)),
      });
      return 'done';
    },
    createKitchen: (name) => change((a) => {
      if (ownKitchen(a)) return;
      const kitchen = { id: id(), name: tidy(name), sections: [], recipes: [] };
      a.kitchens.push(kitchen);
      a.members.push({ kitchenId: kitchen.id, personId: a.current!, role: 'cook' });
    }),
    renameKitchen: (_, name) => change((a) => { kitchenOf(a).name = tidy(name); }),
    addSections: (_, sections) => change((a) => {
      const kitchen = kitchenOf(a);
      for (const s of sections) {
        if (kitchen.sections.some((x) => sameName(x.name, s.name))) throw new AppError('section-exists');
        kitchen.sections.push({ id: id(), name: tidy(s.name), color: s.color });
      }
    }),
    changeSection: (sectionId, { name, color }) => change((a) => {
      const { sections } = kitchenOf(a);
      const section = sections.find((s) => s.id === sectionId);
      if (!section) throw new AppError('unknown');
      if (sections.some((s) => s !== section && sameName(s.name, name))) throw new AppError('section-exists');
      Object.assign(section, { name: tidy(name), color });
    }),
    orderSections: (_, sectionIds) => change((a) => {
      const place = (id: string) => (sectionIds.includes(id) ? sectionIds.indexOf(id) : sectionIds.length);
      kitchenOf(a).sections.sort((x, y) => place(x.id) - place(y.id));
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
      a.cooked = a.cooked.filter((c) => c.recipeId !== recipeId);
    }),
    async cookedIt(recipeId) {
      const once = { id: id(), recipeId, at: new Date().toISOString(), shared: false };
      await change((a) => {
        recipeOf(a, recipeId).lastMade = once.at;
        a.cooked.push(once);
      });
      return once.id;
    },
    shareCooked: (cookedId) => change((a) => {
      const once = a.cooked.find((c) => c.id === cookedId);
      if (!once) throw new AppError('unknown');
      once.shared = true;
    }),
    undoCooked: (cookedId) => change((a) => {
      const once = a.cooked.find((c) => c.id === cookedId);
      if (!once) return;
      a.cooked = a.cooked.filter((c) => c !== once);
      recipeOf(a, once.recipeId).lastMade = a.cooked.filter((c) => c.recipeId === once.recipeId).at(-1)?.at ?? null;
    }),
    async people(kitchenId) {
      const saved = await read();
      if (roleIn(saved, kitchenId) !== 'cook') throw new AppError('unknown');
      return saved.members.filter((m) => m.kitchenId === kitchenId).map((m) => ({ id: m.personId, name: saved.people.find((p) => p.id === m.personId)?.name ?? '', role: m.role }));
    },
    makeInvite: (kitchenId, role) => change((a) => {
      if (roleIn(a, kitchenId) !== 'cook') throw new AppError('unknown');
      const code = Array.from({ length: 10 }, () => INVITE_LETTERS[Math.floor(Math.random() * INVITE_LETTERS.length)]).join('');
      a.invites.push({ code, kitchenId, role, madeBy: a.current!, until: Date.now() + INVITE_DAYS * 86_400_000 });
      return code;
    }),
    async lookAtInvite(code) {
      const saved = await read();
      const invite = inviteOf(saved, code);
      return { kitchen: saved.kitchens.find((k) => k.id === invite.kitchenId)!.name, from: saved.people.find((p) => p.id === invite.madeBy)?.name ?? '', role: invite.role };
    },
    acceptInvite: (code) => change((a) => {
      const { kitchenId, role } = inviteOf(a, code);
      const now = roleIn(a, kitchenId);
      if (now === 'cook' || now === role) throw new AppError('already-in');
      if (role === 'cook' && ownKitchen(a)) throw new AppError('has-kitchen');
      a.members = [...a.members.filter((m) => m.kitchenId !== kitchenId || m.personId !== a.current), { kitchenId, personId: a.current!, role }];
      a.invites = a.invites.filter((i) => i.code !== code);
      return kitchenId;
    }),
    removeGuest: (kitchenId, personId) => change((a) => {
      if (personId !== a.current && roleIn(a, kitchenId) !== 'cook') throw new AppError('unknown');
      a.members = a.members.filter((m) => m.kitchenId !== kitchenId || m.personId !== personId || m.role !== 'guest');
    }),
    removeCook: (kitchenId, personId) => change((a) => {
      if (personId === a.current || roleIn(a, kitchenId) !== 'cook') throw new AppError('unknown');
      a.members = a.members.filter((m) => m.kitchenId !== kitchenId || m.personId !== personId || m.role !== 'cook');
      a.invites = a.invites.filter((i) => i.kitchenId !== kitchenId || i.madeBy !== personId);
      a.deciding = a.deciding?.filter((d) => d.kitchenId !== kitchenId || (d.startedBy !== personId && d.joinedBy !== personId));
    }),
    startDeciding: (kitchenId, recipeIds) => change((a) => {
      if (roleIn(a, kitchenId) !== 'cook') throw new AppError('unknown');
      const recipes = kitchenOf(a).recipes.filter((r) => recipeIds.includes(r.id));
      a.deciding = [...(a.deciding ?? []).filter((d) => d.kitchenId !== kitchenId), { ...deal(id(), a.current!, recipes), kitchenId }];
    }),
    async decision(kitchenId) {
      const saved = await read();
      const table = saved.deciding?.find((d) => d.kitchenId === kitchenId);
      if (!table || roleIn(saved, kitchenId) !== 'cook') return null;
      const side = sideOf(saved, table);
      return side && seenBy(table, side);
    },
    chooseDinner: (decisionId, recipeId) => answer(decisionId, (table, side) => choose(table, side, recipeId)),
    pullTwoMore: (decisionId) => answer(decisionId, pullTwoMore),
    stopDeciding: (decisionId) => change((a) => { a.deciding = a.deciding?.filter((d) => d.id !== decisionId); }),
  };
}
