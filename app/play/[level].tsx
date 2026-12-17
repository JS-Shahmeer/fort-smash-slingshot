import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { FadeIn, ZoomIn, useSharedValue } from 'react-native-reanimated';
import { Icon } from '@/art/Icons';
import { CreamPanel, OutlinedText, ScreenBackdrop, WoodButton } from '@/components';
import { HUD } from '@/components/game/HUD';
import { LevelCompleteOverlay, LevelFailedOverlay, PauseOverlay } from '@/components/game/Overlays';
import { GameSession, type FloatText, type LevelResult, type Phase, type RenderModel } from '@/game/GameSession';
import { ABILITY_HINT } from '@/game/entities/fruits';
import { getLevel, hasLevel, nextLevelId, type LevelData } from '@/game/levels';
import { PARTICLE_POOL, PARTICLE_STRIDE } from '@/game/Particles';
import { GameCanvas } from '@/game/render/GameCanvas';
import { reportError } from '@/diagnostics/crashReporter';
import { useProgressStore } from '@/store/progressStore';
import { colors, type } from '@/theme';

/** Expo Router shows this instead of crashing when the play screen fails to render. */
export function ErrorBoundary({ error }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => reportError(error, 'play screen render'), [error]);
  return <View style={styles.root} />;
}

export default function PlayScreen() {
  const { level: id = '1-1' } = useLocalSearchParams<{ level: string }>();
  const level = getLevel(id);
  if (!level) return <ComingSoon id={id} />;
  return <Game key={id} level={level} />;
}

function Game({ level }: { level: LevelData }) {
  const { width, height } = useWindowDimensions();
  const worldId = Number(level.id.split('-')[0]);

  const poses = useSharedValue<number[]>([]);
  const camera = useSharedValue<number[]>([0, 0, 1]);
  const aim = useSharedValue<number[]>([0, 0, 0, 0, 0, 0]);
  const trajectory = useSharedValue<number[]>([]);
  const particles = useSharedValue<number[]>(new Array(PARTICLE_POOL * PARTICLE_STRIDE).fill(0));

  const [model, setModel] = useState<RenderModel>({ blocks: [], goblins: [], fruits: [] });
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [paused, setPaused] = useState(false);
  const [best, setBest] = useState(() => useProgressStore.getState().levels[level.id]?.bestScore ?? 0);
  const sessionRef = useRef<GameSession | null>(null);
  // Restarting reuses this screen (canvas + gesture detector stay mounted); only the session is rebuilt.
  const [attempt, setAttempt] = useState(0);
  const onRestart = useCallback(() => {
    sessionRef.current?.dispose();
    sessionRef.current = null;
    setModel({ blocks: [], goblins: [], fruits: [] });
    setScore(0);
    setPhase('intro');
    setFloats([]);
    setResult(null);
    setPaused(false);
    setBest(useProgressStore.getState().levels[level.id]?.bestScore ?? 0);
    setAttempt((a) => a + 1);
  }, [level.id]);
  const complete = useProgressStore((s) => s.completeLevel);

  useEffect(() => {
    let alive = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const session = new GameSession(
      level,
      width,
      height,
      { poses, camera, aim, trajectory, particles },
      {
        onModel: (m) => alive && setModel(m),
        onScore: (v) => alive && setScore(v),
        onPhase: (p) => alive && setPhase(p),
        onFloat: (f) => {
          if (!alive) return;
          setFloats((list) => [...list.slice(-12), f]);
          const t = setTimeout(() => {
            timers.delete(t);
            if (alive) setFloats((list) => list.filter((x) => x.id !== f.id));
          }, 1500);
          timers.add(t);
        },
        onResult: (r) => {
          if (!alive) return;
          if (r.won) complete(level.id, r.stars, r.score);
          setResult(r);
        },
      },
    );
    sessionRef.current = session;
    session.start();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      if (sessionRef.current === session) sessionRef.current = null;
      session.dispose();
    };
    // One session per attempt; screen size changes are rare in a landscape-locked game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const setPause = useCallback((p: boolean) => {
    sessionRef.current?.setPaused(p);
    setPaused(p);
  }, []);

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    maxPointers: 1,
    onBegin: (e) => {
      sessionRef.current?.pointerDown(e.x, e.y);
    },
    onUpdate: (e) => {
      sessionRef.current?.pointerMove(e.x, e.y, e.translationX, e.translationY);
    },
    onFinalize: () => {
      sessionRef.current?.pointerUp();
    },
  });
  const pinch = usePinchGesture({
    runOnJS: true,
    onActivate: (e) => {
      sessionRef.current?.beginPinch(e.focalX, e.focalY);
    },
    onUpdate: (e) => {
      sessionRef.current?.pinch(e.scale, e.focalX, e.focalY);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  const readyFruit = model.fruits.find((f) => f.state === 'flying' && f.ability === 'ready' && !f.mini);
  const levelLabel = `${level.id}  ${level.name}`;
  const next = nextLevelId(level.id);
  const toLevels = () => router.back();

  return (
    <View style={styles.root}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <GameCanvas width={width} height={height} worldId={worldId} model={model} out={{ poses, camera, aim, trajectory, particles }} floats={floats} />
        </View>
      </GestureDetector>

      {!result && <HUD score={score} levelLabel={levelLabel} fruits={model.fruits} onPause={() => setPause(true)} onRestart={onRestart} />}

      {readyFruit && !result && (
        <Animated.View key={readyFruit.id} entering={FadeIn.duration(150)} style={styles.tapWrap} pointerEvents="none">
          <View style={styles.tapPill}>
            <OutlinedText style={[type.h3, { fontSize: 20 }]} stroke={2}>
              {ABILITY_HINT[readyFruit.type]}
            </OutlinedText>
          </View>
        </Animated.View>
      )}

      {phase === 'intro' && (
        <Animated.View key={attempt} entering={FadeIn.delay(150)} style={styles.introWrap} pointerEvents="none">
          <Animated.View entering={ZoomIn.delay(150).springify().damping(10)} style={styles.introPlank}>
            <OutlinedText style={[type.h1, { fontSize: 32, textAlign: 'center' }]} stroke={3}>
              {level.name}
            </OutlinedText>
            {level.hint ? <Text style={[type.body, styles.hint]}>{level.hint}</Text> : null}
          </Animated.View>
        </Animated.View>
      )}

      {paused && !result && (
        <PauseOverlay
          onResume={() => setPause(false)}
          onRestart={onRestart}
          onLevels={() => {
            setPause(false);
            toLevels();
          }}
        />
      )}

      {result?.won && (
        <LevelCompleteOverlay
          score={result.score}
          stars={result.stars}
          best={best}
          hasNext={!!next && hasLevel(next)}
          onReplay={onRestart}
          onNext={() => next && router.replace({ pathname: '/play/[level]', params: { level: next } })}
          onMenu={toLevels}
        />
      )}
      {result && !result.won && <LevelFailedOverlay onRetry={onRestart} onMenu={toLevels} />}
    </View>
  );
}

function ComingSoon({ id }: { id: string }) {
  const [world] = id.split('-').map(Number);
  return (
    <View style={styles.root}>
      <ScreenBackdrop worldId={world} pan={false} />
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(11)}>
          <CreamPanel title={`Level ${id}`} style={{ width: 420 }}>
            <Text style={[type.body, { color: colors.textDark, textAlign: 'center', marginBottom: 14 }]}>
              The goblins are still building this fort. More levels arrive in the next update!
            </Text>
            <View style={{ alignItems: 'center' }}>
              <WoodButton size="sm" variant="wood" icon={<Icon name="list" size={20} />} label="Levels" onPress={() => router.back()} />
            </View>
          </CreamPanel>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.skyTop },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  introWrap: { position: 'absolute', top: '18%', left: 0, right: 0, alignItems: 'center' },
  introPlank: {
    backgroundColor: 'rgba(107,62,31,0.88)',
    borderColor: colors.panelBorder,
    borderWidth: 4,
    borderRadius: 18,
    paddingHorizontal: 26,
    paddingVertical: 6,
    alignItems: 'center',
    maxWidth: 520,
  },
  tapWrap: { position: 'absolute', top: 64, left: 0, right: 0, alignItems: 'center' },
  tapPill: { backgroundColor: 'rgba(61,35,20,0.55)', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 4 },
  hint: { color: colors.panel, textAlign: 'center', marginTop: 2 },
});
