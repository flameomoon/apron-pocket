import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSession } from '../session';
import { Pill } from './kit';

/** Every section in the kitchen, with the recipe's own ones checked. */
export function SectionPills({ picked, onPick }: { picked: string[]; onPick(ids: string[]): void }) {
  const kitchen = useSession().kitchen!;
  return (
    <View style={styles.pills}>
      {kitchen.sections.map((s) => (
        <Pill key={s.id} label={s.name} picked={picked.includes(s.id)} onPress={() => onPick(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id])} />
      ))}
      <Pill label="New section" icon="plus" onPress={() => router.push('/new-section')} />
    </View>
  );
}

const styles = StyleSheet.create({ pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } });
