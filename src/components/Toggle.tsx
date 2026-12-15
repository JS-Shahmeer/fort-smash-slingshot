import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { playSfx } from '@/audio/AudioManager';
import { haptics } from '@/audio/haptics';
import { colors, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

/** Chunky ON/OFF pill switch. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: () => void; label: string }) {
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(value ? 44 : 0, { damping: 12, stiffness: 220 }) }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        playSfx('tap');
        haptics.tap();
        onChange();
      }}
      hitSlop={10}
    >
      <View style={[styles.track, { backgroundColor: value ? colors.green : colors.locked }]}>
        <View style={[styles.labelWrap, { alignItems: value ? 'flex-start' : 'flex-end' }]}>
          <OutlinedText style={[type.small, { fontSize: 14 }]} stroke={2} shadow={false}>
            {value ? 'ON' : 'OFF'}
          </OutlinedText>
        </View>
        <Animated.View style={[styles.knob, knob]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 92,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderColor: colors.textDark,
    justifyContent: 'center',
  },
  labelWrap: { position: 'absolute', left: 12, right: 12 },
  knob: {
    width: 36,
    height: 36,
    margin: 0,
    marginLeft: 0,
    borderRadius: 18,
    backgroundColor: colors.panel,
    borderWidth: 3,
    borderColor: colors.textDark,
  },
});
