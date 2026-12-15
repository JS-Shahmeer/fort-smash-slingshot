import { Group, Line, LinearGradient, Paint, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { colors } from '@/theme';
import { svgPath } from './shapes';

export type Material = 'wood' | 'ice' | 'stone';

type Props = {
  material: Material;
  w: number;
  h: number;
  /** 0 = pristine, 1 = light cracks, 2 = heavy cracks. */
  damage?: 0 | 1 | 2;
};

const OUT = colors.outline;

/** A building block centred on (0,0). */
export function Block({ material, w, h, damage = 0 }: Props) {
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(5, Math.min(w, h) * 0.18);
  const sw = 2.5;
  const long = Math.max(w, h);
  const horiz = w >= h;

  if (material === 'wood') {
    const grain = [0.3, 0.62].map((k, i) =>
      horiz ? (
        <Line key={i} p1={vec(x + w * 0.08, y + h * k)} p2={vec(x + w * 0.92, y + h * k + (i ? 1 : -1))} color={colors.woodGrain} strokeWidth={1.6} />
      ) : (
        <Line key={i} p1={vec(x + w * k, y + h * 0.08)} p2={vec(x + w * k + (i ? 1 : -1), y + h * 0.92)} color={colors.woodGrain} strokeWidth={1.6} />
      ),
    );
    const knot = horiz ? { cx: x + w * 0.7, cy: y + h * 0.5 } : { cx: x + w * 0.5, cy: y + h * 0.3 };
    return (
      <Group>
        <RoundedRect x={x} y={y} width={w} height={h} r={rr}>
          <LinearGradient start={vec(x, y)} end={horiz ? vec(x, y + h) : vec(x + w, y)} colors={[colors.woodLight, colors.wood, '#9C5F2E']} />
          <Paint style="stroke" strokeWidth={sw} color={OUT} />
        </RoundedRect>
        {grain}
        {long > 30 && (
          <Path path={svgPath(`M ${knot.cx - 3} ${knot.cy} a 3 2 0 1 0 6 0 a 3 2 0 1 0 -6 0`)} style="stroke" strokeWidth={1.4} color={colors.woodGrain} />
        )}
        <Cracks x={x} y={y} w={w} h={h} damage={damage} color="#4A2A12" />
      </Group>
    );
  }

  if (material === 'ice') {
    return (
      <Group>
        <RoundedRect x={x} y={y} width={w} height={h} r={rr}>
          <LinearGradient start={vec(x, y)} end={vec(x + w, y + h)} colors={['rgba(230,250,255,0.92)', 'rgba(168,230,255,0.85)', 'rgba(120,200,240,0.85)']} />
          <Paint style="stroke" strokeWidth={sw} color="#3A7CA5" />
        </RoundedRect>
        <Line
          p1={vec(x + 4, y + 4)}
          p2={horiz ? vec(x + w * 0.45, y + 4) : vec(x + 4, y + h * 0.45)}
          color="rgba(255,255,255,0.95)"
          strokeWidth={2.4}
          strokeCap="round"
        />
        <Line p1={vec(x + w * 0.2, y + h * 0.75)} p2={vec(x + w * 0.45, y + h * 0.35)} color="rgba(255,255,255,0.55)" strokeWidth={1.4} strokeCap="round" />
        <Cracks x={x} y={y} w={w} h={h} damage={damage} color="#FFFFFF" />
      </Group>
    );
  }

  // stone
  const joints = horiz
    ? `M ${x + w * 0.35} ${y} L ${x + w * 0.35} ${y + h} M ${x + w * 0.7} ${y} L ${x + w * 0.7} ${y + h}`
    : `M ${x} ${y + h * 0.35} L ${x + w} ${y + h * 0.35} M ${x} ${y + h * 0.7} L ${x + w} ${y + h * 0.7}`;
  return (
    <Group>
      <RoundedRect x={x} y={y} width={w} height={h} r={rr}>
        <LinearGradient start={vec(x, y)} end={vec(x + w * 0.3, y + h)} colors={['#B5BFCD', colors.stone, colors.stoneShade]} />
        <Paint style="stroke" strokeWidth={sw} color="#3B4252" />
      </RoundedRect>
      {long > 40 && <Path path={svgPath(joints)} style="stroke" strokeWidth={1.5} color="rgba(60,66,82,0.6)" />}
      <Line
        p1={vec(x + 4, y + 3)}
        p2={horiz ? vec(x + w - 4, y + 3) : vec(x + 4, y + h - 4)}
        color="rgba(255,255,255,0.35)"
        strokeWidth={2}
        strokeCap="round"
      />
      <Cracks x={x} y={y} w={w} h={h} damage={damage} color="#2E3440" />
    </Group>
  );
}

function Cracks({ x, y, w, h, damage, color }: { x: number; y: number; w: number; h: number; damage: 0 | 1 | 2; color: string }) {
  if (!damage) return null;
  const cx = x + w * 0.45;
  const cy = y + h * 0.5;
  const s = Math.min(w, h);
  let d = `M ${cx} ${cy} L ${cx - s * 0.3} ${cy - s * 0.25} M ${cx} ${cy} L ${cx + s * 0.35} ${cy - s * 0.1} M ${cx} ${cy} L ${cx + s * 0.1} ${cy + s * 0.35}`;
  if (damage === 2) {
    d += ` M ${cx - s * 0.3} ${cy - s * 0.25} L ${x + 2} ${y + 3} M ${cx + s * 0.35} ${cy - s * 0.1} L ${x + w - 3} ${cy - s * 0.45}
      M ${cx + s * 0.1} ${cy + s * 0.35} L ${cx - s * 0.2} ${y + h - 2} M ${x + w * 0.85} ${y + h * 0.8} L ${x + w * 0.7} ${y + h * 0.55}`;
  }
  return <Path path={svgPath(d)} style="stroke" strokeWidth={1.6} color={color} strokeJoin="round" strokeCap="round" />;
}
