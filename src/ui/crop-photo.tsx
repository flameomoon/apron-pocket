import { useRef, useState, type ComponentRef } from 'react';
import { Image, PanResponder, ScrollView, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { cropOf, drawn, MOST_ZOOM, settle, START, zoomTo, type Placed, type Size } from '../data/crop';
import { color } from '../theme';
import { Button, FolderLabel, RoundButton, Text } from './kit';
import { useNoSwipe } from './swipe';

/** A recipe's photo fills the top of its page, this much wider than it is tall. */
export const HEADER_SHAPE = 1.3;
/** The green panel covers this much of the header photo's height. */
const COVERED = 38 / 300;

/** Someone moves and zooms their photo until the frame shows the part they want. */
export function CropPhoto({ uri, photo, shape, busy, onDone, onCancel }: {
  uri: string; photo: Size; shape: 'header' | 'round'; busy: boolean; onDone(part: ReturnType<typeof cropOf>): void; onCancel(): void;
}) {
  useNoSwipe();
  const { width: screen, height: tall } = useWindowDimensions();
  const round = shape === 'round';
  const width = round ? Math.min(screen, 440, tall * 0.42) - 40 : Math.min(screen, 440, tall * 0.42 * HEADER_SHAPE);
  const frame = { width, height: round ? width : width / HEADER_SHAPE };
  const [placed, setPlaced] = useState(START);
  const [holding, setHolding] = useState(false);
  // The gesture code is made once, so it reads the newest values from here.
  const now = useRef({ placed, frame });
  now.current = { placed, frame };
  const box = useRef<ComponentRef<typeof View>>(null);
  const middle = useRef({ x: 0, y: 0 });
  const held = useRef<{ fingers: number; x: number; y: number; apart: number } | null>(null);
  const move = (to: Placed) => { const next = settle(to, photo, now.current.frame); now.current.placed = next; setPlaced(next); };

  const fingers = ({ nativeEvent: { touches, pageX, pageY } }: GestureResponderEvent) => {
    const [a, b] = touches.length ? touches : [{ pageX, pageY }];
    return b
      ? { fingers: 2, x: (a!.pageX + b.pageX) / 2, y: (a!.pageY + b.pageY) / 2, apart: Math.hypot(a!.pageX - b.pageX, a!.pageY - b.pageY) }
      : { fingers: 1, x: a!.pageX, y: a!.pageY, apart: 0 };
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      held.current = fingers(e);
      setHolding(true);
      box.current?.measureInWindow((x, y, w, h) => { middle.current = { x: x + w / 2, y: y + h / 2 }; });
    },
    onPanResponderMove: (e) => {
      const next = fingers(e), last = held.current;
      held.current = next;
      // Putting down or lifting a finger moves the middle between them, which isn't a drag.
      if (!last || last.fingers !== next.fingers) return;
      let to = now.current.placed;
      if (next.apart && last.apart) to = zoomTo(to, (to.zoom * next.apart) / last.apart, { x: last.x - middle.current.x, y: last.y - middle.current.y });
      move({ ...to, x: to.x + next.x - last.x, y: to.y + next.y - last.y });
    },
    onPanResponderRelease: () => { held.current = null; setHolding(false); },
    onPanResponderTerminate: () => { held.current = null; setHolding(false); },
  })).current;

  const size = drawn(photo, frame, placed.zoom);
  const nudge = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;
  const steps = Object.keys(nudge) as (keyof typeof nudge)[];
  return (
    <>
      <FolderLabel>Choose what shows</FolderLabel>
      {/* Scrolls only when large text makes it too tall, and never while the photo is held. */}
      <ScrollView style={styles.sheet} contentContainerStyle={styles.page} bounces={false} scrollEnabled={!holding}>
        <Text size={18} weight="bold" style={{ paddingHorizontal: 20 }}>{round ? 'Drag to move it, and pinch to zoom.' : 'This shows at the top of the recipe. Drag to move it, and pinch to zoom.'}</Text>
        <View
          ref={box} {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Your photo in its frame" accessibilityHint="Swipe up or down to zoom. Other actions move the photo."
          accessibilityValue={{ text: `Zoomed ${Math.round(placed.zoom * 100)} percent` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, ...steps.map((s) => ({ name: s, label: `Move the photo ${s}` }))]}
          onAccessibilityAction={({ nativeEvent: { actionName: a } }) => {
            if (a === 'increment' || a === 'decrement') return move(zoomTo(placed, placed.zoom * (a === 'increment' ? 1.25 : 0.8)));
            const [x, y] = nudge[a as keyof typeof nudge];
            move({ ...placed, x: placed.x + (x * frame.width) / 8, y: placed.y + (y * frame.height) / 8 });
          }}
          style={[styles.frame, frame, { touchAction: 'none', userSelect: 'none' } as object]}
        >
          <Image source={{ uri }} accessible={false} style={{ position: 'absolute', ...size, left: (frame.width - size.width) / 2 + placed.x, top: (frame.height - size.height) / 2 + placed.y }} resizeMode="stretch" />
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {round ? (
              <Svg width={frame.width} height={frame.height} viewBox="0 0 100 100">
                <Path d="M0 0H100V100H0ZM50 0A50 50 0 0 0 50 100A50 50 0 0 0 50 0Z" fill={color.cream} fillOpacity={0.82} fillRule="evenodd" />
              </Svg>
            ) : (
              <Svg width={frame.width} height={frame.height}>
                <Rect x={0} y={frame.height * (1 - COVERED)} width={frame.width} height={80} rx={26} fill={color.sage} />
              </Svg>
            )}
          </View>
        </View>
        <View style={styles.zoom}>
          <RoundButton icon="minus" label="Zoom out" fill={color.tan} disabled={placed.zoom <= 1} onPress={() => move(zoomTo(placed, placed.zoom * 0.8))} />
          <Text weight="heavy">Zoom</Text>
          <RoundButton icon="plus" label="Zoom in" fill={color.tan} disabled={placed.zoom >= MOST_ZOOM} onPress={() => move(zoomTo(placed, placed.zoom * 1.25))} />
        </View>
        <View style={styles.buttons}>
          <Button label={busy ? 'Saving…' : 'Use this photo'} busy={busy} onPress={() => onDone(cropOf(placed, photo, frame))} />
          <Button kind="quiet" label="Choose another" disabled={busy} onPress={onCancel} />
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flexGrow: 0, flexShrink: 1, backgroundColor: color.cream },
  page: { paddingTop: 10, gap: 14 },
  frame: { alignSelf: 'center', overflow: 'hidden', backgroundColor: color.tan },
  zoom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  buttons: { paddingHorizontal: 20, gap: 10 },
});
