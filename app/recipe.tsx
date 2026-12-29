import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { madeText } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color, folder } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, goBack, Notice, RoundButton, Screen, Text, TextLink, Title } from '../src/ui/kit';
import { Part } from '../src/ui/part';
import { AtAGlance, CreditLine, Ingredients, Steps } from '../src/ui/recipe-view';
import { RECIPE_TABS, TwoTabs } from '../src/ui/section-strip';
import { words } from '../src/ui/words';

export default function RecipePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { backend, refresh, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const inset = useSafeAreaInsets();
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const recipe = kitchen.recipes.find((r) => r.id === id);
  const back = () => goBack('/kitchen');
  if (!recipe) return <Screen title="Recipe" back={back} tab="Not here"><Text size={18}>This recipe isn’t in your kitchen anymore.</Text></Screen>;

  const sections = kitchen.sections.filter((s) => recipe.sectionIds.includes(s.id));
  return (
    <Screen
      // A dish without a photo shows its section's color.
      hero={
        <View style={[styles.hero, { backgroundColor: sections[0] ? folder[sections[0].color].fill : color.peach, paddingTop: Math.max(inset.top, 20) + 8 }]}>
          <View style={styles.heroIcon}><Icon name="pot" size={110} /></View>
          <View style={styles.tools}>
            <RoundButton icon="back" label="Back" fill={color.cream} onPress={back} />
            <RoundButton icon="pencil" label="Edit this recipe" fill={color.cream} onPress={() => router.push({ pathname: '/edit-recipe', params: { id } })} />
          </View>
        </View>
      }
      header={
        <View style={styles.header}>
          <Title size={24} tint={color.paper}>{recipe.name}</Title>
          <Text size={19} weight="bold" tint={color.paper}>{madeText(recipe)}</Text>
          {recipe.credit && <CreditLine credit={recipe.credit} tint={color.paper} />}
        </View>
      }
      tab={<TwoTabs tabs={RECIPE_TABS} at={tab} onPick={setTab} />}
      footer={tab === 'ingredients' ? <Button label="Start cooking" onPress={() => setTab('steps')} /> : (
        <>
          {problem && <Notice>{words[problem]}</Notice>}
          <Button label={busy ? 'Saving…' : 'We cooked it'} busy={busy} onPress={() => run(async () => {
            const cooked = await backend.cookedIt(id);
            await refresh();
            router.push({ pathname: '/cooked', params: { recipe: id, cooked } });
          })} />
        </>
      )}
    >
      {tab === 'steps' ? <Steps steps={recipe.steps} /> : (
        <>
          <AtAGlance recipe={recipe} />
          <Ingredients recipe={recipe} />
          <Part is="sections">
            <Text size={18} style={{ paddingTop: 8 }}>{sections.length ? `In ${sections.map((s) => s.name).join(', ')}` : 'Not in a section yet'}</Text>
            <TextLink label="Change sections" onPress={() => router.push({ pathname: '/tabbed', params: { id, change: '1' } })} />
          </Part>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 244 },
  heroIcon: { position: 'absolute', left: 0, right: 0, bottom: 58, alignItems: 'center', opacity: 0.55 },
  tools: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  header: { paddingHorizontal: 20, paddingBottom: 14, gap: 4 },
});
