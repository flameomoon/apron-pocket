import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LATER } from '../config';
import { useSession } from '../session';
import { color } from '../theme';
import { addDish } from './add-dish';
import { Icon } from './art';
import { Text } from './kit';

export const NAV_SPACE = 128;

export function NavBar({ at, into }: { at: 'kitchen' | 'friends'; /** The section that's open, so a new recipe goes there. */ into?: string }) {
  const inset = useSafeAreaInsets();
  // A guest who hasn't named a kitchen yet is asked to before going to their own recipes.
  const { kitchen } = useSession();
  const tab = (to: 'kitchen' | 'friends', label: string, icon: 'pocket' | 'friends') => (
    <Pressable
      accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: at === to }} onPress={() => (to === 'kitchen' && !kitchen ? router.push('/name-kitchen') : router.navigate(`/${to}`))}
      style={[styles.tab, at === to && { backgroundColor: color.paper }]}
    >
      <Icon name={icon} />
      <Text size={14} weight="bold" maxFontSizeMultiplier={1.3} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
  const plus = (
    <Pressable accessibilityRole="button" accessibilityLabel="Add a dish" onPress={() => (kitchen ? addDish(into) : router.push('/name-kitchen'))} style={styles.plus}>
      <Icon name="plus" size={42} thickness={4} square tint={color.paper} />
    </Pressable>
  );
  // With one place to be there's nothing to switch between, so only the plus is left.
  if (!LATER) return <View style={[styles.alone, { bottom: Math.max(inset.bottom, 18) }]}>{plus}</View>;
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { bottom: Math.max(inset.bottom, 18) }]}>
      {tab('kitchen', 'Our recipes', 'pocket')}
      {plus}
      {tab('friends', 'Kitchens', 'friends')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 12, right: 12, minHeight: 72, padding: 6, borderRadius: 36, backgroundColor: color.pale, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', gap: 4 },
  alone: { position: 'absolute', alignSelf: 'center' },
  tab: { flex: 1, minHeight: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', gap: 2 },
  plus: { width: 76, height: 76, marginTop: -28, borderRadius: 38, backgroundColor: color.deepSage, borderWidth: 0, alignItems: 'center', justifyContent: 'center' },
});
