import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { LATER } from '../src/config';
import { INVITE_DAYS, inviteText, showCode } from '../src/data/invites';
import type { Role } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, Card, goBack, Notice, Screen, Text, Title } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function InviteSomeone() {
  const { backend, ...session } = useSession();
  const kitchen = session.kitchen!;
  const { busy, problem, run } = useTask();
  const [role, setRole] = useState<Role>(LATER ? 'guest' : 'cook');
  const [code, setCode] = useState<string | null>(null);
  const back = () => goBack('/kitchen');

  if (code) {
    // Closing the share sheet, or a browser without one, leaves the code on screen to read out.
    const send = () => { Share.share({ message: inviteText(kitchen.name, role, code) }).catch(() => {}); };
    return (
      <Screen
        title="Send the invite" back={back} tab={!LATER || role === 'cook' ? 'For a cook' : 'For a guest'}
        footer={<><Button label="Send it" onPress={send} /><Button kind="quiet" label="Done" onPress={back} /></>}
      >
        <Title>Here’s their code.</Title>
        <Card style={styles.code}><Title size={29} accessibilityRole="text" accessibilityLabel={code.split('').join(' ')} selectable adjustsFontSizeToFit numberOfLines={1}>{showCode(code)}</Title></Card>
        <Text size={18}>They open the app, tap “I have an invite” and enter it. It lets one person in, and lasts {INVITE_DAYS} days.</Text>
        {backend.isPreview && <Notice>This is a preview, so the code only works on this phone. To try it, sign out, make a second account{LATER ? '' : ' with another email'} and enter the code there.</Notice>}
      </Screen>
    );
  }

  const make = () => run(async () => { setCode(await backend.makeInvite(kitchen.id, role)); });
  const choice = (is: Role, title: string, note: string) => (
    <Pressable accessibilityRole="radio" accessibilityLabel={`${title}. ${note}`} accessibilityState={{ checked: role === is }} aria-checked={role === is} onPress={() => setRole(is)} style={[styles.role, role === is && styles.picked]}>
      <View style={styles.words}><Text size={20} weight="heavy">{title}</Text><Text>{note}</Text></View>
      <View style={[styles.dot, role === is && { backgroundColor: color.orange }]}>{role === is && <Icon name="check" size={20} />}</View>
    </Pressable>
  );
  if (!LATER) {
    return (
      <Screen
        title="Invite someone" back={back} tab="To cook with you"
        footer={<Button label={busy ? 'Making it…' : 'Make an invite'} busy={busy} onPress={make} />}
      >
        <Title>Share {kitchen.name}.</Title>
        <Text size={18}>They’ll add recipes with you, and can edit or remove what’s there. Good for a partner or roommate.</Text>
        {problem && <Notice>{words[problem]}</Notice>}
      </Screen>
    );
  }
  return (
    <Screen
      title="Invite someone" back={back} tab="They’ll join as"
      footer={<Button label={busy ? 'Making it…' : role === 'cook' ? 'Make a cook invite' : 'Make a guest invite'} busy={busy} onPress={make} />}
    >
      <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
        {choice('guest', 'A guest', 'Sees every recipe, but can’t change anything.')}
        {choice('cook', 'A cook', 'Adds recipes with you, and can edit or remove what’s there. Good for a partner or roommate.')}
      </View>
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  role: { padding: 18, borderRadius: 24, backgroundColor: color.paper, flexDirection: 'row', alignItems: 'center', gap: 14 },
  picked: { backgroundColor: color.peach },
  words: { flex: 1, gap: 4 },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.tan, alignItems: 'center', justifyContent: 'center' },
  code: { paddingVertical: 22, alignItems: 'center' },
});
