import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { Nunito_700Bold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initAudio } from '@/audio/AudioManager';
import { CrashPanel } from '@/components/CrashPanel';
import { installCrashReporter } from '@/diagnostics/crashReporter';
import { loadSkiaWeb } from '@/loadSkiaWeb';
import { colors } from '@/theme';

installCrashReporter();
SplashScreen.preventAutoHideAsync().catch(() => {});

/** On web, Skia needs CanvasKit (public/canvaskit.wasm) loaded before anything draws. Native is instant. */
function useSkiaWeb() {
  const [ok, setOk] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    loadSkiaWeb()
      .then(() => setOk(true))
      .catch(() => setOk(true));
  }, []);
  return ok;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    LilitaOne_400Regular,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_700Bold,
    Nunito_900Black,
  });
  const skiaReady = useSkiaWeb();
  const ready = (fontsLoaded || !!fontError) && skiaReady;

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS !== 'web') initAudio();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.skyTop }}>
      <StatusBar hidden />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 280,
          contentStyle: { backgroundColor: colors.skyTop },
          navigationBarHidden: true,
          statusBarHidden: true,
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="home" options={{ animation: 'fade' }} />
        <Stack.Screen name="worlds" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="levels/[world]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="settings" options={{ animation: 'fade_from_bottom', presentation: 'transparentModal' }} />
        <Stack.Screen name="play/[level]" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
      <CrashPanel />
    </GestureHandlerRootView>
  );
}
