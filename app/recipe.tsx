import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { madeText } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { DishHero, PhotoSheet } from '../src/ui/dish-photo';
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
  const { problem: photoProblem, run: savePhoto } = useTask();
  const inset = useSafeAreaInsets();
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [picking, setPicking] = useState(false);
  const recipe = kitchen.recipes.find((r) => r.id === id);
  const back = () => goBack('/kitchen');
  if (!recipe) return <Screen title="Recipe" back={back} tab="Not here"><Text size={18}>This recipe isn’t in your kitchen anymore.</Text></Screen>;

  const sections = kitchen.sections.filter((s) => recipe.sectionIds.includes(s.id));
  return (
    <>
    <Screen
      hero={
        <View style={[styles.hero, { paddingTop: Math.max(inset.top, 20) + 8 }]}>
          <DishHero photo={recipe.photo} name={recipe.name} tint={sections[0]?.color} />
          <View style={styles.tools}>
            <RoundButton icon="back" label="Back" fill={color.cream} onPress={back} />
            <View style={{ flex: 1 }} />
            {!recipe.photo && (
              <Pressable accessibilityRole="button" accessibilityLabel="Add a photo" onPress={() => setPicking(true)} style={styles.addPhoto}>
                <Icon name="camera" />
                <Text weight="heavy" maxFontSizeMultiplier={1.5}>Add a photo</Text>
              </Pressable>
            )}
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
      {photoProblem && <Notice>{words[photoProblem]}</Notice>}
    </Screen>
    {picking && (
      <PhotoSheet
        photo={recipe.photo} onClose={() => setPicking(false)}
        onChange={(photo) => savePhoto(async () => { await backend.changeRecipe(id, { ...recipe, photo }); await refresh(); })}
      />
    )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { height: 300 },
  tools: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  addPhoto: { minHeight: 46, paddingLeft: 13, paddingRight: 16, borderRadius: 23, backgroundColor: color.cream, flexDirection: 'row', alignItems: 'center', gap: 8 },
  header: { paddingHorizontal: 20, paddingBottom: 14, gap: 4 },
});
