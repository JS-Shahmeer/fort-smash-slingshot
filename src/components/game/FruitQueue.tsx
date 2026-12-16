import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { Fruit } from '@/art/Fruit';
import type { FruitModel } from '@/game/GameSession';

const BIG = 58;
const SMALL = 42;
const GAP = 4;

/**
 * Remaining fruits, bottom-left. The one on the slingshot is highlighted and drawn first.
 * One Skia canvas for the whole row (not one per fruit) keeps GPU surfaces to a minimum.
 */
export function FruitQueue({ fruits }: { fruits: FruitModel[] }) {
  const waiting = fruits.filter((f) => f.state === 'loaded' || f.state === 'queued');
  const width = waiting.length ? BIG + (waiting.length - 1) * (SMALL + GAP) : 1;
  return (
    <Canvas style={{ width, height: BIG }}>
      {waiting.map((f, i) => {
        const next = i === 0;
        const size = next ? BIG : SMALL;
        const left = next ? 0 : BIG + GAP + (i - 1) * (SMALL + GAP);
        const cx = left + size / 2;
        const cy = BIG - size / 2;
        return (
          <Group key={f.id}>
            {next && <Circle cx={cx} cy={cy} r={size / 2 - 2} color="rgba(255,210,63,0.55)" />}
            {next && <Circle cx={cx} cy={cy} r={size / 2 - 2} color="#FFD23F" style="stroke" strokeWidth={3} />}
            <Group transform={[{ translateX: cx }, { translateY: cy + (f.type === 'banana' ? -3 : 3) }]}>
              <Fruit type={f.type} r={size * (f.type === 'watermelon' ? 0.27 : 0.3)} lookX={0.6} lookY={0} face={true} />
            </Group>
          </Group>
        );
      })}
    </Canvas>
  );
}
