import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

/** Web: load CanvasKit (served from public/canvaskit.wasm) before anything draws. */
export function loadSkiaWeb(): Promise<void> {
  return LoadSkiaWeb({ locateFile: (file: string) => `/${file}` });
}
