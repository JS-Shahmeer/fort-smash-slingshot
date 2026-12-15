import { Circle, Group, Oval, Paint, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { colors } from '@/theme';
import { svgPath } from './shapes';

type Props = {
  r: number;
  eyeOpen?: SharedValue<number> | number;
  lookX?: SharedValue<number> | number;
  /** Visual variant: helmet for tougher goblins, crown for the king. */
  hat?: 'none' | 'helmet' | 'crown';
  mood?: 'grin' | 'scared' | 'laugh';
};

const OUT = colors.outline;

/** A greedy cartoon goblin, centred on (0,0). */
export function Goblin({ r, eyeOpen = 1, lookX = -0.4, hat = 'none', mood = 'grin' }: Props) {
  const w = Math.max(2.5, r * 0.08);
  const eyeT = useDerivedValue(() => {
    const o = typeof eyeOpen === 'number' ? eyeOpen : eyeOpen.value;
    return [{ translateY: -r * 0.12 }, { scaleY: Math.max(0.08, o) }, { translateY: r * 0.12 }];
  });
  const pupilT = useDerivedValue(() => {
    const l = typeof lookX === 'number' ? lookX : lookX.value;
    return [{ translateX: l * r * 0.08 }];
  });

  const ears = `M ${-r * 0.8} ${-r * 0.15} L ${-r * 1.55} ${-r * 0.55} L ${-r * 0.85} ${r * 0.25} Z
    M ${r * 0.8} ${-r * 0.15} L ${r * 1.55} ${-r * 0.55} L ${r * 0.85} ${r * 0.25} Z`;
  const innerEars = `M ${-r * 0.85} ${-r * 0.05} L ${-r * 1.3} ${-r * 0.4} L ${-r * 0.88} ${r * 0.12} Z
    M ${r * 0.85} ${-r * 0.05} L ${r * 1.3} ${-r * 0.4} L ${r * 0.88} ${r * 0.12} Z`;

  const mouth =
    mood === 'scared'
      ? `M ${-r * 0.18} ${r * 0.45} Q 0 ${r * 0.25} ${r * 0.18} ${r * 0.45} Q 0 ${r * 0.6} ${-r * 0.18} ${r * 0.45} Z`
      : mood === 'laugh'
        ? `M ${-r * 0.45} ${r * 0.25} Q 0 ${r * 0.95} ${r * 0.45} ${r * 0.25} Z`
        : `M ${-r * 0.45} ${r * 0.3} Q 0 ${r * 0.72} ${r * 0.45} ${r * 0.3} Q 0 ${r * 0.45} ${-r * 0.45} ${r * 0.3} Z`;

  return (
    <Group>
      <Path path={svgPath(ears)} color={colors.goblinSkin}>
        <Paint style="stroke" strokeWidth={w} color={OUT} strokeJoin="round" />
      </Path>
      <Path path={svgPath(innerEars)} color="#E8A0A0" />
      <Circle cx={0} cy={0} r={r}>
        <RadialGradient c={vec(-r * 0.3, -r * 0.35)} r={r * 1.5} colors={['#A8E070', colors.goblinSkin, colors.goblinSkinDark]} positions={[0, 0.55, 1]} />
        <Paint style="stroke" strokeWidth={w} color={OUT} />
      </Circle>
      {/* warts / freckles */}
      <Circle cx={r * 0.55} cy={-r * 0.5} r={r * 0.06} color={colors.goblinSkinDark} />
      <Circle cx={-r * 0.6} cy={r * 0.35} r={r * 0.05} color={colors.goblinSkinDark} />
      {/* brows */}
      <Path
        path={svgPath(`M ${-r * 0.55} ${-r * 0.42} L ${-r * 0.12} ${-r * 0.3} M ${r * 0.55} ${-r * 0.42} L ${r * 0.12} ${-r * 0.3}`)}
        style="stroke"
        strokeWidth={w * 1.2}
        strokeCap="round"
        color={OUT}
      />
      <Group transform={eyeT}>
        {[-0.3, 0.3].map((k) => (
          <Group key={k}>
            <Oval x={k * r - r * 0.17} y={-r * 0.3} width={r * 0.34} height={r * 0.36} color="#FFF6C8">
              <Paint style="stroke" strokeWidth={w * 0.6} color={OUT} />
            </Oval>
            <Group transform={pupilT}>
              <Circle cx={k * r} cy={-r * 0.1} r={r * 0.09} color="#C0392B" />
              <Circle cx={k * r} cy={-r * 0.1} r={r * 0.045} color="#1A0F08" />
            </Group>
          </Group>
        ))}
      </Group>
      {/* nose */}
      <Oval x={-r * 0.14} y={-r * 0.02} width={r * 0.28} height={r * 0.22} color={colors.goblinSkinDark}>
        <Paint style="stroke" strokeWidth={w * 0.5} color={OUT} />
      </Oval>
      <Path path={svgPath(mouth)} color="#5A1A1A">
        <Paint style="stroke" strokeWidth={w * 0.8} color={OUT} strokeJoin="round" />
      </Path>
      {mood !== 'scared' && (
        <Path
          path={svgPath(
            `M ${-r * 0.3} ${r * 0.36} L ${-r * 0.22} ${r * 0.5} L ${-r * 0.14} ${r * 0.38} Z M ${r * 0.14} ${r * 0.38} L ${r * 0.22} ${r * 0.52} L ${r * 0.3} ${r * 0.36} Z`,
          )}
          color={colors.white}
        />
      )}
      {hat === 'helmet' && (
        <Path
          path={svgPath(
            `M ${-r * 0.92} ${-r * 0.35} A ${r * 0.95} ${r * 0.95} 0 0 1 ${r * 0.92} ${-r * 0.35} L ${r * 1.05} ${-r * 0.25} L ${-r * 1.05} ${-r * 0.25} Z`,
          )}
          color={colors.stone}
        >
          <Paint style="stroke" strokeWidth={w} color={OUT} strokeJoin="round" />
        </Path>
      )}
      {hat === 'crown' && (
        <Path
          path={svgPath(
            `M ${-r * 0.6} ${-r * 0.75} L ${-r * 0.7} ${-r * 1.35} L ${-r * 0.3} ${-r * 1.0} L 0 ${-r * 1.45} L ${r * 0.3} ${-r * 1.0} L ${r * 0.7} ${-r * 1.35} L ${r * 0.6} ${-r * 0.75} Z`,
          )}
          color={colors.secondary}
        >
          <Paint style="stroke" strokeWidth={w} color={OUT} strokeJoin="round" />
        </Path>
      )}
    </Group>
  );
}
