import { Circle, Group, Line, Oval, Paint, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { colors } from '@/theme';
import { svgPath } from './shapes';

export type FruitType = 'cherry' | 'banana' | 'grape' | 'watermelon' | 'pineapple';

export const FRUIT_INFO: Record<FruitType, { name: string; color: string; radiusScale: number }> = {
  cherry: { name: 'Cherry Bomb', color: colors.cherry, radiusScale: 1 },
  banana: { name: 'Banana Boomerang', color: colors.banana, radiusScale: 1 },
  grape: { name: 'Grape Splitter', color: colors.grape, radiusScale: 0.95 },
  watermelon: { name: 'Watermelon Tank', color: colors.watermelon, radiusScale: 1.3 },
  pineapple: { name: 'Pineapple Dash', color: colors.pineapple, radiusScale: 1.05 },
};

const OUTLINE = colors.outline;

type Props = {
  type: FruitType;
  /** Base radius in px. The drawing is centred on (0,0); position it with a parent Group. */
  r: number;
  /** 1 = eyes open, 0 = closed. */
  eyeOpen?: SharedValue<number> | number;
  /** Pupil offset, -1..1 on each axis (direction the fruit is looking). */
  lookX?: SharedValue<number> | number;
  lookY?: SharedValue<number> | number;
  /** Show the face. Tiny split grapes skip it. */
  face?: boolean;
  mood?: 'happy' | 'determined' | 'dizzy';
};

const val = (v: SharedValue<number> | number | undefined, d: number) => {
  'worklet';
  if (v === undefined) return d;
  return typeof v === 'number' ? v : v.value;
};

/** A Fruit Squad member, drawn with outlined cartoon shapes. */
export function Fruit({ type, r, eyeOpen, lookX, lookY, face = true, mood = 'happy' }: Props) {
  const R = r * FRUIT_INFO[type].radiusScale;
  return (
    <Group>
      <FruitBody type={type} r={R} />
      {face && <Face r={R} type={type} eyeOpen={eyeOpen} lookX={lookX} lookY={lookY} mood={mood} />}
    </Group>
  );
}

function Outline({ w = 3 }: { w?: number }) {
  return <Paint style="stroke" strokeWidth={w} color={OUTLINE} strokeJoin="round" strokeCap="round" />;
}

function Shine({ r, x = -0.38, y = -0.42 }: { r: number; x?: number; y?: number }) {
  return (
    <Group>
      <Oval x={r * x - r * 0.18} y={r * y - r * 0.12} width={r * 0.36} height={r * 0.24} color="rgba(255,255,255,0.75)" />
      <Circle cx={r * (x + 0.28)} cy={r * (y - 0.06)} r={r * 0.06} color="rgba(255,255,255,0.8)" />
    </Group>
  );
}

function Ball({ r, color, dark }: { r: number; color: string; dark: string }) {
  return (
    <Circle cx={0} cy={0} r={r}>
      <RadialGradient c={vec(-r * 0.35, -r * 0.35)} r={r * 1.5} colors={[lighten(color), color, dark]} positions={[0, 0.55, 1]} />
      <Outline w={Math.max(2.5, r * 0.09)} />
    </Circle>
  );
}

function FruitBody({ type, r }: { type: FruitType; r: number }) {
  const w = Math.max(2.5, r * 0.09);
  switch (type) {
    case 'cherry':
      return (
        <Group>
          <Path
            path={svgPath(`M 0 ${-r * 0.85} Q ${r * 0.15} ${-r * 1.5} ${r * 0.55} ${-r * 1.65}`)}
            style="stroke"
            strokeWidth={w * 1.4}
            color="#5B3A1A"
            strokeCap="round"
          />
          <Path
            path={svgPath(`M ${r * 0.5} ${-r * 1.62} Q ${r * 1.05} ${-r * 1.9} ${r * 1.15} ${-r * 1.35} Q ${r * 0.75} ${-r * 1.25} ${r * 0.5} ${-r * 1.62} Z`)}
            color={colors.green}
          >
            <Outline w={w * 0.8} />
          </Path>
          <Ball r={r} color={colors.cherry} dark="#A3121C" />
          <Shine r={r} />
        </Group>
      );
    case 'banana': {
      const d = `M ${-r * 1.15} ${-r * 0.35}
        C ${-r * 1.0} ${r * 0.85}, ${r * 0.9} ${r * 1.05}, ${r * 1.2} ${-r * 0.25}
        C ${r * 0.75} ${r * 0.35}, ${-r * 0.55} ${r * 0.35}, ${-r * 1.15} ${-r * 0.35} Z`;
      const body = `M ${-r * 1.2} ${-r * 0.55}
        C ${-r * 1.25} ${r * 1.15}, ${r * 1.2} ${r * 1.2}, ${r * 1.25} ${-r * 0.55}
        C ${r * 0.8} ${-r * 0.05}, ${-r * 0.8} ${-r * 0.05}, ${-r * 1.2} ${-r * 0.55} Z`;
      return (
        <Group>
          <Path path={svgPath(body)} color={colors.banana}>
            <RadialGradient c={vec(-r * 0.2, -r * 0.1)} r={r * 1.6} colors={['#FFF09A', colors.banana, '#E0A800']} positions={[0, 0.5, 1]} />
            <Outline w={w} />
          </Path>
          <Path path={svgPath(d)} color="rgba(224,168,0,0.35)" />
          <Path path={svgPath(`M ${-r * 1.2} ${-r * 0.55} L ${-r * 1.35} ${-r * 0.8}`)} style="stroke" strokeWidth={w * 2} color="#5B3A1A" strokeCap="round" />
          <Circle cx={r * 1.22} cy={-r * 0.55} r={w * 0.9} color="#5B3A1A" />
        </Group>
      );
    }
    case 'grape':
      return (
        <Group>
          {[-0.62, 0, 0.62].map((dx, i) => (
            <Circle key={i} cx={dx * r} cy={-r * (i === 1 ? 0.95 : 0.78)} r={r * 0.36} color="#7A3596">
              <Outline w={w * 0.8} />
            </Circle>
          ))}
          <Path
            path={svgPath(`M 0 ${-r * 1.25} Q ${r * 0.1} ${-r * 1.6} ${-r * 0.1} ${-r * 1.75}`)}
            style="stroke"
            strokeWidth={w * 1.3}
            color="#5B3A1A"
            strokeCap="round"
          />
          <Path
            path={svgPath(`M 0 ${-r * 1.4} Q ${-r * 0.7} ${-r * 1.9} ${-r * 0.95} ${-r * 1.3} Q ${-r * 0.45} ${-r * 1.2} 0 ${-r * 1.4} Z`)}
            color={colors.green}
          >
            <Outline w={w * 0.8} />
          </Path>
          <Ball r={r} color={colors.grape} dark="#5B2370" />
          <Shine r={r} />
        </Group>
      );
    case 'watermelon':
      return (
        <Group>
          <Ball r={r} color={colors.watermelon} dark="#1F6B2A" />
          {[-0.55, 0, 0.55].map((k, i) => (
            <Path
              key={i}
              path={svgPath(`M ${k * r} ${-r * 0.97} Q ${k * r * 1.7 + (k === 0 ? r * 0.12 : 0)} 0 ${k * r} ${r * 0.97}`)}
              style="stroke"
              strokeWidth={r * 0.14}
              color="#1F6B2A"
              strokeCap="round"
            />
          ))}
          <Circle cx={0} cy={0} r={r} style="stroke" strokeWidth={w} color={OUTLINE} />
          <Shine r={r} />
        </Group>
      );
    case 'pineapple': {
      const leaves = [-0.55, -0.25, 0, 0.25, 0.55]
        .map(
          (k) =>
            `M ${k * r * 0.6} ${-r * 0.85} L ${k * r * 1.25} ${-r * (k === 0 ? 1.85 : 1.55 - Math.abs(k) * 0.4)} L ${k * r * 0.6 + r * 0.22} ${-r * 0.85} Z`,
        )
        .join(' ');
      return (
        <Group>
          <Path path={svgPath(leaves)} color="#4E9A26">
            <Outline w={w * 0.8} />
          </Path>
          <Oval x={-r * 0.92} y={-r * 1.02} width={r * 1.84} height={r * 2.04}>
            <RadialGradient c={vec(-r * 0.3, -r * 0.35)} r={r * 1.6} colors={['#FFD27A', colors.pineapple, '#C96A00']} positions={[0, 0.5, 1]} />
            <Outline w={w} />
          </Oval>
          <Group clip={svgPath(`M ${-r * 0.92} 0 A ${r * 0.92} ${r * 1.02} 0 1 0 ${r * 0.92} 0 A ${r * 0.92} ${r * 1.02} 0 1 0 ${-r * 0.92} 0 Z`)}>
            {[-1.2, -0.6, 0, 0.6, 1.2].map((k, i) => (
              <Group key={i}>
                <Line p1={vec(k * r - r, -r)} p2={vec(k * r + r, r)} color="rgba(140,70,0,0.45)" strokeWidth={r * 0.06} />
                <Line p1={vec(k * r + r, -r)} p2={vec(k * r - r, r)} color="rgba(140,70,0,0.45)" strokeWidth={r * 0.06} />
              </Group>
            ))}
          </Group>
          <Shine r={r} x={-0.35} y={-0.5} />
        </Group>
      );
    }
  }
}

function Face({
  r,
  type,
  eyeOpen,
  lookX,
  lookY,
  mood,
}: {
  r: number;
  type: FruitType;
  eyeOpen?: SharedValue<number> | number;
  lookX?: SharedValue<number> | number;
  lookY?: SharedValue<number> | number;
  mood: 'happy' | 'determined' | 'dizzy';
}) {
  const fy = type === 'banana' ? r * 0.25 : type === 'pineapple' ? r * 0.05 : 0;
  const ex = r * 0.34;
  const ey = fy - r * 0.12;
  const eyeR = r * 0.22;

  const eyeTransform = useDerivedValue(() => [{ translateY: ey }, { scaleY: Math.max(0.08, val(eyeOpen, 1)) }, { translateY: -ey }]);
  const pupilTransform = useDerivedValue(() => [{ translateX: val(lookX, 0.2) * eyeR * 0.45 }, { translateY: val(lookY, 0) * eyeR * 0.45 }]);

  const mouth =
    mood === 'determined'
      ? `M ${-r * 0.2} ${fy + r * 0.32} L ${r * 0.2} ${fy + r * 0.3}`
      : mood === 'dizzy'
        ? `M ${-r * 0.18} ${fy + r * 0.36} Q 0 ${fy + r * 0.22} ${r * 0.18} ${fy + r * 0.36}`
        : `M ${-r * 0.22} ${fy + r * 0.22} Q 0 ${fy + r * 0.5} ${r * 0.22} ${fy + r * 0.22} Z`;

  return (
    <Group>
      {/* cheeks */}
      <Oval x={-r * 0.72} y={fy + r * 0.12} width={r * 0.3} height={r * 0.16} color="rgba(255,120,140,0.45)" />
      <Oval x={r * 0.42} y={fy + r * 0.12} width={r * 0.3} height={r * 0.16} color="rgba(255,120,140,0.45)" />
      <Group transform={eyeTransform}>
        {[-ex, ex].map((x) => (
          <Group key={x}>
            <Circle cx={x} cy={ey} r={eyeR} color={colors.white}>
              <Paint style="stroke" strokeWidth={Math.max(1.5, r * 0.05)} color={OUTLINE} />
            </Circle>
            <Group transform={pupilTransform}>
              <Circle cx={x} cy={ey} r={eyeR * 0.55} color="#2B1A10" />
              <Circle cx={x - eyeR * 0.18} cy={ey - eyeR * 0.2} r={eyeR * 0.18} color={colors.white} />
            </Group>
          </Group>
        ))}
      </Group>
      {mood === 'determined' && (
        <Path
          path={svgPath(
            `M ${-ex - eyeR} ${ey - eyeR * 1.3} L ${-ex + eyeR} ${ey - eyeR * 0.9} M ${ex + eyeR} ${ey - eyeR * 1.3} L ${ex - eyeR} ${ey - eyeR * 0.9}`,
          )}
          style="stroke"
          strokeWidth={Math.max(2, r * 0.08)}
          strokeCap="round"
          color={OUTLINE}
        />
      )}
      <Path path={svgPath(mouth)} color={mood === 'happy' ? '#7A1F1F' : 'transparent'}>
        <Paint style="stroke" strokeWidth={Math.max(1.8, r * 0.06)} color={OUTLINE} strokeCap="round" strokeJoin="round" />
      </Path>
    </Group>
  );
}

function lighten(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}
