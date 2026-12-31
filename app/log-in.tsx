import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { APP_NAME } from '../src/config';
import { problemOf, useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, PasswordField, Screen, Text, TextLink } from '../src/ui/kit';
import { WaysIn } from '../src/ui/ways-in';
import { words } from '../src/ui/words';

export default function LogIn() {
  const { backend, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const logIn = () => run(async () => {
    try { await backend.logIn(email, password); } catch (e) {
      if (problemOf(e) !== 'confirm-first') throw e;
      // They made an account but never entered the code. If a new one can't go out yet, the last one may still work.
      await backend.sendCode(email, 'confirm').catch(() => {});
      return router.push({ pathname: '/check-email', params: { email: email.trim(), why: 'confirm' } });
    }
    await refresh();
  });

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
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Text>New to {APP_NAME}?</Text><TextLink label="Sign up" onPress={() => goBack('/sign-up')} />
          </View>
        </>
      }
    >
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" />
      <PasswordField label="Password" value={password} onChangeText={setPassword} />
      {problem && problem !== 'provider-unfinished' && <Notice>{words[problem]}</Notice>}
      <TextLink label="Forgot password?" onPress={() => router.push('/forgot-password')} />
    </Screen>
  );
}
