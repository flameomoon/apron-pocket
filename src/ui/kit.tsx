import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactElement, type ReactNode, type Ref } from 'react';
import {
  Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text as RNText, TextInput, View,
  type LayoutChangeEvent, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { PASSWORD_MIN } from '../data/types';
import { color, font } from '../theme';
import { Icon, type IconName } from './art';
import { Text, Title } from './text';

export { Text, Title };

export function Button({ label, onPress, kind = 'main', disabled, busy }: { label: string; onPress(): void; kind?: 'main' | 'quiet'; disabled?: boolean; busy?: boolean }) {
  const main = kind === 'main';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: main ? color.deepSage : color.tan, opacity: disabled ? 0.55 : pressed || busy ? 0.8 : 1 }]}
    >
      <Text size={18} weight="heavy" tint={main ? color.paper : color.forest} style={styles.center}>{label}</Text>
    </Pressable>
  );
}

export function TextLink({ label, onPress }: { label: string; onPress(): void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={6} style={styles.link}>
      <Text size={18} weight="heavy" style={styles.underline}>{label}</Text>
    </Pressable>
  );
}

export function RoundButton({ icon, label, onPress, tint = color.forest, fill = 'transparent', size, disabled }: { icon: IconName; label: string; onPress(): void; tint?: string; fill?: string; size?: number; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.round, { backgroundColor: fill, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}>
      <Icon name={icon} tint={tint} size={size} />
    </Pressable>
  );
}

export function goBack(fallback: '/sign-up' | '/log-in' | '/kitchen' | '/sections' | '/settings' | '/friends' | '/name-kitchen' | '/who' | '/edit-kitchen') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/** The cream folder tab where a green header meets the page. */
export function FolderLabel({ children }: { children: string }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const measure = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const { w, h } = box;
  return (
    <View style={styles.folderRow}>
      <View onLayout={measure} style={styles.folderLabel}>
        {w > 0 && (
          <Svg width={w + 40} height={h + 1} style={styles.folderShape} aria-hidden>
            <Path d={`M0 ${h + 1}V18A18 18 0 0 1 18 0H${w}C${w + 20} 0 ${w + 20} ${h + 1} ${w + 40} ${h + 1}Z`} fill={color.cream} />
          </Svg>
        )}
        <Text weight="heavy">{children}</Text>
      </View>
    </View>
  );
}

/** The stitched line on a green panel that rises over a photo. It stops where the folder tabs start. */
function Seam({ w, h }: { w: number; h: number }) {
  return (
    <Svg width={w} height={h} style={styles.folderShape} aria-hidden>
      <Path d={`M8 ${h}V26A18 18 0 0 1 26 8H${w - 26}A18 18 0 0 1 ${w - 8} 26V${h}`} fill="none" stroke={color.paper} strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" strokeDasharray="7 7" />
    </Svg>
  );
}

/** Scrolls the page so the box being typed in stays clear of the keyboard. iPhones only do this by themselves for one-line boxes. */
type Box = ComponentRef<typeof View> | null;
const KeepInView = createContext<{ keep(box: Box): void; letGo(box: Box): void }>({ keep() {}, letGo() {} });
const ROOM = 20;

function useKeepInView(top: number) {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  const at = useRef({ y: 0, height: 0 });
  const box = useRef<Box>(null);
  const view = useMemo(() => {
    const show = () => box.current && content.current && box.current.measureLayout(content.current, (_x, start, _w, h) => {
      const { y, height } = at.current;
      const bottom = start + h + ROOM;
      if (bottom > y + height) scroller.current?.scrollTo({ y: bottom - height, animated: true });
      // A box taller than the space left keeps its last line in view.
      else if (start - top - ROOM < y && h + top + 2 * ROOM <= height) scroller.current?.scrollTo({ y: Math.max(0, start - top - ROOM), animated: true });
    });
    return {
      show,
      typing: {
        keep: (next: Box) => { box.current = next; requestAnimationFrame(show); },
        // The next box can take over before the last one lets go.
        letGo: (old: Box) => { if (box.current === old) box.current = null; },
      },
      props: {
        ref: scroller, innerViewRef: content, scrollEventThrottle: 16,
        onScroll: (e: { nativeEvent: { contentOffset: { y: number } } }) => { at.current.y = e.nativeEvent.contentOffset.y; },
        onLayout: (e: LayoutChangeEvent) => { at.current.height = e.nativeEvent.layout.height; },
      },
    };
  }, [top]);
  // The page shrinks as the keyboard slides up, and a scroll before that ends stops short. The second one is for a keyboard that changes height, such as for a password.
  useEffect(() => {
    const listening = (['keyboardDidShow', 'keyboardDidChangeFrame'] as const).map((moved) => Keyboard.addListener(moved, () => requestAnimationFrame(view.show)));
    return () => listening.forEach((one) => one.remove());
  }, [view]);
  return view;
}

/** Green header, cream page, buttons at the bottom. Everything scrolls, so nothing is cut off at large text sizes. */
export function Screen({ title, back, tab, header, hero, children, footer }: {
  title?: string; back?: () => void; tab: string | ReactElement; header?: ReactNode; hero?: ReactNode; children?: ReactNode; footer?: ReactNode;
}) {
  const inset = useSafeAreaInsets();
  const [tabs, setTabs] = useState({ w: 0, y: 0 });
  const inView = useKeepInView(inset.top);
  return (
    <KeepInView value={inView.typing}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView {...inView.props} style={styles.fill} contentContainerStyle={styles.grow} keyboardShouldPersistTaps="handled" bounces={false}>
        {hero}
        <View style={[styles.header, hero ? styles.headerUnderHero : { paddingTop: Math.max(inset.top, 20) + 8 }]}>
          {hero && tabs.y > 0 && <Seam w={tabs.w} h={tabs.y} />}
          {(back || title) && (
            <View style={styles.titleRow}>
              {back && <RoundButton icon="back" label="Back" onPress={back} tint={color.paper} />}
              {title && <Title tint={color.paper} style={styles.shrink}>{title}</Title>}
            </View>
          )}
          {header}
          <View onLayout={({ nativeEvent: { layout } }) => setTabs({ w: layout.width, y: layout.y })}>{typeof tab === 'string' ? <FolderLabel>{tab}</FolderLabel> : tab}</View>
        </View>
        <View style={styles.body}>{children}</View>
        {footer && <View style={[styles.footer, { paddingBottom: Math.max(inset.bottom, 22) }]}>{footer}</View>}
      </ScrollView>
    </KeyboardAvoidingView>
    </KeepInView>
  );
}

/** `below` stays above the keyboard together with the box, for keyboards that have no return key. */
export function Field({ label, plain, right, below, style, ...props }: TextInputProps & { label: string; plain?: boolean; right?: ReactNode; below?: ReactNode }) {
  const [focused, setFocused] = useState(false);
  const { keep, letGo } = useContext(KeepInView);
  const whole = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={whole}>
      {!plain && <View style={styles.fieldTab}><Text weight="heavy" importantForAccessibility="no" aria-hidden>{label}</Text></View>}
      <View style={[styles.fieldBox, plain && { borderTopLeftRadius: 16 }, focused && styles.fieldFocused]}>
        <TextInput
          accessibilityLabel={label} placeholderTextColor={color.deepSage} selectionColor={color.deepSage}
          {...props}
          onFocus={(e) => { setFocused(true); keep(whole.current); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); letGo(whole.current); props.onBlur?.(e); }}
          style={[styles.input, style]}
        />
        {right}
      </View>
      {below && <View style={{ marginTop: 14 }}>{below}</View>}
    </View>
  );
}

/** The rounder box with its label above, used only on the recipe forms. */
export function PlainField({ label, on = 'page', center, unit, hideLabel, style, ...props }: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>>; label: string; on?: 'green' | 'page'; center?: boolean; unit?: string; hideLabel?: boolean }) {
  const [focused, setFocused] = useState(false);
  const { keep, letGo } = useContext(KeepInView);
  const whole = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={whole} style={style as StyleProp<ViewStyle>}>
      {!hideLabel && <Text weight="bold" tint={on === 'green' ? color.paper : color.forest} size={on === 'green' ? 19 : 16} aria-hidden importantForAccessibility="no" style={styles.plainLabel}>{label}</Text>}
      <View style={[styles.plainBox, { backgroundColor: on === 'green' ? color.paper : color.pale, borderColor: focused ? color.forest : 'transparent' }]}>
        <TextInput
          accessibilityLabel={label} placeholderTextColor={color.deepSage} selectionColor={color.deepSage}
          {...props}
          onFocus={(e) => { setFocused(true); keep(whole.current); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); letGo(whole.current); props.onBlur?.(e); }}
          onContentSizeChange={props.multiline && focused ? () => keep(whole.current) : undefined}
          style={[styles.plainInput, center && { textAlign: 'center', paddingHorizontal: 4 }, props.multiline && { minHeight: 76, textAlignVertical: 'top' }]}
        />
        {unit && <Text weight="bold" aria-hidden style={{ paddingRight: 14 }}>{unit}</Text>}
      </View>
    </View>
  );
}

export function PasswordField({ label, isNew, value, onChangeText, onSubmitEditing }: { label: string; isNew?: boolean; value: string; onChangeText(v: string): void; onSubmitEditing?: () => void }) {
  const [shown, setShown] = useState(false);
  const enough = value.length >= PASSWORD_MIN;
  return (
    <View style={styles.gap}>
      <Field
        label={label} value={value} onChangeText={onChangeText} onSubmitEditing={onSubmitEditing} secureTextEntry={!shown}
        autoCapitalize="none" autoCorrect={false} autoComplete={isNew ? 'new-password' : 'current-password'} textContentType={isNew ? 'newPassword' : 'password'}
        right={
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} onPress={() => setShown(!shown)} style={styles.show}>
            <Text weight="heavy">{shown ? 'Hide' : 'Show'}</Text>
          </Pressable>
        }
      />
      {isNew && (
        <View accessible accessibilityLabel={`${PASSWORD_MIN} characters or more${enough ? ', done' : ''}`} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: enough ? color.orange : color.tan }]}>{enough && <Icon name="check" size={18} />}</View>
          <Text>{PASSWORD_MIN} characters or more</Text>
        </View>
      )}
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
      <Icon name="alert" />
      <Text weight="bold" style={styles.shrink}>{children}</Text>
    </View>
  );
}

export function Pill({ label, picked, disabled, onPress, icon }: { label: string; picked?: boolean; disabled?: boolean; onPress(): void; icon?: IconName }) {
  const shown = picked ? 'check' : icon;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: picked, disabled }} disabled={disabled} aria-pressed={picked} onPress={onPress}
      style={[styles.pill, { backgroundColor: picked ? color.orange : color.tan, opacity: disabled ? 0.55 : 1 }]}
    >
      {shown && <Icon name={shown} size={19} />}
      <Text weight="heavy">{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProviderButton({ provider, onPress, disabled }: { provider: 'apple' | 'google'; onPress(): void; disabled?: boolean }) {
  const apple = provider === 'apple';
  const label: TextStyle = { fontFamily: font.semibold, fontSize: 20, color: apple ? '#000' : '#1F1F1F' };
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.provider, pressed && { opacity: 0.8 }]}>
      {apple ? <Icon name="apple" size={22} tint="#000" /> : <Image source={require('../../assets/google-g.png')} style={styles.google} accessible={false} />}
      <RNText style={label} maxFontSizeMultiplier={1.4}>Continue with {apple ? 'Apple' : 'Google'}</RNText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.cream },
  grow: { flexGrow: 1 },
  shrink: { flexShrink: 1 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gap: { gap: 14 },
  underline: { textDecorationLine: 'underline' },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  button: { minHeight: 56, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: color.sage },
  headerUnderHero: { marginTop: -38, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 24 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, marginBottom: 22 },
  folderRow: { flexDirection: 'row' },
  folderLabel: { paddingLeft: 20, paddingRight: 2, paddingVertical: 15, marginRight: 60 },
  folderShape: { position: 'absolute', left: 0, top: 0 },
  body: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20, gap: 14 },
  footer: { paddingHorizontal: 20, gap: 10 },
  fieldTab: { alignSelf: 'flex-start', minHeight: 32, paddingHorizontal: 14, paddingTop: 6, borderTopLeftRadius: 13, borderTopRightRadius: 13, backgroundColor: color.paper },
  fieldBox: { minHeight: 56, flexDirection: 'row', alignItems: 'center', borderTopRightRadius: 16, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, backgroundColor: color.paper, borderBottomWidth: 3, borderBottomColor: color.deepSage },
  fieldFocused: { borderBottomColor: color.forest, backgroundColor: '#FFFFFF' },
  input: { flex: 1, minWidth: 0, minHeight: 53, paddingHorizontal: 20, paddingVertical: 10, fontFamily: font.bold, fontSize: 19, color: color.forest },
  plainLabel: { marginBottom: 6 },
  plainBox: { minHeight: 52, borderRadius: 18, borderWidth: 2, flexDirection: 'row', alignItems: 'center' },
  // The box's own border shows focus, so the browser's outline is off.
  plainInput: { outlineWidth: 0, flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, fontFamily: font.bold, fontSize: 17, color: color.forest },
  show: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 16, backgroundColor: color.peach },
  pill: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: { borderRadius: 24, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, paddingHorizontal: 16 },
  provider: { minHeight: 50, borderRadius: 25, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  google: { width: 20, height: 20 },
});
