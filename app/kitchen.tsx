import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withColors } from '../src/data/sections';
import { STARTER_SECTIONS } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Hero, Logo } from '../src/ui/art';
import { Button, FolderLabel, Notice, Pill, RoundButton, Text, TextLink, Title } from '../src/ui/kit';
import { NAV_SPACE, NavBar } from '../src/ui/nav';
import { SectionStrip } from '../src/ui/section-strip';
import { words } from '../src/ui/words';

export default function KitchenScreen() {
  const kitchen = useSession().kitchen!;
  const inset = useSafeAreaInsets();
  const fresh = kitchen.sections.length === 0;
  const top = Math.max(inset.top, 20) + 8;
  const [picked, setPicked] = useState<string | null>(null);
  const section = kitchen.sections.find((s) => s.id === picked);

  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: NAV_SPACE }} bounces={false}>
        {fresh ? (
          <View style={[styles.green, { paddingTop: top }]}>
            <Title size={27} tint={color.paper} style={styles.freshTitle}>{kitchen.name}</Title>
            <View style={styles.logo}><Logo size={140} /></View>
            <FolderLabel>All</FolderLabel>
          </View>
        ) : (
          <>
            <Hero height={240} />
            <View style={[styles.green, styles.lifted]}>
              <View style={styles.names}>
                <Title size={27} tint={color.paper}>{kitchen.name}</Title>
                <Text size={19} weight="bold" tint={color.paper}>What’s for dinner?</Text>
              </View>
              <SectionStrip sections={kitchen.sections} picked={section?.id ?? null} onPick={setPicked} />
            </View>
          </>
        )}
        <View style={[styles.settings, { top }]}>
          <RoundButton icon="person" label="You and settings" fill={color.cream} onPress={() => router.push('/settings')} />
        </View>
        {fresh ? <PickSections /> : (
          <View style={styles.body}>
            <View style={{ alignSelf: 'flex-end' }}><TextLink label="See all sections" onPress={() => router.push('/sections')} /></View>
            <Title>{section ? `Nothing in ${section.name} yet.` : 'Ready to fill.'}</Title>
            <Text size={18}>Your dishes will show up here.</Text>
            <Button label={section ? 'Add a dish' : 'Add your first dish'} onPress={() => router.push('/add')} />
          </View>
        )}
      </ScrollView>
      <NavBar at="kitchen" />
    </View>
  );
}

function PickSections() {
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (name: string) => setPicked((now) => (now.includes(name) ? now.filter((n) => n !== name) : [...now, name]));
  const save = () => run(async () => {
    // Saved in the order shown, whatever order they were tapped in.
    await backend.addSections(kitchen!.id, withColors(STARTER_SECTIONS.filter((n) => picked.includes(n)), []));
    await refresh();
    router.push('/sections');
  });
  return (
    <View style={styles.body}>
      <Title>Set up your sections</Title>
      <Text size={18}>Pick a few to start, or make your own.</Text>
      <View style={styles.pills}>
        {STARTER_SECTIONS.map((name) => <Pill key={name} label={name} picked={picked.includes(name)} onPress={() => toggle(name)} />)}
        <Pill label="Your own" icon="plus" onPress={() => router.push('/new-section')} />
      </View>
      {problem && <Notice>{words[problem]}</Notice>}
      <View style={{ flexGrow: 1 }} />
      {picked.length > 0
        ? <Button label={busy ? 'Saving…' : picked.length === 1 ? 'Add 1 section' : `Add ${picked.length} sections`} busy={busy} onPress={save} />
        : <Button label="Skip and add a dish" onPress={() => router.push('/add')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  green: { backgroundColor: color.sage },
  lifted: { marginTop: -38, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' },
  names: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18, gap: 4 },
  freshTitle: { textAlign: 'center', paddingHorizontal: 66, paddingTop: 6 },
  logo: { alignItems: 'center', paddingVertical: 8 },
  settings: { position: 'absolute', left: 16 },
  body: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
