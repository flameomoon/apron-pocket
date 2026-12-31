import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { APP_NAME } from '../src/config';
import type { CodeFor } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, Field, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

const CODE_MIN = 6;

/** Asks for the code we just emailed. A code, not a link, so it can be read on any device and typed in here. */
export default function CheckEmail() {
  const { email = '', why = 'confirm' } = useLocalSearchParams<{ email: string; why: CodeFor }>();
  const { backend, refresh } = useSession();
  const entering = useTask();
  const sending = useTask();
  const [code, setCode] = useState('');
  const [again, setAgain] = useState(false);
  const reset = why === 'reset';
  const enter = () => entering.run(async () => {
    await backend.enterCode(email, code, why);
    if (reset) router.replace('/new-password'); else await refresh();
  });
  const problem = entering.problem ?? sending.problem;
  return (
    <Screen
      title="Check your email" back={() => goBack('/log-in')} tab="Code sent"
      footer={
        <Button
          kind="quiet" label={sending.busy ? 'Sending…' : again ? 'Sent again' : 'Send a new code'} disabled={again} busy={sending.busy}
          onPress={() => sending.run(async () => { await backend.sendCode(email, why); setCode(''); setAgain(true); })}
        />
      }
    >
      <View style={{ width: 72, height: 72, marginTop: 10, borderRadius: 22, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' }}><Icon name="mail" size={40} /></View>
      <Title>It’s on its way.</Title>
      <Text size={18}>{reset ? `If ${email} has an ${APP_NAME} account, you’ll get a code in a minute or two.` : `We sent a code to ${email}.`} Type it in here.</Text>
      <Field
        label="Code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} maxLength={10}
        keyboardType="number-pad" inputMode="numeric" autoComplete="one-time-code" textContentType="oneTimeCode"
        below={
          <View style={{ gap: 14 }}>
            {problem && <Notice>{words[problem]}</Notice>}
            <Button label={entering.busy ? 'Checking…' : reset ? 'Next' : 'Confirm my email'} disabled={code.length < CODE_MIN} busy={entering.busy} onPress={enter} />
          </View>
        }
      />
      {backend.isPreview && <Notice>This is a preview, so no email was sent. Type any 6 numbers.</Notice>}
      <Text size={18}>Nothing yet? Look in your spam folder.</Text>
    </Screen>
  );
}
