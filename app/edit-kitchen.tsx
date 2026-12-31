import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../src/data/recipes';
import { tidy } from '../src/data/sections';
import { KITCHEN_NAME_MAX } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color, folder } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, Card, Field, goBack, Notice, RoundButton, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** The kitchen's name, and its sections: their order, names and colors. */
export default function EditKitchen() {
  const { backend, refresh, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const [name, setName] = useState(kitchen.name);
  const renamed = tidy(name) !== kitchen.name;
  const done = () => run(async () => {
    if (renamed) {
      await backend.renameKitchen(kitchen.id, name);
      await refresh();
    }
    goBack('/kitchen');
  });
  const move = (from: number, to: number) => run(async () => {
    const ids = kitchen.sections.map((s) => s.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    await backend.orderSections(kitchen.id, ids);
    await refresh();
  });
  return (
    <Screen
      title="Edit our kitchen" back={() => goBack('/kitchen')} tab="Kitchen name"
      footer={<Button label={renamed ? 'Save' : 'Done'} disabled={!tidy(name)} busy={busy} onPress={done} />}
    >
      <Field plain label="Kitchen name" value={name} onChangeText={setName} maxLength={KITCHEN_NAME_MAX} autoCapitalize="words" returnKeyType="done" />
      {problem && <Notice>{words[problem]}</Notice>}
      <Text size={18} weight="heavy" accessibilityRole="header" style={{ marginTop: 6 }}>Sections</Text>
      {kitchen.sections.length > 0 && (
        <Card style={{ paddingRight: 6 }}>
          {kitchen.sections.map((s, n) => (
            <View key={s.id} style={[styles.row, n > 0 && styles.rule]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${s.name}`} disabled={busy} onPress={() => router.push({ pathname: '/new-section', params: { id: s.id } })} style={styles.name}>
                <View style={[styles.dot, { backgroundColor: folder[s.color].fill }]}><Icon name="pencil" size={20} /></View>
                <View style={{ flex: 1 }}>
                  <Text size={18} weight="heavy">{s.name}</Text>
                  <Text size={16} tint={color.deepSage}>{countOf(kitchen.recipes.filter((r) => r.sectionIds.includes(s.id)).length)}</Text>
                </View>
              </Pressable>
              {kitchen.sections.length > 1 && (
                <>
                  <RoundButton icon="up" label={`Move ${s.name} up`} disabled={busy || n === 0} onPress={() => move(n, n - 1)} />
                  <RoundButton icon="down" label={`Move ${s.name} down`} disabled={busy || n === kitchen.sections.length - 1} onPress={() => move(n, n + 1)} />
                </>
              )}
            </View>
          ))}
        </Card>
      )}
      <Button kind="quiet" label="Add a section" onPress={() => router.push('/new-section')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center' },
  rule: { borderTopWidth: 1, borderTopColor: color.line },
  name: { flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  dot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
