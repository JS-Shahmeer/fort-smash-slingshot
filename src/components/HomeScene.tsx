import { Canvas, Group, Oval } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { Backdrop } from '@/art/Backdrop';
import { Block, type Material } from '@/art/Block';
import { Fruit, type FruitType } from '@/art/Fruit';
import { Goblin } from '@/art/Goblin';
import { useBlink, useSeconds } from '@/art/useAnimationClock';
import { WORLDS } from '@/game/levels/worlds';

const SQUAD: { type: FruitType; x: number; speed: number; phase: number; hop: number }[] = [
  { type: 'cherry', x: 0.07, speed: 0.9, phase: 0.0, hop: 0.2 },
  { type: 'banana', x: 0.15, speed: 0.75, phase: 0.35, hop: 0.16 },
  { type: 'grape', x: 0.225, speed: 1.05, phase: 0.6, hop: 0.22 },
  { type: 'pineapple', x: 0.3, speed: 0.85, phase: 0.15, hop: 0.18 },
  { type: 'watermelon', x: 0.385, speed: 0.6, phase: 0.8, hop: 0.1 },
];

/** The animated home-screen diorama: hopping Fruit Squad on the left, goblin fort on the right. */
export function HomeScene() {
  const { width: W, height: H } = useWindowDimensions();
  const t = useSeconds();
  const groundH = H * 0.16;
  const groundY = H - groundH + 6;
  const fruitR = Math.max(16, H * 0.05);
  const cam = useDerivedValue(() => Math.sin(t.value * 0.05) * W * 0.06 + W * 0.06);

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Backdrop width={W} height={H} world={WORLDS[0]} time={t} cameraX={cam} groundHeight={groundH} />
      {SQUAD.map((f, i) => (
        <HoppingFruit key={f.type} {...f} W={W} H={H} groundY={groundY} r={fruitR} t={t} index={i} />
      ))}
      <Fort x={W * 0.8} groundY={groundY} unit={Math.max(20, H * 0.068)} t={t} />
    </Canvas>
  );
}

function HoppingFruit({
  type,
  x,
  speed,
  phase,
  hop,
  W,
  H,
  groundY,
  r,
  t,
  index,
}: {
  type: FruitType;
  x: number;
  speed: number;
  phase: number;
  hop: number;
  W: number;
  H: number;
  groundY: number;
  r: number;
  t: SharedValue<number>;
  index: number;
}) {
  const scale = type === 'watermelon' ? 1.3 : 1;
  const R = r * scale;
  const blink = useBlink(t, 2.8 + index * 0.4, index * 0.9);
  const look = useDerivedValue(() => Math.sin(t.value * 0.7 + index) * 0.8);

  const transform = useDerivedValue(() => {
    const p = (t.value * speed + phase) % 1;
    const height = 4 * p * (1 - p) * hop * H;
    const nearGround = Math.max(0, 1 - Math.min(p, 1 - p) / 0.09);
    const sy = 1 - 0.28 * nearGround + 0.08 * (1 - nearGround) * (p < 0.5 ? 1 : 0);
    const sx = 1 + 0.22 * nearGround - 0.04 * (1 - nearGround);
    return [{ translateX: x * W }, { translateY: groundY - height }, { scaleX: sx }, { scaleY: sy }, { translateY: -R * (type === 'banana' ? 0.7 : 1) }];
  });
  const shadow = useDerivedValue(() => {
    const p = (t.value * speed + phase) % 1;
    const k = 1 - 4 * p * (1 - p) * 0.6;
    return [{ translateX: x * W }, { translateY: groundY }, { scaleX: k }, { scaleY: k }];
  });

  return (
    <Group>
      <Group transform={shadow}>
        <Oval x={-R} y={-R * 0.18} width={R * 2} height={R * 0.36} color="rgba(30,60,20,0.28)" />
      </Group>
      <Group transform={transform}>
        <Fruit type={type} r={r} eyeOpen={blink} lookX={look} lookY={-0.2} />
      </Group>
    </Group>
  );
}

function Fort({ x, groundY, unit: u, t }: { x: number; groundY: number; unit: number; t: SharedValue<number> }) {
  // Blocks are [material, centreX, centreY (from ground, up), w, h] in units.
  const blocks: [Material, number, number, number, number][] = [
    ['stone', -2.2, 0.6, 1.2, 1.2],
    ['wood', -1.3, 1.9, 0.5, 2.6],
    ['wood', 1.3, 1.9, 0.5, 2.6],
    ['ice', 0, 0.8, 1.3, 1.6],
    ['wood', 0, 3.45, 3.4, 0.5],
    ['stone', 2.25, 0.6, 1.2, 1.2],
  ];
  const crate: [Material, number, number, number, number] = ['wood', 0, 4.55, 2.4, 1.7];

  // Peek cycle (6 s): hidden → rise → look around → duck.
  const peek = useDerivedValue(() => {
    const c = t.value % 6;
    let up = 0;
    if (c > 1 && c < 1.4) up = (c - 1) / 0.4;
    else if (c >= 1.4 && c < 4.2) up = 1;
    else if (c >= 4.2 && c < 4.5) up = 1 - (c - 4.2) / 0.3;
    const eased = up < 1 ? 1 - (1 - up) * (1 - up) : 1 + Math.sin((c - 1.4) * 5) * 0.03;
    return eased;
  });
  const goblinT = useDerivedValue(() => [{ translateX: x + u * 0.3 }, { translateY: groundY - u * (4.2 + peek.value * 1.75) }]);
  const goblinLook = useDerivedValue(() => Math.sin(t.value * 1.6) * 1);
  const goblinBlink = useBlink(t, 3.1, 0.4);
  const sitterT = useDerivedValue(() => [{ translateX: x }, { translateY: groundY - u * 2.05 + Math.sin(t.value * 3) * 2 }]);

  const place = ([m, cx, cy, w, h]: [Material, number, number, number, number], i: number) => (
    <Group key={i} transform={[{ translateX: x + cx * u }, { translateY: groundY - cy * u }]}>
      <Block material={m} w={w * u} h={h * u} />
    </Group>
  );

  return (
    <Group>
      <Oval x={x - u * 3.2} y={groundY - u * 0.25} width={u * 6.4} height={u * 0.5} color="rgba(30,60,20,0.25)" />
      {blocks.map(place)}
      <Group transform={sitterT}>
        <Goblin r={u * 0.55} eyeOpen={goblinBlink} lookX={-0.8} hat="helmet" />
      </Group>
      <Group transform={goblinT}>
        <Goblin r={u * 0.75} eyeOpen={goblinBlink} lookX={goblinLook} />
      </Group>
      {place(crate, 99)}
    </Group>
  );
}
