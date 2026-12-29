import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PASSWORD_MIN } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, PasswordField, Screen, Text, TextLink } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function CreateAccount() {
  const { backend, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const complete = !!name.trim() && /^\S+@\S+\.\S+$/.test(email.trim()) && password.length >= PASSWORD_MIN;

  const submit = () => run(async () => {
    if ((await backend.signUp(name, email, password)) === 'confirm-email') {
      router.push({ pathname: '/check-email', params: { email: email.trim(), why: 'confirm' } });
    } else await refresh();
  });

  return (
    <Screen
      title="Create your account" back={() => goBack('/sign-up')} tab="About you"
      footer={
        <>
          <Button label={busy ? 'Creating…' : 'Create account'} disabled={!complete} busy={busy} onPress={submit} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Text>Have an account?</Text><TextLink label="Log in" onPress={() => router.replace('/log-in')} />
          </View>
        </>
      }
    >
      <Field label="Your name" value={name} onChangeText={setName} placeholder="Like Alex" autoComplete="name" textContentType="name" maxLength={80} />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      {problem && <Notice>{words[problem]}</Notice>}
      <PasswordField label="Password" isNew value={password} onChangeText={setPassword} />
    </Screen>
  );
}
