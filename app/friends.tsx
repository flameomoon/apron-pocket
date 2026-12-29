import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../src/theme';
import { Logo } from '../src/ui/art';
import { FolderLabel, Text, Title } from '../src/ui/kit';
import { NAV_SPACE, NavBar } from '../src/ui/nav';

export default function Friends() {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: NAV_SPACE }} bounces={false}>
        <View style={{ backgroundColor: color.sage, paddingTop: Math.max(inset.top, 20) + 14 }}>
          <Title size={27} tint={color.paper} style={{ paddingHorizontal: 20 }}>Friends’ kitchens</Title>
          <View style={{ alignItems: 'center', paddingVertical: 30 }}><Logo size={170} /></View>
          <FolderLabel>What’s cooking</FolderLabel>
        </View>
        <View style={{ padding: 20, gap: 10 }}>
          <Title>Quiet in here.</Title>
          <Text size={18}>When a friend invites you to their kitchen, what they cook shows up here.</Text>
        </View>
      </ScrollView>
      <NavBar at="friends" />
    </View>
  );
}
