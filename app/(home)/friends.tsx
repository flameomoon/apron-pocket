import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countOf } from '../../src/data/recipes';
import { useSession } from '../../src/session';
import { color } from '../../src/theme';
import { Icon, Logo } from '../../src/ui/art';
import { DishCircle } from '../../src/ui/dish-photo';
import { Button, FolderLabel, RoundButton, Text, Title } from '../../src/ui/kit';
import { NAV_SPACE } from '../../src/ui/nav';

export default function Friends() {
  const { kitchen, visiting } = useSession();
  const inset = useSafeAreaInsets();
  const some = visiting.length > 0;
  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={{ paddingBottom: NAV_SPACE }} bounces={false}>
        <View style={{ backgroundColor: color.sage, paddingTop: Math.max(inset.top, 20) + 14 }}>
          <View style={styles.top}>
            <Title size={27} tint={color.paper} style={{ flexShrink: 1 }}>Kitchens</Title>
            {/* Settings normally open from your own kitchen. */}
            {!kitchen && <RoundButton icon="person" label="You and settings" fill={color.cream} onPress={() => router.push('/settings')} />}
          </View>
          {some ? <Text size={19} weight="bold" tint={color.paper} style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 22 }}>Keep tabs on other cooks.</Text> : <View style={{ alignItems: 'center', paddingVertical: 30 }}><Logo size={170} /></View>}
          <FolderLabel>{some ? 'Friends' : 'What’s cooking'}</FolderLabel>
        </View>
        <View style={styles.body}>
          {some ? visiting.map((k) => (
            <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`${k.name}, ${countOf(k.recipes.length)}`} onPress={() => router.push({ pathname: '/visit', params: { id: k.id } })} style={styles.kitchen}>
              <DishCircle photo={k.recipes.find((r) => r.photo)?.photo ?? null} size={62} />
              <View style={{ flex: 1 }}><Text size={20} weight="heavy">{k.name}</Text><Text size={16} tint={color.deepSage}>You’re a guest. {countOf(k.recipes.length)}</Text></View>
              <Icon name="next" size={20} />
            </Pressable>
          )) : (
            <>
              <Title>Quiet in here.</Title>
              <Text size={18}>When a friend invites you to their kitchen, it shows up here.</Text>
            </>
          )}
          <Button kind={some ? 'quiet' : 'main'} label="I have an invite" onPress={() => router.push('/join')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20 },
  body: { padding: 20, gap: 12 },
  kitchen: { minHeight: 92, padding: 14, borderRadius: 22, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
