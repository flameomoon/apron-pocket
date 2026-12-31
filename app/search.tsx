import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LATER } from '../src/config';
import { search } from '../src/data/search';
import { useSession } from '../src/session';
import { color, font } from '../src/theme';
import { Button, FolderLabel, goBack, RoundButton, Text, Title } from '../src/ui/kit';
import { RecipeRow } from '../src/ui/recipe-row';
import { TwoTabs } from '../src/ui/section-strip';

export default function Search() {
  const { visiting, ...session } = useSession();
  const kitchen = session.kitchen!;
  const inset = useSafeAreaInsets();
  const [typed, setTyped] = useState('');
  const [tab, setTab] = useState<'ours' | 'friends'>('ours');
  const hits = (tab === 'ours' ? [kitchen] : visiting).flatMap((k) => search(k, typed).map((hit) => ({ hit, k })));
  const noFriends = tab === 'friends' && visiting.length === 0;
  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: Math.max(inset.top, 20) + 8 }]}>
        <View style={styles.bar}>
          <RoundButton icon="back" label="Back" tint={color.paper} onPress={() => goBack('/kitchen')} />
          <TextInput
            accessibilityLabel="Search recipes" placeholder="Dish or ingredient" placeholderTextColor={color.pale} selectionColor={color.paper} value={typed} onChangeText={setTyped}
            autoFocus autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" style={styles.box}
          />
        </View>
        {LATER ? <TwoTabs tabs={[['ours', 'Our recipes'], ['friends', 'Kitchens']]} at={tab} onPick={setTab} /> : <FolderLabel>Our recipes</FolderLabel>}
      </View>
      <FlatList
        data={hits} keyExtractor={({ hit }) => hit.recipe.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(inset.bottom, 20) }}
        renderItem={({ item }) => <RecipeRow {...item.hit} kitchen={item.k} visiting={tab === 'friends'} />}
        ListEmptyComponent={
          <View accessibilityLiveRegion="polite" style={styles.none}>
            <Title>{noFriends ? 'No other kitchens yet.' : 'Nothing here yet.'}</Title>
            <Text size={18}>{noFriends ? 'Once a friend invites you to theirs, you can search it here.' : tab === 'friends' ? 'Try another word.' : typed.trim() ? 'Try another word, or add the dish yourself.' : 'Add a dish and you can find it here.'}</Text>
            {tab === 'ours' && <Button label="Add a dish" onPress={() => router.push('/add')} />}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  header: { backgroundColor: color.sage },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 20, marginBottom: 24 },
  box: { flex: 1, minWidth: 0, minHeight: 56, paddingHorizontal: 20, borderRadius: 16, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderBottomWidth: 3, borderBottomColor: color.paper, backgroundColor: color.deepSage, color: color.paper, fontFamily: font.bold, fontSize: 19 },
  none: { paddingTop: 22, gap: 12 },
});
