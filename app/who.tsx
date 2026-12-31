import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LATER } from '../src/config';
import type { Member } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, Card, goBack, Notice, Screen, Text, TextLink } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function Who() {
  const { backend, person, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const [people, setPeople] = useState<Member[] | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const load = () => run(async () => { setPeople(await backend.people(kitchen.id)); });
  useFocusEffect(useCallback(() => { load(); }, [kitchen.id]));
  const remove = ({ id, role }: Member) => run(async () => {
    await (role === 'cook' ? backend.removeCook(kitchen.id, id) : backend.removeGuest(kitchen.id, id));
    setLeaving(null);
    setPeople(await backend.people(kitchen.id));
  });

  return (
    <Screen
      title={`Who’s in ${kitchen.name}`} back={() => goBack('/kitchen')} tab={!people ? 'People' : people.length === 1 ? 'Just you' : `${people.length} people`}
      footer={<Button label="Invite someone" onPress={() => router.push('/invite')} />}
    >
      {people?.map((p) => (
        <Card key={p.id} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.initial} aria-hidden><Text size={20} weight="heavy">{(p.name || '?').charAt(0).toUpperCase()}</Text></View>
            <View style={styles.words}>
              <Text size={19} weight="heavy">{p.name || 'No name yet'}{p.id === person!.id ? ' (you)' : ''}</Text>
              <Text size={16} tint={color.deepSage}>{!LATER || p.role === 'cook' ? 'Cook. Adds and edits recipes' : 'Guest. Looks around'}</Text>
            </View>
            <Icon name={p.role === 'cook' ? 'chef' : 'person'} size={32} />
          </View>
          {p.id !== person!.id && leaving !== p.id && <TextLink label={`Remove ${p.name || `this ${p.role}`}`} onPress={() => setLeaving(p.id)} />}
          {leaving === p.id && (
            <View style={styles.sure}>
              <Text>{p.role === 'cook' ? `They won’t see ${kitchen.name} anymore. The recipes they added stay. You can invite them again later.` : 'They won’t see your recipes anymore. You can invite them again later.'}</Text>
              <Button label={busy ? 'Removing…' : 'Yes, remove'} busy={busy} onPress={() => remove(p)} />
              <Button kind="quiet" label="Keep them" onPress={() => setLeaving(null)} />
            </View>
          )}
        </Card>
      ))}
      {problem && <><Notice>{words[problem]}</Notice><TextLink label="Try again" onPress={load} /></>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  initial: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.pale, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  sure: { gap: 10, paddingTop: 10 },
});
