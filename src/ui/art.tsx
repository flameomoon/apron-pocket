import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { APP_NAME } from '../config';
import type { Measure, SectionColor } from '../data/types';
import { color, folder } from '../theme';
import { Text } from './text';

const paths = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  alert: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5v5.5M12 16.4v.1',
  mail: 'M3.5 6h17v12.5h-17zM4 6.5l8 6.5 8-6.5',
  person: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.5 20.5c0-4.2 3.3-6.5 7.5-6.5s7.5 2.3 7.5 6.5',
  chef: 'M8.500 9V6.800a2.600 2.600 0 0 1 .4-5.050 3.300 3.300 0 0 1 6.200 0 2.600 2.600 0 0 1 .4 5.050V9zM8.500 9v1.200a3.500 3.500 0 0 0 7 0V9M4.500 21.500c0-4 3.300-5.800 7.500-5.800s7.500 1.800 7.500 5.800',
  pot: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 13h2M20 13h2M8 7.5V5M12 7.5V4M16 7.5V5',
  pocket: 'M4.5 4.5h15v10.5l-7.5 5-7.5-5zM4.5 9.5h15',
  friends: 'M9 5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M2.500 19.500c0-3.500 2.800-5.500 6.500-5.500s6.500 2 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.700 3.500 2.500 3.500 5',
  folder: 'M3.5 6h6l2 2.500h9V19h-17z',
  wifi: 'M4 4l16 16M2.5 9.500a14 14 0 0 1 4-2.600M10.500 5.600a14 14 0 0 1 11 3.900M6 13a9 9 0 0 1 4-2.200M15 11.200a9 9 0 0 1 3 1.800M9.500 16.500a4 4 0 0 1 5 0M12 20v.1',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 7v5l3.5 2',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  stove: 'M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-4 2.5-5 .3 1.5 1 2.3 2 2.5C11.5 8.5 10.5 6 12 3z',
  oven: 'M4 4h16v16H4zM4 9h16M7.5 6.5h.01M11 6.5h.01M7.5 12.5h9V17h-9z',
  camera: 'M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4zM12 9.7a3.3 3.3 0 1 0 0 6.6a3.3 3.3 0 1 0 0-6.6',
  pencil: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z',
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17',
  website: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17',
  phone: 'M9.5 3h5a2.5 2.5 0 0 1 2.5 2.5v13a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 18.5v-13A2.5 2.5 0 0 1 9.5 3M11 17.5h2',
  phones: 'M5 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M15 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2',
  file: 'M6 3.5h8l4 4V20.5H6zM9.5 12h5M9.5 15.5h5',
  tiktok: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4M10 8.500v7l5.500-3.500z',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M16 16l4.5 4.5',
  trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13',
  close: 'M6 6l12 12M18 6L6 18',
  cup: 'M5 5.5h11V17a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM16 8h1.5a3 3 0 0 1 0 6H16M5 9.5h3.5M5 13h3.5',
  scale: 'M6 10h12l2 10.5H4zM5 5.5h14M12 5.5V10M14.5 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  tablespoon: 'M12 13V21.5M12 2.5c2.8 0 4.5 2.5 4.5 5.3S14.8 13 12 13 7.5 10.6 7.5 7.8 9.2 2.5 12 2.5z',
  teaspoon: 'M12 12V20.5M12 5.5c1.5 0 2.5 1.5 2.5 3.2S13.5 12 12 12s-2.5-1.6-2.5-3.3S10.5 5.5 12 5.5z',
  whole: 'M12 8.5c-2-2-7-1.5-7 3.7C5 16.7 8 20 10 20c1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-3.3 5-7.8 0-5.2-5-5.7-7-3.7zM12 8.5c0-2.300 1-4 3-4.700',
  handful: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8',
} as const;
export const measureIcon: Record<Measure, IconName> = {
  cup: 'cup', ml: 'cup', g: 'scale', lb: 'scale', oz: 'scale', tbsp: 'tablespoon', tsp: 'teaspoon', taste: 'teaspoon', whole: 'whole', handful: 'handful',
};
export type IconName = keyof typeof paths | 'apple';

const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';

/** Icons are always next to words or inside a labeled button, so VoiceOver skips them. */
export function Icon({ name, size = 24, tint = color.forest, thickness = 2.2, square }: { name: IconName; size?: number; tint?: string; thickness?: number; square?: boolean }) {
  return (
    <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {name === 'apple'
          ? <Path d={APPLE} fill={tint} />
          : <Path d={paths[name]} stroke={tint} strokeWidth={name === 'dots' ? 4 : thickness} strokeLinecap={square ? 'butt' : 'round'} strokeLinejoin={square ? 'miter' : 'round'} />}
      </Svg>
    </View>
  );
}

/** A folder edge sewn down as an apron pocket, with a spoon and fork in it. Small sizes leave the stitches out. */
function Pocket({ size, spoon, fork, stitch }: { size: number; spoon: string; fork: string; stitch?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={36} cy={19} rx={9.5} ry={12} fill={spoon} />
      <Rect x={32.5} y={26} width={7} height={34} rx={3} fill={spoon} />
      {[53.4, 61.2, 69].map((x) => <Rect key={x} x={x} y={12} width={5.6} height={20} rx={2.8} fill={fork} />)}
      <Path d="M53.4 25h21.2v4a10.6 10.6 0 0 1-21.2 0Z" fill={fork} />
      <Rect x={60.5} y={34} width={7} height={30} rx={3} fill={fork} />
      <Path d="M14 42a6 6 0 0 1 6-6H42c7 0 7 9 14 9H80a6 6 0 0 1 6 6V72a9 9 0 0 1-5 8L54 93.5a9 9 0 0 1-8 0L19 80a9 9 0 0 1-5-8Z" fill={color.paper} />
      {stitch && <Path d="M20.5 43V71a4 4 0 0 0 2.3 3.7L48 87.2a4.5 4.5 0 0 0 4 0L77.2 74.7A4 4 0 0 0 79.5 71V52" fill="none" stroke={stitch} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="4.4 4.6" />}
    </Svg>
  );
}

export function Logo({ size }: { size: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${APP_NAME} logo: a sewn pocket with a spoon and fork in it`}>
      <Pocket size={size} spoon={color.orange} fork={color.peach} stitch={color.sage} />
    </View>
  );
}

/** The logo in one quiet color, for dishes without a photo. */
export const QuietPocket = ({ size }: { size: number }) => <Pocket size={size} spoon={color.paper} fork={color.paper} />;

/** A plate, spoon and fork. */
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
          {!dashed && (
            <Path
              d={`M7 ${h - 22}V17A10 10 0 0 1 17 7H60C74 7 74 27 92 27H${w - 19}A12 12 0 0 1 ${w - 7} 39V${h - 21}A14 14 0 0 1 ${w - 21} ${h - 7}H21A14 14 0 0 1 7 ${h - 21}Z`}
              fill="none" stroke={color.forest} strokeOpacity={0.38} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="5.5 5.5"
            />
          )}
        </Svg>
      )}
      {dashed && <Icon name="plus" size={32} />}
      <Text size={20} weight="heavy">{name}</Text>
      {note && <Text size={16} weight="bold">{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  folder: { minHeight: 146, paddingLeft: 19, paddingRight: 14, paddingTop: 36, paddingBottom: 19, justifyContent: 'space-between', gap: 8 },
});
