import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { FolderCard } from '../src/ui/art';
import { Button, goBack, Notice, Screen, Text, TextLink } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function Sections() {
  const { backend, refresh, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const count = kitchen.sections.length;
  const note = (id: string) => {
    const n = kitchen.recipes.filter((r) => r.sectionIds.includes(id)).length;
    return n ? countOf(n) : 'No recipes yet';
  };
  const doomed = kitchen.sections.find((s) => s.id === asking);

  return (
    <Screen
      title="Our sections" back={() => goBack('/kitchen')} tab={kitchen.name}
      footer={editing ? undefined : <Button label={kitchen.recipes.length ? 'Add a dish' : 'Add your first dish'} onPress={() => router.push('/add')} />}
    >
      {count > 0 && (
        <View style={{ alignSelf: 'flex-end' }}>
          <TextLink label={editing ? 'Done' : 'Remove a section'} onPress={() => { setEditing(!editing); setAsking(null); }} />
        </View>
      )}
      {problem && <Notice>{words[problem]}</Notice>}
      {doomed && (
        <View style={styles.ask}>
          <Text size={18} weight="bold">Remove {doomed.name}? Its recipes stay in All.</Text>
          <Button
            label={busy ? 'Removing…' : `Remove ${doomed.name}`} busy={busy}
            onPress={() => run(async () => { await backend.removeSection(doomed.id); await refresh(); setAsking(null); })}
          />
          <Button kind="quiet" label="Keep it" onPress={() => setAsking(null)} />
        </View>
      )}
      <View style={styles.grid}>
        {kitchen.sections.map((s) => (
          <View key={s.id} style={styles.cell}>
            {editing ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${s.name}`} onPress={() => setAsking(s.id)}>
                <FolderCard name={s.name} note="Tap to remove" tint={s.color} />
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel={`${s.name}, ${note(s.id)}`} onPress={() => router.dismissTo({ pathname: '/kitchen', params: { section: s.id } })}>
                <FolderCard name={s.name} note={note(s.id)} tint={s.color} />
              </Pressable>
            )}
          </View>
        ))}
        {!editing && (
          <Pressable accessibilityRole="button" accessibilityLabel="New section" onPress={() => router.push('/new-section')} style={styles.cell}>
            <FolderCard name="New section" dashed />
          </Pressable>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14, marginHorizontal: -6 },
  cell: { width: '48.5%' },
  ask: { padding: 16, gap: 10, borderRadius: 20, backgroundColor: color.pale },
});
