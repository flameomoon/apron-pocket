import { router } from 'expo-router';
import { useState } from 'react';
import { PASSWORD_MIN } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, PasswordField, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

/** Comes after the code from a reset email, which has already signed them in. */
export default function NewPassword() {
  const { backend, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [password, setPassword] = useState('');
  return (
    <Screen
      title="Set a new password" back={() => goBack('/log-in')} tab="Almost done"
      footer={
        <Button
          label={busy ? 'Saving…' : 'Save and log in'} disabled={password.length < PASSWORD_MIN} busy={busy}
          onPress={() => run(async () => { await backend.setPassword(password); await refresh(); router.replace('/'); })}
        />
      }
    >
      <Text size={18}>Pick something you don’t use anywhere else.</Text>
      <PasswordField label="New password" isNew value={password} onChangeText={setPassword} />
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}
