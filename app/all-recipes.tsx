import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countOf, inOrder, type Order } from '../src/data/recipes';
import { useSession } from '../src/session';
import { color } from '../src/theme';
import { FolderLabel, goBack, Pill, RoundButton, Title } from '../src/ui/kit';
import { RecipeRow } from '../src/ui/recipe-row';

const ORDERS: [Order, string][] = [['name', 'A to Z'], ['new', 'Newest'], ['quick', 'Quickest']];

/** Every recipe in the kitchen in one list, whatever section it's in. */
export default function AllRecipes() {
  const kitchen = useSession().kitchen!;
  const inset = useSafeAreaInsets();
  const [order, setOrder] = useState<Order>('name');
  const recipes = useMemo(() => inOrder(kitchen.recipes, order), [kitchen.recipes, order]);
  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: Math.max(inset.top, 20) + 8 }]}>
        <View style={styles.bar}>
          <RoundButton icon="back" label="Back" tint={color.paper} onPress={() => goBack('/kitchen')} />
          <Title tint={color.paper} style={{ flex: 1 }}>All recipes</Title>
          <RoundButton icon="search" label="Search our recipes" fill={color.cream} onPress={() => router.push('/search')} />
        </View>
        <FolderLabel>{countOf(recipes.length)}</FolderLabel>
      </View>
      <FlatList
        data={recipes} keyExtractor={(r) => r.id} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(inset.bottom, 20) }}
        renderItem={({ item }) => <RecipeRow recipe={item} kitchen={kitchen} />}
        ListHeaderComponent={<View style={styles.pills}>{ORDERS.map(([o, label]) => <Pill key={o} label={label} picked={order === o} onPress={() => setOrder(o)} />)}</View>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  header: { backgroundColor: color.sage },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, marginBottom: 22 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 8 },
});
