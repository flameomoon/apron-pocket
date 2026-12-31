import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../src/data/recipes';
import { useSession } from '../src/session';
import { addDish } from '../src/ui/add-dish';
import { FolderCard } from '../src/ui/art';
import { Button, goBack, Screen, TextLink } from '../src/ui/kit';

export default function Sections() {
  const kitchen = useSession().kitchen!;
  const note = (id: string) => {
    const n = kitchen.recipes.filter((r) => r.sectionIds.includes(id)).length;
    return n ? countOf(n) : 'No recipes yet';
  };
  return (
    <Screen
      title="Our sections" back={() => goBack('/kitchen')} tab={kitchen.name}
      footer={<Button label={kitchen.recipes.length ? 'Add a dish' : 'Add your first dish'} onPress={() => addDish()} />}
    >
      {kitchen.sections.length > 0 && <View style={{ alignSelf: 'flex-end' }}><TextLink label="Edit sections" onPress={() => router.push('/edit-kitchen')} /></View>}
      <View style={styles.grid}>
        {kitchen.sections.map((s) => (
          <View key={s.id} style={styles.cell}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${s.name}, ${note(s.id)}`} onPress={() => router.dismissTo({ pathname: '/kitchen', params: { section: s.id } })}>
              <FolderCard name={s.name} note={note(s.id)} tint={s.color} />
            </Pressable>
          </View>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="New section" onPress={() => router.push('/new-section')} style={styles.cell}>
          <FolderCard name="New section" dashed />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14, marginHorizontal: -6 },
  cell: { width: '48.5%' },
});
