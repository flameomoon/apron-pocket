import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { cropOf } from '../data/crop';
import type { SectionColor } from '../data/types';
import { color, folder } from '../theme';
import { Icon, QuietPocket, type IconName } from './art';
import { CropPhoto } from './crop-photo';
import { Button, FolderLabel, Notice, Text } from './kit';

const LONGEST = 1000;

/** Big enough to zoom into, and turned the right way up. */
async function toCrop({ uri, width, height }: ImagePicker.ImagePickerAsset) {
  const work = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > LONGEST * 3) work.resize(width >= height ? { width: LONGEST * 3 } : { height: LONGEST * 3 });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return { uri: saved.uri, photo: { width: saved.width, height: saved.height } };
}

/** A small copy of the part they chose. Making the copy also drops where and when it was taken. */
async function cut(uri: string, part: ReturnType<typeof cropOf>): Promise<string> {
  const work = ImageManipulator.manipulate(uri).crop(part);
  if (Math.max(part.width, part.height) > LONGEST) work.resize(part.width >= part.height ? { width: LONGEST } : { height: LONGEST });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error('no picture came back');
  return `data:image/jpeg;base64,${saved.base64.replace(/^data:[^,]*,/, '')}`;
}

/** The round picture in lists. Without a photo it shows the dish's section color. */
export function DishCircle({ photo, tint, size }: { photo: string | null; tint?: SectionColor; size: number }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: noPhoto(tint) }]}>
      {photo ? <Image source={{ uri: photo }} style={{ width: size, height: size }} resizeMode="cover" /> : <QuietPocket size={size * 0.71} />}
    </View>
  );
}

/** The top of a recipe page. */
export function DishHero({ photo, name, tint }: { photo: string | null; name: string; tint?: SectionColor }) {
  if (photo) return <Image source={{ uri: photo }} accessibilityLabel={`Photo of ${name}`} style={StyleSheet.absoluteFill} resizeMode="cover" />;
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, styles.empty, { backgroundColor: noPhoto(tint) }]}>
      <View style={{ opacity: 0.75 }}><QuietPocket size={140} /></View>
    </View>
  );
}
const noPhoto = (tint?: SectionColor) => (tint ? folder[tint].fill : color.tan);

export function PhotoTile({ photo, onPress }: { photo: string | null; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={photo ? 'Change the dish photo' : 'Add a dish photo'} onPress={onPress} style={styles.tile}>
      {photo ? (
        <>
          <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} />
          <View style={styles.badge}><Icon name="camera" size={20} /></View>
        </>
      ) : <Icon name="camera" size={32} />}
    </Pressable>
  );
}

/** Slides over a screen. Render it last, outside anything that scrolls. */
export function PhotoSheet({ title = 'Dish photo', shape = 'header', photo, onChange, onClose }: { title?: string; /** Where the photo will be shown. */ shape?: 'header' | 'round'; photo: string | null; onChange(photo: string | null): void; onClose(): void }) {
  const inset = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<'camera' | 'picture' | null>(null);
  const [picked, setPicked] = useState<Awaited<ReturnType<typeof toCrop>> | null>(null);
  const pick = async (from: 'camera' | 'library') => {
    if (busy) return;
    setBusy(true);
    setTrouble(null);
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setTrouble('camera');
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
      const result = await (from === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
      if (result.canceled || !result.assets[0]) return;
      setPicked(await toCrop(result.assets[0]));
    } catch { setTrouble('picture'); } finally { setBusy(false); }
  };
  const use = async (part: ReturnType<typeof cropOf>) => {
    if (busy) return;
    setBusy(true);
    try {
      onChange(await cut(picked!.uri, part));
      onClose();
    } catch { setPicked(null); setTrouble('picture'); } finally { setBusy(false); }
  };
  const row = (label: string, icon: IconName, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: busy }} disabled={busy} onPress={onPress} style={[styles.row, busy && { opacity: 0.6 }]}>
      <Icon name={icon} size={26} />
      <Text size={18} weight="heavy" style={{ flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
  if (picked) {
    return (
      <View style={[styles.over, { justifyContent: 'flex-end' }]} accessibilityViewIsModal>
        <CropPhoto {...picked} shape={shape} busy={busy} onDone={use} onCancel={() => setPicked(null)} />
        <View style={{ height: Math.max(inset.bottom, 24), backgroundColor: color.cream }} />
      </View>
    );
  }
  return (
    <View style={styles.over} accessibilityViewIsModal>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} />
      <FolderLabel>{title}</FolderLabel>
      <View style={[styles.sheet, { paddingBottom: Math.max(inset.bottom, 24) }]}>
        {trouble === 'picture' && <Notice>We couldn’t use that picture. Try another one.</Notice>}
        {trouble === 'camera' && (
          <>
            <Notice>The camera is turned off for this app. You can turn it on in your phone’s settings.</Notice>
            <Button kind="quiet" label="Open settings" onPress={() => Linking.openSettings().catch(() => {})} />
          </>
        )}
        {row('Take a photo', 'camera', () => pick('camera'))}
        {row('Choose from my photos', 'photo', () => pick('library'))}
        {photo && row('Remove this photo', 'trash', () => { onChange(null); onClose(); })}
        <Button kind="quiet" label="Not now" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  empty: { alignItems: 'center', paddingTop: 84 },
  tile: { width: 84, minHeight: 84, borderRadius: 22, overflow: 'hidden', backgroundColor: color.peach, alignItems: 'center', justifyContent: 'center', gap: 2 },
  badge: { position: 'absolute', right: 5, bottom: 5, width: 32, height: 32, borderRadius: 16, backgroundColor: color.cream, alignItems: 'center', justifyContent: 'center' },
  over: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(32, 71, 54, 0.62)' },
  sheet: { backgroundColor: color.cream, paddingHorizontal: 20, paddingTop: 14, gap: 10 },
  row: { minHeight: 60, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
