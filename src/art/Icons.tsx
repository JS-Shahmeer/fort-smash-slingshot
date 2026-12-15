import { Canvas, Circle, Group, LinearGradient, Paint, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { colors } from '@/theme';
import { starPath, svgPath } from './shapes';

const OUT = colors.outline;

/** A chunky cartoon star centred on (cx, cy). Use inside a Canvas. */
export function StarShape({ cx, cy, r, filled = true }: { cx: number; cy: number; r: number; filled?: boolean }) {
  const p = starPath(cx, cy, r, r * 0.52);
  return (
    <Group>
      <Path path={p} color={filled ? colors.secondary : 'rgba(61,35,20,0.25)'}>
        {filled && <LinearGradient start={vec(cx, cy - r)} end={vec(cx, cy + r)} colors={['#FFF07A', colors.secondary, '#F5A800']} />}
        <Paint style="stroke" strokeWidth={Math.max(2, r * 0.16)} color={filled ? OUT : 'rgba(61,35,20,0.45)'} strokeJoin="round" />
      </Path>
      {filled && <Path path={starPath(cx - r * 0.18, cy - r * 0.22, r * 0.28, r * 0.14)} color="rgba(255,255,255,0.7)" />}
    </Group>
  );
}

export function PadlockShape({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  return (
    <Group>
      <Path
        path={svgPath(
          `M ${cx - s * 0.28} ${cy - s * 0.05} L ${cx - s * 0.28} ${cy - s * 0.3} A ${s * 0.28} ${s * 0.28} 0 0 1 ${cx + s * 0.28} ${cy - s * 0.3} L ${cx + s * 0.28} ${cy - s * 0.05}`,
        )}
        style="stroke"
        strokeWidth={s * 0.14}
        color={colors.stoneShade}
        strokeCap="round"
      />
      <RoundedRect x={cx - s * 0.42} y={cy - s * 0.1} width={s * 0.84} height={s * 0.62} r={s * 0.12}>
        <LinearGradient start={vec(cx, cy - s * 0.1)} end={vec(cx, cy + s * 0.5)} colors={['#FFE27A', '#F0B400']} />
        <Paint style="stroke" strokeWidth={Math.max(2, s * 0.07)} color={OUT} />
      </RoundedRect>
      <Circle cx={cx} cy={cy + s * 0.13} r={s * 0.08} color={OUT} />
      <RoundedRect x={cx - s * 0.03} y={cy + s * 0.15} width={s * 0.06} height={s * 0.18} r={s * 0.03} color={OUT} />
    </Group>
  );
}

/** Diagonal chain links across a rectangle (for locked world cards). */
export function ChainShape({ x0, y0, x1, y1, link = 26 }: { x0: number; y0: number; x1: number; y1: number; link?: number }) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.floor(len / (link * 0.78));
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  return (
    <Group>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        const flat = i % 2 === 0;
        return (
          <Group key={i} transform={[{ translateX: x }, { translateY: y }, { rotate: (ang * Math.PI) / 180 }]}>
            <RoundedRect
              x={-link / 2}
              y={flat ? -link * 0.28 : -link * 0.1}
              width={link}
              height={flat ? link * 0.56 : link * 0.2}
              r={link * 0.28}
              style="stroke"
              strokeWidth={link * 0.16}
              color={flat ? '#C9CFD8' : '#8D99AE'}
            />
          </Group>
        );
      })}
    </Group>
  );
}

type IconName = 'gear' | 'pause' | 'restart' | 'back' | 'home' | 'play' | 'next' | 'lock' | 'music' | 'sfx' | 'vibrate' | 'list';

/** Small white glyphs with a dark outline, sized to sit inside round buttons. */
export function Icon({ name, size = 28, color = colors.white }: { name: IconName; size?: number; color?: string }) {
  const s = size;
  const sw = Math.max(2, s * 0.09);
  const stroke = <Paint style="stroke" strokeWidth={sw} color={OUT} strokeJoin="round" strokeCap="round" />;
  let body: React.ReactNode = null;
  switch (name) {
    case 'gear': {
      const teeth = Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const r0 = s * 0.3;
        const r1 = s * 0.44;
        const w = 0.22;
        return `M ${s / 2 + Math.cos(a - w) * r0} ${s / 2 + Math.sin(a - w) * r0} L ${s / 2 + Math.cos(a - w * 0.7) * r1} ${s / 2 + Math.sin(a - w * 0.7) * r1} L ${s / 2 + Math.cos(a + w * 0.7) * r1} ${s / 2 + Math.sin(a + w * 0.7) * r1} L ${s / 2 + Math.cos(a + w) * r0} ${s / 2 + Math.sin(a + w) * r0} Z`;
      }).join(' ');
      body = (
        <Group>
          <Path path={svgPath(teeth)} color={color}>
            {stroke}
          </Path>
          <Circle cx={s / 2} cy={s / 2} r={s * 0.31} color={color}>
            {stroke}
          </Circle>
          <Circle cx={s / 2} cy={s / 2} r={s * 0.12} color={colors.primaryShadow}>
            {stroke}
          </Circle>
        </Group>
      );
      break;
    }
    case 'pause':
      body = (
        <Group>
          <RoundedRect x={s * 0.22} y={s * 0.18} width={s * 0.2} height={s * 0.64} r={s * 0.05} color={color}>
            {stroke}
          </RoundedRect>
          <RoundedRect x={s * 0.58} y={s * 0.18} width={s * 0.2} height={s * 0.64} r={s * 0.05} color={color}>
            {stroke}
          </RoundedRect>
        </Group>
      );
      break;
    case 'restart':
      body = (
        <Group>
          <Path
            path={svgPath(`M ${s * 0.78} ${s * 0.5} A ${s * 0.28} ${s * 0.28} 0 1 1 ${s * 0.62} ${s * 0.24}`)}
            style="stroke"
            strokeWidth={s * 0.2}
            color={OUT}
            strokeCap="round"
          />
          <Path
            path={svgPath(`M ${s * 0.78} ${s * 0.5} A ${s * 0.28} ${s * 0.28} 0 1 1 ${s * 0.62} ${s * 0.24}`)}
            style="stroke"
            strokeWidth={s * 0.11}
            color={color}
            strokeCap="round"
          />
          <Path path={svgPath(`M ${s * 0.5} ${s * 0.08} L ${s * 0.84} ${s * 0.2} L ${s * 0.56} ${s * 0.42} Z`)} color={color}>
            {stroke}
          </Path>
        </Group>
      );
      break;
    case 'back':
    case 'play':
    case 'next': {
      const d =
        name === 'back'
          ? `M ${s * 0.72} ${s * 0.15} L ${s * 0.25} ${s * 0.5} L ${s * 0.72} ${s * 0.85} Z`
          : name === 'play'
            ? `M ${s * 0.3} ${s * 0.15} L ${s * 0.8} ${s * 0.5} L ${s * 0.3} ${s * 0.85} Z`
            : `M ${s * 0.15} ${s * 0.18} L ${s * 0.5} ${s * 0.5} L ${s * 0.15} ${s * 0.82} Z M ${s * 0.48} ${s * 0.18} L ${s * 0.85} ${s * 0.5} L ${s * 0.48} ${s * 0.82} Z`;
      body = (
        <Path path={svgPath(d)} color={color}>
          {stroke}
        </Path>
      );
      break;
    }
    case 'home':
      body = (
        <Path
          path={svgPath(
            `M ${s * 0.5} ${s * 0.12} L ${s * 0.9} ${s * 0.5} L ${s * 0.78} ${s * 0.5} L ${s * 0.78} ${s * 0.86} L ${s * 0.58} ${s * 0.86} L ${s * 0.58} ${s * 0.64} L ${s * 0.42} ${s * 0.64} L ${s * 0.42} ${s * 0.86} L ${s * 0.22} ${s * 0.86} L ${s * 0.22} ${s * 0.5} L ${s * 0.1} ${s * 0.5} Z`,
          )}
          color={color}
        >
          {stroke}
        </Path>
      );
      break;
    case 'list':
      body = (
        <Group>
          {[0.2, 0.58].map((y) =>
            [0.2, 0.58].map((x) => (
              <RoundedRect key={`${x}${y}`} x={s * x} y={s * y} width={s * 0.24} height={s * 0.24} r={s * 0.05} color={color}>
                {stroke}
              </RoundedRect>
            )),
          )}
        </Group>
      );
      break;
    case 'lock':
      body = <PadlockShape cx={s / 2} cy={s * 0.45} s={s * 0.9} />;
      break;
    case 'music':
      body = (
        <Group>
          <Path
            path={svgPath(`M ${s * 0.38} ${s * 0.72} L ${s * 0.38} ${s * 0.2} L ${s * 0.8} ${s * 0.12} L ${s * 0.8} ${s * 0.62}`)}
            style="stroke"
            strokeWidth={s * 0.1}
            color={OUT}
            strokeJoin="round"
          />
          <Circle cx={s * 0.28} cy={s * 0.74} r={s * 0.13} color={color}>
            {stroke}
          </Circle>
          <Circle cx={s * 0.7} cy={s * 0.64} r={s * 0.13} color={color}>
            {stroke}
          </Circle>
        </Group>
      );
      break;
    case 'sfx':
      body = (
        <Group>
          <Path
            path={svgPath(
              `M ${s * 0.12} ${s * 0.38} L ${s * 0.3} ${s * 0.38} L ${s * 0.52} ${s * 0.18} L ${s * 0.52} ${s * 0.82} L ${s * 0.3} ${s * 0.62} L ${s * 0.12} ${s * 0.62} Z`,
            )}
            color={color}
          >
            {stroke}
          </Path>
          <Path
            path={svgPath(
              `M ${s * 0.64} ${s * 0.34} Q ${s * 0.74} ${s * 0.5} ${s * 0.64} ${s * 0.66} M ${s * 0.74} ${s * 0.22} Q ${s * 0.92} ${s * 0.5} ${s * 0.74} ${s * 0.78}`,
            )}
            style="stroke"
            strokeWidth={s * 0.08}
            strokeCap="round"
            color={OUT}
          />
        </Group>
      );
      break;
    case 'vibrate':
      body = (
        <Group>
          <RoundedRect x={s * 0.32} y={s * 0.14} width={s * 0.36} height={s * 0.72} r={s * 0.08} color={color}>
            {stroke}
          </RoundedRect>
          <Path
            path={svgPath(
              `M ${s * 0.2} ${s * 0.3} L ${s * 0.12} ${s * 0.4} L ${s * 0.2} ${s * 0.5} L ${s * 0.12} ${s * 0.6} M ${s * 0.8} ${s * 0.3} L ${s * 0.88} ${s * 0.4} L ${s * 0.8} ${s * 0.5} L ${s * 0.88} ${s * 0.6}`,
            )}
            style="stroke"
            strokeWidth={s * 0.07}
            strokeCap="round"
            strokeJoin="round"
            color={OUT}
          />
        </Group>
      );
      break;
  }
  return <Canvas style={{ width: s, height: s }}>{body}</Canvas>;
}

export function Stars({ count, size = 22, gap = 2, arc = false }: { count: number; size?: number; gap?: number; arc?: boolean }) {
  const r = size / 2;
  const w = size * 3 + gap * 2;
  const h = size + (arc ? size * 0.3 : 0) + 4;
  return (
    <Canvas style={{ width: w + 4, height: h }}>
      {[0, 1, 2].map((i) => (
        <StarShape
          key={i}
          cx={2 + r + i * (size + gap)}
          cy={2 + r + (arc && i !== 1 ? size * 0.3 : 0)}
          r={r * (arc && i === 1 ? 1.08 : 0.95)}
          filled={i < count}
        />
      ))}
    </Canvas>
  );
}

export function SingleStar({ size = 26 }: { size?: number }) {
  return (
    <Canvas style={{ width: size + 4, height: size + 4 }}>
      <StarShape cx={size / 2 + 2} cy={size / 2 + 2} r={size / 2} />
    </Canvas>
  );
}
