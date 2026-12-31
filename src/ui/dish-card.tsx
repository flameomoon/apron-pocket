import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../data/recipes';
import type { Recipe, SectionColor } from '../data/types';
import { color } from '../theme';
import { DishCircle } from './dish-photo';
import { Text } from './kit';

/** `visiting` is the friend's kitchen the dish is in, when it isn't your own. */
export function DishCard({ recipe, tint, visiting, wide }: { /** Takes the whole width, for very large text. */ wide?: boolean; recipe: Recipe; tint?: SectionColor; visiting?: string }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={[recipe.name, recipe.total && countOf(recipe.total, 'minute')].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/recipe', params: { id: recipe.id, visiting } })} style={[styles.dish, wide && { width: '100%' }]}
    >
      <View style={styles.dishTop}>
        <DishCircle photo={recipe.photo} tint={tint} size={62} />
        {recipe.total && <Text size={16} weight="bold" tint={color.deepSage} style={{ flexShrink: 1 }}>{recipe.total} min</Text>}
      </View>
      <Text weight="heavy" numberOfLines={3}>{recipe.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dish: { width: '48.4%', minHeight: 132, padding: 12, borderRadius: 20, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, justifyContent: 'space-between', gap: 10 },
  dishTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
