import { router } from 'expo-router';
import { useState } from 'react';
import { LATER } from '../src/config';
import { readCode } from '../src/data/invites';
import { AppError, type Invite } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { Button, Field, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function Join() {
  const { backend, kitchen, visiting, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [typed, setTyped] = useState('');
  const [invite, setInvite] = useState<Invite | null>(null);
  const back = () => goBack(!LATER && kitchen ? '/kitchen' : kitchen || visiting.length ? '/friends' : '/name-kitchen');
  const code = readCode(typed);

  if (!invite) {
    return (
      <Screen
        title="Join a kitchen" back={back} tab="Your invite"
        footer={<Button label={busy ? 'Checking…' : 'Next'} disabled={!code} busy={busy} onPress={() => run(async () => {
          const found = await backend.lookAtInvite(code);
          if (found.role === 'guest' && !LATER) throw new AppError('invite-over');
          setInvite(found);
        })} />}
      >
        <Field plain label="Invite code" value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} />
        <Text size={18}>Type the code from your invite, or paste the whole message.</Text>
        {problem && <Notice>{words[problem]}</Notice>}
      </Screen>
    );
  }

  const cook = !LATER || invite.role === 'cook';
  const join = () => run(async () => {
    const id = await backend.acceptInvite(code);
    await refresh();
    // Going back from the kitchen shouldn't return to the invite, or to naming a kitchen.
    if (router.canDismiss()) router.dismissAll();
    router.replace(cook ? '/kitchen' : '/friends');
    if (!cook) router.push({ pathname: '/visit', params: { id } });
  });
  return (
    <Screen
      title="You’re invited" back={() => setInvite(null)} tab={!LATER || cook ? 'You’ll be a cook' : 'You’ll be a guest'}
      footer={<><Button label={busy ? 'Joining…' : `Join ${invite.kitchen}`} busy={busy} onPress={join} /><Button kind="quiet" label="Not now" onPress={back} /></>}
    >
      <Title>{!LATER || cook ? `${invite.from || 'A friend'} wants to cook with you.` : `${invite.from || 'A friend'} invited you to ${invite.kitchen}.`}</Title>
      <Text size={18}>{!LATER || cook ? `Add recipes to ${invite.kitchen} together, and edit what’s there.` : 'Look around and see every recipe. Only their cooks can change things.'}</Text>
      <Text size={18}>{!LATER || cook ? 'Everyone in the kitchen sees what you add, and its cooks see your name.' : 'Their cooks can see your name.'}</Text>
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}
