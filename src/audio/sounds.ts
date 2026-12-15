/**
 * Sound registry. To swap a sound, replace the file (keep the name) or point the
 * entry at a different file. Any format expo-audio plays (wav, mp3, m4a, ogg) works.
 */
export const SOUNDS = {
  tap: require('../../assets/sounds/tap.wav'),
  creak: require('../../assets/sounds/creak.wav'),
  stretch: require('../../assets/sounds/stretch.wav'),
  whoosh: require('../../assets/sounds/whoosh.wav'),
  woodCrack: require('../../assets/sounds/woodCrack.wav'),
  iceShatter: require('../../assets/sounds/iceShatter.wav'),
  stoneThud: require('../../assets/sounds/stoneThud.wav'),
  splat: require('../../assets/sounds/splat.wav'),
  goblinDefeat: require('../../assets/sounds/goblinDefeat.wav'),
  goblinLaugh: require('../../assets/sounds/goblinLaugh.wav'),
  starChime: require('../../assets/sounds/starChime.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  boom: require('../../assets/sounds/boom.wav'),
  boost: require('../../assets/sounds/boost.wav'),
  winJingle: require('../../assets/sounds/winJingle.wav'),
  failJingle: require('../../assets/sounds/failJingle.wav'),
} as const;

export const MUSIC = {
  theme: require('../../assets/music/orchard-theme.wav'),
} as const;

export type SoundName = keyof typeof SOUNDS;
