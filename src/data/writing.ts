import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RecipeForm } from './recipes';

/** The recipe someone is part way through writing, kept on their phone until they save it. */
const key = (kitchenId: string) => `writing-v1:${kitchenId}`;

// Every letter typed is kept, and the phone may finish two writes in either order. One at a time means the newest always wins.
let last: Promise<unknown> = Promise.resolve();
const inTurn = <T>(work: () => Promise<T>): Promise<T | void> => {
  const mine = last.then(work).catch(() => {});
  last = mine;
  return mine;
};

export async function unfinished(kitchenId: string): Promise<RecipeForm | null> {
  await last;
  try {
    const raw = await AsyncStorage.getItem(key(kitchenId));
    return raw ? ({ photo: null, ...JSON.parse(raw) } as RecipeForm) : null;
  } catch { return null; }
}
export const keepWriting = (kitchenId: string, form: RecipeForm) => inTurn(() => AsyncStorage.setItem(key(kitchenId), JSON.stringify(form)));
export const forgetWriting = (kitchenId: string) => inTurn(() => AsyncStorage.removeItem(key(kitchenId)));
