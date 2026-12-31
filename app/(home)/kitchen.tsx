import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countOf } from '../../src/data/recipes';
import { withColors } from '../../src/data/sections';
import { STARTER_SECTIONS } from '../../src/data/types';
import { useSession, useTask } from '../../src/session';
import { color } from '../../src/theme';
import { Logo } from '../../src/ui/art';
import { Button, FolderLabel, Notice, Pill, RoundButton, Text, TextLink, Title } from '../../src/ui/kit';
import { CantDecideCard } from '../../src/ui/deciding';
import { Face } from '../../src/ui/face';
import { KitchenPeople } from '../../src/ui/kitchen-people';
import { DishCard } from '../../src/ui/dish-card';
import { NAV_SPACE } from '../../src/ui/nav';
import { SectionStrip } from '../../src/ui/section-strip';
import { words } from '../../src/ui/words';

export default function KitchenScreen() {
  const { person, ...session } = useSession();
  const kitchen = session.kitchen!;
  const inset = useSafeAreaInsets();
  const fresh = kitchen.sections.length === 0 && kitchen.recipes.length === 0;
  const top = Math.max(inset.top, 20) + 8;
  // The open section is part of the address, so the plus in the bar can file a new dish there.
  const { section: picked } = useLocalSearchParams<{ section?: string }>();
  const setPicked = (id: string | null) => router.setParams({ section: id ?? undefined });
  const section = kitchen.sections.find((s) => s.id === picked);
  const dishes = section ? kitchen.recipes.filter((r) => r.sectionIds.includes(section.id)) : kitchen.recipes;
  const settings = (
    <View style={[styles.settings, { top }]}>
      {person!.photo ? (
        <Pressable accessibilityRole="button" accessibilityLabel="You and settings" onPress={() => router.push('/settings')} style={styles.me}><Face name={person!.name} photo={person!.photo} size={42} /></Pressable>
      ) : <RoundButton icon="person" label="You and settings" fill={color.cream} onPress={() => router.push('/settings')} />}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {!fresh && <RoundButton icon="search" label="Search our recipes" fill={color.cream} onPress={() => router.push('/search')} />}
        <RoundButton icon="dots" label="Our kitchen: edit or share" fill={color.cream} onPress={() => router.push('/share')} />
      </View>
    </View>
  );

  return (
    <View style={styles.fill}>
      {fresh ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: NAV_SPACE }} bounces={false}>
          <View style={[styles.green, { paddingTop: top }]}>
            <Title size={27} tint={color.paper} style={styles.freshTitle}>{kitchen.name}</Title>
            <View style={styles.logo}><Logo size={140} /></View>
            <FolderLabel>All</FolderLabel>
          </View>
          {settings}
          <PickSections />
        </ScrollView>
      ) : (
        <FlatList
          data={dishes} keyExtractor={(r) => r.id} numColumns={2} bounces={false} contentContainerStyle={{ paddingBottom: NAV_SPACE }} columnWrapperStyle={styles.pair}
          renderItem={({ item }) => <DishCard recipe={item} tint={kitchen.sections.find((s) => item.sectionIds.includes(s.id))?.color} />}
          ListHeaderComponent={
            <>
              <View style={styles.green}>
                <View style={[styles.names, { paddingTop: top + 60 }]}>
                  <Title size={27} tint={color.paper}>{kitchen.name}</Title>
                  <View style={styles.dinner}>
                    <Text size={19} weight="bold" tint={color.paper}>What’s for dinner?</Text>
                    <KitchenPeople />
                  </View>
                </View>
                <SectionStrip sections={kitchen.sections} picked={section?.id ?? null} onPick={setPicked} />
              </View>
              {settings}
              <View style={styles.count}>
                {!section && dishes.length > 1
                  ? <TextLink label={`See all ${countOf(dishes.length)}`} onPress={() => router.push('/all-recipes')} />
                  : <Text size={18} weight="heavy" accessibilityLiveRegion="polite">{dishes.length ? countOf(dishes.length) : ''}</Text>}
                <TextLink label="See all sections" onPress={() => router.push('/sections')} />
              </View>
              {!section && kitchen.recipes.length > 1 && <CantDecideCard />}
            </>
          }
          ListEmptyComponent={
            <View style={styles.body}>
              <Title>{section ? `Nothing in ${section.name} yet.` : 'Ready to fill.'}</Title>
              <Text size={18}>Your dishes will show up here.</Text>
              <Button label={section ? 'Add a dish' : 'Add your first dish'} onPress={() => router.push({ pathname: '/add', params: { into: section?.id } })} />
            </View>
          }
        />
      )}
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
  names: { paddingHorizontal: 20, paddingBottom: 18, gap: 4 },
  dinner: { minHeight: 38, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  me: { width: 46, height: 46, borderRadius: 23, backgroundColor: color.cream, alignItems: 'center', justifyContent: 'center' },
  freshTitle: { textAlign: 'center', paddingHorizontal: 66, paddingTop: 6 },
  logo: { alignItems: 'center', paddingVertical: 8 },
  settings: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  body: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  count: { paddingHorizontal: 20, paddingTop: 6, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 },
  pair: { justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 10 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
