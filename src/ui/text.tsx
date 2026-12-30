import type { ComponentRef, Ref } from 'react';
import { Text as RNText, type TextProps } from 'react-native';
import { color, font } from '../theme';

type Weight = 'medium' | 'semibold' | 'bold' | 'heavy';

export function Text({ size = 17, weight = 'semibold', tint = color.forest, style, ...props }: TextProps & { size?: number; weight?: Weight; tint?: string }) {
  return <RNText {...props} style={[{ fontFamily: font[weight], fontSize: size, lineHeight: size * 1.35, color: tint }, style]} />;
}

export function Title({ size = 25, tint = color.forest, style, ...props }: TextProps & { size?: number; tint?: string; ref?: Ref<ComponentRef<typeof RNText>> }) {
  return <RNText accessibilityRole="header" {...props} style={[{ fontFamily: font.display, fontSize: size, lineHeight: size * 1.22, color: tint }, style]} />;
}
