import type { TextStyle } from 'react-native';

/** Font family names, matching the keys loaded in app/_layout.tsx. */
export const fonts = {
  heading: 'LilitaOne_400Regular',
  number: 'Fredoka_700Bold',
  numberMedium: 'Fredoka_600SemiBold',
  body: 'Nunito_700Bold',
  bodyHeavy: 'Nunito_900Black',
} as const;

export const type = {
  title: { fontFamily: fonts.heading, fontSize: 54, letterSpacing: 1 },
  h1: { fontFamily: fonts.heading, fontSize: 36, letterSpacing: 0.5 },
  h2: { fontFamily: fonts.heading, fontSize: 26 },
  h3: { fontFamily: fonts.heading, fontSize: 20 },
  button: { fontFamily: fonts.heading, fontSize: 24, letterSpacing: 0.5 },
  number: { fontFamily: fonts.number, fontSize: 22 },
  body: { fontFamily: fonts.body, fontSize: 16 },
  small: { fontFamily: fonts.body, fontSize: 13 },
} satisfies Record<string, TextStyle>;
