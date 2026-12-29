import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, Pill, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** Shown after a new recipe is saved, and again from the recipe page to change its sections. */
export default function Tabbed() {
  const { id, change } = useLocalSearchParams<{ id: string; change?: string }>();
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const recipe = kitchen!.recipes.find((r) => r.id === id);
  const [picked, setPicked] = useState(recipe?.sectionIds ?? []);
  const leave = () => (change ? goBack('/kitchen') : router.replace('/kitchen'));
  const done = () => run(async () => {
    const still = picked.filter((s) => kitchen!.sections.some((x) => x.id === s));
    if ([...still].sort().join() !== [...recipe!.sectionIds].sort().join()) {
      await backend.setRecipeSections(id, still);
      await refresh();
    }
    leave();
  });
  if (!recipe) return <Screen title="Recipe" back={leave} tab="Not here"><Text size={18}>This recipe isn’t in your kitchen anymore.</Text></Screen>;
  return (
    <Screen
      title={recipe.name} back={change ? leave : undefined} tab={change ? 'Sections' : 'Saved'}
      footer={
        <>
          {problem && <Notice>{words[problem]}</Notice>}
          <Button label={busy ? 'Saving…' : change ? 'Done' : 'Back to our recipes'} busy={busy} onPress={done} />
        </>
      }
    >
      {!change && <Title size={29}>Tabbed.</Title>}
      <Text size={18}>Which sections does it go in? It’s always in All.</Text>
      <View style={styles.pills}>
        {kitchen!.sections.map((s) => (
          <Pill key={s.id} label={s.name} picked={picked.includes(s.id)} onPress={() => setPicked(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id])} />
        ))}
        <Pill label="New section" icon="plus" onPress={() => router.push('/new-section')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } });
