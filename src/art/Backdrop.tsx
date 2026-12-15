import { Circle, Group, LinearGradient, Paint, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import type { WorldTheme } from '@/game/levels/worlds';
import { colors } from '@/theme';
import { blobPath, hillPath, mountainPaths, svgPath } from './shapes';

type Props = {
  width: number;
  height: number;
  world: WorldTheme;
  /** Seconds since start; drives cloud drift. */
  time: SharedValue<number>;
  /** Camera x offset in px; layers move at different speeds for parallax. */
  cameraX?: SharedValue<number>;
  /** Camera y offset in px (negative = looking up); scenery slides down accordingly. */
  cameraY?: SharedValue<number>;
  /** Height of the ground strip from the bottom. */
  groundHeight?: number;
};

/**
 * Layered storybook background: sky, sun, distant hills/mountains/castle, mid trees,
 * drifting clouds, the ground and foreground bushes. Each layer has its own parallax factor.
 */
export function Backdrop({ width: W, height: H, world, time, cameraX, cameraY, groundHeight = H * 0.16 }: Props) {
  const groundY = H - groundHeight;
  const span = W * 2.2; // layers are wider than the screen so parallax never shows an edge

  const far = useDerivedValue(() => [{ translateX: -((cameraX?.value ?? 0) * 0.15) }, { translateY: -((cameraY?.value ?? 0) * 0.3) }]);
  const mid = useDerivedValue(() => [{ translateX: -((cameraX?.value ?? 0) * 0.35) }, { translateY: -((cameraY?.value ?? 0) * 0.6) }]);
  const near = useDerivedValue(() => [{ translateX: -(cameraX?.value ?? 0) }, { translateY: -(cameraY?.value ?? 0) }]);

  const sunT = useDerivedValue(() => [{ rotate: time.value * 0.15 }]);

  const scenery = useMemo(() => buildScenery(world, W, H, groundY, span), [world, W, H, groundY, span]);

  return (
    <Group>
      <Rect x={0} y={0} width={W} height={H}>
        <LinearGradient start={vec(0, 0)} end={vec(0, groundY)} colors={[world.skyTop, world.skyBottom]} />
      </Rect>

      {/* sun */}
      <Group transform={[{ translateX: W * 0.82 }, { translateY: H * 0.18 }]}>
        <Group transform={sunT}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            const r0 = H * 0.085;
            const r1 = H * 0.13;
            return (
              <Path
                key={i}
                path={svgPath(
                  `M ${Math.cos(a - 0.12) * r0} ${Math.sin(a - 0.12) * r0} L ${Math.cos(a) * r1} ${Math.sin(a) * r1} L ${Math.cos(a + 0.12) * r0} ${Math.sin(a + 0.12) * r0} Z`,
                )}
                color={world.id === 3 ? 'rgba(255,190,90,0.6)' : 'rgba(255,240,150,0.75)'}
              />
            );
          })}
        </Group>
        <Circle cx={0} cy={0} r={H * 0.075} color={world.id === 3 ? '#FFB347' : '#FFE066'}>
          <Paint style="stroke" strokeWidth={3} color={world.id === 3 ? '#E07B39' : '#F5B700'} />
        </Circle>
      </Group>

      <Clouds W={W} H={H} time={time} dark={world.id === 3} />

      <Group transform={far}>{scenery.far}</Group>
      <Group transform={mid}>{scenery.mid}</Group>

      {/* ground */}
      <Group transform={near}>
        <Rect x={-W * 0.5} y={groundY + 10} width={span * 2} height={groundHeight + 2000}>
          <LinearGradient start={vec(0, groundY)} end={vec(0, H)} colors={world.id === 2 ? ['#D6ECFA', '#A9CBE6'] : [colors.dirt, colors.dirtDark]} />
        </Rect>
        <Path path={scenery.grassPath} color={world.ground}>
          <Paint style="stroke" strokeWidth={4} color={world.groundDark} />
        </Path>
        {scenery.near}
      </Group>
    </Group>
  );
}

function Clouds({ W, H, time, dark }: { W: number; H: number; time: SharedValue<number>; dark: boolean }) {
  const defs = useMemo(
    () => [
      { x: 0.1, y: 0.12, s: 1.0, v: 9 },
      { x: 0.45, y: 0.22, s: 0.7, v: 6 },
      { x: 0.75, y: 0.08, s: 0.85, v: 12 },
      { x: 1.05, y: 0.3, s: 0.55, v: 5 },
    ],
    [],
  );
  return (
    <Group>
      {defs.map((d, i) => (
        <Cloud key={i} W={W} H={H} def={d} time={time} dark={dark} seed={i + 1} />
      ))}
    </Group>
  );
}

function Cloud({
  W,
  H,
  def,
  time,
  dark,
  seed,
}: {
  W: number;
  H: number;
  def: { x: number; y: number; s: number; v: number };
  time: SharedValue<number>;
  dark: boolean;
  seed: number;
}) {
  const cw = H * 0.32 * def.s;
  const ch = H * 0.11 * def.s;
  const wrap = W + cw * 2;
  const t = useDerivedValue(() => {
    const x = (((def.x * W + time.value * def.v) % wrap) + wrap) % wrap;
    return [{ translateX: x - cw }, { translateY: def.y * H }];
  });
  const path = blobPath(0, 0, cw, ch, 4, seed);
  return (
    <Group transform={t}>
      <Path path={path} color={dark ? 'rgba(255,220,200,0.85)' : 'rgba(255,255,255,0.95)'}>
        <Paint style="stroke" strokeWidth={2.5} color={dark ? 'rgba(160,110,140,0.5)' : 'rgba(120,170,210,0.45)'} />
      </Path>
    </Group>
  );
}

function buildScenery(world: WorldTheme, W: number, H: number, groundY: number, span: number) {
  const x0 = -W * 0.5;
  const x1 = x0 + span * 2;
  let far: React.ReactNode;
  let mid: React.ReactNode;
  const near: React.ReactNode[] = [];

  if (world.id === 1) {
    far = (
      <Group>
        <Path path={hillPath(x0, x1, groundY - H * 0.12, H * 0.2, 5, groundY + 20, 0.5)} color="#9ED98E" />
        <Path path={hillPath(x0, x1, groundY - H * 0.02, H * 0.16, 7, groundY + 20, 2)} color="#7CC76A" />
      </Group>
    );
    mid = (
      <Group>
        {spread(x0, x1, W * 0.28, 3).map((x, i) => (
          <FruitTree key={i} x={x} baseY={groundY + 4} size={H * (0.16 + 0.04 * ((i * 7) % 3))} seed={i} />
        ))}
      </Group>
    );
  } else if (world.id === 2) {
    const [m1, s1] = mountainPaths(x0, x1, groundY + 10, H * 0.55, 9, 1);
    const [m2, s2] = mountainPaths(x0 + 60, x1, groundY + 10, H * 0.35, 12, 4);
    far = (
      <Group>
        <Path path={m1} color="#8FB3DE" />
        <Path path={s1} color="#FFFFFF" />
        <Path path={m2} color="#6E98CC" />
        <Path path={s2} color="#F2F9FF" />
      </Group>
    );
    mid = (
      <Group>
        {spread(x0, x1, W * 0.2, 5).map((x, i) => (
          <PineTree key={i} x={x} baseY={groundY + 6} size={H * (0.14 + 0.05 * ((i * 5) % 3))} snowy />
        ))}
      </Group>
    );
  } else {
    far = (
      <Group>
        <Path path={hillPath(x0, x1, groundY - H * 0.1, H * 0.18, 4, groundY + 20, 1)} color="#7A5C8E" />
        <CastleSilhouette x={W * 0.55} baseY={groundY - H * 0.05} h={H * 0.42} />
        <CastleSilhouette x={W * 1.8} baseY={groundY - H * 0.02} h={H * 0.34} />
      </Group>
    );
    mid = (
      <Group>
        <Path path={hillPath(x0, x1, groundY, H * 0.1, 8, groundY + 20, 3)} color="#55703A" />
        {spread(x0, x1, W * 0.33, 7).map((x, i) => (
          <PineTree key={i} x={x} baseY={groundY + 6} size={H * (0.12 + 0.04 * ((i * 3) % 3))} dark />
        ))}
      </Group>
    );
  }

  // foreground bushes / rocks along the ground edge
  spread(x0, x1, W * 0.4, 11).forEach((x, i) => {
    const s = H * (0.05 + 0.02 * (i % 3));
    near.push(
      <Path
        key={`b${i}`}
        path={blobPath(x, groundY - s * 0.15, s * 2.4, s, 3, i + 2)}
        color={world.id === 2 ? '#F2F9FF' : world.id === 3 ? '#4B5F2A' : '#4CAF50'}
      >
        <Paint style="stroke" strokeWidth={2.5} color={world.id === 2 ? '#A9CBE6' : '#2E6B30'} />
      </Path>,
    );
  });

  const grass = hillPath(x0, x1, groundY + 6, 6, 40, groundY + 40, 0);
  return { far, mid, near, grassPath: grass };
}

function spread(x0: number, x1: number, gap: number, seed: number) {
  const xs: number[] = [];
  let x = x0 + gap * 0.3;
  let k = seed;
  while (x < x1) {
    xs.push(x);
    k = (k * 9301 + 49297) % 233280;
    x += gap * (0.7 + (k / 233280) * 0.6);
  }
  return xs;
}

function FruitTree({ x, baseY, size, seed }: { x: number; baseY: number; size: number; seed: number }) {
  const canopy = blobPath(x, baseY - size * 1.25, size * 1.3, size * 0.75, 4, seed + 3);
  const fruitColors = [colors.cherry, colors.pineapple, colors.banana];
  return (
    <Group>
      <RoundedRect x={x - size * 0.08} y={baseY - size * 0.9} width={size * 0.16} height={size * 0.9} r={4} color="#8A5428">
        <Paint style="stroke" strokeWidth={2.5} color={colors.outline} />
      </RoundedRect>
      <Path path={canopy} color="#57B347">
        <Paint style="stroke" strokeWidth={2.5} color="#2E6B30" />
      </Path>
      {[-0.35, 0.05, 0.4].map((k, i) => (
        <Circle key={i} cx={x + k * size * 0.9} cy={baseY - size * (1.25 + 0.15 * ((i + seed) % 2))} r={size * 0.07} color={fruitColors[(i + seed) % 3]}>
          <Paint style="stroke" strokeWidth={1.5} color={colors.outline} />
        </Circle>
      ))}
    </Group>
  );
}

function PineTree({ x, baseY, size, snowy, dark }: { x: number; baseY: number; size: number; snowy?: boolean; dark?: boolean }) {
  const fill = dark ? '#2F4A2A' : '#3E7D5A';
  const tiers = [0, 1, 2].map((i) => {
    const w = size * (0.9 - i * 0.22);
    const top = baseY - size * (0.75 + i * 0.42);
    const bottom = top + size * 0.6;
    return { w, top, bottom };
  });
  return (
    <Group>
      <Rect x={x - size * 0.06} y={baseY - size * 0.3} width={size * 0.12} height={size * 0.3} color="#6B3E1F" />
      {tiers.map((t, i) => (
        <Group key={i}>
          <Path path={svgPath(`M ${x - t.w / 2} ${t.bottom} L ${x} ${t.top} L ${x + t.w / 2} ${t.bottom} Z`)} color={fill}>
            <Paint style="stroke" strokeWidth={2.5} color={dark ? '#1C2E1A' : '#245238'} strokeJoin="round" />
          </Path>
          {snowy && (
            <Path
              path={svgPath(
                `M ${x - t.w * 0.18} ${t.top + size * 0.17} L ${x} ${t.top} L ${x + t.w * 0.18} ${t.top + size * 0.17} Q ${x} ${t.top + size * 0.24} ${x - t.w * 0.18} ${t.top + size * 0.17} Z`,
              )}
              color="#FFFFFF"
            />
          )}
        </Group>
      ))}
    </Group>
  );
}

function CastleSilhouette({ x, baseY, h }: { x: number; baseY: number; h: number }) {
  const w = h * 1.4;
  const tw = h * 0.28;
  const d = [
    `M ${x - w / 2} ${baseY} L ${x - w / 2} ${baseY - h * 0.55} L ${x + w / 2} ${baseY - h * 0.55} L ${x + w / 2} ${baseY} Z`,
    `M ${x - w / 2 - tw / 2} ${baseY} L ${x - w / 2 - tw / 2} ${baseY - h * 0.85} L ${x - w / 2 + tw / 2} ${baseY - h * 0.85} L ${x - w / 2 + tw / 2} ${baseY} Z`,
    `M ${x + w / 2 - tw / 2} ${baseY} L ${x + w / 2 - tw / 2} ${baseY - h * 0.85} L ${x + w / 2 + tw / 2} ${baseY - h * 0.85} L ${x + w / 2 + tw / 2} ${baseY} Z`,
    `M ${x - tw * 0.6} ${baseY} L ${x - tw * 0.6} ${baseY - h} L ${x + tw * 0.6} ${baseY - h} L ${x + tw * 0.6} ${baseY} Z`,
    // turret roofs
    `M ${x - w / 2 - tw * 0.65} ${baseY - h * 0.85} L ${x - w / 2} ${baseY - h * 1.12} L ${x - w / 2 + tw * 0.65} ${baseY - h * 0.85} Z`,
    `M ${x + w / 2 - tw * 0.65} ${baseY - h * 0.85} L ${x + w / 2} ${baseY - h * 1.12} L ${x + w / 2 + tw * 0.65} ${baseY - h * 0.85} Z`,
    `M ${x - tw * 0.8} ${baseY - h} L ${x} ${baseY - h * 1.3} L ${x + tw * 0.8} ${baseY - h} Z`,
  ].join(' ');
  return (
    <Group>
      <Path path={svgPath(d)} color="#4A3B63" />
      {[-0.3, 0, 0.3].map((k) => (
        <RoundedRect key={k} x={x + k * w - 4} y={baseY - h * 0.4} width={8} height={12} r={4} color="#FFC56E" />
      ))}
    </Group>
  );
}
