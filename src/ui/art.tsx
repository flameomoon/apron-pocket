import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { APP_NAME } from '../config';
import type { SectionColor } from '../data/types';
import { color, folder } from '../theme';
import { Text } from './kit';

const paths = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  alert: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5v5.5M12 16.4v.1',
  mail: 'M3.5 6h17v12.5h-17zM4 6.5l8 6.5 8-6.5',
  person: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.5 20.5c0-4.2 3.3-6.5 7.5-6.5s7.5 2.3 7.5 6.5',
  pot: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 13h2M20 13h2M8 7.5V5M12 7.5V4M16 7.5V5',
  friends: 'M9 5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M2.500 19.500c0-3.500 2.800-5.500 6.500-5.500s6.500 2 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.700 3.500 2.500 3.500 5',
  folder: 'M3.5 6h6l2 2.500h9V19h-17z',
  wifi: 'M4 4l16 16M2.5 9.500a14 14 0 0 1 4-2.600M10.500 5.600a14 14 0 0 1 11 3.900M6 13a9 9 0 0 1 4-2.200M15 11.200a9 9 0 0 1 3 1.800M9.500 16.500a4 4 0 0 1 5 0M12 20v.1',
} as const;
export type IconName = keyof typeof paths | 'apple';

const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';

/** Icons are always next to words or inside a labeled button, so VoiceOver skips them. */
export function Icon({ name, size = 24, tint = color.forest }: { name: IconName; size?: number; tint?: string }) {
  return (
    <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {name === 'apple'
          ? <Path d={APPLE} fill={tint} />
          : <Path d={paths[name]} stroke={tint} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
      </Svg>
    </View>
  );
}

export function Logo({ size }: { size: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${APP_NAME} logo: a cooking pot shaped like a folder, with a spoon and fork in it`}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Ellipse cx={36} cy={19} rx={9.5} ry={12} fill={color.orange} />
        <Rect x={32.5} y={26} width={7} height={34} rx={3} fill={color.orange} />
        {[53.4, 61.2, 69].map((x) => <Rect key={x} x={x} y={12} width={5.6} height={20} rx={2.8} fill={color.peach} />)}
        <Path d="M53.4 25h21.2v4a10.6 10.6 0 0 1-21.2 0Z" fill={color.peach} />
        <Rect x={60.5} y={34} width={7} height={30} rx={3} fill={color.peach} />
        <Path d="M20 58h-7a6 6 0 0 0-6 6v0a6 6 0 0 0 6 6h7M80 58h7a6 6 0 0 1 6 6v0a6 6 0 0 1-6 6h-7" fill="none" stroke={color.paper} strokeWidth={6} />
        <Path d="M18 44a6 6 0 0 1 6-6h20c7 0 7 9 14 9H76a6 6 0 0 1 6 6V71a20 20 0 0 1-20 20H38A20 20 0 0 1 18 71Z" fill={color.paper} />
      </Svg>
    </View>
  );
}

/** Stands where the kitchen's photo will go, until people can add their own. */
export function Hero({ height = 250 }: { height?: number }) {
  return (
    <View style={{ height, backgroundColor: color.peach, overflow: 'hidden' }} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height="100%" viewBox="0 0 390 250" preserveAspectRatio="xMidYMid slice">
        <Circle cx={205} cy={132} r={118} fill={color.cream} />
        <Circle cx={205} cy={132} r={88} fill={color.paper} />
        <Rect x={42} y={-10} width={13} height={210} rx={6.5} fill={color.orange} />
        <Rect x={344} y={92} width={13} height={170} rx={6.5} fill={color.orange} />
        <Ellipse cx={350} cy={66} rx={25} ry={36} fill={color.orange} />
        <Path d="M150 128c16-42 80-46 104-10-14 40-78 52-104 10Z" fill={color.pale} />
        <Path d="M158 127c30-6 60-8 88-7" stroke={color.deepSage} strokeWidth={4} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

export function FolderCard({ name, note, tint, dashed }: { name: string; note?: string; tint?: SectionColor; dashed?: boolean }) {
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={styles.folder}>
      {w > 0 && (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill} aria-hidden>
          <Path
            d={`M1 ${h - 21}V17A16 16 0 0 1 17 1H62C78 1 78 20 94 20H${w - 19}A18 18 0 0 1 ${w - 1} 38V${h - 21}A20 20 0 0 1 ${w - 21} ${h - 1}H21A20 20 0 0 1 1 ${h - 21}Z`}
            fill={tint ? folder[tint].fill : color.paper} stroke={dashed ? color.deepSage : 'none'} strokeWidth={dashed ? 2 : 0} strokeDasharray={dashed ? '6 6' : undefined}
          />
        </Svg>
      )}
      {dashed && <Icon name="plus" size={32} />}
      <Text size={20} weight="heavy">{name}</Text>
      {note && <Text size={16} weight="bold">{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  folder: { minHeight: 146, paddingLeft: 16, paddingRight: 12, paddingTop: 34, paddingBottom: 16, justifyContent: 'space-between', gap: 8 },
});
