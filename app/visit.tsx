import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countOf } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { DishCard } from '../src/ui/dish-card';
import { Button, goBack, Notice, RoundButton, Screen, Text, TextLink, Title } from '../src/ui/kit';
import { SectionStrip } from '../src/ui/section-strip';
import { words } from '../src/ui/words';

/** A friend's kitchen. Everything can be seen and nothing can be changed. */
export default function Visit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { backend, person, visiting, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const inset = useSafeAreaInsets();
  const [picked, setPicked] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const kitchen = visiting.find((k) => k.id === id);
  const back = () => goBack('/friends');
  if (!kitchen) return <Screen title="Friends’ kitchens" back={back} tab="Not here"><Text size={18}>You’re not a guest in this kitchen anymore.</Text></Screen>;

  const section = kitchen.sections.find((s) => s.id === picked);
  const dishes = section ? kitchen.recipes.filter((r) => r.sectionIds.includes(section.id)) : kitchen.recipes;
  const leave = () => run(async () => {
    await backend.removeGuest(kitchen.id, person!.id);
    const now = await refresh();
    router.replace(now.kitchen || now.visiting.length ? '/friends' : '/name-kitchen');
  });
  return (
    <FlatList
      style={styles.fill} data={dishes} keyExtractor={(r) => r.id} numColumns={2} bounces={false} contentContainerStyle={{ paddingBottom: Math.max(inset.bottom, 24) }} columnWrapperStyle={styles.pair}
      renderItem={({ item }) => <DishCard recipe={item} visiting={kitchen.id} tint={kitchen.sections.find((s) => item.sectionIds.includes(s.id))?.color} />}
      ListHeaderComponent={
        <>
          <View style={[styles.green, { paddingTop: Math.max(inset.top, 20) + 8 }]}>
            <View style={styles.names}>
              <RoundButton icon="back" label="Back" fill={color.cream} onPress={back} />
              <Title size={27} tint={color.paper} style={{ marginTop: 14 }}>{kitchen.name}</Title>
              <Text size={19} weight="bold" tint={color.paper}>You’re a guest here</Text>
            </View>
            <SectionStrip fixed sections={kitchen.sections} picked={section?.id ?? null} onPick={setPicked} />
          </View>
          <View style={styles.count}><Text size={18} weight="heavy" accessibilityLiveRegion="polite">{dishes.length ? countOf(dishes.length) : section ? `Nothing in ${section.name} yet.` : 'No recipes here yet.'}</Text></View>
        </>
      }
      ListFooterComponent={
        <View style={styles.leave}>
          {leaving ? (
            <>
              <Text>You’ll need a new invite to come back.</Text>
              <Button label={busy ? 'Leaving…' : `Leave ${kitchen.name}`} busy={busy} onPress={leave} />
              <Button kind="quiet" label="Stay" onPress={() => setLeaving(false)} />
            </>
          ) : <TextLink label="Leave this kitchen" onPress={() => setLeaving(true)} />}
          {problem && <Notice>{words[problem]}</Notice>}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  green: { backgroundColor: color.sage },
  names: { paddingHorizontal: 20, paddingBottom: 18, gap: 4 },
  count: { minHeight: 50, paddingHorizontal: 20, paddingVertical: 12 },
  pair: { justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 10 },
  leave: { paddingHorizontal: 20, paddingTop: 14, gap: 10 },
});
