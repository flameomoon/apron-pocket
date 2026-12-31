import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { APP_NAME, CONTACT_EMAIL, HELP_PAGE, PRIVACY_PAGE } from '../src/config';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Face } from '../src/ui/face';
import { Card, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function Settings() {
  const { backend, person, kitchen, visiting, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const [stuck, setStuck] = useState<string | null>(null);
  const open = (how: () => Promise<unknown>, otherwise: string) => { setStuck(null); how().catch(() => setStuck(otherwise)); };
  const page = (url: string) => open(() => WebBrowser.openBrowserAsync(url), `That page didn’t open. You can find it at ${url.replace('https://', '')}`);
  const home = kitchen ? '/kitchen' : visiting.length ? '/friends' : '/name-kitchen';
  const row = (label: string, onPress: () => void, value?: string, last?: boolean, tint: string = color.forest) => (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} disabled={busy} onPress={onPress} style={[styles.row, !last && styles.rule]}>
      <Text size={18} weight="heavy" tint={tint}>{label}</Text>
      {value && <Text size={16} tint={color.deepSage} style={styles.value}>{value}</Text>}
      {!value && <View style={{ flex: 1 }} />}
      <Icon name="next" size={20} tint={tint} />
    </Pressable>
  );
  return (
    <Screen title="Settings" back={() => goBack(home)} tab="You">
      <Pressable accessibilityRole="button" accessibilityLabel={[person!.name || 'You', person!.email, 'photo and name'].filter(Boolean).join(', ')} disabled={busy} onPress={() => router.push('/about-you')}>
      <Card style={styles.me}>
        <Face name={person!.name} photo={person!.photo} size={56} />
        <View style={{ flex: 1 }}>
          <Text size={20} weight="heavy">{person!.name || 'You'}</Text>
          {/* Long addresses shrink a little to stay on one line. */}
          <Text size={14} tint={color.deepSage} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} ellipsizeMode="middle">{person!.email}</Text>
          <Text size={16} tint={color.deepSage}>Photo and name</Text>
        </View>
        <Icon name="next" size={20} />
      </Card>
      </Pressable>
      <Text size={18} weight="heavy" accessibilityRole="header">Our kitchen</Text>
      <Card>
        {kitchen ? (
          <>
            {row('Edit', () => router.push('/edit-kitchen'), kitchen.name)}
            {row('Who’s in it', () => router.push('/who'))}
            {row('Sections', () => router.push('/sections'), String(kitchen.sections.length), true)}
          </>
        ) : row('Name your kitchen', () => (visiting.length ? router.push('/name-kitchen') : goBack(home)), undefined, true)}
      </Card>
      <Text size={18} weight="heavy" accessibilityRole="header">Account</Text>
      {problem && <Notice>{words[problem]}</Notice>}
      <Card>
        {row(busy ? 'Signing out…' : 'Sign out', () => run(async () => { await backend.signOut(); await refresh(); }))}
        {row('Delete my account', () => router.push('/delete-account'), undefined, true, color.red)}
      </Card>
      <Text size={18} weight="heavy" accessibilityRole="header">Help and privacy</Text>
      {/* Above the rows, because below them it can be off the screen. */}
      {stuck && <Notice>{stuck}</Notice>}
      <Card>
        {row('Help', () => page(HELP_PAGE))}
        {/* A phone with no mail app set up can't open this, so the address is shown instead. */}
        {row('Contact us', () => open(() => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(APP_NAME)}`), `Write to us at ${CONTACT_EMAIL}`))}
        {row('Privacy policy', () => page(PRIVACY_PAGE), undefined, true)}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15 },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rule: { borderBottomWidth: 1, borderBottomColor: color.line },
  value: { flex: 1, textAlign: 'right' },
});
