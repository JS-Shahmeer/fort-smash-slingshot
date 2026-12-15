import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/art/Icons';
import { colors, type } from '@/theme';
import { OutlinedText } from './OutlinedText';
import { WoodButton } from './WoodButton';

/** Back button on the left, wooden title plank in the middle, optional element on the right. */
export function ScreenHeader({ title, right, onBack }: { title: string; right?: React.ReactNode; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingLeft: Math.max(insets.left, 16), paddingRight: Math.max(insets.right, 16) }]}>
      <WoodButton round size="sm" variant="wood" icon={<Icon name="back" size={22} />} accessibilityLabel="Back" onPress={onBack ?? (() => router.back())} />
      <Animated.View entering={FadeInDown.springify().damping(12)} style={styles.plank}>
        <View style={styles.grain} />
        <OutlinedText style={[type.h1, { fontSize: 30 }]} stroke={3}>
          {title}
        </OutlinedText>
      </Animated.View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, zIndex: 5 },
  plank: {
    backgroundColor: colors.wood,
    borderWidth: 4,
    borderColor: colors.panelBorder,
    borderRadius: 16,
    paddingHorizontal: 30,
    paddingBottom: 4,
    overflow: 'hidden',
  },
  grain: { position: 'absolute', left: 10, right: 10, top: '60%', height: 3, backgroundColor: colors.woodGrain, opacity: 0.6 },
  right: { minWidth: 50, alignItems: 'flex-end' },
});
