import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { nextColor, sameName, tidy } from '../src/data/sections';
import { SECTION_COLORS, SECTION_NAME_MAX, type SectionColor } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color, folder } from '../src/theme';
import { FolderCard, Icon } from '../src/ui/art';
import { Button, Field, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function NewSection() {
  const { backend, refresh, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const [name, setName] = useState('');
  const [tint, setTint] = useState<SectionColor>(nextColor(kitchen.sections));
  const taken = kitchen.sections.some((s) => sameName(s.name, name)) || sameName(name, 'All');
  const save = () => run(async () => {
    await backend.addSections(kitchen.id, [{ name, color: tint }]);
    await refresh();
    goBack('/sections');
  });
  return (
    <Screen
      title="New section" back={() => goBack('/sections')} tab="Your pocket"
      header={<View style={styles.example} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><FolderCard name={tidy(name) || 'Soups'} note="No recipes yet" tint={tint} /></View>}
      footer={<Button label={busy ? 'Adding…' : 'Add section'} disabled={!tidy(name) || taken} busy={busy} onPress={save} />}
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
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  color: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
