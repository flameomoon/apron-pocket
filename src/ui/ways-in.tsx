import { Platform, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { LATER } from '../config';
import type { Provider } from '../data/types';
import { ProviderButton } from './kit';

/** Apple's own button on iPhone, as Apple requires. The drawn one only appears in the browser preview. */
export function WaysIn({ onPick, busy }: { onPick(provider: Provider): void; busy: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      {Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={25} style={{ height: 50 }} onPress={() => { if (!busy) onPick('apple'); }}
        />
      ) : <ProviderButton provider="apple" onPress={() => onPick('apple')} disabled={busy} />}
      {LATER && <ProviderButton provider="google" onPress={() => onPick('google')} disabled={busy} />}
    </View>
  );
}
