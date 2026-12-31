import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, Text as RNText } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { cardFacts } from '../data/deciding';
import type { Decision, Kitchen, Member, Recipe } from '../data/types';
import { useSession } from '../session';
import { color, folder } from '../theme';
import { Icon } from './art';
import { Face } from './face';
import { RoundButton, Text, Title } from './kit';
import { useReduceMotion } from './motion';
import { PassPhone } from './pass-phone';

const seenKey = (personId = '') => `dinner-seen-${personId}`;

/** Follows what the two cooks are deciding, checking every few seconds while the screen is open. */
export function useDecision(every: number) {
  const { backend, kitchen, person } = useSession();
  const [state, setState] = useState<{ decision: Decision | null; cooks: Member[]; seen: string | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const id = kitchen?.id;
  const look = useCallback(async () => {
    if (!id) return;
    const [decision, people, seen] = await Promise.all([backend.decision(id), backend.people(id), AsyncStorage.getItem(seenKey(person?.id))]);
    setState({ decision, seen, cooks: people.filter((p) => p.role === 'cook' && p.id !== person?.id) });
    setFailed(false);
  }, [backend, id, person?.id]);
  useFocusEffect(useCallback(() => {
    let on = true;
    let timer: ReturnType<typeof setTimeout>;
    // A missed check isn't shown as an error by itself, because the next one follows shortly.
    const again = () => look().catch(() => setFailed(true)).finally(() => { if (on) timer = setTimeout(again, every); });
    again();
    return () => { on = false; clearTimeout(timer); };
  }, [look, every]));
  return { ...state, ready: !!state, failed, look };
}
export const sawDinner = (personId: string, decisionId: string) => AsyncStorage.setItem(seenKey(personId), decisionId).catch(() => {});

const one = (cooks: Member[]) => (cooks.length === 1 ? cooks[0]!.name : '');
/** The other person's name, or null when it isn't known yet who that will be. */
export const otherCook = (d: Decision, me: string, cooks: Member[]) =>
  cooks.find((c) => c.id === (d.startedBy === me ? d.joinedBy : d.startedBy))?.name || one(cooks) || null;

/** On "Our recipes". It opens the choice, or brings someone back to one that's going on. */
export function CantDecideCard() {
  const { person } = useSession();
  const { decision: d, cooks = [], seen } = useDecision(6000);
  const other = (d && otherCook(d, person!.id, cooks)) ?? 'the other cook';
  const [title, note] = !d || (d.kept !== null && d.id === seen) ? ['Can’t decide?', 'You each tap one. Done.']
    : d.kept !== null ? ['Dinner’s in your pocket.', 'See what it is.']
    : d.startedBy !== person!.id && d.mine === null && !d.either ? [`${other === 'the other cook' ? 'Someone' : other} can’t decide.`, 'Help choose.']
    : ['This or that?', d.mine === null && !d.either ? 'You haven’t chosen yet.' : `Waiting for ${other}.`];
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${title} ${note}`} onPress={() => router.push(title === 'Can’t decide?' ? '/decide' : '/this-or-that')}
      style={({ pressed }) => [styles.invite, pressed && { opacity: 0.8 }]}
    >
      <Svg width={58} height={58} viewBox="8 14 84 84" aria-hidden>
        <Rect x={22} y={20} width={25} height={45} rx={4} fill={folder.blue.fill} transform="rotate(-7 34 40)" />
        <Rect x={52} y={22} width={25} height={45} rx={4} fill={color.orange} transform="rotate(7 64 42)" />
        <Path d="M14 48a6 6 0 0 1 6-6H42c7 0 7 9 14 9H80a6 6 0 0 1 6 6V76a9 9 0 0 1-5 8L54 95.5a9 9 0 0 1-8 0L19 84a9 9 0 0 1-5-8Z" fill={color.paper} stroke={color.forest} strokeOpacity={0.18} />
        <Path d="M19 50V75a5 5 0 0 0 3 4.5L48 91a4.5 4.5 0 0 0 4 0L78 79.5A5 5 0 0 0 81 75V58" fill="none" stroke={color.sage} strokeWidth={1.5} strokeLinecap="round" strokeDasharray="3.5 3.5" />
      </Svg>
      <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
        <Text size={19} weight="heavy">{title}</Text>
        <Text size={16}>{note}</Text>
      </View>
      <Icon name="next" size={22} />
    </Pressable>
  );
}

const sectionOf = (r: Recipe, kitchen: Kitchen) => kitchen.sections.find((s) => r.sectionIds.includes(s.id));
const tintOf = (r: Recipe, kitchen: Kitchen) => { const s = sectionOf(r, kitchen); return s ? folder[s.color].fill : color.paper; };
const spoken = (r: Recipe, kitchen: Kitchen) => { const f = cardFacts(r); return [r.name, sectionOf(r, kitchen)?.name, f.time?.replace('min', 'minutes'), f.ingredients, f.made].filter(Boolean).join(', '); };

/** What a recipe's card says. It never needs a photo, because many recipes don't have one. */
function Facts({ recipe, scale = 1 }: { recipe: Recipe; scale?: number }) {
  const f = cardFacts(recipe);
  const long = recipe.name.length > 40 || recipe.name.split(' ').some((w) => w.length > 11);
  return (
    <View style={{ gap: 9 * scale }}>
      <Text size={(long ? 18 : 24) * scale} weight="heavy" numberOfLines={long ? 4 : 3} maxFontSizeMultiplier={1.15} style={{ lineHeight: (long ? 21 : 27) * scale, marginBottom: 3 * scale }}>{recipe.name}</Text>
      {([['clock', f.time], ['list', f.ingredients], ['pot', f.made]] as const).map(([icon, text]) => text && (
        <View key={icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 * scale }}>
          <Icon name={icon} size={20 * scale} />
          <Text size={16 * scale} weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ flexShrink: 1 }}>{text}</Text>
        </View>
      ))}
    </View>
  );
}

/** One recipe as a tall folder, long enough that its end stays down in the pocket. */
function TallCard({ recipe, kitchen, scale }: { recipe: Recipe; kitchen: Kitchen; scale: number }) {
  return (
    <View style={{ width: 170 * scale, height: 460 * scale }}>
      <Svg width={170 * scale} height={460 * scale} viewBox="0 0 170 460" style={StyleSheet.absoluteFill} aria-hidden>
        <Path d="M0 20A20 20 0 0 1 20 0H100C120 0 118 34 140 34H150A20 20 0 0 1 170 54V460H0Z" fill={tintOf(recipe, kitchen)} />
      </Svg>
      <Text size={16 * scale} weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ marginTop: 9 * scale, marginLeft: 16 * scale, width: 98 * scale }}>{sectionOf(recipe, kitchen)?.name ?? 'Recipe'}</Text>
      <View style={{ position: 'absolute', left: 16 * scale, right: 8 * scale, top: 50 * scale }}><Facts recipe={recipe} scale={scale} /></View>
    </View>
  );
}

const REST = 0, UP = -14, TUCKED = 176, GONE = 560;
export type Who = { name: string; photo: string | null };
type Card = { recipe: Recipe; /** Who chose it, shown only when both are in. */ by: Who[]; at: 'rest' | 'up' | 'tucked' | 'gone' };

/** The logo's pocket, big enough to hold two recipes. Everything on it sits on the pocket's own cream. */
export function PocketScreen({ kitchen, title, hint, back, cards, onPick, line, children, dinner, passTo }: {
  kitchen: Kitchen; title: string; hint?: string; back?: () => void; cards?: [Card, Card]; onPick?: (recipeId: string) => void; line?: string; children?: ReactNode; dinner?: Recipe;
  /** Shows the phone being passed on, to this cook when it's known who they are. */ passTo?: Who | null;
}) {
  const inset = useSafeAreaInsets();
  const { person } = useSession();
  const { width, height, fontScale } = useWindowDimensions();
  const [headEnd, setHeadEnd] = useState(0);
  const heading = useRef<ComponentRef<typeof RNText>>(null);
  // Sizes come from the 390 by 844 drawing. Wide screens keep the pocket at phone size.
  const s = Math.min(width, 440) / 390;
  const left = (width - 390 * s) / 2;
  const pocketTop = height - 324 * s;
  const top = Math.max(inset.top, 20);

  useEffect(() => {
    if (Platform.OS !== 'web' && heading.current && title) AccessibilityInfo.sendAccessibilityEvent(heading.current as never, 'focus');
  }, [title]);
  const head = (
    <>
      <View style={[styles.head, !back && { paddingLeft: 20, marginTop: 12 }]}>
        {back && <RoundButton icon="back" label="Back" onPress={back} tint={color.paper} />}
        <Title ref={heading} size={dinner ? (height < 740 ? 24 : 32) : back ? 25 : 28} tint={color.paper} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1 }}>{title}</Title>
      </View>
      {!!hint && <Text size={20} weight="bold" tint={color.paper} maxFontSizeMultiplier={1.6} style={{ paddingHorizontal: 20, paddingTop: back ? 4 : 10 }}>{hint}</Text>}
    </>
  );

  // With very large text the cards stack and the page scrolls, so nothing is cut off.
  if (fontScale > 1.35) {
    const flat = passTo !== undefined ? [] : cards ?? (dinner ? [{ recipe: dinner, by: [], at: 'rest' as const }] : []);
    return (
      <ScrollView style={styles.fill} contentContainerStyle={{ paddingTop: top, paddingBottom: Math.max(inset.bottom, 24), gap: 16 }}>
        {head}
        {flat.map(({ recipe, at, by }) => {
          const body = <><Text size={16} weight="bold">{sectionOf(recipe, kitchen)?.name ?? 'Recipe'}</Text><Text size={22} weight="heavy">{recipe.name}</Text>{Object.values(cardFacts(recipe)).map((t) => t && <Text key={t} size={16} weight="bold">{t}</Text>)}{by.length > 0 && <Text size={16} weight="heavy">Chosen by {by.map((b) => b.name).join(' and ')}</Text>}</>;
          const look = [styles.flat, { backgroundColor: tintOf(recipe, kitchen), opacity: at === 'tucked' ? 0.6 : 1, borderColor: at === 'up' ? color.forest : 'transparent' }];
          return onPick || cards
            ? <Pressable key={recipe.id} accessibilityRole="button" accessibilityLabel={spoken(recipe, kitchen)} accessibilityState={{ selected: at === 'up', disabled: !onPick }} aria-pressed={at === 'up'} disabled={!onPick} onPress={() => onPick?.(recipe.id)} style={look}>{body}</Pressable>
            : <View key={recipe.id} accessible accessibilityLabel={spoken(recipe, kitchen)} style={look}>{body}</View>;
        })}
        {passTo !== undefined && <View style={{ alignItems: 'center' }}><PassPhone from={{ name: person!.name, photo: person!.photo }} to={passTo} scale={s} /></View>}
        <View style={styles.flatPocket}>{!!line && <Text size={20} weight="bold" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{line}</Text>}{children}</View>
      </ScrollView>
    );
  }

  // Short phones start the cards higher, so their details still show above the pocket.
  const cardsTop = Math.max(headEnd + 14, pocketTop - (cards && !back ? 284 : 334) * s);
  return (
    <View style={[styles.fill, { overflow: 'hidden' }]}>
      <View onLayout={(e) => setHeadEnd(e.nativeEvent.layout.height)} style={{ paddingTop: back ? top + 2 : top }}>{head}</View>
      {/* The pocket's point narrows, so the cards are cut off before it. */}
      <View style={[StyleSheet.absoluteFill, { bottom: 124 * s, overflow: 'hidden' }]} pointerEvents="box-none">
        {cards && <Slide key={cards.length} cards={cards} onPick={onPick} kitchen={kitchen} s={s} left={left} top={cardsTop} />}
        {dinner && (
          <View accessible accessibilityLabel={spoken(dinner, kitchen)} style={{ position: 'absolute', left: left + 95 * s, top: Math.max(headEnd + 14, pocketTop - 290 * s) }}>
            <TallCard recipe={dinner} kitchen={kitchen} scale={1.18 * s} />
          </View>
        )}
      </View>
      {passTo !== undefined && (
        <View pointerEvents="none" style={{ position: 'absolute', left: left + 30 * s, top: Math.max(headEnd, (headEnd + pocketTop - 220 * s) / 2) }}>
          <PassPhone from={{ name: person!.name, photo: person!.photo }} to={passTo} scale={s} />
        </View>
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left, top: pocketTop }} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Svg width={390 * s} height={324 * s} viewBox="0 520 390 324">
          <Path d="M14 544a24 24 0 0 1 24-24H150c28 0 28 36 56 36H352a24 24 0 0 1 24 24V752a30 30 0 0 1-17 27L208 834a30 30 0 0 1-26 0L31 779a30 30 0 0 1-17-27Z" fill={color.cream} />
          <Path d="M26 552V750a20 20 0 0 0 11 18L188 822a18 18 0 0 0 14 0L353 768a20 20 0 0 0 11-18V584" fill="none" stroke={color.sage} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="7 7" />
        </Svg>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: left + 44 * s, width: 302 * s, top: pocketTop + 46 * s, height: 192 * s, gap: 10 }}>
        <View style={styles.line}>{!!line && <Text size={dinner ? 18 : 20} weight="bold" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.2} style={{ textAlign: 'center' }}>{line}</Text>}</View>
        {children}
      </View>
    </View>
  );
}

/** Two cards that rise, tuck away, and trade places with new ones. */
function Slide({ cards, onPick, kitchen, s, left, top }: { cards: [Card, Card]; onPick?: (recipeId: string) => void; kitchen: Kitchen; s: number; left: number; top: number }) {
  const calm = useReduceMotion();
  const [out, setOut] = useState(cards.map((c) => c.recipe));
  const y = useRef([new Animated.Value(REST), new Animated.Value(REST)]).current;
  const key = cards.map((c) => c.recipe.id).join();
  const places = cards.map((c) => ({ rest: REST, up: UP, tucked: TUCKED, gone: GONE })[c.at]);
  const swapping = key !== out.map((r) => r.id).join();
  useEffect(() => {
    const move = (to: number[]) => Animated.parallel(to.map((toValue, n) => Animated.timing(y[n]!, { toValue: toValue * s, duration: calm ? 0 : 450, easing: Easing.bezier(0.3, 0.9, 0.4, 1), useNativeDriver: Platform.OS !== 'web' })));
    const now = swapping && !calm ? move([GONE, GONE]) : move(places);
    now.start(({ finished }) => { if (finished && swapping) setOut(cards.map((c) => c.recipe)); });
    return () => now.stop();
  }, [key, places.join(), swapping, calm, s]);
  return (
    <>
      {out.map((recipe, n) => {
        const { by, at } = cards[n]!;
        return (
          <Animated.View key={n} accessibilityElementsHidden={at === 'gone'} importantForAccessibility={at === 'gone' ? 'no-hide-descendants' : 'auto'} aria-hidden={at === 'gone'} style={{ position: 'absolute', left: left + (n ? 200 : 20) * s, top, transform: [{ translateY: y[n]! }, { rotate: n ? '2.5deg' : '-2.5deg' }] }}>
            <Pressable
              accessibilityRole="button" accessibilityLabel={spoken(recipe, kitchen)} accessibilityState={{ selected: at === 'up', disabled: !onPick }} aria-pressed={at === 'up'}
              disabled={!onPick || swapping} onPress={() => onPick?.(recipe.id)}
            >
              <TallCard recipe={recipe} kitchen={kitchen} scale={s} />
            </Pressable>
            <View style={styles.faces} pointerEvents="none">{!swapping && by.map((b, i) => <View key={i} style={styles.face}><Face {...b} size={40} /></View>)}</View>
          </Animated.View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.sage },
  invite: { minHeight: 74, marginHorizontal: 14, marginBottom: 12, paddingVertical: 8, paddingLeft: 12, paddingRight: 16, borderRadius: 22, backgroundColor: color.peach, flexDirection: 'row', alignItems: 'center', gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14 },
  line: { flexGrow: 1, flexShrink: 1, justifyContent: 'center' },
  faces: { position: 'absolute', left: 12, top: -35, flexDirection: 'row', gap: 6 },
  face: { borderRadius: 22, borderWidth: 2, borderColor: color.paper },
  flat: { marginHorizontal: 20, padding: 18, borderRadius: 24, borderWidth: 3, gap: 6 },
  flatPocket: { marginHorizontal: 20, padding: 18, borderRadius: 24, backgroundColor: color.cream, gap: 14 },
});
