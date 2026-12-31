import { expect, it } from 'vitest';
import { piecesOf, usedIn } from '../src/data/uses';

const marked = (step: string, ...names: string[]) => piecesOf(step, names.map((name) => ({ name }))).map((p) => (p.uses === null ? p.text : `[${p.text}]`)).join('');

it('marks ingredients however they are written', () => {
  expect(marked('Warm the oil and sliced garlic. Add the chickpeas.', 'Chickpeas, drained', 'Garlic cloves', 'Olive oil')).toBe('Warm the [oil] and sliced [garlic]. Add the [chickpeas].');
  expect(marked('Dice 2 tomatoes and a JALAPEÑO.', 'Tomato', 'jalapeno')).toBe('Dice 2 [tomatoes] and a [JALAPEÑO].');
  expect(marked('Sear the chicken thighs, then rest the chicken.', 'Boneless chicken thighs')).toBe('Sear the [chicken thighs], then rest the [chicken].');
});
it('leaves out words that could mean two ingredients, or none', () => {
  expect(marked('Add the oil.', 'Olive oil', 'Sesame oil')).toBe('Add the oil.');
  expect(marked('Add the pepper, then more black pepper.', 'Bell pepper', 'Black pepper')).toBe('Add the pepper, then more [black pepper].');
  expect(marked('Cream the butter on a baking sheet until red.', 'Cream cheese', 'Butter', 'Baking powder', 'Red onion')).toBe('Cream the [butter] on a baking sheet until red.');
  expect(marked('Slice the eggplant and grease a pan.', 'Egg', 'Peas')).toBe('Slice the eggplant and grease a pan.');
});
it('prefers the longest and the exact name', () => {
  expect(marked('Stir sugar into the brown sugar, then coconut milk.', 'Brown sugar', 'Sugar', 'Milk', 'Coconut milk')).toBe('Stir [sugar] into the [brown sugar], then [coconut milk].');
});
it('copes with nothing to find, and keeps every letter of the step', () => {
  expect(piecesOf('Simmer.', [])).toEqual([{ text: 'Simmer.', uses: null }]);
  expect(piecesOf('', [{ name: 'Egg' }])).toEqual([]);
  expect(marked('  Eggs & egg!', '', 'Eggs')).toBe('  [Eggs] & [egg]!');
  expect(usedIn(piecesOf('Salt, egg, salt.', [{ name: 'Egg' }, { name: 'Salt' }]))).toEqual([1, 0]);
});
