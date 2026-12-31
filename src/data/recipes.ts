import { tidy } from './sections';
import type { Ingredient, Measure, Recipe, RecipeDraft } from './types';

export const DISH_NAME_MAX = 80;
export const INGREDIENT_MAX = 80;
export const AMOUNT_MAX = 12;
export const STEP_MAX = 1000;
export const POTS_MAX = 60;

export const measures: Record<Measure, { one: string; many: string; said: string }> = {
  cup: { one: 'cup', many: 'cups', said: 'Cup' },
  g: { one: 'g', many: 'g', said: 'Gram' },
  tbsp: { one: 'tbsp', many: 'tbsp', said: 'Tablespoon' },
  tsp: { one: 'tsp', many: 'tsp', said: 'Teaspoon' },
  whole: { one: '', many: '', said: 'Whole' },
  handful: { one: 'handful', many: 'handfuls', said: 'Handful' },
  lb: { one: 'lb', many: 'lb', said: 'Pound' },
  oz: { one: 'oz', many: 'oz', said: 'Ounce' },
  ml: { one: 'ml', many: 'ml', said: 'Milliliter' },
  taste: { one: 'to taste', many: 'to taste', said: 'To taste' },
};

const FRACTIONS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

/** True for amounts over one, such as 2, 1½, 1 1/2 or 2-3. It only picks "cup" or "cups". */
export function isMany(amount: string): boolean {
  const spaced = tidy(amount).replace(/[¼½¾⅓⅔⅛]/g, (f) => ` ${FRACTIONS[f]}`);
  if (/\d\s*[-–]\s*\d/.test(spaced)) return true;
  const total = spaced.split(' ').filter(Boolean).reduce((sum, part) => {
    const [top, bottom] = part.split('/').map(Number);
    return sum + (bottom ? top! / bottom : top!);
  }, 0);
  return total > 1;
}

/** What shows beside an ingredient. A missing amount stays blank, so it never looks like zero. */
export function amountText({ amount, measure }: Ingredient): string {
  if (measure === 'taste') return tidy(`${amount} to taste`);
  if (!amount) return '';
  const unit = measures[measure];
  return tidy(`${amount} ${isMany(amount) ? unit.many : unit.one}`);
}

export type Order = 'name' | 'new' | 'quick';
/** Recipes with no time given go last when the quickest come first. Ties go by name. */
export const inOrder = (recipes: Recipe[], order: Order) => [...recipes].sort((a, b) => (
  order === 'new' ? b.addedAt.localeCompare(a.addedAt) : order === 'quick' ? (a.total ?? Infinity) - (b.total ?? Infinity) || 0 : 0
) || a.name.localeCompare(b.name));

/** The form holds plain text, so half-typed numbers and empty rows are fine until it is saved. */
export type RecipeForm = {
  name: string; total: string; prep: string; serves: string;
  stove: boolean; oven: boolean; pots: string; ovenF: string;
  ingredients: FormIngredient[]; steps: string[]; photo: string | null;
};
/** The measure is null until one is picked. */
export type FormIngredient = Omit<Ingredient, 'measure'> & { measure: Measure | null };
export const emptyIngredient = (): FormIngredient => ({ name: '', amount: '', measure: null });
export const emptyForm = (): RecipeForm => ({
  name: '', total: '', prep: '', serves: '', stove: false, oven: false, pots: '', ovenF: '',
  ingredients: [emptyIngredient(), emptyIngredient(), emptyIngredient()], steps: ['', ''], photo: null,
});

const shown = (n: number | null) => (n === null ? '' : String(n));
const counted = (text: string) => Number(text) || null;

export function toForm(r: RecipeDraft): RecipeForm {
  return {
    name: r.name, total: shown(r.total), prep: shown(r.prep), serves: shown(r.serves),
    stove: r.stove, oven: r.oven, pots: r.pots, ovenF: shown(r.ovenF),
    ingredients: r.ingredients.length ? r.ingredients.map((i) => ({ ...i })) : [emptyIngredient()],
    steps: r.steps.length ? [...r.steps] : [''],
    photo: r.photo,
  };
}

export function fromForm(f: RecipeForm, credit: RecipeDraft['credit']): RecipeDraft {
  return {
    name: tidy(f.name), total: counted(f.total), prep: counted(f.prep), serves: counted(f.serves),
    stove: f.stove, oven: f.oven,
    // Details for a switched-off stove or oven are dropped, because the form no longer shows them.
    pots: f.stove ? tidy(f.pots) : '', ovenF: f.oven ? counted(f.ovenF) : null,
    // With no measure picked, the amount stands by itself, like "2" eggs.
    ingredients: f.ingredients.map((i) => ({ name: tidy(i.name), amount: tidy(i.amount), measure: i.measure ?? 'whole' as const })).filter((i) => i.name),
    steps: f.steps.map((s) => s.trim()).filter(Boolean),
    credit, photo: f.photo,
  };
}

/** An amount typed beside an empty name would vanish on save, so the form stops and points it out. */
export const hasLooseAmount = (f: RecipeForm) => f.ingredients.some((i) => tidy(i.amount) && !tidy(i.name));

export const isEmptyForm = (f: RecipeForm) => JSON.stringify(fromForm(f, null)) === JSON.stringify(fromForm(emptyForm(), null)) && !hasLooseAmount(f);

export const countOf = (n: number, word = 'recipe') => `${n} ${word}${n === 1 ? '' : 's'}`;

export function dayText(date: string, now: Date): string {
  const day = new Date(date);
  if (day.toDateString() === now.toDateString()) return 'today';
  const sameYear = day.getFullYear() === now.getFullYear();
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' });
}
/** The line under a recipe's title. */
export const madeText = (r: Pick<Recipe, 'addedAt' | 'lastMade'>, now = new Date()) =>
  (r.lastMade ? `Last made ${dayText(r.lastMade, now)}` : `Added ${dayText(r.addedAt, now)}`);

export const heatOf = (r: Pick<Recipe, 'stove' | 'oven'>) => (r.stove && r.oven ? 'Both' : r.stove ? 'Stove' : r.oven ? 'Oven' : 'None');
