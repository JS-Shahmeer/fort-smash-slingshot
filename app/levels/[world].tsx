import { router, useLocalSearchParams } from 'expo-router';
import { FocusGate } from '@/components/FocusGate';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SingleStar } from '@/art/Icons';
import { CreamPanel, LevelTile, OutlinedText, ScreenBackdrop, ScreenHeader } from '@/components';
import { LEVELS_PER_WORLD, getWorld, levelId, type WorldId } from '@/game/levels/worlds';
import { isLevelUnlocked, starsFor, useProgressStore, worldStars } from '@/store/progressStore';
import { colors, type } from '@/theme';

/** Level Select: a 5×2 grid of level tiles for one world. */
function LevelSelectContent() {
  const params = useLocalSearchParams<{ world: string }>();
  const world = getWorld(Number(params.world));
  const levels = useProgressStore((s) => s.levels);
  const { width, height } = useWindowDimensions();
  const tile = Math.min((width * 0.62) / 5 - 16, (height - 170) / 2 - 22, 104);

  const indices = Array.from({ length: LEVELS_PER_WORLD }, (_, i) => i + 1);
  const current = indices.find((i) => isLevelUnlocked(levels, world.id, i) && starsFor(levels, world.id, i) === 0);

  return (
    <View style={styles.root}>
      <ScreenBackdrop worldId={world.id} />
      <ScreenHeader
        title={world.name}
        right={
          <View style={styles.starPill}>
            <SingleStar size={24} />
            <OutlinedText style={[type.number, { fontSize: 20 }]} stroke={2.5}>
              {worldStars(levels, world.id)}/{LEVELS_PER_WORLD * 3}
            </OutlinedText>
          </View>
        }
      />
      <View style={styles.body}>
        <Animated.View entering={FadeIn.duration(220)}>
          <CreamPanel style={{ paddingHorizontal: 0 }}>
            <View style={[styles.grid, { width: tile * 5 + 16 * 4 }]}>
              {indices.map((i) => (
                <Animated.View key={i} entering={FadeIn.delay(60 + i * 20).duration(200)}>
                  <LevelTile
                    number={i}
                    size={tile}
                    stars={starsFor(levels, world.id, i)}
                    locked={!isLevelUnlocked(levels, world.id as WorldId, i)}
                    current={i === current}
                    accent={world.id === 1 ? colors.wood : world.id === 2 ? colors.blue : colors.stoneShade}
                    onPress={() => router.push({ pathname: '/play/[level]', params: { level: levelId(world.id, i) } })}
                  />
                </Animated.View>
              ))}
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 14, justifyContent: 'center' },
  starPill: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: 'rgba(61,35,20,0.45)', borderRadius: 22, paddingLeft: 6, paddingRight: 14 },
});

export default function LevelSelect() {
  return (
    <FocusGate color={colors.skyTop}>
      <LevelSelectContent />
    </FocusGate>
  );
}
