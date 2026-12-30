import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LATER } from '../src/config';
import { sectionFor } from '../src/data/filing';
import { useSession } from '../src/session';
import { color } from '../src/theme';
import { Icon, type IconName } from '../src/ui/art';
import { FolderLabel, goBack, Text, Title } from '../src/ui/kit';

export default function Add() {
  const { into } = useLocalSearchParams<{ into?: string }>();
  const section = sectionFor(useSession().kitchen!, into);
  const inset = useSafeAreaInsets();
  const lead = (label: string, note: string, icon: IconName, fill: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${note}`} onPress={onPress} style={[styles.lead, { backgroundColor: fill }]}>
      <Icon name={icon} size={36} />
      <View><Text size={20} weight="heavy">{label}</Text><Text size={16}>{note}</Text></View>
    </Pressable>
  );
  const other = (label: string, icon: IconName, from: 'photos' | 'website' | 'file' | 'tiktok') => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.replace({ pathname: '/bring-in', params: { from, into } })} style={styles.other}>
      <Icon name={icon} size={26} />
      <Text size={18} weight="heavy" style={{ flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.fill}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => goBack('/kitchen')} style={[styles.shade, { minHeight: Math.max(inset.top, 20) + 44 }]} />
      <View style={styles.sheet} accessibilityViewIsModal>
        <FolderLabel>{section ? `Add to ${section.name}` : 'Add a recipe'}</FolderLabel>
        <ScrollView style={styles.page} contentContainerStyle={[styles.body, { paddingBottom: Math.max(inset.bottom, 24) }]} bounces={false}>
          <Title>What are you adding?</Title>
          <View style={styles.two}>
            {LATER && lead('Take a photo', 'Card or cookbook', 'camera', color.orange, () => router.replace({ pathname: '/bring-in', params: { from: 'camera', into } }))}
            {lead('Write it', 'Type it in yourself', 'pencil', '#B4C8C9', () => router.replace({ pathname: '/write', params: { into } }))}
            {!LATER && lead('From TikTok', 'Paste the link', 'tiktok', color.orange, () => router.replace({ pathname: '/bring-in', params: { from: 'tiktok', into } }))}
          </View>
          {LATER && (
            <>
              <Text size={18} weight="bold">Or bring one in from</Text>
              <View style={styles.two}>{other('Your photos', 'photo', 'photos')}{other('A website', 'website', 'website')}</View>
              <View style={styles.two}>{other('A file', 'file', 'file')}{other('TikTok', 'tiktok', 'tiktok')}</View>
            </>
          )}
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
  two: { flexDirection: 'row', gap: 12 },
  lead: { flex: 1, minHeight: 158, padding: 16, borderRadius: 24, justifyContent: 'space-between', gap: 12 },
  other: { flex: 1, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', gap: 11 },
});
