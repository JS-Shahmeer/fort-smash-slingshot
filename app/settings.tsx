import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/art/Icons';
import { haptics } from '@/audio/haptics';
import { CreamPanel, Toggle, WoodButton } from '@/components';
import { useProgressStore } from '@/store/progressStore';
import { useSettingsStore } from '@/store/settingsStore';
import { colors, type } from '@/theme';

/** Settings modal: music / SFX / haptics toggles and a two-tap "reset progress". */
export default function Settings() {
  const { music, sfx, haptics: hap, toggle } = useSettingsStore();
  const reset = useProgressStore((s) => s.resetProgress);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);

  const rows: { key: 'music' | 'sfx' | 'haptics'; label: string; icon: 'music' | 'sfx' | 'vibrate'; value: boolean }[] = [
    { key: 'music', label: 'Music', icon: 'music', value: music },
    { key: 'sfx', label: 'Sound effects', icon: 'sfx', value: sfx },
    { key: 'haptics', label: 'Vibration', icon: 'vibrate', value: hap },
  ];

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={() => router.back()} accessibilityLabel="Close settings" />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View entering={ZoomIn.springify().damping(11)}>
          <CreamPanel title="Settings" style={{ width: 420 }}>
            {rows.map((r) => (
              <View key={r.key} style={styles.row}>
                <View style={styles.rowLabel}>
                  <View style={styles.iconBubble}>
                    <Icon name={r.icon} size={26} />
                  </View>
                  <Text style={[type.h3, { color: colors.textDark }]}>{r.label}</Text>
                </View>
                <Toggle value={r.value} label={r.label} onChange={() => toggle(r.key)} />
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.actions}>
              <WoodButton
                size="sm"
                variant="red"
                label={done ? 'Progress reset!' : confirming ? 'Tap again to confirm' : 'Reset progress'}
                onPress={() => {
                  if (!confirming) {
                    setConfirming(true);
                    setDone(false);
                    return;
                  }
                  reset();
                  haptics.heavy();
                  setConfirming(false);
                  setDone(true);
                }}
              />
              <WoodButton size="sm" variant="green" label="Done" icon={<Icon name="play" size={18} />} onPress={() => router.back()} />
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.textDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 3, backgroundColor: colors.panelInner, borderRadius: 2, marginVertical: 10 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
