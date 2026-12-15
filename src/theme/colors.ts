/** Fort Smash colour palette. Every colour in the game should come from here. */
export const colors = {
  skyTop: '#6EC6FF',
  skyBottom: '#BDEBFF',
  grass: '#5CB85C',
  grassDark: '#3E8E41',
  dirt: '#8B5A2B',
  dirtDark: '#6B3E1F',

  primary: '#FF8C1A',
  primaryShadow: '#E06A00',
  primaryHighlight: '#FFB15C',
  secondary: '#FFD23F',
  secondaryShadow: '#E0A800',
  green: '#7BC043',
  greenShadow: '#4E9A26',
  red: '#F25555',
  redShadow: '#C23434',
  blue: '#4FA8F0',
  blueShadow: '#2A7CC4',

  wood: '#B5733B',
  woodGrain: '#8A5428',
  woodLight: '#D0924F',
  ice: 'rgba(168,230,255,0.85)',
  iceSolid: '#A8E6FF',
  iceHighlight: '#FFFFFF',
  stone: '#8D99AE',
  stoneShade: '#5C677D',

  goblinSkin: '#7BC043',
  goblinSkinDark: '#5A9A2E',
  outline: '#4A2C2A',

  panel: '#FFF8E7',
  panelBorder: '#6B3E1F',
  panelInner: '#F3E3BF',

  textDark: '#3D2314',
  textLight: '#FFFFFF',
  textMuted: '#8A6A4F',

  cherry: '#E8323C',
  banana: '#FFD93B',
  grape: '#8E44AD',
  watermelon: '#3FA34D',
  pineapple: '#FF9F1C',

  locked: '#9AA3B2',
  lockedDark: '#5C677D',
  overlay: 'rgba(30,15,5,0.55)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export type ColorName = keyof typeof colors;
