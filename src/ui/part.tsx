import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { color } from '../theme';
import { Icon, type IconName } from './art';
import { Text, Title } from './text';

/** Each part of a recipe keeps the same name, icon and color everywhere. */
const PARTS = {
  ingredients: { name: 'Ingredients', icon: 'list', fill: color.pale },
  steps: { name: 'Steps', icon: 'pot', fill: color.orange },
  heat: { name: 'Stove or oven', icon: 'stove', fill: color.peach },
  sections: { name: 'Sections', icon: 'folder', fill: '#B4C8C9' },
} as const satisfies Record<string, { name: string; icon: IconName; fill: string }>;

/** A part of a recipe under its own folder tab. Forms leave out the card, so their boxes keep the full width. */
export function Part({ is, aside, open, children }: { is: keyof typeof PARTS; aside?: string; open?: boolean; children: ReactNode }) {
  const { name, icon, fill } = PARTS[is];
  return (
    <View style={styles.part}>
      <View style={styles.top}>
        <View style={[styles.tab, { backgroundColor: fill }]}>
          <Icon name={icon} size={22} />
          <Title size={18} style={{ flexShrink: 1 }}>{name}</Title>
        </View>
        {aside && <Text size={16} weight="heavy" style={styles.aside}>{aside}</Text>}
      </View>
      <View style={[styles.edge, { backgroundColor: fill }]} />
      <View style={open ? styles.open : styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { marginTop: 6 },
  top: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 },
  tab: { flexShrink: 1, minHeight: 44, paddingHorizontal: 16, paddingVertical: 8, borderTopLeftRadius: 16, borderTopRightRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 9 },
  aside: { paddingBottom: 8, paddingRight: 4 },
  edge: { height: 5, borderTopRightRadius: 5 },
  card: { paddingHorizontal: 16, paddingVertical: 6, backgroundColor: color.paper, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  open: { paddingTop: 14, gap: 14 },
});
