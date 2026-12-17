import { StyleSheet, View } from 'react-native';
import { useEffect } from 'react';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/art/Icons';
import type { FruitModel } from '@/game/GameSession';
import { colors, type } from '@/theme';
import { OutlinedText } from '../OutlinedText';
import { WoodButton } from '../WoodButton';
import { FruitQueue } from './FruitQueue';
import { useCountUp } from './useCountUp';

type Props = {
  score: number;
  levelLabel: string;
  fruits: FruitModel[];
  onPause: () => void;
  onRestart: () => void;
};

export function HUD({ score, levelLabel, fruits, onPause, onRestart }: Props) {
  const insets = useSafeAreaInsets();
  const shown = useCountUp(score, 450);
  // Score pops a little each time it goes up.
  const pop = useSharedValue(1);
  useEffect(() => {
    if (score > 0) pop.set(withSequence(withTiming(1.18, { duration: 90 }), withTiming(1, { duration: 220 })));
  }, [score, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const side = { paddingLeft: Math.max(insets.left, 14), paddingRight: Math.max(insets.right, 14) };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View entering={FadeInDown.springify().damping(14)} style={[styles.top, side]} pointerEvents="box-none">
        <View style={styles.row}>
          <WoodButton round size="sm" variant="wood" icon={<Icon name="pause" size={22} />} accessibilityLabel="Pause" onPress={onPause} />
          <WoodButton round size="sm" variant="wood" icon={<Icon name="restart" size={22} />} accessibilityLabel="Restart level" onPress={onRestart} />
          <View style={styles.levelPill}>
            <OutlinedText style={[type.h3, { fontSize: 17 }]} stroke={2}>
              {levelLabel}
            </OutlinedText>
          </View>
        </View>
        <View style={styles.scoreBox}>
          <OutlinedText style={[type.small, { fontSize: 12, textAlign: 'right' }]} stroke={2} shadow={false} color={colors.secondary}>
            SCORE
          </OutlinedText>
          <Animated.View style={[popStyle, { transformOrigin: 'right' }]}>
            <OutlinedText style={[type.number, { fontSize: 30, textAlign: 'right', lineHeight: 34 }]} stroke={3}>
              {shown.toLocaleString('en-US')}
            </OutlinedText>
          </Animated.View>
        </View>
      </Animated.View>
      <Animated.View entering={FadeInUp.delay(200).springify()} style={[styles.bottom, side]} pointerEvents="none">
        <FruitQueue fruits={fruits} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  levelPill: { backgroundColor: 'rgba(61,35,20,0.45)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 2, marginLeft: 4 },
  scoreBox: { alignItems: 'flex-end', minWidth: 120 },
  bottom: { position: 'absolute', bottom: 8, left: 0 },
});
