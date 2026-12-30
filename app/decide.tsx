import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inPocket, QUICK_MINUTES } from '../src/data/deciding';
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
  const [from, setFrom] = useState<'all' | 'quick' | 'section'>('all');
  const [cooks, setCooks] = useState<Member[] | null>(null);
  useEffect(() => {
    backend.people(kitchen.id).then((all) => setCooks(all.filter((p) => p.role === 'cook' && p.id !== person!.id)), () => setCooks([]));
  }, [backend, kitchen.id, person]);

  const sections = kitchen.sections.filter((s) => inPocket(kitchen, { sectionId: s.id }).length > 1);
  const [sectionId, setSectionId] = useState(sections[0]?.id);
  const quick = inPocket(kitchen, { quick: true }).length > 1;
  const why = [!quick && `Under ${QUICK_MINUTES} min`, !sections.length && 'One section'].filter(Boolean);
  const pocket = { quick: from === 'quick', sectionId: from === 'section' ? sectionId : undefined };

  const other = cooks?.length === 1 ? cooks[0]!.name : null;
  const together = () => run(async () => {
    await backend.startDeciding(kitchen.id, inPocket(kitchen, pocket).map((r) => r.id));
    router.replace('/this-or-that');
  });
  const alone = () => router.replace({ pathname: '/this-or-that', params: { one: '1', quick: pocket.quick ? '1' : undefined, section: pocket.sectionId } });
  const way = (label: string, note: string, icon: IconName, fill: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${note}`} accessibilityState={{ disabled: busy }} disabled={busy} onPress={onPress} style={({ pressed }) => [styles.way, { backgroundColor: fill, opacity: pressed || busy ? 0.8 : 1 }]}>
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
          <Title>Who’s deciding?</Title>
          <View style={styles.ways}>
            {!!cooks?.length && way('Two phones', `${other ?? 'Another cook'} picks on theirs`, 'phones', color.orange, together)}
            {way('This phone', 'Pass it back and forth', 'phone', '#B4C8C9', alone)}
          </View>
          {cooks?.length === 0 && <Text>To each use your own phone, invite someone to cook with you first.</Text>}
          {problem && <Notice>{words[problem]}</Notice>}
          <Text size={18} weight="bold" style={{ marginTop: 4 }}>What’s in the pocket?</Text>
          <View style={styles.pills}>
            <Pill label="Everything" picked={from === 'all'} onPress={() => setFrom('all')} />
            <Pill label={`Under ${QUICK_MINUTES} min`} picked={from === 'quick'} disabled={!quick} onPress={() => setFrom('quick')} />
            <Pill label="One section" picked={from === 'section'} disabled={!sections.length} onPress={() => setFrom('section')} />
          </View>
          {why.length > 0 && <Text size={16}>{why.join(' and ')} {why.length > 1 ? 'need' : 'needs'} at least two recipes to choose from.</Text>}
          {from === 'section' && (
            <View style={[styles.pills, styles.inside]}>{sections.map((s) => <Pill key={s.id} label={s.name} picked={s.id === sectionId} onPress={() => setSectionId(s.id)} />)}</View>
          )}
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
  way: { flexGrow: 1, flexBasis: 150, minHeight: 158, padding: 16, borderRadius: 24, justifyContent: 'space-between', gap: 14 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  inside: { paddingTop: 14, borderTopWidth: 1, borderTopColor: color.line },
});
