import { router } from 'expo-router';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Section } from '../data/types';
import { color, folder } from '../theme';
import { Icon } from './art';
import { Text } from './kit';

/** The folder tabs across the top of the kitchen: All, each section, then a plus. */
export function SectionStrip({ sections, picked, onPick, fixed }: { /** Hides the plus, for a kitchen you can only look at. */ fixed?: boolean; sections: Section[]; picked: string | null; onPick(id: string | null): void }) {
  const strip = useRef<ScrollViewInstance>(null);
  const [places, setPlaces] = useState<Record<string, number>>({});
  const place = picked === null ? 0 : places[picked];
  // Brings the open section into view when it was picked somewhere else.
  useEffect(() => { if (place !== undefined) strip.current?.scrollTo({ x: Math.max(place - 40, 0), animated: true }); }, [place]);
  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={styles.strip}>
      <Tab first label="All" fill={color.cream} selected={picked === null} onPress={() => onPick(null)} />
      {sections.map((s) => <Tab key={s.id} label={s.name} fill={folder[s.color].fill} selected={picked === s.id} onPress={() => onPick(s.id)} onPlace={(x) => setPlaces((now) => (now[s.id] === x ? now : { ...now, [s.id]: x }))} />)}
      {!fixed && <Tab label="Add a section" plus fill={color.paper} onPress={() => router.push('/new-section')} />}
    </ScrollView>
  );
}

export const RECIPE_TABS: [['ingredients', string], ['steps', string]] = [['ingredients', 'Ingredients'], ['steps', 'Steps']];

/** Two tabs side by side where a green header meets the page. */
export function TwoTabs<A extends string, B extends string>({ tabs: [[a, aLabel], [b, bLabel]], at, onPick }: { tabs: [[A, string], [B, string]]; at: A | B; onPick(tab: A | B): void }) {
  return (
    <View accessibilityRole="tablist" style={styles.two}>
      <Tab first label={aLabel} fill={at === a ? color.cream : color.pale} selected={at === a} onPress={() => onPick(a)} />
      <Tab label={bLabel} fill={at === b ? color.cream : color.orange} selected={at === b} onPress={() => onPick(b)} />
    </View>
  );
}

function Tab({ label, fill, selected, first, plus, onPress, onPlace }: { label: string; fill: string; selected?: boolean; first?: boolean; plus?: boolean; onPress(): void; onPlace?(x: number): void }) {
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });
  const tab = useRef<ComponentRef<typeof View>>(null);
  // Measured before it's first shown. onLayout alone once never came, which left the tabs without their folder shape.
  useLayoutEffect(() => {
    const { width, height } = tab.current?.getBoundingClientRect?.() ?? { width: 0, height: 0 };
    if (width > 0) setBox({ w: width, h: height });
  }, []);
  return (
    <Pressable
      ref={tab} accessibilityRole={plus ? 'button' : 'tab'} accessibilityLabel={label} accessibilityState={plus ? {} : { selected: !!selected }} onPress={onPress}
      onLayout={({ nativeEvent: { layout } }) => { setBox({ w: layout.width, h: layout.height }); onPlace?.(layout.x); }}
      style={[styles.tab, first && { marginLeft: 0, paddingLeft: 24 }, selected ? styles.selected : null]}
    >
      {w > 0 && (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill} aria-hidden>
          <Path d={`${first ? `M0 ${h}V18A18 18 0 0 1 18 0` : `M0 ${h}C17 ${h} 17 0 34 0`}H${w - 34}C${w - 17} 0 ${w - 17} ${h} ${w} ${h}Z`} fill={fill} />
        </Svg>
      )}
      {plus ? <Icon name="plus" /> : <Text weight="heavy" maxFontSizeMultiplier={1.6} style={selected && !first ? styles.underline : undefined}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { alignItems: 'flex-end', paddingRight: 16 },
  two: { flexDirection: 'row', alignItems: 'flex-end' },
  tab: { minHeight: 48, minWidth: 80, paddingHorizontal: 34, paddingVertical: 8, marginLeft: -24, alignItems: 'center', justifyContent: 'center' },
  selected: { minHeight: 54, zIndex: 2 },
  underline: { textDecorationLine: 'underline' },
});
