import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCrashStore } from '@/diagnostics/crashReporter';
import { colors } from '@/theme';
import { WoodButton } from './WoodButton';

/** Shows a caught error over everything, so it can be screenshotted and sent to the developer. */
export function CrashPanel() {
  const crash = useCrashStore((s) => s.crash);
  const clear = useCrashStore((s) => s.clear);
  if (!crash) return null;
  return (
    <View style={styles.backdrop}>
      <View style={styles.panel}>
        <Text style={styles.title}>{crash.fromLastLaunch ? 'The game closed last time because of this error' : 'Oops, something broke'}</Text>
        <Text style={styles.sub}>Please take a screenshot of this and send it over.</Text>
        <ScrollView style={styles.scroll}>
          <Text style={styles.mono} selectable>
            {crash.message}
            {'\n'}
            {crash.where} · {crash.at}
            {crash.later ? ` · +${crash.later} later error(s)` : ''}
            {'\n\n'}
            {crash.stack}
          </Text>
        </ScrollView>
        <View style={styles.row}>
          <WoodButton
            size="sm"
            variant="wood"
            label="Menu"
            onPress={() => {
              clear();
              if (router.canDismiss()) router.dismissAll();
              router.replace('/home');
            }}
          />
          <WoodButton size="sm" variant="green" label="Close" onPress={clear} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  panel: { width: '86%', maxHeight: '88%', backgroundColor: colors.panel, borderRadius: 18, borderWidth: 4, borderColor: colors.panelBorder, padding: 14 },
  title: { fontSize: 18, fontWeight: '800', color: colors.textDark },
  sub: { fontSize: 13, color: colors.textDark, marginBottom: 6 },
  scroll: { maxHeight: 180, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 8, padding: 8 },
  mono: { fontFamily: 'monospace', fontSize: 11, color: '#3D2314' },
  row: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginTop: 10 },
});
