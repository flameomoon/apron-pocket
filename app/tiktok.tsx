import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { saveNew, sectionFor } from '../src/data/filing';
import { emptyForm, type RecipeForm as Form } from '../src/data/recipes';
import type { Credit } from '../src/data/types';
import { creditForLink } from '../src/import/link';
import { useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { RecipeForm } from '../src/ui/recipe-form';

/** The link gives the credit, and the recipe is typed in. "bring-in" takes over once the app can read recipes. */
export default function TikTok() {
  const { into } = useLocalSearchParams<{ into?: string }>();
  const { backend, refresh, kitchen } = useSession();
  const { busy, run } = useTask();
  const [link, setLink] = useState('');
  const [badLink, setBadLink] = useState(false);
  const [credit, setCredit] = useState<Credit | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);

  if (credit) {
    return (
      <RecipeForm
        title="Write a recipe" form={form} onChange={setForm} credit={credit} saveLabel="Save to our recipes" into={sectionFor(kitchen!, into)?.name}
        // What was typed is kept for when they come back from the link.
        onBack={() => setCredit(null)}
        onSave={async (recipe) => {
          const id = await saveNew(backend, kitchen!, recipe, into);
          await refresh();
          router.replace({ pathname: '/tabbed', params: { id, into } });
        }}
      />
    );
  }
  return (
    <Screen
      title="TikTok" back={() => goBack('/kitchen')} tab="From TikTok"
      footer={<Button label={busy ? 'Looking…' : 'Next'} busy={busy} disabled={!link.trim()} onPress={() => run(async () => {
        const found = await creditForLink('tiktok', link);
        setBadLink(!found);
        setCredit(found);
      })} />}
    >
      <Text size={18}>Paste the link and we’ll credit whoever made it. Then you type in the recipe.</Text>
      <Field
        label="TikTok link" value={link} onChangeText={(t) => { setLink(t); setBadLink(false); }}
        autoCapitalize="none" autoCorrect={false} keyboardType="url" inputMode="url" placeholder="tiktok.com/@name/video/…"
      />
      {badLink && <Notice>We can’t tell who made this one. Check that it’s a TikTok link, and use the full one from your browser if you have it.</Notice>}
    </Screen>
  );
}
