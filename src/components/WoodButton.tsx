import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { playSfx } from '@/audio/AudioManager';
import { haptics } from '@/audio/haptics';
import { buttonDepth, buttonPressTravel, colors, radius, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

export type ButtonVariant = 'primary' | 'secondary' | 'green' | 'blue' | 'red' | 'wood';

const VARIANTS: Record<ButtonVariant, { face: string; shadow: string; highlight: string; text: string; outline: string }> = {
  primary: { face: colors.primary, shadow: colors.primaryShadow, highlight: colors.primaryHighlight, text: colors.white, outline: colors.textDark },
  secondary: { face: colors.secondary, shadow: colors.secondaryShadow, highlight: '#FFE68A', text: colors.white, outline: colors.textDark },
  green: { face: colors.green, shadow: colors.greenShadow, highlight: '#A8DC7A', text: colors.white, outline: colors.textDark },
  blue: { face: colors.blue, shadow: colors.blueShadow, highlight: '#8CC8F7', text: colors.white, outline: colors.textDark },
  red: { face: colors.red, shadow: colors.redShadow, highlight: '#F78A8A', text: colors.white, outline: colors.textDark },
  wood: { face: colors.wood, shadow: colors.woodGrain, highlight: colors.woodLight, text: colors.white, outline: colors.textDark },
};

type Props = {
  label?: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Round icon-only button. */
  round?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const SIZES = {
  sm: { h: 44, px: 16, font: 18 },
  md: { h: 56, px: 22, font: 22 },
  lg: { h: 68, px: 30, font: 28 },
  xl: { h: 86, px: 46, font: 40 },
};

/**
 * Chunky 3D cartoon button. The face sits on a darker "base"; pressing pushes it down,
 * with a tap sound and a light haptic.
 */
export function WoodButton({ label, icon, onPress, variant = 'primary', size = 'md', round, disabled, style, accessibilityLabel }: Props) {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const press = useSharedValue(0);

  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: press.value * buttonPressTravel }],
  }));
  const bounce = useSharedValue(1);
  const wrapStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }] }));

  const height = s.h;
  const width = round ? s.h : undefined;
  const br = round ? s.h / 2 : radius.md + 4;

  return (
    <Animated.View style={[wrapStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        disabled={disabled}
        onPressIn={() => {
          press.set(withTiming(1, { duration: 60 }));
          bounce.set(withTiming(0.97, { duration: 60 }));
          haptics.tap();
        }}
        onPressOut={() => {
          press.set(withTiming(0, { duration: 110 }));
          bounce.set(withSpring(1, { damping: 6, stiffness: 300 }));
        }}
        onPress={() => {
          playSfx('tap');
          onPress?.();
        }}
        hitSlop={8}
        style={{ opacity: disabled ? 0.55 : 1 }}
      >
        <View style={{ paddingBottom: buttonDepth }}>
          {/* base / bottom shadow */}
          <View
            style={[StyleSheet.absoluteFill, { top: buttonDepth, borderRadius: br, backgroundColor: v.shadow, borderWidth: 3, borderColor: colors.textDark }]}
          />
          <Animated.View
            style={[
              faceStyle,
              {
                height,
                width,
                minWidth: round ? undefined : s.h * 1.6,
                paddingHorizontal: round ? 0 : s.px,
                borderRadius: br,
                backgroundColor: v.face,
                borderWidth: 3,
                borderColor: colors.textDark,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 8,
                overflow: 'hidden',
              },
            ]}
          >
            {/* glossy top highlight */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 3,
                left: round ? height * 0.18 : 10,
                right: round ? height * 0.18 : 10,
                height: height * 0.32,
                borderRadius: br,
                backgroundColor: v.highlight,
                opacity: 0.75,
              }}
            />
            {icon}
            {label ? (
              <OutlinedText style={[type.button, { fontSize: s.font }]} color={v.text} outline={v.outline} stroke={size === 'xl' ? 3.5 : 2.5}>
                {label}
              </OutlinedText>
            ) : null}
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
