import { useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Renders its children only while the screen is focused (plus a short grace period so screen
 * transitions still look right). Menu screens stay mounted under the game in the navigation stack;
 * without this their animated Skia canvases keep drawing behind the game and use GPU memory.
 */
export function FocusGate({ children, color, graceMs = 450 }: { children: ReactNode; color: string; graceMs?: number }) {
  const focused = useIsFocused();
  // `hidden` only turns true after the screen has been blurred for graceMs; focusing again shows it at once.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (focused) return;
    const t = setTimeout(() => setHidden(true), graceMs);
    return () => {
      clearTimeout(t);
      setHidden(false);
    };
  }, [focused, graceMs]);
  if (focused || !hidden) return <>{children}</>;
  return <View style={{ flex: 1, backgroundColor: color }} />;
}
