import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inPocket, QUICK_MINUTES } from '../src/data/deciding';
import { countOf } from '../src/data/recipes';
import type { Member } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon, type IconName } from '../src/ui/art';
import { FolderLabel, goBack, Notice, Pill, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** What "Can't decide?" on "Our recipes" opens. */
export default function Decide() {
  const { backend, person, ...session } = useSession();
  const kitchen = session.kitchen!;
  const inset = useSafeAreaInsets();
  const { busy, problem, run } = useTask();
  const [picked, setPicked] = useState<string[]>([]);
  const [quick, setQuick] = useState(false);
  const [cooks, setCooks] = useState<Member[] | null>(null);
  useEffect(() => {
    backend.people(kitchen.id).then((all) => setCooks(all.filter((p) => p.role === 'cook' && p.id !== person!.id)), () => setCooks([]));
  }, [backend, kitchen.id, person]);

  // An empty section would add nothing to choose from.
  const sections = kitchen.sections.filter((s) => inPocket(kitchen, { sectionIds: [s.id] }).length > 0);
  const recipes = inPocket(kitchen, { quick, sectionIds: picked });
  const few = recipes.length < 2;
  const toggle = (id: string) => setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));

  const other = cooks?.length === 1 ? cooks[0]!.name : null;
  const together = () => run(async () => {
    await backend.startDeciding(kitchen.id, recipes.map((r) => r.id));
    router.replace('/this-or-that');
  });
  const alone = () => router.replace({ pathname: '/this-or-that', params: { one: '1', quick: quick ? '1' : undefined, sections: picked.join() || undefined } });
  const way = (label: string, note: string, icon: IconName, fill: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${note}`} accessibilityState={{ disabled: busy || few }} disabled={busy || few} onPress={onPress} style={({ pressed }) => [styles.way, { backgroundColor: fill, opacity: few ? 0.55 : pressed || busy ? 0.8 : 1 }]}>
      <Icon name={icon} size={36} />
      <View style={{ gap: 3 }}><Text size={20} weight="heavy">{label}</Text><Text size={16}>{note}</Text></View>
    </Pressable>
  );
  return (
    <View style={styles.fill}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => goBack('/kitchen')} style={[styles.shade, { minHeight: Math.max(inset.top, 20) + 44 }]} />
      <View style={{ flexShrink: 1 }} accessibilityViewIsModal>
        <FolderLabel>Can’t decide?</FolderLabel>
        <ScrollView style={styles.page} contentContainerStyle={[styles.body, { paddingBottom: Math.max(inset.bottom, 24) }]} bounces={false}>
          <Title>What’s in the pocket?</Title>
          <Text>Pick any sections to choose from.</Text>
          <View style={styles.pills}>
            <Pill label="Everything" picked={!picked.length} onPress={() => setPicked([])} />
            {sections.map((s) => <Pill key={s.id} label={s.name} picked={picked.includes(s.id)} onPress={() => toggle(s.id)} />)}
          </View>
          <View style={[styles.pills, styles.inside]}>
            <Pill label={`Only under ${QUICK_MINUTES} min`} icon="clock" picked={quick} onPress={() => setQuick(!quick)} />
          </View>
          <Text size={16} weight="bold" accessibilityLiveRegion="polite">{few ? `${recipes.length ? 'That leaves only 1 recipe' : 'That leaves no recipes'}. You need at least 2 to choose from.` : `${countOf(recipes.length)} to choose from`}</Text>
          <Title>Who’s deciding?</Title>
          <View style={styles.ways}>
            {!!cooks?.length && way('Two phones', `${other ?? 'Another cook'} picks on theirs`, 'phones', color.orange, together)}
            {way('This phone', 'Pass it back and forth', 'phone', '#B4C8C9', alone)}
          </View>
          {cooks?.length === 0 && <Text>To each use your own phone, invite someone to cook with you first.</Text>}
          {problem && <Notice>{words[problem]}</Notice>}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: 'rgba(32, 71, 54, 0.62)' },
  shade: { flexGrow: 1 },
  page: { backgroundColor: color.cream, flexGrow: 0 },
  body: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  ways: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  way: { flexGrow: 1, flexBasis: 150, minHeight: 132, padding: 16, borderRadius: 24, justifyContent: 'space-between', gap: 14 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  inside: { paddingTop: 14, borderTopWidth: 1, borderTopColor: color.line },
});
