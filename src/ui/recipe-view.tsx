import { useMemo, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { amountText, countOf, heatOf } from '../data/recipes';
import type { Credit, Ingredient, RecipeDraft } from '../data/types';
import { piecesOf, usedIn } from '../data/uses';
import { color } from '../theme';
import { Icon, measureIcon, type IconName } from './art';
import { Text, Title } from './kit';
import { Part } from './part';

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
    <Part is="ingredients" aside={recipe.serves ? `Serves ${recipe.serves}` : undefined}>
      {recipe.ingredients.length === 0 && <Text size={18} style={styles.none}>No ingredients yet.</Text>}
      {recipe.ingredients.map((x, n) => (
        <View key={n} accessible accessibilityLabel={[x.name, amountText(x)].filter(Boolean).join(', ')} style={[styles.line, n > 0 && styles.rule]}>
          <Icon name={measureIcon[x.measure]} tint={color.deepSage} />
          <Text weight="bold" style={{ flex: 1 }}>{x.name}</Text>
          <Text weight="bold" tint={color.deepSage}>{amountText(x)}</Text>
        </View>
      ))}
    </Part>
  );
}

export function Steps({ steps, ingredients }: { steps: string[]; ingredients: Ingredient[] }) {
  const read = useMemo(() => steps.map((step) => { const pieces = piecesOf(step, ingredients); return { pieces, uses: usedIn(pieces).map((n) => ingredients[n]!) }; }), [steps, ingredients]);
  const withAmount = (x: Ingredient) => [x.name, amountText(x)].filter(Boolean).join(', ');
  return (
    <Part is="steps" aside={steps.length ? countOf(steps.length, 'step') : undefined}>
      {steps.length === 0 && <Text size={18} style={styles.none}>No steps yet.</Text>}
      {steps.map((step, n) => (
        <View key={n} accessible accessibilityLabel={[`Step ${n + 1}. ${step}`, read[n]!.uses.length > 0 && `You’ll need: ${read[n]!.uses.map(withAmount).join('; ')}`].filter(Boolean).join(' ')} style={[styles.line, styles.step, n > 0 && styles.rule]}>
          <View style={styles.number}><Title size={17} accessibilityRole="text" maxFontSizeMultiplier={1.4}>{n + 1}</Title></View>
          <View style={styles.words}>
            <Text size={18}>{read[n]!.pieces.map((p, i) => (p.uses === null ? p.text : <Text key={i} size={18} weight="heavy" style={styles.used}>{p.text}</Text>))}</Text>
            {read[n]!.uses.length > 0 && (
              <View style={styles.needs}>
                {read[n]!.uses.map((x, i) => (
                  <View key={i} style={styles.need}>
                    <Icon name={measureIcon[x.measure]} size={18} tint={color.deepSage} />
                    <Text size={15} weight="heavy" style={{ flexShrink: 1 }}>{x.name}{amountText(x) ? <Text size={15} weight="bold" tint={color.deepSage}>  {amountText(x)}</Text> : null}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      ))}
    </Part>
  );
}

const styles = StyleSheet.create({
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
  blocks: { flexDirection: 'row', gap: 10 },
  block: { flex: 1, minHeight: 116, paddingVertical: 11, paddingLeft: 12, paddingRight: 6, borderRadius: 20 },
  big: { flexGrow: 1, minHeight: 40, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 4 },
  none: { paddingVertical: 10 },
  line: { minHeight: 44, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rule: { borderTopWidth: 1, borderTopColor: color.line },
  step: { alignItems: 'flex-start', gap: 14, paddingVertical: 12 },
  number: { minWidth: 36, minHeight: 36, borderRadius: 18, backgroundColor: color.peach, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, paddingTop: 5, gap: 10 },
  used: { backgroundColor: color.peach },
  needs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  need: { maxWidth: '100%', minHeight: 32, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, backgroundColor: color.pale, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
