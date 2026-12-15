import { Canvas } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';
import { Backdrop } from '@/art/Backdrop';
import { useSeconds } from '@/art/useAnimationClock';
import { getWorld } from '@/game/levels/worlds';

/** Full-screen animated world background for menu screens. Slowly pans for a gentle parallax. */
export function ScreenBackdrop({ worldId = 1, pan = true, children }: { worldId?: number; pan?: boolean; children?: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const t = useSeconds();
  const cam = useDerivedValue(() => (pan ? Math.sin(t.value * 0.08) * width * 0.25 + width * 0.25 : 0));
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Backdrop width={width} height={height} world={getWorld(worldId)} time={t} cameraX={cam} />
      {children}
    </Canvas>
  );
}
