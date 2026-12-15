import { Canvas, Group } from '@shopify/react-native-skia';
import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';
import { Goblin } from '@/art/Goblin';
import { Icon, StarShape } from '@/art/Icons';
import { useSeconds } from '@/art/useAnimationClock';
import { playSfx } from '@/audio/AudioManager';
import { haptics } from '@/audio/haptics';
import { colors, type } from '@/theme';
import { CreamPanel } from '../CreamPanel';
import { OutlinedText } from '../OutlinedText';
import { WoodButton } from '../WoodButton';
import { useCountUp } from './useCountUp';

function Backdrop({ blur = true }: { blur?: boolean }) {
  return (
    <Animated.View entering={FadeIn.duration(220)} style={StyleSheet.absoluteFill}>
      {blur && <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} />
    </Animated.View>
  );
}

// ------------------------------------------------------------------ pause

export function PauseOverlay({ onResume, onRestart, onLevels }: { onResume: () => void; onRestart: () => void; onLevels: () => void }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Backdrop />
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <CreamPanel title="Paused" style={{ width: 340 }}>
            <View style={{ gap: 10, alignItems: 'stretch' }}>
              <WoodButton label="Resume" variant="green" icon={<Icon name="play" size={22} />} onPress={onResume} />
              <WoodButton label="Restart" variant="primary" icon={<Icon name="restart" size={22} />} onPress={onRestart} />
              <WoodButton label="Level Select" variant="wood" icon={<Icon name="list" size={22} />} onPress={onLevels} />
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ level complete

const STAR_ROW_W = 300;
const STAR_ROW_H = 120;
const STAR_SLOTS = [
  { cx: 62, cy: 70, r: 38 },
  { cx: 150, cy: 52, r: 48 },
  { cx: 238, cy: 70, r: 38 },
];

/** One star of the result row: pops in with a spin and throws out sparkles. */
function ResultStar({ i, earned, delay }: { i: number; earned: boolean; delay: number }) {
  const { cx, cy, r } = STAR_SLOTS[i];
  const s = useSharedValue(0);
  const rot = useSharedValue(earned ? -Math.PI : 0);
  const spark = useSharedValue(0);
  useEffect(() => {
    if (!earned) {
      s.set(withDelay(delay, withSpring(1, { damping: 12 })));
      return;
    }
    s.set(withDelay(delay, withSequence(withTiming(1.35, { duration: 220 }), withSpring(1, { damping: 6, stiffness: 220 }))));
    rot.set(withDelay(delay, withTiming(0, { duration: 380 })));
    spark.set(withDelay(delay + 120, withTiming(1, { duration: 750 })));
    const timer = setTimeout(() => {
      playSfx('starChime');
      haptics.tap();
    }, delay + 150);
    return () => clearTimeout(timer);
  }, [earned, delay, s, rot, spark]);
  const transform = useDerivedValue(() => [{ translateX: cx }, { translateY: cy }, { scale: s.value }, { rotate: rot.value }]);
  const sparkOpacity = useDerivedValue(() => (spark.value > 0 && spark.value < 1 ? 1 - spark.value : 0));
  return (
    <Group>
      {earned && Array.from({ length: 8 }, (_, k) => <Sparkle key={k} k={k} cx={cx} cy={cy} r={r} p={spark} opacity={sparkOpacity} />)}
      <Group transform={transform}>
        <StarShape cx={0} cy={0} r={r} filled={earned} />
      </Group>
    </Group>
  );
}

function Sparkle({ k, cx, cy, r, p, opacity }: { k: number; cx: number; cy: number; r: number; p: SharedValue<number>; opacity: SharedValue<number> }) {
  const a = (k / 8) * Math.PI * 2 + 0.3;
  const transform = useDerivedValue(() => [
    { translateX: cx + Math.cos(a) * (r * 0.6 + r * 1.1 * p.value) },
    { translateY: cy + Math.sin(a) * (r * 0.6 + r * 1.1 * p.value) },
    { scale: 1 - p.value * 0.6 },
  ]);
  return (
    <Group transform={transform} opacity={opacity}>
      <StarShape cx={0} cy={0} r={r * 0.2} />
    </Group>
  );
}

type CompleteProps = {
  score: number;
  stars: 0 | 1 | 2 | 3;
  best: number;
  hasNext: boolean;
  onReplay: () => void;
  onNext: () => void;
  onMenu: () => void;
};

export function LevelCompleteOverlay({ score, stars, best, hasNext, onReplay, onNext, onMenu }: CompleteProps) {
  const [counting, setCounting] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setCounting(true), 300);
    return () => clearTimeout(t);
  }, []);
  const shown = useCountUp(counting ? score : 0, 1200, 0);
  const newBest = score > best;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Backdrop blur={false} />
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(11)}>
          <CreamPanel title="Level Complete!" style={{ width: 440 }}>
            <View style={styles.starsRow}>
              {/* one canvas for the whole row: cheaper than a canvas per star */}
              <Canvas style={{ width: STAR_ROW_W, height: STAR_ROW_H }}>
                {[0, 1, 2].map((i) => (
                  <ResultStar key={i} i={i} earned={i < stars} delay={450 + i * 420} />
                ))}
              </Canvas>
            </View>
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <OutlinedText style={[type.number, { fontSize: 38 }]} stroke={3.5} color={colors.primary}>
                {shown.toLocaleString('en-US')}
              </OutlinedText>
              {newBest && best > 0 && (
                <Animated.View entering={ZoomIn.delay(1800).springify()}>
                  <Text style={[type.h3, { color: colors.green, fontSize: 16 }]}>New best!</Text>
                </Animated.View>
              )}
            </View>
            <View style={styles.buttons}>
              <WoodButton size="sm" variant="wood" icon={<Icon name="list" size={20} />} accessibilityLabel="Level select" onPress={onMenu} />
              <WoodButton size="sm" variant="primary" label="Replay" icon={<Icon name="restart" size={20} />} onPress={onReplay} />
              {hasNext && <WoodButton size="sm" variant="green" label="Next" icon={<Icon name="next" size={20} />} onPress={onNext} />}
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

// ------------------------------------------------------------------ level failed

function LaughingGoblin() {
  const t = useSeconds();
  const transform = useDerivedValue(() => {
    const k = Math.sin(t.value * 18);
    return [{ translateX: 60 }, { translateY: 58 + Math.abs(k) * -6 }, { rotate: Math.sin(t.value * 9) * 0.12 }, { scaleY: 1 - Math.abs(k) * 0.05 }];
  });
  const eyes = useDerivedValue(() => 0.25 + Math.abs(Math.sin(t.value * 9)) * 0.2);
  return (
    <Canvas style={{ width: 120, height: 110 }}>
      <Group transform={transform}>
        <Goblin r={34} mood="laugh" eyeOpen={eyes} lookX={0} hat="none" />
      </Group>
    </Canvas>
  );
}

export function LevelFailedOverlay({ onRetry, onMenu }: { onRetry: () => void; onMenu: () => void }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Backdrop blur={false} />
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(11)}>
          <CreamPanel title="Level Failed" style={{ width: 400 }}>
            <View style={{ alignItems: 'center' }}>
              <LaughingGoblin />
              <Text style={[type.body, { color: colors.textDark, marginTop: 2, textAlign: 'center' }]}>The goblins are laughing at you… show them!</Text>
            </View>
            <View style={styles.buttons}>
              <WoodButton size="sm" variant="wood" icon={<Icon name="list" size={20} />} accessibilityLabel="Level select" onPress={onMenu} />
              <WoodButton size="md" variant="primary" label="Retry" icon={<Icon name="restart" size={22} />} onPress={onRetry} />
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 6, marginTop: -4 },
  buttons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 12 },
});
