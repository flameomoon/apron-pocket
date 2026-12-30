import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { APP_NAME, EMAIL_SIGN_IN } from '../src/config';
import { useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, PasswordField, Screen, Text, TextLink } from '../src/ui/kit';
import { WaysIn } from '../src/ui/ways-in';
import { words } from '../src/ui/words';

export default function LogIn() {
  const { backend, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const logIn = () => run(async () => { await backend.logIn(email, password); await refresh(); });

  return (
    <Screen
      title="Welcome back" back={() => goBack('/sign-up')} tab="Or use your email"
      header={
        <View style={{ paddingHorizontal: 20, paddingBottom: 30, gap: 12 }}>
          {problem === 'provider-unfinished' && <Notice>{words[problem]}</Notice>}
          <WaysIn busy={busy} onPick={(p) => run(async () => { if ((await backend.continueWith(p)) === 'done') await refresh(); })} />
        </View>
      }
      footer={
        <>
          <Button label={busy ? 'Logging in…' : 'Log in'} disabled={!email.trim() || !password} busy={busy} onPress={logIn} />
          {EMAIL_SIGN_IN && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
              <Text>New to {APP_NAME}?</Text><TextLink label="Sign up" onPress={() => router.replace('/sign-up')} />
            </View>
          )}
        </>
      }
    >
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
      <PasswordField label="Password" value={password} onChangeText={setPassword} />
      {problem && problem !== 'provider-unfinished' && <Notice>{words[problem]}</Notice>}
      {EMAIL_SIGN_IN && <TextLink label="Forgot password?" onPress={() => router.push('/forgot-password')} />}
    </Screen>
  );
}
