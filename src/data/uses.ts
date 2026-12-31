import type { Ingredient } from './types';

/** A piece of a step. `uses` is the place in the recipe's list of the ingredient it names. */
export type Piece = { text: string; uses: number | null };

type Word = { stem: string; from: number; to: number };

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** "Tomatoes" and "tomato" are the same word here. */
const stem = (word: string) => fold(word).replace(/ies$/, 'y').replace(/(o|s|x|ch|sh)es$/, '$1').replace(/([^s])s$/, '$1');
const wordsOf = (text: string): Word[] => [...text.matchAll(/[a-zA-Z0-9\u00C0-\u024F\u0300-\u036f]+/g)].map((m) => ({ stem: stem(m[0]), from: m.index, to: m.index + m[0].length }));

/** Words that don't say which ingredient is meant when they stand alone, or that are also things to do. */
const WEAK = new Set(`a an and or of the for with to in all purpose plus extra virgin fresh dry dried ground whole half large small medium big thin thick boneless skinless
  unsalted salted kosher sea fine coarse hot cold warm water light heavy dark black white red green yellow brown purple sweet sour bitter plain free fat low
  chopped sliced diced minced grated shredded crushed peeled drained rinsed cooked raw frozen canned toasted roasted smoked rolled melted softened packed
  roast bake baking cook cooking cream vegetable leaf piece strip stick slice can jar pack bag bunch pinch head clove stalk sprig bell powder sauce juice paste top bottom room temperature optional`.split(/\s+/).map(stem));

/** Finds a recipe's own ingredients in one of its steps. It only looks for their names, so "add everything" matches nothing. */
export function piecesOf(step: string, ingredients: Pick<Ingredient, 'name'>[]): Piece[] {
  // "Chickpeas, drained" and "Butter (cold)" go by what comes first.
  const names = ingredients.map((i) => wordsOf(i.name.split(/[,(]/)[0]!).map((w) => w.stem));
  // Every way each one might be written. A part of a name counts only when it can't mean another ingredient.
  const ways = new Map<string, { at: number; whole: boolean } | null>();
  names.forEach((name, at) => {
    const mine = new Set<string>();
    for (let from = 0; from < name.length; from++) for (let to = from + 1; to <= name.length; to++) {
      const part = name.slice(from, to);
      const whole = part.length === name.length;
      const key = part.join(' ');
      if (mine.has(key) || (!whole && part.every((w) => WEAK.has(w)))) continue;
      mine.add(key);
      const other = ways.get(key);
      if (whole && !other?.whole) ways.set(key, { at, whole });
      else if (!whole && other === undefined) ways.set(key, { at, whole });
      else if (!whole && !other?.whole) ways.set(key, null);
    }
  });
  const longest = Math.max(0, ...names.map((n) => n.length));
  const words = wordsOf(step);
  const pieces: Piece[] = [];
  let done = 0;
  for (let n = 0; n < words.length; n++) {
    for (let size = Math.min(longest, words.length - n); size > 0; size--) {
      const found = ways.get(words.slice(n, n + size).map((w) => w.stem).join(' '));
      if (!found) continue;
      const { from } = words[n]!, { to } = words[n + size - 1]!;
      if (from > done) pieces.push({ text: step.slice(done, from), uses: null });
      pieces.push({ text: step.slice(from, to), uses: found.at });
      done = to;
      n += size - 1;
      break;
    }
  }
  if (done < step.length) pieces.push({ text: step.slice(done), uses: null });
  return pieces;
}

/** The ingredients a step names, each once, in the order it names them. */
export const usedIn = (pieces: Piece[]) => [...new Set(pieces.flatMap((p) => p.uses ?? []))];
