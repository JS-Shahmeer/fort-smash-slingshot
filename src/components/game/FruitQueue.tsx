import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { View } from 'react-native';
import Animated, { ZoomIn, ZoomOut, LinearTransition } from 'react-native-reanimated';
import { Fruit } from '@/art/Fruit';
import type { FruitModel } from '@/game/GameSession';

/** Remaining fruits, bottom-left. The one on the slingshot is highlighted and drawn first. */
export function FruitQueue({ fruits }: { fruits: FruitModel[] }) {
  const waiting = fruits.filter((f) => f.state === 'loaded' || f.state === 'queued');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
      {waiting.map((f, i) => {
        const next = i === 0;
        const size = next ? 58 : 42;
        return (
          <Animated.View key={f.id} entering={ZoomIn.springify()} exiting={ZoomOut.duration(200)} layout={LinearTransition.springify()}>
            <Canvas style={{ width: size, height: size }}>
              {next && <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} color="rgba(255,210,63,0.55)" />}
              {next && <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} color="#FFD23F" style="stroke" strokeWidth={3} />}
              <Group transform={[{ translateX: size / 2 }, { translateY: size / 2 + (f.type === 'banana' ? -3 : 3) }]}>
                <Fruit type={f.type} r={size * (f.type === 'watermelon' ? 0.27 : 0.3)} lookX={0.6} lookY={0} face={true} />
              </Group>
            </Canvas>
          </Animated.View>
        );
      })}
    </View>
  );
}
