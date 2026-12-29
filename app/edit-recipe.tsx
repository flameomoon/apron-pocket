import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { sameSections, stillThere } from '../src/data/filing';
import { toForm } from '../src/data/recipes';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Button, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { RecipeForm } from '../src/ui/recipe-form';
import { SectionPills } from '../src/ui/section-pills';
import { words } from '../src/ui/words';

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const recipe = kitchen!.recipes.find((r) => r.id === id);
  const [start] = useState(() => (recipe ? toForm(recipe) : null));
  const [form, setForm] = useState(start);
  const [sectionIds, setSectionIds] = useState(recipe?.sectionIds ?? []);
  const [asking, setAsking] = useState<'leave' | 'remove' | null>(null);
  const back = () => goBack('/kitchen');
  if (!recipe || !form) return <Screen title="Recipe" back={back} tab="Not here"><Text size={18}>This recipe isn’t in your kitchen anymore.</Text></Screen>;

  const ask = asking && (
    <View accessibilityLiveRegion="polite" style={styles.ask}>
      <Text size={18} weight="bold">{asking === 'leave' ? 'Leave without saving your changes?' : `Remove ${recipe.name}? This can’t be undone.`}</Text>
      {asking === 'leave'
        ? <Button label="Leave without saving" onPress={back} />
        : <Button label={busy ? 'Removing…' : 'Remove it'} busy={busy} onPress={() => run(async () => {
            await backend.removeRecipe(id);
            router.dismissTo('/kitchen');
            await refresh();
          })} />}
      <Button kind="quiet" label={asking === 'leave' ? 'Keep editing' : 'Keep it'} onPress={() => setAsking(null)} />
      {problem && <Notice>{words[problem]}</Notice>}
    </View>
  );
  return (
    <RecipeForm
      title="Edit recipe" form={form} onChange={setForm} credit={recipe.credit} saveLabel="Save changes"
      onBack={() => (JSON.stringify(form) === JSON.stringify(start) && sameSections(stillThere(kitchen!, sectionIds), recipe.sectionIds) ? back() : setAsking('leave'))}
      note={asking === 'leave' && ask}
      sections={<SectionPills picked={sectionIds} onPick={setSectionIds} />}
      extra={asking === 'remove' ? ask : <Button kind="quiet" label="Remove this recipe" onPress={() => setAsking('remove')} />}
      onSave={async (changed) => {
        await backend.changeRecipe(id, changed);
        const chosen = stillThere(kitchen!, sectionIds);
        if (!sameSections(chosen, recipe.sectionIds)) await backend.setRecipeSections(id, chosen);
        await refresh();
        back();
      }}
    />
  );
}

const styles = StyleSheet.create({ ask: { padding: 16, gap: 10, borderRadius: 20, backgroundColor: color.pale } });
