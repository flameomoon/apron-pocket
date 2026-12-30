import { Tabs } from 'expo-router';
import { Dimensions, Easing } from 'react-native';
import { LATER } from '../../src/config';
import { useSession } from '../../src/session';
import { color } from '../../src/theme';
import { useReduceMotion } from '../../src/ui/motion';
import { NavBar } from '../../src/ui/nav';

/** "Our recipes" and "Kitchens", side by side. Switching slides between them while the bar stays still. */
export default function Home() {
  const { kitchen } = useSession();
  const still = useReduceMotion();
  return (
    <Tabs
      backBehavior="none"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: color.cream },
        // With Reduce Motion on, the screens change without moving.
        animation: still ? 'none' : 'shift',
        transitionSpec: { animation: 'timing', config: { duration: 280, easing: Easing.out(Easing.cubic) } },
        sceneStyleInterpolator: ({ current }) => {
          const { width } = Dimensions.get('window');
          return { sceneStyle: { transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }] } };
        },
      }}
      tabBar={({ state }) => {
        const { name, params } = state.routes[state.index]!;
        const open = name === 'kitchen' ? (params as { section?: string } | undefined)?.section : undefined;
        return <NavBar at={name === 'friends' ? 'friends' : 'kitchen'} into={kitchen?.sections.find((s) => s.id === open)?.id} />;
      }}
    >
      {/* A list, because Tabs complains about an empty child. */}
      {[
        <Tabs.Protected key="kitchen" guard={!!kitchen}><Tabs.Screen name="kitchen" /></Tabs.Protected>,
        ...(LATER ? [<Tabs.Screen key="friends" name="friends" />] : []),
      ]}
    </Tabs>
  );
}
