import { SECTION_COLORS, type Section, type SectionColor } from './types';

export const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

export const sameName = (a: string, b: string) => tidy(a).toLowerCase() === tidy(b).toLowerCase();

/** The next folder color, so neighbors differ until all five are used. */
export function nextColor(existing: Pick<Section, 'color'>[]): SectionColor {
  return SECTION_COLORS[existing.length % SECTION_COLORS.length]!;
}

export function withColors(names: string[], existing: Pick<Section, 'color'>[]) {
  return names.map((name, i) => ({ name: tidy(name), color: SECTION_COLORS[(existing.length + i) % SECTION_COLORS.length]! }));
}
