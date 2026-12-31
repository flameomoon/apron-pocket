import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LATER } from '../src/config';
import { useSession } from '../src/session';
import { color } from '../src/theme';
import { Icon, type IconName } from '../src/ui/art';
import { FolderLabel, goBack, Text, Title } from '../src/ui/kit';

/** What the three dots on "Our recipes" open. */
export default function Share() {
  const kitchen = useSession().kitchen!;
  const inset = useSafeAreaInsets();
  const choice = (label: string, note: string, icon: IconName, fill: string, to: Href) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${note}`} onPress={() => router.replace(to)} style={[styles.choice, { backgroundColor: fill }]}>
      <Icon name={icon} size={32} />
      <View style={styles.words}><Text size={20} weight="heavy">{label}</Text><Text size={16}>{note}</Text></View>
      <Icon name="next" size={20} />
    </Pressable>
  );
  return (
    <View style={styles.fill}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => goBack('/kitchen')} style={[styles.shade, { minHeight: Math.max(inset.top, 20) + 44 }]} />
      <View style={styles.sheet} accessibilityViewIsModal>
        <FolderLabel>Our kitchen</FolderLabel>
        <ScrollView style={styles.page} contentContainerStyle={[styles.body, { paddingBottom: Math.max(inset.bottom, 24) }]} bounces={false}>
          <Title>{kitchen.name}</Title>
          {kitchen.recipes.length > 1 && choice('See all recipes', 'A to Z, newest or quickest', 'list', color.paper, '/all-recipes')}
          {kitchen.recipes.length + kitchen.sections.length > 0 && choice('See all sections', 'Every folder on one page', 'folder', color.paper, '/sections')}
          {choice('Edit our kitchen', 'Its name and sections', 'pencil', '#B4C8C9', '/edit-kitchen')}
          {choice('Invite someone', LATER ? 'To cook with you, or just look' : 'To cook with you', 'mail', color.peach, '/invite')}
          {choice('Who’s in it', LATER ? 'See your cooks and guests' : 'See who cooks here', 'friends', color.pale, '/who')}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: 'rgba(32, 71, 54, 0.62)' },
  shade: { flexGrow: 1 },
  sheet: { flexShrink: 1 },
  page: { backgroundColor: color.cream, flexGrow: 0 },
  body: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  choice: { minHeight: 84, padding: 16, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 14 },
  words: { flex: 1 },
});
