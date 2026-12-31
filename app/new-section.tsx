import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../src/data/recipes';
import { nextColor, sameName, tidy } from '../src/data/sections';
import { SECTION_COLORS, SECTION_NAME_MAX, type SectionColor } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color, folder } from '../src/theme';
import { FolderCard, Icon } from '../src/ui/art';
import { Button, Field, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** Makes a section, or changes the one named in the address. */
export default function NewSection() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { backend, refresh, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const now = kitchen.sections.find((s) => s.id === id);
  const [name, setName] = useState(now?.name ?? '');
  const [tint, setTint] = useState<SectionColor>(now?.color ?? nextColor(kitchen.sections));
  const [removing, setRemoving] = useState(false);
  const count = kitchen.recipes.filter((r) => id && r.sectionIds.includes(id)).length;
  const taken = kitchen.sections.some((s) => s.id !== id && sameName(s.name, name)) || sameName(name, 'All');
  const back = () => goBack(id ? '/edit-kitchen' : '/sections');
  const save = () => run(async () => {
    if (id) await backend.changeSection(id, { name, color: tint });
    else await backend.addSections(kitchen.id, [{ name, color: tint }]);
    await refresh();
    back();
  });
  const remove = () => run(async () => {
    await backend.removeSection(id!);
    back();
    await refresh();
  });
  if (id && !now) return <Screen title="Section" back={back} tab="Not here"><Text size={18}>This section isn’t in your kitchen anymore.</Text></Screen>;
  return (
    <Screen
      title={id ? 'Edit section' : 'New section'} back={back} tab="Your pocket"
      header={<View style={styles.example} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><FolderCard name={tidy(name) || 'Soups'} note={count ? countOf(count) : 'No recipes yet'} tint={tint} /></View>}
      footer={removing ? (
        <View accessibilityLiveRegion="polite" style={styles.ask}>
          <Text size={18} weight="bold">Remove {now!.name}? {count ? 'Its recipes stay in All.' : 'It has no recipes in it.'}</Text>
          <Button label={busy ? 'Removing…' : `Remove ${now!.name}`} busy={busy} onPress={remove} />
          <Button kind="quiet" label="Keep it" onPress={() => setRemoving(false)} />
        </View>
      ) : (
        <>
          <Button label={busy ? 'Saving…' : id ? 'Save section' : 'Add section'} disabled={!tidy(name) || taken} busy={busy} onPress={save} />
          {id && <Button kind="quiet" label="Remove this section" onPress={() => setRemoving(true)} />}
        </>
      )}
    >
      <Field label="Section name" value={name} onChangeText={setName} placeholder="Like Soups" maxLength={SECTION_NAME_MAX} autoCapitalize="words" />
      {(taken || problem) && <Notice>{words[taken ? 'section-exists' : problem!]}</Notice>}
      <Text size={18} weight="heavy" accessibilityRole="header" style={{ marginTop: 10 }}>Color</Text>
      <View style={styles.colors}>
        {SECTION_COLORS.map((c) => (
          <Pressable
            key={c} accessibilityRole="button" accessibilityLabel={folder[c].label} accessibilityState={{ selected: tint === c }} aria-pressed={tint === c} onPress={() => setTint(c)}
            style={[styles.color, { backgroundColor: folder[c].fill, borderColor: tint === c ? color.forest : color.line }]}
          >
            {tint === c && <Icon name="check" size={26} />}
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  example: { width: 175, alignSelf: 'center', marginBottom: 20 },
  ask: { padding: 16, gap: 10, borderRadius: 20, backgroundColor: color.pale },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  color: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
