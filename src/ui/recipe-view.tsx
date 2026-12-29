import type { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { amountText, countOf, heatOf } from '../data/recipes';
import type { Credit, RecipeDraft } from '../data/types';
import { color } from '../theme';
import { Icon, measureIcon, type IconName } from './art';
import { Text, Title } from './kit';

export const creditText = ({ from, name }: Credit) => `Originally from ${name}${from === 'tiktok' ? ' on TikTok' : ''}`;

export function CreditLine({ credit, tint = color.forest, note }: { credit: Credit; tint?: string; note?: string }) {
  return (
    <Pressable accessibilityRole="link" accessibilityHint="Opens where it came from" onPress={() => Linking.openURL(credit.url).catch(() => {})} style={styles.credit}>
      <Text size={19} weight="bold" tint={tint}><Text size={19} weight="bold" tint={tint} style={styles.underline}>{creditText(credit)}</Text>{note ? `. ${note}` : ''}</Text>
    </Pressable>
  );
}

/** Time, ingredients and heat. VoiceOver reads them as one sentence. */
export function AtAGlance({ recipe: r }: { recipe: RecipeDraft }) {
  const heat = heatOf(r);
  const detail = [r.stove && r.pots, r.oven && r.ovenF && `${r.ovenF}°F`].filter(Boolean).join(', ');
  const said = [
    r.total ? countOf(r.total, 'minute') : 'no time given', r.prep && `${countOf(r.prep, 'minute')} of prep`, r.ingredients.length ? countOf(r.ingredients.length, 'ingredient') : 'no ingredients listed',
    heat === 'Both' ? 'stove and oven' : heat === 'None' ? 'no stove or oven' : heat.toLowerCase(), detail,
  ].filter(Boolean).join(', ');
  return (
    <View accessible accessibilityLabel={said} style={styles.blocks}>
      <Block icon="clock" fill={color.peach} note={r.prep ? `${r.prep} min prep` : r.total ? '' : 'No time yet'}>
        {r.total ? <><Title size={r.total > 999 ? 21 : 28} accessibilityRole="text">{r.total}</Title><Text size={16} weight="heavy">min</Text></> : null}
      </Block>
      <Block icon="list" fill="#B4C8C9" note={r.ingredients.length === 0 ? 'None yet' : r.ingredients.length === 1 ? 'ingredient' : 'ingredients'}>
        {r.ingredients.length ? <Title size={28} accessibilityRole="text">{r.ingredients.length}</Title> : null}
      </Block>
      <Block icon={heat === 'Oven' ? 'oven' : 'stove'} fill={color.pale} note={detail || (heat === 'Both' ? 'Stove, oven' : heat === 'None' ? 'No heat' : '')}><Title size={22} accessibilityRole="text">{heat}</Title></Block>
    </View>
  );
}

function Block({ icon, fill, note, children }: { icon: IconName; fill: string; note: string; children: ReactNode }) {
  return (
    <View style={[styles.block, { backgroundColor: fill }]}>
      <Icon name={icon} size={28} />
      <View style={styles.big}>{children}</View>
      <Text size={16} weight="bold">{note}</Text>
    </View>
  );
}

export function Ingredients({ recipe }: { recipe: RecipeDraft }) {
  return (
    <View>
      <View style={styles.need}>
        <Text size={18} weight="heavy" accessibilityRole="header" style={{ flexShrink: 1 }}>Everything you need</Text>
        {recipe.serves && <Text size={18} weight="heavy">Serves {recipe.serves}</Text>}
      </View>
      {recipe.ingredients.length === 0 && <Text size={18}>No ingredients yet.</Text>}
      {recipe.ingredients.map((x, n) => (
        <View key={n} accessible accessibilityLabel={[x.name, amountText(x)].filter(Boolean).join(', ')} style={styles.line}>
          <Icon name={measureIcon[x.measure]} tint={color.deepSage} />
          <Text weight="bold" style={{ flex: 1 }}>{x.name}</Text>
          <Text weight="bold" tint={color.deepSage}>{amountText(x)}</Text>
        </View>
      ))}
    </View>
  );
}

export function Steps({ steps }: { steps: string[] }) {
  if (steps.length === 0) return <Text size={18}>No steps yet.</Text>;
  return (
    <View>
      {steps.map((step, n) => (
        <View key={n} accessible accessibilityLabel={`Step ${n + 1}. ${step}`} style={[styles.line, styles.step]}>
          <Title accessibilityRole="text" style={{ minWidth: 30 }}>{n + 1}</Title>
          <Text size={18} style={{ flex: 1 }}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
  blocks: { flexDirection: 'row', gap: 10 },
  block: { flex: 1, minHeight: 116, paddingVertical: 11, paddingLeft: 12, paddingRight: 6, borderRadius: 20 },
  big: { flexGrow: 1, minHeight: 40, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 4 },
  need: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  line: { minHeight: 44, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: color.line },
  step: { alignItems: 'flex-start', gap: 14, paddingVertical: 12 },
});
