import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSession, useTask } from '../src/session';
import { color } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Face } from '../src/ui/face';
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
    <Screen title="Settings" back={() => goBack(kitchen ? '/kitchen' : '/friends')} tab="You">
      <Pressable accessibilityRole="button" accessibilityLabel={`${person!.name || 'You'}, photo and name`} disabled={busy} onPress={() => router.push('/about-you')}>
      <Card style={styles.me}>
        <Face name={person!.name} photo={person!.photo} size={56} />
        <View style={{ flex: 1 }}>
          <Text size={20} weight="heavy">{person!.name || 'You'}</Text>
          <Text size={16} tint={color.deepSage}>{person!.email}</Text>
          <Text size={16} tint={color.deepSage}>Photo and name</Text>
        </View>
        <Icon name="next" size={20} />
      </Card>
      </Pressable>
      <Text size={18} weight="heavy" accessibilityRole="header">Our kitchen</Text>
      <Card>
        {kitchen ? (
          <>
            {row('Name', () => router.push('/name-kitchen'), kitchen.name)}
            {row('Who’s in it', () => router.push('/who'))}
            {row('Sections', () => router.push('/sections'), String(kitchen.sections.length), true)}
          </>
        ) : row('Name your kitchen', () => router.push('/name-kitchen'), undefined, true)}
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
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rule: { borderBottomWidth: 1, borderBottomColor: color.line },
  value: { flex: 1, textAlign: 'right' },
});
