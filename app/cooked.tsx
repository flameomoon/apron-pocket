import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Hero } from '../src/ui/art';
import { Button, goBack, Notice, Screen, Text, TextLink, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** Opened by "We cooked it", after the date is saved. Nothing is shared unless someone taps Share. */
export default function Cooked() {
  const { recipe: recipeId, cooked } = useLocalSearchParams<{ recipe: string; cooked: string }>();
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const name = kitchen!.recipes.find((r) => r.id === recipeId)?.name ?? 'it';
  const home = () => router.dismissTo('/kitchen');
  return (
    <Screen
      hero={<Hero height={360} />} tab="Share it"
      header={
        <View style={styles.header}>
          <Title size={31} tint={color.paper}>Dinner’s done.</Title>
          <Text size={20} weight="bold" tint={color.paper}>Tell your friends you cooked {name}?</Text>
        </View>
      }
      footer={
        <>
          {problem && <Notice>{words[problem]}</Notice>}
          <Button label="Share with friends" busy={busy} onPress={() => run(async () => { await backend.shareCooked(cooked); home(); })} />
          <Button kind="quiet" label="Keep it to us" busy={busy} onPress={home} />
          <View style={{ alignSelf: 'center' }}>
            <TextLink label="Undo, we didn’t cook it" onPress={() => run(async () => { await backend.undoCooked(cooked); await refresh(); goBack('/kitchen'); })} />
          </View>
        </>
      }
    >
      <Text size={18}>Everyone in {kitchen!.name} will see it, guests included.</Text>
      <Notice>Friends can’t see what you’ve cooked yet. If you share this, it shows up for them once that part is built.</Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({ header: { paddingHorizontal: 20, paddingBottom: 22, gap: 10 } });
