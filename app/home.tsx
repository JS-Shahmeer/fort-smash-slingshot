import { router } from 'expo-router';
import { useEffect } from 'react';
import { colors, type } from '@/theme';
import { FocusGate } from '@/components/FocusGate';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, SingleStar } from '@/art/Icons';
import { HomeScene } from '@/components/HomeScene';
import { Logo, OutlinedText, WoodButton } from '@/components';
import { totalStars, useProgressStore } from '@/store/progressStore';

function HomeContent() {
  const insets = useSafeAreaInsets();
  const levels = useProgressStore((s) => s.levels);
  const stars = totalStars(levels);

  const pulse = useSharedValue(1);
  const logoY = useSharedValue(0);
  useEffect(() => {
    pulse.set(withDelay(800, withRepeat(withSequence(withTiming(1.06, { duration: 650 }), withTiming(1, { duration: 650 })), -1)));
    logoY.set(withRepeat(withSequence(withTiming(-6, { duration: 1600 }), withTiming(0, { duration: 1600 })), -1, true));
  }, [pulse, logoY]);
  const playStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: logoY.value }] }));

  const pad = { paddingLeft: Math.max(insets.left, 16), paddingRight: Math.max(insets.right, 16) };

  return (
    <View style={styles.root}>
      <HomeScene />
      <View style={[styles.topBar, pad]}>
        <Animated.View entering={ZoomIn.delay(200).springify()} style={styles.starBadge}>
          <SingleStar size={26} />
          <OutlinedText style={[type.number, { fontSize: 22 }]} stroke={2.5}>
            {stars} / 90
          </OutlinedText>
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(300).springify()}>
          <WoodButton
            round
            size="md"
            variant="wood"
            icon={<Icon name="gear" size={30} />}
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings')}
          />
        </Animated.View>
      </View>

      <View style={styles.center} pointerEvents="box-none">
        <Animated.View entering={ZoomIn.springify().damping(9)}>
          <Animated.View style={logoStyle}>
            <Logo scale={0.95} />
          </Animated.View>
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(250).springify().damping(8)} style={{ marginTop: 18 }}>
          <Animated.View style={playStyle}>
            <WoodButton label="PLAY" size="xl" icon={<Icon name="play" size={34} />} onPress={() => router.push('/worlds')} />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { position: 'absolute', top: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 },
  starBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(61,35,20,0.45)',
    borderRadius: 24,
    paddingRight: 16,
    paddingLeft: 6,
    paddingVertical: 2,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingTop: '6%' },
});

export default function Home() {
  return (
    <FocusGate color={colors.skyTop}>
      <HomeContent />
    </FocusGate>
  );
}
