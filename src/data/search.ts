import type { Kitchen, Recipe } from './types';

export type Hit = { recipe: Recipe; /** The ingredient that matched, when the name and sections didn't. */ through: string | null };

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Every word has to match the name, a section or an ingredient. Name matches come first, then sections, then ingredients. */
export function search({ recipes, sections }: Pick<Kitchen, 'recipes' | 'sections'>, typed: string): Hit[] {
  const words = fold(typed).split(/\s+/).filter(Boolean);
  const all = (text: string) => words.every((w) => text.includes(w));
  const found: (Hit & { rank: number })[] = [];
  for (const recipe of recipes) {
    const name = fold(recipe.name);
    const named = `${name} ${fold(sections.filter((s) => recipe.sectionIds.includes(s.id)).map((s) => s.name).join(' '))}`;
    if (all(name)) found.push({ recipe, through: null, rank: 0 });
    else if (all(named)) found.push({ recipe, through: null, rank: 1 });
    else if (all(`${named} ${fold(recipe.ingredients.map((i) => i.name).join(' '))}`)) {
      const through = recipe.ingredients.find((i) => words.some((w) => !named.includes(w) && fold(i.name).includes(w)));
      found.push({ recipe, through: through?.name ?? null, rank: 2 });
    }
  }
  return found.sort((a, b) => a.rank - b.rank).map(({ recipe, through }) => ({ recipe, through }));
}
