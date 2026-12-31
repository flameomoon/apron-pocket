import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { madeText } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { HEADER_SHAPE } from '../src/ui/crop-photo';
import { DishHero, PhotoSheet } from '../src/ui/dish-photo';
import { Button, goBack, Notice, RoundButton, Screen, Text, TextLink, Title } from '../src/ui/kit';
import { Part } from '../src/ui/part';
import { AtAGlance, CreditLine, Ingredients, Steps } from '../src/ui/recipe-view';
import { RECIPE_TABS, TwoTabs } from '../src/ui/section-strip';
import { words } from '../src/ui/words';

export default function RecipePage() {
  const { id, visiting } = useLocalSearchParams<{ id: string; visiting?: string }>();
  const { backend, refresh, ...session } = useSession();
  const kitchen = visiting ? session.visiting.find((k) => k.id === visiting) : session.kitchen;
  const { busy, problem, run } = useTask();
  const { problem: photoProblem, run: savePhoto } = useTask();
  const inset = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [picking, setPicking] = useState(false);
  const recipe = kitchen?.recipes.find((r) => r.id === id);
  const back = () => goBack(visiting ? '/friends' : '/kitchen');
  if (!kitchen || !recipe) return <Screen title="Recipe" back={back} tab="Not here"><Text size={18}>This recipe isn’t here anymore.</Text></Screen>;

  const sections = kitchen.sections.filter((s) => recipe.sectionIds.includes(s.id));
  const tools = (
    <View style={styles.tools}>
      <RoundButton icon="back" label="Back" fill={color.cream} onPress={back} />
      <View style={{ flex: 1 }} />
      {!visiting && !recipe.photo && <RoundButton icon="camera" label="Add a photo" fill={color.cream} onPress={() => setPicking(true)} />}
      {!visiting && <RoundButton icon="pencil" label="Edit this recipe" fill={color.cream} onPress={() => router.push({ pathname: '/edit-recipe', params: { id } })} />}
    </View>
  );
  return (
    <>
    <Screen
      // Without a photo the title moves up to the top, so there's no empty space above it.
      hero={recipe.photo ? (
        <View style={{ height: Math.round(Math.min(width, 440) / HEADER_SHAPE), paddingTop: Math.max(inset.top, 20) + 8 }}>
          <DishHero photo={recipe.photo} name={recipe.name} />
          <View style={{ paddingHorizontal: 16 }}>{tools}</View>
        </View>
      ) : undefined}
      header={
        <View style={styles.header}>
          {!recipe.photo && <View style={{ marginHorizontal: -4, marginBottom: 14 }}>{tools}</View>}
          <Title size={24} tint={color.paper}>{recipe.name}</Title>
          <Text size={19} weight="bold" tint={color.paper}>{madeText(recipe)}</Text>
          {recipe.credit && <CreditLine credit={recipe.credit} tint={color.paper} />}
        </View>
      }
      tab={<TwoTabs tabs={RECIPE_TABS} at={tab} onPick={setTab} />}
      footer={tab === 'ingredients' ? <Button label="Start cooking" onPress={() => setTab('steps')} /> : visiting ? undefined : (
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
      {tab === 'steps' ? <Steps steps={recipe.steps} ingredients={recipe.ingredients} /> : (
        <>
          <AtAGlance recipe={recipe} />
          <Ingredients recipe={recipe} />
          <Part is="sections">
            <Text size={18} style={{ paddingTop: 8 }}>{sections.length ? `In ${sections.map((s) => s.name).join(', ')}` : 'Not in a section yet'}</Text>
            {!visiting && <TextLink label="Change sections" onPress={() => router.push({ pathname: '/tabbed', params: { id, change: '1' } })} />}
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
  tools: { flexDirection: 'row', gap: 8 },
  header: { paddingHorizontal: 20, paddingBottom: 14, gap: 4 },
});
