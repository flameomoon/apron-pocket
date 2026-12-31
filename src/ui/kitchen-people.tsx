import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { countOf } from '../data/recipes';
import type { Member } from '../data/types';
import { useSession } from '../session';
import { color } from '../theme';
import { Icon } from './art';
import { Text } from './kit';

const SHOWN = 4;

/** How many people can see the kitchen. The ones who can change it wear a chef's hat. */
export function KitchenPeople() {
  const { backend, ...session } = useSession();
  const id = session.kitchen!.id;
  const [people, setPeople] = useState<Member[]>([]);
  // It's a small extra on the page, so if it can't load it just isn't there.
  useFocusEffect(useCallback(() => { backend.people(id).then(setPeople, () => {}); }, [backend, id]));
  if (!people.length) return null;
  const cooks = people.filter((p) => p.role === 'cook');
  const said = [`${people.length === 1 ? 'Only you' : `${people.length} people`} can see this kitchen`, people.length > cooks.length && `${countOf(cooks.length, 'cook')} can change it`].filter(Boolean).join('. ');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={said} accessibilityHint="Shows who’s in it" hitSlop={6} onPress={() => router.push('/who')} style={({ pressed }) => [styles.pill, pressed && { opacity: 0.8 }]}>
      <View style={{ flexDirection: 'row' }}>
        {[...cooks, ...people.filter((p) => p.role !== 'cook')].slice(0, SHOWN).map((p) => <Icon key={p.id} name={p.role === 'cook' ? 'chef' : 'person'} size={26} />)}
      </View>
      <Text weight="heavy" maxFontSizeMultiplier={1.6}>{people.length}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: 38, paddingHorizontal: 11, borderRadius: 19, backgroundColor: color.cream, flexDirection: 'row', alignItems: 'center', gap: 5 },
});
