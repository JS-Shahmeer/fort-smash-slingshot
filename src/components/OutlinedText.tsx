import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { colors } from '@/theme';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  color?: string;
  outline?: string;
  /** Outline thickness in px. */
  stroke?: number;
  /** Extra drop shadow under the outline for a chunky cartoon look. */
  shadow?: boolean;
};

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
];

/**
 * Light text with a thick dark outline, the classic cartoon game title look.
 * React Native has no text-stroke, so the outline is eight offset copies behind the fill.
 */
export function OutlinedText({ children, style, color = colors.textLight, outline = colors.textDark, stroke = 3, shadow = true }: Props) {
  return (
    <View>
      {shadow && (
        <Text style={[style, styles.layer, { color: outline, transform: [{ translateY: stroke + 2 }] }]} accessible={false}>
          {children}
        </Text>
      )}
      {DIRS.map(([dx, dy], i) => (
        <Text
          key={i}
          style={[style, styles.layer, { color: outline, transform: [{ translateX: dx * stroke }, { translateY: dy * stroke }] }]}
          accessible={false}
        >
          {children}
        </Text>
      ))}
      <Text style={[style, { color }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, top: 0 },
});
