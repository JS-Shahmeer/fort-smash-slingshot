import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/art/Icons';
import { playSfx } from '@/audio/AudioManager';
import { CreamPanel, ScreenBackdrop, WoodButton } from '@/components';
import { useProgressStore, type StarCount } from '@/store/progressStore';
import { colors, type } from '@/theme';

/**
 * TEMPORARY placeholder for the gameplay screen (built in step 2).
 * The test buttons record a result so level unlocking and star saving can be tried on a phone.
 */
export default function Play() {
  const { level } = useLocalSearchParams<{ level: string }>();
  const complete = useProgressStore((s) => s.completeLevel);
  const [world, index] = (level ?? '1-1').split('-').map(Number);

  const finish = (stars: StarCount) => {
    complete(level ?? '1-1', stars, stars * 10000);
    playSfx('winJingle');
    router.back();
  };

  return (
    <View style={styles.root}>
      <ScreenBackdrop worldId={world} pan={false} />
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(11)}>
          <CreamPanel title={`Level ${world}-${index}`} style={{ width: 460 }}>
            <Text style={[type.body, styles.copy]}>
              The slingshot and physics arrive in the next update. For now you can mark this level as beaten to test unlocking and star saving.
            </Text>
            <View style={styles.row}>
              {([1, 2, 3] as StarCount[]).map((s) => (
                <WoodButton key={s} size="sm" variant="secondary" label={'★'.repeat(s)} accessibilityLabel={`Win with ${s} stars`} onPress={() => finish(s)} />
              ))}
            </View>
            <View style={[styles.row, { marginTop: 10 }]}>
              <WoodButton size="sm" variant="wood" icon={<Icon name="list" size={20} />} label="Levels" onPress={() => router.back()} />
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { color: colors.textDark, textAlign: 'center', marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
});
