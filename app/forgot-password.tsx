import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { APP_NAME, LATER } from '../src/config';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Button, Field, goBack, Notice, Screen, Text, TextLink } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function ForgotPassword() {
  const { backend } = useSession();
  const { busy, problem, run } = useTask();
  const [email, setEmail] = useState('');
  const send = () => run(async () => {
    await backend.sendCode(email, 'reset');
    router.push({ pathname: '/check-email', params: { email: email.trim(), why: 'reset' } });
  });
  return (
    <Screen
      title="Forgot password" back={() => goBack('/log-in')} tab="It happens"
      footer={<Button label={busy ? 'Sending…' : 'Send me a code'} disabled={!/^\S+@\S+\.\S+$/.test(email.trim())} busy={busy} onPress={send} />}
    >
      <Text size={18}>Tell us your email and we’ll send you a code to set a new password.</Text>
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
      {problem && <Notice>{words[problem]}</Notice>}
      <View style={{ padding: 16, borderRadius: 20, backgroundColor: color.pale }}>
        <Text>Signed up with {LATER ? 'Apple or Google' : 'Apple'}? You don’t have an {APP_NAME} password.</Text>
        <TextLink label="Go back and use that button" onPress={() => goBack('/log-in')} />
      </View>
    </Screen>
  );
}
