import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useSettingsStore } from '@/store/settingsStore';
import { MUSIC, SOUNDS, type SoundName } from './sounds';

/**
 * Tiny audio layer: one preloaded player per effect (several for effects that overlap a lot)
 * and one looping music player. Respects the SFX and music toggles in settings.
 */
const POOL_SIZE: Partial<Record<SoundName, number>> = { woodCrack: 3, iceShatter: 3, stoneThud: 3, tap: 2, pop: 3 };

const pools = new Map<SoundName, { players: AudioPlayer[]; next: number }>();
let music: AudioPlayer | null = null;
let initialised = false;

export async function initAudio() {
  if (initialised) return;
  initialised = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {
    // Non-fatal: audio mode is a nicety.
  }
  (Object.keys(SOUNDS) as SoundName[]).forEach((name) => {
    const count = POOL_SIZE[name] ?? 1;
    const players = Array.from({ length: count }, () => createAudioPlayer(SOUNDS[name]));
    pools.set(name, { players, next: 0 });
  });
  music = createAudioPlayer(MUSIC.theme);
  music.loop = true;
  music.volume = 0.45;

  syncMusic(useSettingsStore.getState().music);
  useSettingsStore.subscribe((s, prev) => {
    if (s.music !== prev.music) syncMusic(s.music);
  });
}

function syncMusic(on: boolean) {
  if (!music) return;
  if (on) music.play();
  else music.pause();
}

export function playSfx(name: SoundName, volume = 1) {
  if (!useSettingsStore.getState().sfx) return;
  const pool = pools.get(name);
  if (!pool) return;
  const player = pool.players[pool.next];
  pool.next = (pool.next + 1) % pool.players.length;
  try {
    player.volume = volume;
    player.seekTo(0);
    player.play();
  } catch {
    // A failed sound should never crash the game.
  }
}
