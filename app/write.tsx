import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { saveNew, sectionFor } from '../src/data/filing';
import { emptyForm, isEmptyForm, type RecipeForm as Form } from '../src/data/recipes';
import { forgetWriting, keepWriting, unfinished } from '../src/data/writing';
import { useSession } from '../src/session';
import { goBack, Text, TextLink } from '../src/ui/kit';
import { RecipeForm } from '../src/ui/recipe-form';

export default function Write() {
  const { backend, refresh, ...session } = useSession();
  const { into } = useLocalSearchParams<{ into?: string }>();
  const kitchen = session.kitchen!;
  const kitchenId = kitchen.id;
  const [form, setForm] = useState<Form | null>(null);
  const [pickedUp, setPickedUp] = useState(false);
  useEffect(() => {
    unfinished(kitchenId).then((found) => { setForm(found ?? emptyForm()); setPickedUp(!!found); });
  }, [kitchenId]);
  if (!form) return null;

  const change = (next: Form) => {
    setForm(next);
    if (isEmptyForm(next)) forgetWriting(kitchenId); else keepWriting(kitchenId, next);
  };
  return (
    <RecipeForm
      title="Write a recipe" form={form} onChange={change} credit={null} saveLabel="Save to our recipes" into={sectionFor(kitchen, into)?.name} onBack={() => goBack('/kitchen')}
      note={pickedUp && (
        <>
          <Text size={18}>Here’s the recipe you started. It’s kept on this phone until you save it.</Text>
          <TextLink label="Start over" onPress={() => { change(emptyForm()); setPickedUp(false); }} />
        </>
      )}
      onSave={async (recipe) => {
        const id = await saveNew(backend, kitchen, recipe, into);
        await forgetWriting(kitchenId);
        await refresh();
        router.replace({ pathname: '/tabbed', params: { id, into } });
      }}
    />
  );
}
