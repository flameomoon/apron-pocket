import { countOf, dayText } from './recipes';
import type { Decision, Kitchen, Recipe } from './types';

export const QUICK_MINUTES = 30;
const WEEK = 7 * 86_400_000;

/** What can come out of the pocket. */
export type PocketOf = { quick?: boolean; /** Any of these sections. None picked means every recipe. */ sectionIds?: string[] };
export const inPocket = (kitchen: Kitchen, { quick, sectionIds = [] }: PocketOf) => kitchen.recipes.filter(
  (r) => (!quick || (r.total !== null && r.total < QUICK_MINUTES)) && (!sectionIds.length || r.sectionIds.some((id) => sectionIds.includes(id))),
);

/** Everything about a decision, before each side is hidden from the other. The database keeps the same thing. */
export type Table = {
  id: string; startedBy: string; joinedBy: string | null; either: boolean;
  cards: [string, string]; spare: string[]; swapped: boolean; first: number | null; second: number | null; kept: number | null;
};
export type Side = 'first' | 'second';

export function deal(id: string, startedBy: string, recipes: Pick<Recipe, 'id' | 'lastMade'>[], now = Date.now()): Table {
  // Recipes made in the last week come out only when there aren't enough others.
  const recent = (r: Pick<Recipe, 'lastMade'>) => Number(!!r.lastMade && Date.parse(r.lastMade) > now - WEEK);
  const mixed = recipes.map((r) => ({ id: r.id, recent: recent(r), luck: Math.random() })).sort((a, b) => a.recent - b.recent || a.luck - b.luck).map((r) => r.id);
  const [a, b, c, d] = mixed;
  if (!a || !b) throw new Error('Two recipes are needed');
  return { id, startedBy, joinedBy: null, either: false, cards: [a, b], spare: c && d ? [c, d] : [], swapped: false, first: null, second: null, kept: null };
}

/** `recipeId` is null when the second person is happy with either. A second tap, or one that comes late, changes nothing. */
export function choose(table: Table, side: Side, recipeId: string | null, luck = Math.random): Table {
  const card = recipeId === null ? null : table.cards.indexOf(recipeId);
  if (table.kept !== null || card === -1) return table;
  const now = { ...table, either: table.either || card === null };
  if (card !== null) now[side] ??= card;
  if (now.either) now.second = now.first;
  if (now.first !== null && now.second !== null) now.kept = now.first === now.second ? now.first : Math.floor(luck() * 2);
  return now;
}

/** "Neither": both cards change and any choice is cleared. Once, and only before you've chosen yourself. */
export const pullTwoMore = (t: Table, side: Side): Table => (t.kept !== null || t.spare.length < 2 || t[side] !== null
  ? t : { ...t, cards: t.spare as [string, string], spare: [], swapped: true, first: null, second: null });

/** What one side may see. The other choice stays out until both are in. */
export const seenBy = (t: Table, side: Side): Decision => ({
  id: t.id, startedBy: t.startedBy, joinedBy: t.joinedBy, cards: t.cards, mine: t[side], kept: t.kept,
  theirs: t.kept === null ? null : t[side === 'first' ? 'second' : 'first'], either: t.either && side === 'second', more: t.spare.length === 2, swapped: t.swapped,
});

/** The lines on a recipe's card. A detail nobody gave is left out. */
export const cardFacts = (r: Pick<Recipe, 'total' | 'ingredients' | 'lastMade'>, now = new Date()) => ({
  time: r.total ? `${r.total} min` : null,
  ingredients: r.ingredients.length ? countOf(r.ingredients.length, 'ingredient') : null,
  made: r.lastMade ? `Made ${dayText(r.lastMade, now)}` : 'Not made yet',
});
