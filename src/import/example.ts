import type { Credit, RecipeDraft } from '../data/types';

/** A made-up recipe for trying the import screens before anything can read a real one. Its name says so. */
export const exampleRecipe = (credit: Credit | null): RecipeDraft => ({
  name: 'Example: lemon chickpeas', total: 25, prep: 10, serves: 2, stove: true, oven: false, pots: '1 pan', ovenF: null,
  ingredients: [
    { name: 'Chickpeas', amount: '2', measure: 'cup' }, { name: 'Lemon', amount: '1', measure: 'whole' },
    { name: 'Spinach', amount: '3', measure: 'handful' }, { name: 'Olive oil', amount: '2', measure: 'tbsp' },
    // Left blank on purpose, to show how the app points out what it couldn't read.
    { name: 'Smoked paprika', amount: '', measure: 'tsp' },
  ],
  steps: ['Warm the oil and paprika in a pan.', 'Add the chickpeas and cook until they start to crisp.', 'Stir in the spinach and squeeze over the lemon.'],
  credit, photo: null,
});
