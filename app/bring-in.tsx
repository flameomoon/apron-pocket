import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { LATER } from '../src/config';
import { saveNew, sectionFor } from '../src/data/filing';
import { amountText, emptyForm, fromForm, toForm, type RecipeForm as Form } from '../src/data/recipes';
import type { Credit, RecipeDraft } from '../src/data/types';
import { exampleRecipe } from '../src/import/example';
import { creditForLink } from '../src/import/link';
import { useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { GoesIn, RecipeForm } from '../src/ui/recipe-form';
import { AtAGlance, CreditLine, Ingredients, Steps } from '../src/ui/recipe-view';
import { words } from '../src/ui/words';

const ways = {
  camera: { title: 'Take a photo', tab: 'Card or cookbook', plan: 'Take a picture of a recipe card or cookbook page, and the app will write it out for you.' },
  photos: { title: 'Your photos', tab: 'From a picture', plan: 'Pick a picture or screenshot of a recipe, and the app will write it out for you.' },
  file: { title: 'A file', tab: 'From a file', plan: 'Pick a PDF of a recipe, and the app will write it out for you.' },
  website: { title: 'A website', tab: 'From a website', plan: 'Paste the link and we’ll write out the recipe, with credit to the site.' },
  tiktok: { title: 'TikTok', tab: 'From TikTok', plan: 'Paste the link and we’ll credit whoever made it. ' + (LATER ? 'Then add a screenshot of the recipe.' : 'Then you type in the recipe.') },
} as const;

/** Every import ends at "Does this look right?" before anything is saved. */
export default function BringIn() {
  const { from, into } = useLocalSearchParams<{ from: string; into?: string }>();
  const way = !LATER ? 'tiktok' : from in ways ? (from as keyof typeof ways) : 'photos';
  const needsLink = way === 'website' || way === 'tiktok';
  const { backend, refresh, kitchen } = useSession();
  const { busy, problem, run } = useTask();
  const [link, setLink] = useState('');
  const [badLink, setBadLink] = useState(false);
  const [credit, setCredit] = useState<Credit | null>(null);
  const [found, setFound] = useState<RecipeDraft | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [typing, setTyping] = useState(false);
  const { title, tab, plan } = ways[way];

  const save = async (recipe: RecipeDraft) => {
    const id = await saveNew(backend, kitchen!, recipe, into);
    await refresh();
    router.replace({ pathname: '/tabbed', params: { id, into } });
  };

  if (typing) {
    return (
      <RecipeForm
        title={found ? 'Fix the recipe' : 'Write a recipe'} form={form} onChange={setForm} credit={credit} saveLabel="Save to our recipes" into={sectionFor(kitchen!, into)?.name} onSave={save}
        // What was typed is kept either way: in the check, or in the form for when it's opened again.
        onBack={() => { if (found) setFound(fromForm(form, credit)); if (!LATER) setCredit(null); setTyping(false); }}
      />
    );
  }

  if (found) {
    const blanks = [!found.total && 'the time', !found.serves && 'how many it serves', ...found.ingredients.filter((i) => !amountText(i)).map((i) => `how much ${i.name.toLowerCase()}`)].filter(Boolean);
    return (
      <Screen
        title={found.name || 'No name yet'} back={() => setFound(null)} tab="Does this look right?"
        footer={
          <>
            {problem && <Notice>{words[problem]}</Notice>}
            <Button label={busy ? 'Saving…' : 'Save to our recipes'} busy={busy} disabled={!found.name} onPress={() => run(() => save(found))} />
            <Button kind="quiet" label="Edit" onPress={() => { setForm(toForm(found)); setTyping(true); }} />
          </>
        }
      >
        <Notice>This is a made-up recipe. The app can’t read real ones yet, so this only shows how it will feel.</Notice>
        {blanks.length > 0 && <Text size={18}>We couldn’t read {blanks.join(', ')}. Tap Edit to fill it in, or leave it blank.</Text>}
        {sectionFor(kitchen!, into) && <GoesIn section={sectionFor(kitchen!, into)!.name} />}
        <AtAGlance recipe={found} />
        <Ingredients recipe={found} />
        <Steps steps={found.steps} />
        {found.credit && <CreditLine credit={found.credit} />}
      </Screen>
    );
  }

  if (needsLink && !credit) {
    return (
      <Screen
        title={title} back={() => goBack('/kitchen')} tab={tab}
        footer={<Button label={busy ? 'Looking…' : 'Next'} busy={busy} disabled={!link.trim()} onPress={() => run(async () => {
          const next = await creditForLink(way, link);
          setBadLink(!next);
          setCredit(next);
          // Nothing reads the recipe in version 1, so the link goes straight to typing.
          if (next && !LATER) setTyping(true);
        })} />}
      >
        <Text size={18}>{plan}</Text>
        <Field
          label={way === 'tiktok' ? 'TikTok link' : 'Website link'} value={link} onChangeText={(t) => { setLink(t); setBadLink(false); }}
          autoCapitalize="none" autoCorrect={false} keyboardType="url" inputMode="url" placeholder={way === 'tiktok' ? 'tiktok.com/@name/video/…' : 'example.com/recipe'}
        />
        {badLink && <Notice>{way === 'tiktok' ? 'We can’t tell who made this one. Check that it’s a TikTok link, and use the full one from your browser if you have it.' : 'That doesn’t look like a website link. Check it and try again.'}</Notice>}
      </Screen>
    );
  }
  return (
    <Screen
      title={title} back={() => (credit ? setCredit(null) : goBack('/kitchen'))} tab={tab}
      footer={
        <>
          {backend.isPreview && <Button label="Try it with a pretend recipe" onPress={() => { setFound(exampleRecipe(credit)); }} />}
          <Button kind={backend.isPreview ? 'quiet' : 'main'} label="Type it in myself" onPress={() => setTyping(true)} />
        </>
      }
    >
      {credit ? (
        <>
          <Title>Credit added.</Title>
          <CreditLine credit={credit} />
          <Text size={18}>{way === 'tiktok' ? 'Next, you’ll add a screenshot of the recipe, and the app will write it out.' : 'Next, the app will read the recipe from the page.'}</Text>
        </>
      ) : <Text size={18}>{plan}</Text>}
      <Notice>The app can’t read recipes for you yet. That part comes later.</Notice>
    </Screen>
  );
}
