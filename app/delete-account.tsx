import { useState } from 'react';
import { APP_NAME } from '../src/config';
import { forgetWriting } from '../src/data/writing';
import { useSession, useTask } from '../src/session';
import { Button, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function DeleteAccount() {
  const { backend, kitchen, person, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [appleLeft, setAppleLeft] = useState(false);
  const remove = () => run(async () => {
    const result = await backend.deleteAccount();
    if (result === 'cancelled') return;
    if (kitchen) await forgetWriting(kitchen.id);
    // Refreshing leaves this screen, so it waits until they've read what's left to do.
    if (result === 'apple-left') setAppleLeft(true); else await refresh();
  });

  if (appleLeft) {
    return (
      <Screen title="Account deleted" tab="One thing left" footer={<Button label="Done" busy={busy} onPress={() => run(async () => { await refresh(); })} />}>
        <Title>Your account is gone.</Title>
        <Text size={18}>We couldn’t end the connection to your Apple Account from here. To end it, open Settings on your iPhone, tap your name, then Sign in with Apple. Choose {APP_NAME} and tap Delete.</Text>
        {problem && <Notice>{words[problem]}</Notice>}
      </Screen>
    );
  }
  return (
    <Screen
      title="Delete my account" back={() => goBack('/settings')} tab="Before you go"
      footer={
        <>
          <Button label={busy ? 'Deleting…' : 'Delete my account'} busy={busy} onPress={remove} />
          <Button kind="quiet" label="Keep my account" onPress={() => goBack('/settings')} />
        </>
      }
    >
      <Title>This can’t be undone.</Title>
      <Text size={18}>Your name and email are erased.</Text>
      {kitchen && <Text size={18}>If another cook shares {kitchen.name}, the kitchen and its recipes stay with them. If you’re the only cook, the kitchen is deleted too.</Text>}
      {person!.apple && <Text size={18}>Apple will ask you to confirm it’s you. That also ends the connection to your Apple Account.</Text>}
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}
