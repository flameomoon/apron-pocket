import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Card, goBack, Notice, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function Settings() {
  const { backend, person, kitchen, refresh } = useSession();
  const { busy, problem, run } = useTask();
  const row = (label: string, onPress: () => void, value?: string, last?: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} disabled={busy} onPress={onPress} style={[styles.row, !last && styles.rule]}>
      <Text size={18} weight="heavy">{label}</Text>
      {value && <Text size={16} tint={color.deepSage} style={styles.value}>{value}</Text>}
      {!value && <View style={{ flex: 1 }} />}
      <Icon name="next" size={20} />
    </Pressable>
  );
  return (
    <Screen title="Settings" back={() => goBack('/kitchen')} tab="You">
      <Card style={styles.me}>
        <View style={styles.initial} aria-hidden><Text size={22} weight="heavy">{(person!.name || '?').charAt(0).toUpperCase()}</Text></View>
        <View style={{ flexShrink: 1 }}>
          <Text size={20} weight="heavy">{person!.name || 'You'}</Text>
          <Text size={16} tint={color.deepSage}>{person!.email}</Text>
        </View>
      </Card>
      <Text size={18} weight="heavy" accessibilityRole="header">Our kitchen</Text>
      <Card>
        {row('Name', () => router.push('/name-kitchen'), kitchen!.name)}
        {row('Sections', () => router.push('/sections'), String(kitchen!.sections.length), true)}
      </Card>
      <Text size={18} weight="heavy" accessibilityRole="header">Account and privacy</Text>
      <Card>
        {row(busy ? 'Signing out…' : 'Sign out', () => run(async () => { await backend.signOut(); await refresh(); }))}
        {row('Delete my account', () => router.push('/delete-account'), undefined, true)}
      </Card>
      {problem && <Notice>{words[problem]}</Notice>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15 },
  initial: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.pale, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rule: { borderBottomWidth: 1, borderBottomColor: color.line },
  value: { flex: 1, textAlign: 'right' },
});
