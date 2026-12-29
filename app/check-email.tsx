import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { APP_NAME } from '../src/config';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function CheckEmail() {
  const { email = '', why } = useLocalSearchParams<{ email: string; why: 'reset' | 'confirm' }>();
  const { backend } = useSession();
  const { busy, problem, run } = useTask();
  const [again, setAgain] = useState(false);
  const reset = why !== 'confirm';
  return (
    <Screen
      title="Check your email" back={() => goBack('/log-in')} tab="Link sent"
      footer={
        <>
          {backend.isPreview && reset && <Button label="Preview: open the link" onPress={() => router.push('/new-password')} />}
          {reset
            ? <Button kind="quiet" label={again ? 'Sent again' : 'Send it again'} disabled={again} busy={busy} onPress={() => run(async () => { await backend.sendReset(email); setAgain(true); })} />
            : <Button label="Log in" onPress={() => router.replace('/log-in')} />}
        </>
      }
    >
      <View style={{ width: 96, height: 96, marginTop: 10, borderRadius: 28, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' }}><Icon name="mail" size={52} /></View>
      <Title>It’s on its way.</Title>
      <Text size={18}>
        {reset
          ? `If ${email} has a ${APP_NAME} account, you’ll get a link in a minute or two. It works for one hour.`
          : `We sent a link to ${email}. Tap it to confirm your email, then come back and log in.`}
      </Text>
      <Text size={18}>Nothing yet? Look in your spam folder.</Text>
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}
