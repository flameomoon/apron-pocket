import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RecipeForm } from './recipes';

/** The recipe someone is part way through writing, kept on their phone until they save it. */
const key = (kitchenId: string) => `writing-v1:${kitchenId}`;

export async function unfinished(kitchenId: string): Promise<RecipeForm | null> {
  try {
    const raw = await AsyncStorage.getItem(key(kitchenId));
    return raw ? ({ photo: null, ...JSON.parse(raw) } as RecipeForm) : null;
  } catch { return null; }
}
export const keepWriting = (kitchenId: string, form: RecipeForm) => AsyncStorage.setItem(key(kitchenId), JSON.stringify(form)).catch(() => {});
export const forgetWriting = (kitchenId: string) => AsyncStorage.removeItem(key(kitchenId)).catch(() => {});
