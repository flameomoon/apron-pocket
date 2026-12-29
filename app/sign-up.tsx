import { router } from 'expo-router';
import { View } from 'react-native';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Hero } from '../src/ui/art';
import { Button, Notice, Screen, Text, Title } from '../src/ui/kit';
import { WaysIn } from '../src/ui/ways-in';
import { words } from '../src/ui/words';

export default function SignUp() {
  const { backend, refresh } = useSession();
  const { busy, problem, run } = useTask();
  return (
    <Screen
      hero={<Hero />} tab="Been here before?"
      header={
        <View style={{ paddingHorizontal: 20, paddingBottom: 28, gap: 10 }}>
          <Title size={29} tint={color.paper}>Start your kitchen.</Title>
          <Text size={19} weight="bold" tint={color.paper}>Save your recipes and decide on dinner with the person you cook with.</Text>
          {problem && <Notice>{words[problem]}</Notice>}
          <View style={{ gap: 12, marginTop: 8 }}>
            <WaysIn busy={busy} onPick={(p) => run(async () => { if ((await backend.continueWith(p)) === 'done') await refresh(); })} />
            <Button label="Use my email" onPress={() => router.push('/create-account')} />
          </View>
        </View>
      }
    >
      <Button kind="quiet" label="Log in" onPress={() => router.push('/log-in')} />
    </Screen>
  );
}
