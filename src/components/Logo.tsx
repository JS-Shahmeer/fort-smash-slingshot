import { Canvas, Group } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { Fruit } from '@/art/Fruit';
import { colors, type } from '@/theme';
import { OutlinedText } from './OutlinedText';

/** "FORT SMASH" title on a wooden sign, with Cherry Bomb perched on the corner. */
export function Logo({ scale = 1 }: { scale?: number }) {
  const s = scale;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={[styles.sign, { paddingHorizontal: 34 * s, paddingTop: 4 * s, paddingBottom: 10 * s, borderRadius: 22 * s, borderWidth: 5 * s }]}>
        <View style={[styles.grain, { top: '35%' }]} />
        <View style={[styles.grain, { top: '70%', left: '20%' }]} />
        {[styles.nailL, styles.nailR].map((n, i) => (
          <View key={i} style={[styles.nail, n, { width: 10 * s, height: 10 * s, borderRadius: 5 * s }]} />
        ))}
        <OutlinedText style={[type.h2, { fontSize: 30 * s, textAlign: 'center', marginBottom: -12 * s }]} color={colors.secondary} stroke={3 * s}>
          FORT
        </OutlinedText>
        <OutlinedText style={[type.title, { fontSize: 64 * s, textAlign: 'center' }]} color={colors.primary} stroke={4.5 * s}>
          SMASH
        </OutlinedText>
      </View>
      <Canvas style={{ position: 'absolute', right: -26 * s, top: -24 * s, width: 70 * s, height: 70 * s }}>
        <Group transform={[{ translateX: 34 * s }, { translateY: 44 * s }, { rotate: 0.25 }]}>
          <Fruit type="cherry" r={20 * s} lookX={-0.6} lookY={0.3} />
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  sign: {
    backgroundColor: colors.wood,
    borderColor: colors.panelBorder,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    overflow: 'visible',
  },
  grain: { position: 'absolute', left: '8%', right: '8%', height: 3, borderRadius: 2, backgroundColor: colors.woodGrain, opacity: 0.6 },
  nail: { position: 'absolute', backgroundColor: '#C9CFD8', borderWidth: 2, borderColor: colors.outline, top: 10 },
  nailL: { left: 10 },
  nailR: { right: 10 },
});
