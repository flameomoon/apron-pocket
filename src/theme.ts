import type { SectionColor } from './data/types';

export const color = {
  sage: '#638262', cream: '#F6E9D7', paper: '#FFFAF1', deepSage: '#49674B', forest: '#204736',
  orange: '#F2A968', peach: '#F8D6B4', pale: '#DDE4D0', tan: '#E9D8BC', line: '#E3D3BC',
  /** Only for words about deleting. */ red: '#A6382A',
} as const;

export const folder: Record<SectionColor, { label: string; fill: string }> = {
  orange: { label: 'Orange', fill: '#F2A968' },
  blue: { label: 'Blue', fill: '#B4C8C9' },
  peach: { label: 'Peach', fill: '#F8D6B4' },
  green: { label: 'Pale green', fill: '#DDE4D0' },
  deepBlue: { label: 'Deep blue', fill: '#9DBABC' },
};

export const font = {
  display: 'DelaGothicOne_400Regular',
  medium: 'Figtree_500Medium', semibold: 'Figtree_600SemiBold', bold: 'Figtree_700Bold', heavy: 'Figtree_800ExtraBold',
} as const;
