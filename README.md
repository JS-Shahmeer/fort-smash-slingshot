# Fort Smash 🍒🏰

A 2D physics slingshot puzzle game for Android and iOS. The **Fruit Squad** launch themselves at
wobbly forts built by greedy cartoon goblins who stole the orchard's harvest.

Built with Expo (SDK 58), TypeScript, Expo Router, React Native Skia, Reanimated, Gesture Handler,
matter-js and zustand. All art is drawn in code with Skia; sounds are synthesised placeholders.

## Get the APK

Every merge to `main` builds a new APK and publishes it on the repo's
[Releases page](../../releases). Download the `.apk` on your Android phone and open it (you may have
to allow installs from your browser or file manager). Pull requests also build an APK, attached to the
PR's **Android APK** check under *Artifacts*.

## Run locally

```bash
npm install
npx expo run:android     # needs Android Studio / SDK; Skia etc. don't run in Expo Go
```

## Project layout

| Path | What's there |
| --- | --- |
| `app/` | Screens (Expo Router): splash, home, worlds, levels, play, settings |
| `src/art/` | Skia drawings of fruits, goblins, blocks, backgrounds and icons |
| `src/components/` | UI: `WoodButton`, `CreamPanel`, `LevelTile`, `WorldCard`, … |
| `src/game/` | Physics, entities, camera and level data |
| `src/store/` | zustand stores (progress + settings saved on the device) |
| `src/audio/` | Sound registry, audio manager, haptics |
| `src/theme/` | Colour, font and spacing tokens |

## Swapping sounds

Sounds live in `assets/sounds/` and the music loop in `assets/music/`. Replace a file with one of the
same name, or point the entry in `src/audio/sounds.ts` at a new file. `npm run generate:audio`
recreates the placeholders.

## Roadmap

1. ✅ Project setup, theme, menus, progress saving, APK pipeline
2. ⏳ Slingshot, physics, camera, damage, goblins, win/lose, scoring
3. ✅ Fruit abilities (tap mid-flight) and 13 levels (1-1 to 1-10, 2-1 to 2-3)
4. ⏳ Polish: particles, transitions, sounds, haptics
