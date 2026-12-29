import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { PASSWORD_MIN } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, PasswordField, Screen, Text, TextLink } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function NewPassword() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { backend, refresh } = useSession();
  const link = useTask();
  const save = useTask();
  const [open, setOpen] = useState(backend.isPreview);
  const [password, setPassword] = useState('');
  const used = useRef(false);

  // A reset link works once, so it must not be opened again if this screen redraws.
  useEffect(() => {
    if (used.current || !code) return;
    used.current = true;
    link.run(async () => { await backend.openResetLink(code); setOpen(true); });
  }, [backend, code, link]);

  const problem = save.problem ?? link.problem ?? (!open && !code ? 'link-expired' : null);
  return (
    <Screen
      title="Set a new password" back={() => goBack('/log-in')} tab="Almost done"
      footer={
        <Button
          label={save.busy ? 'Saving…' : 'Save and log in'} disabled={!open || password.length < PASSWORD_MIN} busy={save.busy}
          onPress={() => save.run(async () => { await backend.setPassword(password); await refresh(); router.replace(backend.isPreview ? '/log-in' : '/'); })}
        />
      }
    >
      <Text size={18}>Pick something you don’t use anywhere else.</Text>
      <PasswordField label="New password" isNew value={password} onChangeText={setPassword} />
      {problem && <Notice>{words[problem]}</Notice>}
      {!open && problem === 'link-expired' && <TextLink label="Send me a new link" onPress={() => router.replace('/forgot-password')} />}
    </Screen>
  );
}
