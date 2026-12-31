import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { color } from '../theme';
import { Icon } from './art';
import { Face } from './face';
import { useReduceMotion } from './motion';

type Someone = { name: string; photo: string | null };

/** The phone going from one cook's hands to the other's. The words beside it say the same, so VoiceOver skips it. */
export function PassPhone({ from, to, scale: s }: { from: Someone; /** Null when it isn't known who's next. */ to: Someone | null; scale: number }) {
  const calm = useReduceMotion();
  const way = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // Without movement, the phone rests halfway between them.
    if (calm) { way.setValue(0.5); return; }
    const go = (toValue: number, duration: number) => Animated.timing(way, { toValue, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    way.setValue(0);
    const pass = Animated.sequence([Animated.delay(350), go(1, 1000), Animated.delay(1100), go(0, 0), Animated.delay(350), go(1, 1000)]);
    pass.start();
    return () => pass.stop();
  }, [calm, way]);
  const person = (who: Someone | null) => (
    <View style={[styles.face, { borderRadius: 50 * s }]}>
      {who ? <Face {...who} size={84 * s} /> : <View style={[styles.next, { width: 84 * s, height: 84 * s, borderRadius: 42 * s }]}><Icon name="person" size={44 * s} /></View>}
    </View>
  );
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none" style={{ width: 330 * s, height: 220 * s, justifyContent: 'flex-end' }}>
      <Svg width={330 * s} height={220 * s} viewBox="0 0 330 220" style={StyleSheet.absoluteFill}>
        <Path d="M62 112C100 34 230 34 268 112" fill="none" stroke={color.paper} strokeOpacity={0.7} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="7 8" />
        <Path d="M255 103L269 114L273 96" fill="none" stroke={color.paper} strokeOpacity={0.7} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 * s }}>{person(from)}{person(to)}</View>
      <Animated.View
        style={{
          position: 'absolute', left: 135 * s, top: 68 * s,
          transform: [
            { translateX: way.interpolate({ inputRange: [0, 1], outputRange: [-86 * s, 86 * s] }) },
            { translateY: way.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [34 * s, -20 * s, -40 * s, -20 * s, 34 * s] }) },
            { rotate: way.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-14deg', '0deg', '14deg'] }) },
          ],
        }}
      >
        <Svg width={60 * s} height={106 * s} viewBox="0 0 60 106">
          <Rect x={1} y={1} width={58} height={104} rx={13} fill={color.forest} />
          <Rect x={6} y={6} width={48} height={94} rx={8} fill={color.cream} />
          <Path d="M15 45a4 4 0 0 1 4-4h9c4 0 4 5 8 5h5a4 4 0 0 1 4 4v11a5 5 0 0 1-3 5l-10 5a5 5 0 0 1-4 0l-10-5a5 5 0 0 1-3-5Z" fill={color.orange} />
          <Rect x={23} y={92} width={14} height={3} rx={1.5} fill={color.forest} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { borderWidth: 3, borderColor: color.paper, marginBottom: 6 },
  next: { backgroundColor: color.pale, alignItems: 'center', justifyContent: 'center' },
});
