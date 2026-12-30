import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LATER } from '../src/config';
import { KITCHEN_NAME_MAX } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Hero } from '../src/ui/art';
import { Button, Field, goBack, Notice, Pill, Screen, Text, TextLink, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

const IDEAS = ['Sunday Table', 'The Late Supper', 'Two Forks'];

export default function NameKitchen() {
  const { backend, kitchen, visiting, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [name, setName] = useState(kitchen?.name ?? '');
  const save = () => run(async () => {
    if (kitchen) await backend.renameKitchen(kitchen.id, name);
    else await backend.createKitchen(name);
    await refresh();
    if (kitchen) goBack('/settings');
    else router.replace('/kitchen');
  });
  return (
    <Screen
      hero={kitchen ? undefined : <Hero height={230} />} tab="Kitchen name"
      title={kitchen ? 'Rename your kitchen' : undefined} back={kitchen ? () => goBack('/settings') : undefined}
      header={kitchen ? undefined : <View style={{ paddingHorizontal: 20, paddingBottom: 26 }}><Title size={27} tint={color.paper}>What’s your kitchen called?</Title></View>}
      footer={<Button label={busy ? 'Saving…' : kitchen ? 'Save name' : 'Next'} disabled={!name.trim()} busy={busy} onPress={save} />}
    >
      <Field plain label="Kitchen name" value={name} onChangeText={setName} maxLength={KITCHEN_NAME_MAX} autoCapitalize="words" />
      {problem && <Notice>{words[problem]}</Notice>}
      <Text weight="bold">Or start with one of these</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {IDEAS.map((idea) => <Pill key={idea} label={idea} picked={name === idea} onPress={() => setName(idea)} />)}
      </View>
      <Text>{LATER ? 'Friends see' : 'Whoever you cook with sees'} this name when you invite them. You can change it any time.</Text>
      {!kitchen && (visiting.length
        ? <TextLink label="Not now" onPress={() => goBack('/friends')} />
        : (
          <>
            <TextLink label="I have an invite" onPress={() => router.push('/join')} />
            <TextLink label="Your account" onPress={() => router.push('/settings')} />
          </>
        ))}
    </Screen>
  );
}
