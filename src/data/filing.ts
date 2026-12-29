import type { Backend, Kitchen, RecipeDraft } from './types';

/** The section a new recipe was started from, if it's still there. */
export const sectionFor = (kitchen: Kitchen, into?: string) => kitchen.sections.find((s) => s.id === into);

/** True when two lists hold the same sections, in any order. */
export const sameSections = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));
/** Leaves out sections someone removed in the meantime. */
export const stillThere = (kitchen: Kitchen, ids: string[]) => ids.filter((id) => kitchen.sections.some((s) => s.id === id));

/** Saves a new recipe and files it in the section it was started from. Returns its id. */
export async function saveNew(backend: Backend, kitchen: Kitchen, recipe: RecipeDraft, into?: string): Promise<string> {
  const id = await backend.addRecipe(kitchen.id, recipe);
  const section = sectionFor(kitchen, into);
  // The recipe is already saved, so an error here would lead to saving it twice.
  // The next screen has the section picked and files it when it's closed.
  if (section) await backend.setRecipeSections(id, [section.id]).catch(() => {});
  return id;
}
