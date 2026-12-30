import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { sameSections, sectionFor, stillThere } from '../src/data/filing';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { SectionPills } from '../src/ui/section-pills';
import { words } from '../src/ui/words';

/** Shown after a new recipe is saved, and again from the recipe page to change its sections. */
export default function Tabbed() {
  const { id, change, into } = useLocalSearchParams<{ id: string; change?: string; into?: string }>();
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const recipe = kitchen!.recipes.find((r) => r.id === id);
  // A recipe started inside a section is filed there, and this offers any others.
  const home = sectionFor(kitchen!, into);
  const [picked, setPicked] = useState([...new Set([...(recipe?.sectionIds ?? []), ...(home ? [home.id] : [])])]);
  const leave = () => (change ? goBack('/kitchen') : router.replace({ pathname: '/kitchen', params: { section: home?.id } }));
  const done = () => run(async () => {
    const still = stillThere(kitchen!, picked);
    if (!sameSections(still, recipe!.sectionIds)) {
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
      {!change && <Title size={29}>It’s in your pocket.</Title>}
      <Text size={18}>{home ? `It’s in ${home.name}. Want it in any others?` : 'Which sections does it go in? It’s always in All.'}</Text>
      <SectionPills picked={picked} onPick={setPicked} />
    </Screen>
  );
}
