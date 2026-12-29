import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { search, type Hit } from '../src/data/search';
import type { Section } from '../src/data/types';
import { useSession } from '../src/session';
import { color, folder, font } from '../src/theme';
import { Icon } from '../src/ui/art';
import { Button, goBack, RoundButton, Text, Title } from '../src/ui/kit';
import { TwoTabs } from '../src/ui/section-strip';

export default function Search() {
  const kitchen = useSession().kitchen!;
  const inset = useSafeAreaInsets();
  const [typed, setTyped] = useState('');
  const [tab, setTab] = useState<'ours' | 'friends'>('ours');
  const hits = tab === 'ours' ? search(kitchen, typed) : [];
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
        <TwoTabs tabs={[['ours', 'Our recipes'], ['friends', 'Friends’ kitchens']]} at={tab} onPick={setTab} />
      </View>
      <FlatList
        data={hits} keyExtractor={(h) => h.recipe.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: Math.max(inset.bottom, 20) }}
        renderItem={({ item }) => <Row hit={item} sections={kitchen.sections.filter((s) => item.recipe.sectionIds.includes(s.id))} />}
        ListEmptyComponent={
          <View accessibilityLiveRegion="polite" style={styles.none}>
            <Title>{tab === 'friends' ? 'No friends’ kitchens yet.' : 'Nothing here yet.'}</Title>
            <Text size={18}>{tab === 'friends' ? 'Once a friend invites you to theirs, you can search it here.' : typed.trim() ? 'Try another word, or add the dish yourself.' : 'Add a dish and you can find it here.'}</Text>
            {tab === 'ours' && <Button label="Add a dish" onPress={() => router.push('/add')} />}
          </View>
        }
      />
    </View>
  );
}

function Row({ hit: { recipe, through }, sections }: { hit: Hit; sections: Section[] }) {
  const about = [through ? `Has ${through.toLowerCase()}` : sections.map((s) => s.name).join(', '), recipe.total && `${recipe.total} min`].filter(Boolean).join(', ');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[recipe.name, about].filter(Boolean).join('. ')} onPress={() => router.push({ pathname: '/recipe', params: { id: recipe.id } })} style={styles.row}>
      <View style={[styles.plate, { backgroundColor: sections[0] ? folder[sections[0].color].fill : color.peach }]}><Icon name="pot" size={38} /></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text size={19} weight="heavy">{recipe.name}</Text>
        {about !== '' && <Text size={16} tint={color.deepSage}>{about}</Text>}
      </View>
      <Icon name="next" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  header: { backgroundColor: color.sage },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 20, marginBottom: 24 },
  box: { flex: 1, minWidth: 0, minHeight: 56, paddingHorizontal: 20, borderRadius: 16, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderBottomWidth: 3, borderBottomColor: color.paper, backgroundColor: color.deepSage, color: color.paper, fontFamily: font.bold, fontSize: 19 },
  row: { minHeight: 92, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: color.line },
  plate: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center' },
  none: { paddingTop: 22, gap: 12 },
});
