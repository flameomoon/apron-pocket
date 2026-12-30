import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True when someone has asked their phone to move less. */
export function useReduceMotion() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setOn, () => {});
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn);
    return () => change.remove();
  }, []);
  return on;
}
