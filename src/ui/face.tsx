import { Image, View } from 'react-native';
import { color } from '../theme';
import { Text } from './text';

/** Someone's round photo, or their first letter. Their name is always beside it, so VoiceOver skips it. */
export function Face({ name, photo, size }: { name: string; photo: string | null; size: number }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color.pale, alignItems: 'center', justifyContent: 'center' }}>
      {photo
        ? <Image source={{ uri: photo }} style={{ width: size, height: size }} resizeMode="cover" />
        : <Text size={size * 0.4} weight="heavy" allowFontScaling={false}>{(name || '?').charAt(0).toUpperCase()}</Text>}
    </View>
  );
}
