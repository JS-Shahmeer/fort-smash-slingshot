import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { borders, colors, radius, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

type Props = {
  title?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Cream "wooden sign" panel with a thick brown border and an optional title plank on top. */
export function CreamPanel({ title, children, style }: Props) {
  return (
    <View style={[styles.outer, style]}>
      <View style={styles.shadow} />
      <View style={styles.panel}>
        <View style={styles.innerRim} pointerEvents="none" />
        {children}
      </View>
      {title ? (
        <View style={styles.titleWrap} pointerEvents="none">
          <View style={styles.plank}>
            <View style={styles.plankGrain} />
            <OutlinedText style={type.h2}>{title}</OutlinedText>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { paddingTop: 18 },
  shadow: {
    position: 'absolute',
    top: 24,
    left: 0,
    right: 0,
    bottom: -6,
    borderRadius: radius.panel,
    backgroundColor: 'rgba(61,35,20,0.35)',
  },
  panel: {
    backgroundColor: colors.panel,
    borderWidth: borders.panel,
    borderColor: colors.panelBorder,
    borderRadius: radius.panel,
    padding: 20,
    paddingTop: 30,
  },
  innerRim: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: radius.panel - 6,
    borderWidth: 2,
    borderColor: colors.panelInner,
  },
  titleWrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  plank: {
    backgroundColor: colors.wood,
    borderColor: colors.panelBorder,
    borderWidth: borders.panel,
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  plankGrain: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: '62%',
    height: 2,
    backgroundColor: colors.woodGrain,
    opacity: 0.7,
  },
});
