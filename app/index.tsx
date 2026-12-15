import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { playSfx } from '@/audio/AudioManager';
import { Logo, OutlinedText, ScreenBackdrop } from '@/components';
import { type } from '@/theme';

/** Splash: the logo drops in with a bouncy landing and a wood creak, then we head home. */
export default function Splash() {
  const drop = useSharedValue(-500);
  const squash = useSharedValue(1);
  const hint = useSharedValue(0);

  useEffect(() => {
    drop.set(withDelay(150, withSequence(withTiming(24, { duration: 420, easing: Easing.in(Easing.quad) }), withSpring(0, { damping: 9, stiffness: 220 }))));
    squash.set(withDelay(570, withSequence(withTiming(0.86, { duration: 90 }), withSpring(1, { damping: 5, stiffness: 260 }))));
    hint.set(withDelay(1200, withTiming(1, { duration: 400 })));
    const creak = setTimeout(() => playSfx('creak'), 560);
    const go = setTimeout(() => router.replace('/home'), 2600);
    return () => {
      clearTimeout(creak);
      clearTimeout(go);
    };
  }, [drop, squash, hint]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drop.value }, { scaleY: squash.value }, { scaleX: 2 - squash.value }, { rotate: `${drop.value * -0.01}deg` }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: hint.value }));

  return (
    <Pressable style={styles.root} onPress={() => router.replace('/home')}>
      <ScreenBackdrop />
      <View style={styles.center}>
        <Animated.View style={logoStyle}>
          <Logo scale={1.25} />
        </Animated.View>
        <Animated.View style={[{ marginTop: 28 }, hintStyle]}>
          <OutlinedText style={[type.h3, { fontSize: 18 }]} stroke={2.5}>
            The Fruit Squad is coming…
          </OutlinedText>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
});
