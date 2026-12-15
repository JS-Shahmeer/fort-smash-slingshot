import { Canvas, Group, Rect } from '@shopify/react-native-skia';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { playSfx } from '@/audio/AudioManager';
import { haptics } from '@/audio/haptics';
import { Backdrop } from '@/art/Backdrop';
import { Block, type Material } from '@/art/Block';
import { Fruit } from '@/art/Fruit';
import { Goblin } from '@/art/Goblin';
import { ChainShape, PadlockShape, SingleStar } from '@/art/Icons';
import { useBlink, useSeconds } from '@/art/useAnimationClock';
import { LEVELS_PER_WORLD, type WorldTheme } from '@/game/levels/worlds';
import { colors, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

type Props = {
  world: WorldTheme;
  width: number;
  height: number;
  stars: number;
  locked: boolean;
  onPress: () => void;
};

const MATERIAL: Record<number, Material> = { 1: 'wood', 2: 'ice', 3: 'stone' };

/** Big illustrated world card for the World Select carousel. */
export function WorldCard({ world, width: W, height: H, stars, locked, onPress }: Props) {
  const t = useSeconds();
  const blink = useBlink(t, 3, world.id);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const artH = H - 64;
  const groundH = artH * 0.2;
  const gy = artH - groundH + 6;
  const u = artH * 0.085;
  const mat = MATERIAL[world.id];

  return (
    <Animated.View style={shakeStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${world.name}${locked ? ', locked' : ''}`}
        onPress={() => {
          if (locked) {
            playSfx('stoneThud', 0.6);
            haptics.error();
            shake.set(
              withSequence(
                withTiming(-10, { duration: 50 }),
                withTiming(10, { duration: 50 }),
                withTiming(-6, { duration: 50 }),
                withTiming(6, { duration: 50 }),
                withTiming(0, { duration: 50 }),
              ),
            );
            return;
          }
          playSfx('tap');
          haptics.tap();
          onPress();
        }}
      >
        <View style={[styles.card, { width: W, height: H }]}>
          <View style={[styles.art, { height: artH }]}>
            <Canvas style={StyleSheet.absoluteFill}>
              <Backdrop width={W - 8} height={artH} world={world} time={t} groundHeight={groundH} />
              {/* a little fort of this world's main material */}
              <Group transform={[{ translateX: W * 0.62 }, { translateY: gy }]}>
                <Group transform={[{ translateX: -u * 1.3 }, { translateY: -u * 1.4 }]}>
                  <Block material={mat} w={u * 0.6} h={u * 2.8} />
                </Group>
                <Group transform={[{ translateX: u * 1.3 }, { translateY: -u * 1.4 }]}>
                  <Block material={mat} w={u * 0.6} h={u * 2.8} />
                </Group>
                <Group transform={[{ translateX: 0 }, { translateY: -u * 3.1 }]}>
                  <Block material={mat} w={u * 3.6} h={u * 0.6} />
                </Group>
                <Group transform={[{ translateX: 0 }, { translateY: -u * 0.85 }]}>
                  <Goblin r={u * 0.85} eyeOpen={blink} hat={world.id === 3 ? 'crown' : world.id === 2 ? 'helmet' : 'none'} />
                </Group>
                <Group transform={[{ translateX: 0 }, { translateY: -u * 4.1 }]}>
                  <Block material={world.id === 1 ? 'ice' : 'wood'} w={u * 1.4} h={u * 1.4} />
                </Group>
              </Group>
              <Group transform={[{ translateX: W * 0.18 }, { translateY: gy - u * 1.1 }]}>
                <Fruit type={world.id === 1 ? 'cherry' : world.id === 2 ? 'banana' : 'watermelon'} r={u * 1.0} eyeOpen={blink} lookX={0.8} mood="determined" />
              </Group>
              {locked && (
                <Group>
                  <Rect x={0} y={0} width={W} height={artH} color="rgba(40,30,50,0.55)" />
                  <ChainShape x0={-10} y0={artH * 0.1} x1={W + 10} y1={artH * 0.9} link={u * 1.1} />
                  <ChainShape x0={-10} y0={artH * 0.9} x1={W + 10} y1={artH * 0.1} link={u * 1.1} />
                  <PadlockShape cx={W / 2 - 4} cy={artH / 2} s={u * 3.2} />
                </Group>
              )}
            </Canvas>
          </View>
          <View style={styles.footer}>
            <OutlinedText style={[type.h2, { fontSize: 24 }]} stroke={2.5} color={locked ? '#D8DDE4' : colors.white}>
              {world.name}
            </OutlinedText>
            <View style={styles.starRow}>
              <SingleStar size={22} />
              <OutlinedText style={[type.number, { fontSize: 18 }]} stroke={2}>
                {stars}/{LEVELS_PER_WORLD * 3}
              </OutlinedText>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    borderWidth: 4,
    borderColor: colors.panelBorder,
    backgroundColor: colors.wood,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  art: { borderBottomWidth: 4, borderColor: colors.panelBorder, overflow: 'hidden' },
  footer: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
