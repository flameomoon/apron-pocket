import { forgetWriting } from '../src/data/writing';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function DeleteAccount() {
  const { backend, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  return (
    <Screen
      title="Delete my account" back={() => goBack('/settings')} tab="Before you go"
      footer={
        <>
          <Button label={busy ? 'Deleting…' : 'Delete my account'} busy={busy} onPress={() => run(async () => { await backend.deleteAccount(); if (kitchen) await forgetWriting(kitchen.id); await refresh(); })} />
          <Button kind="quiet" label="Keep my account" onPress={() => goBack('/settings')} />
        </>
      }
    >
      <Title>This can’t be undone.</Title>
      <Text size={18}>Your name and email are erased.</Text>
      {kitchen && <Text size={18}>If another cook shares {kitchen.name}, the kitchen and its recipes stay with them. If you’re the only cook, the kitchen is deleted too.</Text>}
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}
