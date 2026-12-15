import { Canvas } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { playSfx } from '@/audio/AudioManager';
import { haptics } from '@/audio/haptics';
import { PadlockShape, Stars } from '@/art/Icons';
import { buttonDepth, buttonPressTravel, colors, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

type Props = {
  number: number;
  stars: number;
  locked: boolean;
  /** The next level to beat: gently bobs to draw the eye. */
  current: boolean;
  size: number;
  accent: string;
  onPress: () => void;
};

export function LevelTile({ number, stars, locked, current, size, accent, onPress }: Props) {
  const press = useSharedValue(0);
  const bob = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (current) bob.set(withRepeat(withSequence(withTiming(-5, { duration: 500 }), withTiming(0, { duration: 500 })), -1));
    else bob.set(0);
  }, [current, bob]);

  const wrap = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }, { translateX: shake.value }] }));
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * buttonPressTravel }] }));

  const faceColor = locked ? colors.locked : current ? colors.primary : accent;
  const shadow = locked ? colors.lockedDark : current ? colors.primaryShadow : colors.woodGrain;

  return (
    <Animated.View style={wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Level ${number}${locked ? ', locked' : `, ${stars} stars`}`}
        onPressIn={() => {
          press.set(withTiming(1, { duration: 60 }));
          if (!locked) haptics.tap();
        }}
        onPressOut={() => press.set(withTiming(0, { duration: 100 }))}
        onPress={() => {
          if (locked) {
            playSfx('stoneThud', 0.5);
            shake.set(withSequence(withTiming(-6, { duration: 45 }), withTiming(6, { duration: 45 }), withTiming(0, { duration: 45 })));
            return;
          }
          playSfx('tap');
          onPress();
        }}
      >
        <View style={{ width: size, height: size + buttonDepth }}>
          <View style={[styles.base, { top: buttonDepth, width: size, height: size, backgroundColor: shadow }]} />
          <Animated.View style={[styles.face, face, { width: size, height: size, backgroundColor: faceColor }]}>
            <View style={[styles.gloss, { height: size * 0.3 }]} />
            {locked ? (
              <Canvas style={{ width: size * 0.6, height: size * 0.6 }}>
                <PadlockShape cx={size * 0.3} cy={size * 0.28} s={size * 0.5} />
              </Canvas>
            ) : (
              <>
                <OutlinedText style={[type.number, { fontSize: size * 0.4, lineHeight: size * 0.5 }]} stroke={3}>
                  {number}
                </OutlinedText>
                <View style={{ marginTop: 2 }}>
                  <Stars count={stars} size={size * 0.24} gap={1} arc />
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute', left: 0, borderRadius: 18, borderWidth: 3, borderColor: colors.textDark },
  face: {
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.textDark,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  gloss: { position: 'absolute', top: 3, left: 6, right: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.3)' },
});
