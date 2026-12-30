import { DelaGothicOne_400Regular } from '@expo-google-fonts/dela-gothic-one';
import { Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EMAIL_SIGN_IN, LATER } from '../src/config';
import { SessionProvider, useSession } from '../src/session';
import { color } from '../src/theme';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [loaded, failed] = useFonts({ DelaGothicOne_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold });
  if (!loaded && !failed) return null;
  return (
    <SafeAreaProvider>
      <SessionProvider><Screens /></SessionProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { ready, person, kitchen, visiting } = useSession();
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.cream } }}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        {EMAIL_SIGN_IN && <Stack.Screen name="new-password" />}
        <Stack.Protected guard={!person}>
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="log-in" />
        </Stack.Protected>
        {EMAIL_SIGN_IN && (
          <Stack.Protected guard={!person}>
            <Stack.Screen name="create-account" />
            <Stack.Screen name="forgot-password" />
            <Stack.Screen name="check-email" />
          </Stack.Protected>
        )}
        <Stack.Protected guard={!!person}>
          <Stack.Screen name="name-kitchen" />
          <Stack.Screen name="join" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="about-you" />
          <Stack.Screen name="delete-account" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        {/* A guest can look around before naming a kitchen of their own. */}
        <Stack.Protected guard={!!person && (!!kitchen || visiting.length > 0)}>
          <Stack.Screen name="(home)" options={{ animation: 'fade' }} />
          <Stack.Screen name="recipe" />
        </Stack.Protected>
        {LATER && (
          <Stack.Protected guard={visiting.length > 0}>
            <Stack.Screen name="visit" />
          </Stack.Protected>
        )}
        <Stack.Protected guard={!!person && !!kitchen}>
          <Stack.Screen name="share" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="who" />
          <Stack.Screen name="decide" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="this-or-that" options={{ animation: 'fade' }} />
          <Stack.Screen name="invite" />
          <Stack.Screen name="sections" />
          <Stack.Screen name="new-section" />
          <Stack.Screen name="add" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          {/* The back swipe is off where it would throw away something typed. */}
          <Stack.Screen name="write" />
          <Stack.Screen name={LATER ? 'bring-in' : 'tiktok'} options={{ gestureEnabled: false }} />
          <Stack.Screen name="tabbed" options={{ gestureEnabled: false }} />
          <Stack.Screen name="cooked" options={{ gestureEnabled: false }} />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
          <Stack.Screen name="edit-recipe" options={{ gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
