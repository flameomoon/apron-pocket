import { router } from 'expo-router';
import { LATER } from '../config';

/** Starts a new recipe, filed in the section that's open. Until there's another way to add one, it goes straight to writing. */
export const addDish = (into?: string) => router.push({ pathname: LATER ? '/add' : '/write', params: { into } });
