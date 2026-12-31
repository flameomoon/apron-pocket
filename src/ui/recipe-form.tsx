import { useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { AMOUNT_MAX, DISH_NAME_MAX, emptyIngredient, fromForm, hasLooseAmount, INGREDIENT_MAX, measures, POTS_MAX, STEP_MAX, type FormIngredient, type RecipeForm as Form } from '../data/recipes';
import { tidy } from '../data/sections';
import { MEASURES, type Credit, type RecipeDraft } from '../data/types';
import { useTask } from '../session';
import { color } from '../theme';
import { Icon } from './art';
import { PhotoSheet, PhotoTile } from './dish-photo';
import { CreditLine } from './recipe-view';
import { Button, Notice, Pill, PlainField, Screen, Text } from './kit';
import { Part } from './part';
import { RECIPE_TABS, TwoTabs } from './section-strip';
import { words } from './words';

const digits = (text: string) => text.replace(/\D/g, '');

/** Tells someone who started from a section that the recipe will end up there. */
export function GoesIn({ section }: { section: string }) {
  return (
    <View style={styles.goesIn}>
      <Icon name="folder" size={22} />
      <Text weight="bold" style={{ flexShrink: 1 }}>Goes in {section} when you save it</Text>
    </View>
  );
}

/** Writing, editing and fixing a recipe all use this one form. */
export function RecipeForm({ title, form, onChange, credit, saveLabel, into, onSave, onBack, note, sections, extra }: {
  title: string; form: Form; onChange(form: Form): void; credit: Credit | null; saveLabel: string; /** The section it will be filed in. */ into?: string;
  onSave(recipe: RecipeDraft): Promise<void>; onBack(): void; note?: ReactNode; sections?: ReactNode; extra?: ReactNode;
}) {
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [missing, setMissing] = useState<'name' | 'ingredient' | null>(null);
  const [picking, setPicking] = useState(false);
  const { busy, problem, run } = useTask();
  // A picture can arrive a moment after it's picked, so changes build on the newest form, not the one on screen back then.
  const latest = useRef(form);
  latest.current = form;
  const set = (change: Partial<Form>) => { setMissing(null); latest.current = { ...latest.current, ...change }; onChange(latest.current); };
  const setIngredient = (n: number, change: Partial<FormIngredient>) => set({ ingredients: latest.current.ingredients.map((x, i) => (i === n ? { ...x, ...change } : x)) });
  // "Next" on the keyboard goes to the box after this one, and past the last one it adds a row.
  const boxes = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});
  const wanted = useRef<string | null>(null);
  const order = [
    'name', 'total', 'prep', 'serves',
    ...(tab === 'ingredients' ? [form.stove && 'pots', form.oven && 'ovenF', ...form.ingredients.flatMap((_, n) => [`ingredient-${n}`, `amount-${n}`])] : form.steps.map((_, n) => `step-${n}`)),
  ].filter((key) => key !== false);
  const goTo = (key: string) => { wanted.current = key; boxes.current[key]?.focus(); };
  // A new row's box doesn't exist until the form is drawn again.
  useEffect(() => {
    const box = wanted.current && boxes.current[wanted.current];
    if (box && !box.isFocused()) box.focus();
    wanted.current = null;
  }, [form.ingredients.length, form.steps.length]);
  const next = (key: string) => {
    const after = order[order.indexOf(key) + 1];
    if (after) return goTo(after);
    const steps = tab === 'steps';
    // An empty last row means they're done, so it doesn't add another.
    if (steps ? form.steps.at(-1)?.trim() === '' : form.ingredients.at(-1)?.name.trim() === '') return Keyboard.dismiss();
    if (steps) addStep(); else addIngredient();
  };
  const addIngredient = () => { wanted.current = `ingredient-${form.ingredients.length}`; set({ ingredients: [...form.ingredients, emptyIngredient()] }); };
  const addStep = () => { wanted.current = `step-${form.steps.length}`; set({ steps: [...form.steps, ''] }); };
  const box = (key: string) => ({
    ref: (el: ComponentRef<typeof TextInput> | null) => { boxes.current[key] = el; },
    returnKeyType: 'next' as const, submitBehavior: 'submit' as const, onSubmitEditing: () => next(key),
  });
  const save = () => {
    if (!tidy(form.name)) return setMissing('name');
    if (hasLooseAmount(form)) { setTab('ingredients'); return setMissing('ingredient'); }
    run(() => onSave(fromForm(form, credit)));
  };

  return (
    <>
    <Screen
      title={title} back={onBack} tab={<TwoTabs tabs={RECIPE_TABS} at={tab} onPick={setTab} />}
      header={
        <View style={styles.top}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <PhotoTile photo={form.photo} onPress={() => { Keyboard.dismiss(); setPicking(true); }} />
            <PlainField on="green" label="Dish name" {...box('name')} value={form.name} onChangeText={(name) => set({ name })} maxLength={DISH_NAME_MAX} autoCapitalize="sentences" style={styles.third} />
          </View>
          <View style={styles.three}>
            <PlainField on="green" center label="Total min" {...box('total')} keyboardType="numbers-and-punctuation" maxLength={4} value={form.total} onChangeText={(t) => set({ total: digits(t) })} style={styles.third} />
            <PlainField on="green" center label="Prep min" {...box('prep')} keyboardType="numbers-and-punctuation" maxLength={4} value={form.prep} onChangeText={(t) => set({ prep: digits(t) })} style={styles.third} />
            <PlainField on="green" center label="Serves" {...box('serves')} keyboardType="numbers-and-punctuation" maxLength={3} value={form.serves} onChangeText={(t) => set({ serves: digits(t) })} style={styles.third} />
          </View>
        </View>
      }
      footer={
        <>
          {missing && <Notice>{missing === 'name' ? 'Give the dish a name first. Everything else can wait.' : 'One amount has no ingredient beside it. Add its name, or clear the amount.'}</Notice>}
          {problem && <Notice>{words[problem]}</Notice>}
          <Button label={busy ? 'Saving…' : saveLabel} busy={busy} onPress={save} />
          {extra}
        </>
      }
    >
      {into && <GoesIn section={into} />}
      {note}
      {tab === 'ingredients' ? (
        <>
          <Part is="heat" open>
            <View style={styles.three}>
              <Toggle label="Stove" icon="stove" on={form.stove} onPress={() => set({ stove: !form.stove })} />
              <Toggle label="Oven" icon="oven" on={form.oven} onPress={() => set({ oven: !form.oven })} />
            </View>
            {(form.stove || form.oven) && (
              <View style={styles.three}>
                {form.stove && <PlainField label="Pots and pans" {...box('pots')} maxLength={POTS_MAX} value={form.pots} onChangeText={(pots) => set({ pots })} style={styles.third} />}
                {form.oven && <PlainField label="Oven temperature" unit="°F" {...box('ovenF')} keyboardType="numbers-and-punctuation" maxLength={3} value={form.ovenF} onChangeText={(t) => set({ ovenF: digits(t) })} style={styles.third} />}
              </View>
            )}
          </Part>
          <Part is="ingredients" open>
            {form.ingredients.map((x, n) => (
              <IngredientRow
                key={n} n={n} value={x} box={box} onChange={(change) => setIngredient(n, change)}
                onRemove={() => set({ ingredients: form.ingredients.filter((_, i) => i !== n) })}
              />
            ))}
            <Button kind="quiet" label="Add an ingredient" onPress={addIngredient} />
          </Part>
        </>
      ) : (
        <Part is="steps" open>
          {form.steps.map((step, n) => (
            <View key={n} style={styles.step}>
              <PlainField
                label={`Step ${n + 1}`} {...box(`step-${n}`)} multiline blurOnSubmit maxLength={STEP_MAX} value={step} style={{ flex: 1 }}
                onChangeText={(t) => set({ steps: latest.current.steps.map((s, i) => (i === n ? t : s)) })}
              />
              <Remove label={`Remove step ${n + 1}`} onPress={() => set({ steps: form.steps.filter((_, i) => i !== n) })} />
            </View>
          ))}
          <Button kind="quiet" label="Add a step" onPress={addStep} />
        </Part>
      )}
      {sections && <Part is="sections" open>{sections}</Part>}
      {credit && <CreditLine credit={credit} note="This always stays." />}
    </Screen>
    {picking && <PhotoSheet photo={form.photo} onChange={(photo) => set({ photo })} onClose={() => setPicking(false)} />}
    </>
  );
}

function Toggle({ label, icon, on, onPress }: { label: string; icon: 'stove' | 'oven'; on: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-pressed={on} onPress={onPress}
      style={[styles.toggle, { backgroundColor: on ? color.orange : color.tan }]}
    >
      <Icon name={on ? 'check' : icon} />
      <Text weight="heavy">{label}</Text>
    </Pressable>
  );
}

function Remove({ label, onPress }: { label: string; onPress(): void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.remove}><Icon name="close" size={22} /></Pressable>;
}

function IngredientRow({ n, value, box, onChange, onRemove }: { n: number; value: FormIngredient; /** What makes "Next" on the keyboard work. */ box(key: string): Partial<ComponentProps<typeof PlainField>>; onChange(change: Partial<FormIngredient>): void; onRemove(): void }) {
  const [choosing, setChoosing] = useState(false);
  // With large text the name takes its own line, so nothing is squeezed.
  const roomy = useWindowDimensions().fontScale > 1.2;
  const which = value.name.trim() || `ingredient ${n + 1}`;
  const said = value.measure ? measures[value.measure].said : 'not picked';
  return (
    <View style={{ gap: 8 }}>
      {n === 0 && !roomy && (
        <View style={styles.row} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text size={16} weight="bold" style={{ flex: 1 }}>Ingredient</Text>
          <Text size={16} weight="bold" style={styles.amount}>Amount</Text>
          <Text size={16} weight="bold" style={styles.measure}>Measure</Text>
          <View style={styles.remove0} />
        </View>
      )}
      <View style={[styles.row, roomy && { flexWrap: 'wrap' }]}>
        <PlainField hideLabel={!roomy} label={`Ingredient ${n + 1}`} {...box(`ingredient-${n}`)} maxLength={INGREDIENT_MAX} value={value.name} onChangeText={(name) => onChange({ name })} style={roomy ? { width: '100%' } : { flex: 1 }} />
        <PlainField hideLabel center label={`Amount of ${which}`} {...box(`amount-${n}`)} maxLength={AMOUNT_MAX} keyboardType="numbers-and-punctuation" value={value.amount} onChangeText={(amount) => onChange({ amount })} style={roomy ? { flex: 1 } : styles.amount} />
        <Pressable
          accessibilityRole="button" accessibilityLabel={`Measure for ${which}: ${said}`} accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)}
          style={[styles.pick, roomy ? { flex: 1 } : styles.measure]}
        >
          {value.measure ? <Text size={16} weight="bold">{value.measure === 'whole' ? 'whole' : measures[value.measure].one}</Text> : <Icon name="down" size={20} />}
        </Pressable>
        <Remove label={`Remove ${which}`} onPress={onRemove} />
      </View>
      {choosing && (
        <View style={styles.choices}>
          {MEASURES.map((m) => <Pill key={m} label={measures[m].said} picked={value.measure === m} onPress={() => { onChange({ measure: m }); setChoosing(false); }} />)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  goesIn: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  top: { paddingHorizontal: 20, paddingBottom: 18, gap: 14 },
  three: { flexDirection: 'row', gap: 10 },
  third: { flex: 1, minWidth: 0 },
  toggle: { flex: 1, minHeight: 48, borderRadius: 24, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  amount: { width: 64, textAlign: 'center' },
  measure: { width: 80, textAlign: 'center' },
  pick: { minHeight: 52, borderRadius: 18, paddingHorizontal: 6, backgroundColor: color.pale, alignItems: 'center', justifyContent: 'center' },
  remove0: { width: 36 },
  remove: { width: 44, minHeight: 48, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
