import { router, useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { APP_NAME, TAGLINE } from '../src/config';
import { problemOf, useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon, Logo } from '../src/ui/art';
import { Button, Screen, Text, Title } from '../src/ui/kit';

/** Long enough to read the tagline. */
const SPLASH = 1800;
// Shown once each time the app opens. Someone who signs out goes straight on.
let shown = false;

export default function Splash() {
  const { person, kitchen, visiting, loadProblem, refresh } = useSession();
  const { busy, run } = useTask();
  const inset = useSafeAreaInsets();
  const focused = useIsFocused();

  // Signing in or out drops people back here. The screens they may open change in the same moment,
  // so moving on waits one tick for those screens to exist.
  const next = loadProblem ? null : !person ? '/sign-up' : kitchen ? '/kitchen' : visiting.length ? '/friends' : '/name-kitchen';
  useEffect(() => {
    if (!focused || !next) return;
    const timer = setTimeout(() => { shown = true; router.replace(next); }, person || shown ? 0 : SPLASH);
    return () => clearTimeout(timer);
  }, [focused, next, person]);

  if (loadProblem) {
    return (
      <Screen
        title={loadProblem === 'offline' ? 'No connection' : 'Something went wrong'} tab="Can’t connect"
        footer={<Button label={busy ? 'Trying…' : 'Try again'} busy={busy} onPress={() => run(async () => { await refresh().catch((e) => { problemOf(e); }); })} />}
      >
        <View style={styles.square}><Icon name="wifi" size={52} /></View>
        <Title>We can’t reach {APP_NAME}.</Title>
        <Text size={18}>Check your Wi-Fi or cell signal, then try again. You’re still signed in.</Text>
      </Screen>
    );
  }
  if (person || shown) return <View style={styles.fill} />;

  return (
    <View accessible accessibilityLabel={`${APP_NAME}. ${TAGLINE}`} style={styles.fill}>
      <View style={styles.middle}>
        <Logo size={230} />
        <Title size={50} tint={color.paper} maxFontSizeMultiplier={1.2} style={styles.name}>{APP_NAME.replace(' ', '\n')}</Title>
      </View>
      <View style={[styles.folder, { paddingBottom: Math.max(inset.bottom, 20) + 34 }]}>
        <View style={StyleSheet.absoluteFill} aria-hidden>
          <Svg width="100%" height="100%" viewBox="0 0 390 180" preserveAspectRatio="none">
            <Path d="M0 180V24A24 24 0 0 1 24 0H262C290 0 290 60 318 60H366A24 24 0 0 1 390 84V180Z" fill={color.cream} />
          </Svg>
        </View>
        <Title size={23} style={styles.tagline}>{TAGLINE}</Title>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.sage },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, gap: 4 },
  folder: { paddingTop: 50, paddingLeft: 24, paddingRight: 90 },
  name: { textAlign: 'center', lineHeight: 54 },
  tagline: { maxWidth: 260 },
  square: { width: 96, height: 96, borderRadius: 28, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
});
