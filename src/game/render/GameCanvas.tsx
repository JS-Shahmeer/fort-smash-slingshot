import {
  Canvas,
  Circle,
  createPicture,
  Group,
  Line,
  Oval,
  Paint,
  PaintStyle,
  Path,
  Picture,
  RoundedRect,
  Skia,
  Text,
  useFont,
  vec,
  type SkFont,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { Backdrop } from '@/art/Backdrop';
import { Block } from '@/art/Block';
import { Fruit, FRUIT_INFO } from '@/art/Fruit';
import { Goblin } from '@/art/Goblin';
import { starPath, svgPath } from '@/art/shapes';
import { useBlink, useSeconds } from '@/art/useAnimationClock';
import { getWorld } from '../levels/worlds';
import { PARTICLE_COLORS, PARTICLE_POOL, PARTICLE_STRIDE } from '../Particles';
import { SLING } from '../physics/constants';
import { FRUIT_PHYSICS, MINI_GRAPE } from '../entities/fruits';
import {
  POSE_STRIDE,
  TRAJECTORY_DOTS,
  type BlockModel,
  type FloatText,
  type FruitModel,
  type GoblinModel,
  type RenderModel,
  type SessionOutputs,
} from '../GameSession';

type Props = {
  width: number;
  height: number;
  worldId: number;
  model: RenderModel;
  out: SessionOutputs;
  floats: FloatText[];
};

const BAND = '#5B2E1A';
const PARTICLE_STAR = starPath(0, 0, 6, 2.8);
const BAND_DARK = '#3A1C10';

/** Everything in the play field, drawn with Skia from the session's shared values. */
export function GameCanvas({ width: W, height: H, worldId, model, out, floats }: Props) {
  const t = useSeconds();
  const groundY = H * 0.86;
  const world = getWorld(worldId);
  const font = useFont(require('@expo-google-fonts/lilita-one/400Regular/LilitaOne_400Regular.ttf'), 24);
  const bigFont = useFont(require('@expo-google-fonts/lilita-one/400Regular/LilitaOne_400Regular.ttf'), 34);

  const camPxX = useDerivedValue(() => out.camera.value[0] * out.camera.value[2]);
  const camPxY = useDerivedValue(() => out.camera.value[1] * out.camera.value[2]);
  const worldTransform = useDerivedValue(() => {
    const [x, y, z] = out.camera.value;
    return [{ translateY: groundY }, { scale: z }, { translateX: -x }, { translateY: -y }];
  });

  const loaded = model.fruits.find((f) => f.state === 'loaded');
  const flying = model.fruits.filter((f) => f.state === 'flying');

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Backdrop width={W} height={H} world={world} time={t} cameraX={camPxX} cameraY={camPxY} groundHeight={H - groundY} />
      <Group transform={worldTransform}>
        <SlingBack aim={out.aim} />
        <Trajectory points={out.trajectory} />
        {model.blocks.map((b) => (
          <BlockView key={b.id} b={b} poses={out.poses} />
        ))}
        {model.goblins.map((g, i) => (
          <GoblinView key={g.id} g={g} poses={out.poses} t={t} index={i} />
        ))}
        {loaded && <FruitView key={loaded.id} f={loaded} poses={out.poses} aim={out.aim} t={t} />}
        <SlingFront aim={out.aim} />
        {flying.map((f) => (
          <FruitView key={f.id} f={f} poses={out.poses} aim={out.aim} t={t} />
        ))}
        <ParticleLayer particles={out.particles} />
      </Group>
      {font && bigFont && floats.map((f) => <FloatingText key={f.id} f={f} font={f.big ? bigFont : font} camera={out.camera} groundY={groundY} />)}
    </Canvas>
  );
}

// ------------------------------------------------------------------ slingshot

const forkPath = (side: -1 | 1) => svgPath(`M ${SLING.x} ${-62} Q ${SLING.x + side * 6} ${-96} ${SLING.x + side * SLING.armSpread} ${-SLING.forkHeight + 4}`);
const trunkPath = svgPath(`M ${SLING.x - 2} 0 L ${SLING.x} ${-68}`);
const tip = (side: -1 | 1) => ({ x: SLING.x + side * SLING.armSpread, y: -SLING.forkHeight + 8 });

function WoodStroke({ path, w }: { path: ReturnType<typeof svgPath>; w: number }) {
  return (
    <Group>
      <Path path={path} style="stroke" strokeWidth={w + 6} color="#4A2C2A" strokeCap="round" strokeJoin="round" />
      <Path path={path} style="stroke" strokeWidth={w} color="#A86A35" strokeCap="round" strokeJoin="round" />
      <Path path={path} style="stroke" strokeWidth={w * 0.3} color="#C98B4F" strokeCap="round" strokeJoin="round" />
    </Group>
  );
}

function Band({ aim, side }: { aim: SharedValue<number[]>; side: -1 | 1 }) {
  const a = tip(side);
  const p1 = vec(a.x, a.y);
  const p2 = useDerivedValue(() => vec(aim.value[0] + side * 6, aim.value[1]));
  const width = useDerivedValue(() => 8 - aim.value[3] * 4);
  const outer = useDerivedValue(() => width.value + 3);
  return (
    <Group>
      <Line p1={p1} p2={p2} strokeWidth={outer} color={BAND_DARK} strokeCap="round" />
      <Line p1={p1} p2={p2} strokeWidth={width} color={BAND} strokeCap="round" />
    </Group>
  );
}

function SlingBack({ aim }: { aim: SharedValue<number[]> }) {
  const pouchT = useDerivedValue(() => [{ translateX: aim.value[0] }, { translateY: aim.value[1] }]);
  return (
    <Group>
      {/* stone base */}
      <Oval x={SLING.x - 26} y={-10} width={52} height={18} color="#8D99AE">
        <Paint style="stroke" strokeWidth={3} color="#3B4252" />
      </Oval>
      <WoodStroke path={trunkPath} w={14} />
      <WoodStroke path={forkPath(1)} w={11} />
      <Band aim={aim} side={1} />
      {/* leather pouch, behind the fruit */}
      <Group transform={pouchT}>
        <RoundedRect x={-9} y={-12} width={18} height={24} r={8} color={BAND}>
          <Paint style="stroke" strokeWidth={2.5} color={BAND_DARK} />
        </RoundedRect>
      </Group>
    </Group>
  );
}

function SlingFront({ aim }: { aim: SharedValue<number[]> }) {
  return (
    <Group>
      <WoodStroke path={forkPath(-1)} w={11} />
      <Band aim={aim} side={-1} />
    </Group>
  );
}

// ------------------------------------------------------------------ trajectory

function Trajectory({ points }: { points: SharedValue<number[]> }) {
  // One picture for all dots (cheaper than a component + derived values per dot).
  const picture = useDerivedValue(() => {
    const pts = points.value;
    return createPicture((canvas) => {
      const out = Skia.Paint();
      out.setAntiAlias(true);
      out.setColor(Skia.Color('rgba(61,35,20,0.45)'));
      const dot = Skia.Paint();
      dot.setAntiAlias(true);
      dot.setColor(Skia.Color('rgba(255,255,255,0.95)'));
      for (let i = 0; i < TRAJECTORY_DOTS; i++) {
        const x = pts[i * 2];
        const y = pts[i * 2 + 1];
        if (x === undefined || Number.isNaN(x)) continue;
        const r = 5.5 - i * 0.13;
        canvas.drawCircle(x, y, r + 2, out);
        canvas.drawCircle(x, y, r, dot);
      }
    });
  });
  return <Picture picture={picture} />;
}

// ------------------------------------------------------------------ entities

// The session sends fresh model objects on every structural change; only re-render an entity
// when something it draws actually changed.
const sameBlock = (a: { b: BlockModel }, b: { b: BlockModel }) => a.b.id === b.b.id && a.b.damage === b.b.damage && a.b.slot === b.b.slot;
const sameGoblin = (a: { g: GoblinModel; index: number }, b: { g: GoblinModel; index: number }) =>
  a.g.id === b.g.id && a.g.hurt === b.g.hurt && a.g.slot === b.g.slot && a.index === b.index;
const sameFruit = (a: { f: FruitModel }, b: { f: FruitModel }) => a.f.id === b.f.id && a.f.state === b.f.state && a.f.ability === b.f.ability;

function useSlotTransform(poses: SharedValue<number[]>, slot: number) {
  return useDerivedValue(() => {
    const o = slot * POSE_STRIDE;
    return [{ translateX: poses.value[o] }, { translateY: poses.value[o + 1] }, { rotate: poses.value[o + 2] }];
  });
}

const BlockView = memo(function BlockView({ b, poses }: { b: BlockModel; poses: SharedValue<number[]> }) {
  const transform = useSlotTransform(poses, b.slot);
  return (
    <Group transform={transform}>
      <Block material={b.m} w={b.w} h={b.h} damage={b.damage} />
    </Group>
  );
}, sameBlock);

const GoblinView = memo(function GoblinView({ g, poses, t, index }: { g: GoblinModel; poses: SharedValue<number[]>; t: SharedValue<number>; index: number }) {
  const transform = useSlotTransform(poses, g.slot);
  const blink = useBlink(t, 2.9 + index * 0.37, index * 1.3);
  const look = useDerivedValue(() => -0.7 + Math.sin(t.value * 0.9 + index) * 0.3);
  // gentle idle bob (squash) so goblins feel alive
  const bob = useDerivedValue(() => {
    const s = Math.sin(t.value * 3 + index * 1.7) * 0.03;
    return [{ translateY: g.r }, { scaleY: 1 + s }, { scaleX: 1 - s }, { translateY: -g.r }];
  });
  return (
    <Group transform={transform}>
      <Group transform={bob}>
        <Goblin r={g.r} eyeOpen={blink} lookX={look} hat={g.hat} mood={g.hurt ? 'scared' : 'grin'} />
      </Group>
    </Group>
  );
}, sameGoblin);

const FruitView = memo(function FruitView({
  f,
  poses,
  aim,
  t,
}: {
  f: FruitModel;
  poses: SharedValue<number[]>;
  aim: SharedValue<number[]>;
  t: SharedValue<number>;
}) {
  const r = f.mini ? MINI_GRAPE.radius / FRUIT_INFO.grape.radiusScale : FRUIT_PHYSICS[f.type].radius / FRUIT_INFO[f.type].radiusScale;
  const ready = f.state === 'flying' && f.ability === 'ready';
  const loaded = f.state === 'loaded';
  const blink = useBlink(t, 3.2, f.slot * 0.7);

  const transform = useDerivedValue(() => {
    const o = f.slot * POSE_STRIDE;
    const p = poses.value;
    const x = p[o];
    const y = p[o + 1];
    const vx = p[o + 3];
    const vy = p[o + 4];
    const s = p[o + 5];
    const speed = Math.hypot(vx, vy);
    const dir = speed > 0.5 ? Math.atan2(vy, vx) : 0;
    // stretch along the motion while fast, squash on impact (s > 0), launch stretch (s < 0)
    const stretch = Math.min(0.22, speed * 0.008) + (s < 0 ? -s * 0.35 : 0);
    const squash = s > 0 ? s * 0.32 : 0;
    const sx = 1 + stretch - squash;
    const sy = 1 - stretch * 0.6 + squash * 0.8;
    if (loaded) {
      const k = aim.value[2] ? aim.value[3] : 0;
      return [{ translateX: x }, { translateY: y }, { scaleX: 1 + k * 0.06 }, { scaleY: 1 - k * 0.06 }];
    }
    return [{ translateX: x }, { translateY: y }, { rotate: dir }, { scaleX: sx }, { scaleY: sy }, { rotate: -dir }, { rotate: p[o + 2] * 0.6 }];
  });

  const lookX = useDerivedValue(() => {
    if (loaded) return aim.value[4];
    const o = f.slot * POSE_STRIDE;
    const sp = Math.hypot(poses.value[o + 3], poses.value[o + 4]);
    return sp > 0.5 ? poses.value[o + 3] / sp : 0;
  });
  const lookY = useDerivedValue(() => {
    if (loaded) return aim.value[5];
    const o = f.slot * POSE_STRIDE;
    const sp = Math.hypot(poses.value[o + 3], poses.value[o + 4]);
    return sp > 0.5 ? poses.value[o + 4] / sp : 0;
  });

  return (
    <Group transform={transform}>
      {ready && <AbilityRing r={r} t={t} />}
      <Fruit type={f.type} r={r} eyeOpen={blink} lookX={lookX} lookY={lookY} face={!f.mini} mood={loaded ? 'determined' : 'happy'} />
    </Group>
  );
}, sameFruit);

/** Pulsing ring around a flying fruit whose power is ready: the "tap now" cue. */
function AbilityRing({ r, t }: { r: number; t: SharedValue<number> }) {
  const radius = useDerivedValue(() => r + 6 + Math.sin(t.value * 12) * 3);
  const opacity = useDerivedValue(() => 0.55 + Math.sin(t.value * 12) * 0.25);
  return <Circle cx={0} cy={0} r={radius} color="#FFF07A" style="stroke" strokeWidth={4} opacity={opacity} />;
}

// ------------------------------------------------------------------ particles

function ParticleLayer({ particles }: { particles: SharedValue<number[]> }) {
  // All particles go into one SkPicture recorded on the UI thread: one node and one worklet per
  // frame, instead of ~100 components with ~10 derived values each.
  const picture = useDerivedValue(() => {
    const p = particles.value;
    return createPicture((canvas) => {
      const fill = Skia.Paint();
      fill.setAntiAlias(true);
      const stroke = Skia.Paint();
      stroke.setAntiAlias(true);
      stroke.setStyle(PaintStyle.Stroke);
      stroke.setStrokeWidth(1.5);
      stroke.setColor(Skia.Color('rgba(61,35,20,0.6)'));
      for (let i = 0; i < PARTICLE_POOL; i++) {
        const o = i * PARTICLE_STRIDE;
        const alpha = p[o + 4] || 0;
        const size = p[o + 3] || 0;
        if (alpha <= 0.01 || size <= 0) continue;
        const shape = p[o + 6] || 0;
        fill.setColor(Skia.Color(PARTICLE_COLORS[p[o + 5] | 0] ?? '#FFFFFF'));
        fill.setAlphaf(alpha);
        stroke.setAlphaf(alpha * 0.6);
        canvas.save();
        canvas.translate(p[o] || 0, p[o + 1] || 0);
        canvas.rotate(((p[o + 2] || 0) * 180) / Math.PI, 0, 0);
        if (shape === 1) {
          canvas.drawCircle(0, 0, size / 2, fill);
        } else if (shape === 2) {
          const k = size / 10;
          canvas.scale(k, k);
          canvas.drawPath(PARTICLE_STAR, fill);
        } else {
          // 0: plank splinter, 3: ice sliver
          const w = shape === 3 ? size * 0.45 : size;
          const h = shape === 3 ? size : size * 0.4;
          const rr = Skia.RRectXY(Skia.XYWHRect(-w / 2, -h / 2, w, h), 1.5, 1.5);
          canvas.drawRRect(rr, fill);
          canvas.drawRRect(rr, stroke);
        }
        canvas.restore();
      }
    });
  });
  return <Picture picture={picture} />;
}

// ------------------------------------------------------------------ floating score text

function FloatingText({ f, font, camera, groundY }: { f: FloatText; font: SkFont; camera: SharedValue<number[]>; groundY: number }) {
  const tw = useMemo(() => font.measureText(f.text).width, [font, f.text]);
  // The clock starts when this text mounts, which is when it was spawned.
  const t = useSeconds();
  const transform = useDerivedValue(() => {
    const age = t.value;
    const [cx, cy, z] = camera.value;
    const sx = (f.x - cx) * z;
    const sy = groundY + (f.y - cy) * z - age * 40;
    const pop = age < 0.15 ? 0.6 + (age / 0.15) * 0.5 : age < 0.3 ? 1.1 - ((age - 0.15) / 0.15) * 0.1 : 1;
    return [{ translateX: sx }, { translateY: sy }, { scale: pop }];
  });
  const opacity = useDerivedValue(() => {
    const age = t.value;
    return age < 0.8 ? 1 : Math.max(0, 1 - (age - 0.8) / 0.5);
  });
  return (
    <Group transform={transform} opacity={opacity}>
      <Text x={-tw / 2} y={0} text={f.text} font={font} color="#3D2314" style="stroke" strokeWidth={6} strokeJoin="round" />
      <Text x={-tw / 2} y={0} text={f.text} font={font} color={f.color} />
    </Group>
  );
}
