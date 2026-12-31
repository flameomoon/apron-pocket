import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Kitchen, Recipe } from '../data/types';
import { color } from '../theme';
import { Icon } from './art';
import { DishCircle } from './dish-photo';
import { Text } from './kit';

/** One recipe in a list. `through` is the ingredient a search found it by. */
export function RecipeRow({ recipe, kitchen, through, visiting }: { recipe: Recipe; kitchen: Kitchen; through?: string | null; visiting?: boolean }) {
  const sections = kitchen.sections.filter((s) => recipe.sectionIds.includes(s.id));
  const about = [visiting && kitchen.name, through ? `Has ${through.toLowerCase()}` : sections.map((s) => s.name).join(', '), recipe.total && `${recipe.total} min`].filter(Boolean).join(', ');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[recipe.name, about].filter(Boolean).join('. ')} onPress={() => router.push({ pathname: '/recipe', params: { id: recipe.id, visiting: visiting ? kitchen.id : undefined } })} style={styles.row}>
      <DishCircle photo={recipe.photo} tint={sections[0]?.color} size={74} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text size={19} weight="heavy">{recipe.name}</Text>
        {about !== '' && <Text size={16} tint={color.deepSage}>{about}</Text>}
      </View>
      <Icon name="next" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 92, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: color.line },
});
