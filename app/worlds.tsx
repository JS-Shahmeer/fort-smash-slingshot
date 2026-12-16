import { router } from 'expo-router';
import { colors } from '@/theme';
import { FocusGate } from '@/components/FocusGate';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { ScreenBackdrop, ScreenHeader, WorldCard } from '@/components';
import { WORLDS } from '@/game/levels/worlds';
import { isWorldUnlocked, useProgressStore, worldStars } from '@/store/progressStore';

/** World Select: a snapping horizontal carousel of three illustrated world cards. */
function WorldsContent() {
  const { width, height } = useWindowDimensions();
  const levels = useProgressStore((s) => s.levels);
  const cardH = Math.min(height * 0.68, 330);
  const cardW = Math.min(width * 0.44, cardH * 1.25);
  const gap = 28;
  const interval = cardW + gap;
  const sidePad = (width - cardW) / 2;
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });

  return (
    <View style={styles.root}>
      <ScreenBackdrop worldId={1} />
      <ScreenHeader title="Choose a World" onBack={() => router.back()} />
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={interval}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: sidePad, alignItems: 'center', gap }}
        style={styles.scroller}
      >
        {WORLDS.map((w, i) => (
          <CarouselItem key={w.id} index={i} x={x} interval={interval}>
            <Animated.View entering={FadeIn.delay(60 + i * 60).duration(250)}>
              <WorldCard
                world={w}
                width={cardW}
                height={cardH}
                stars={worldStars(levels, w.id)}
                locked={!isWorldUnlocked(levels, w.id)}
                onPress={() => router.push({ pathname: '/levels/[world]', params: { world: String(w.id) } })}
              />
            </Animated.View>
          </CarouselItem>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function CarouselItem({ index, x, interval, children }: { index: number; x: SharedValue<number>; interval: number; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = (x.value - index * interval) / interval;
    return {
      transform: [{ scale: interpolate(Math.abs(d), [0, 1], [1, 0.92], 'clamp') }, { translateY: interpolate(Math.abs(d), [0, 1], [0, 6], 'clamp') }],
      opacity: interpolate(Math.abs(d), [0, 1.5], [1, 0.7], 'clamp'),
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroller: { flex: 1 },
});

export default function Worlds() {
  return (
    <FocusGate color={colors.skyTop}>
      <WorldsContent />
    </FocusGate>
  );
}
