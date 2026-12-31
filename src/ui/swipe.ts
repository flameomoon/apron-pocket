import { useNavigation, usePathname } from 'expo-router';
import { useEffect } from 'react';

/** The back swipe is off on these, because it would throw away something typed. */
export const NO_SWIPE = ['bring-in', 'tiktok', 'tabbed', 'cooked', 'edit-recipe', 'delete-account'];

/** Turns the back swipe off while something on the screen is dragged around. */
export function useNoSwipe() {
  const navigation = useNavigation();
  const screen = usePathname().slice(1);
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: !NO_SWIPE.includes(screen) });
  }, [navigation, screen]);
}
