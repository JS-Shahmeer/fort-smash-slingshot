import { Skia, type SkPath, type SkPathBuilder } from '@shopify/react-native-skia';

/** Cached SVG-string paths. Skia paths are immutable once built, so sharing is safe. */
const cache = new Map<string, SkPath>();

export function svgPath(d: string): SkPath {
  let p = cache.get(d);
  if (!p) {
    p = Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
    cache.set(d, p);
  }
  return p;
}

/** Five-point star centred on (cx, cy). */
export function starPath(cx: number, cy: number, outer: number, inner = outer * 0.48): SkPath {
  const key = `star:${cx}:${cy}:${outer}:${inner}`;
  let p = cache.get(key);
  if (p) return p;
  const b = Skia.PathBuilder.Make();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  b.close();
  p = b.detach();
  cache.set(key, p);
  return p;
}

/** Rounded "lump" outline used for bushes, tree canopies and clouds. */
export function blobPath(cx: number, cy: number, w: number, h: number, lumps: number, seed = 1): SkPath {
  const key = `blob:${cx}:${cy}:${w}:${h}:${lumps}:${seed}`;
  let p = cache.get(key);
  if (p) return p;
  const b = Skia.PathBuilder.Make();
  const left = cx - w / 2;
  const base = cy + h / 2;
  const step = w / lumps;
  b.moveTo(left, base);
  for (let i = 0; i < lumps; i++) {
    const x0 = left + i * step;
    const bump = h * (0.75 + 0.25 * Math.sin(seed * 3.1 + i * 1.7));
    const peak = i === 0 || i === lumps - 1 ? bump * 0.7 : bump;
    b.cubicTo(x0, base - peak * 1.1, x0 + step, base - peak * 1.1, x0 + step, base - (i === lumps - 1 ? 0 : peak * 0.35));
  }
  b.close();
  p = b.detach();
  cache.set(key, p);
  return p;
}

/** Smooth rolling hill line across [x0, x1], filled down to `bottom`. */
export function hillPath(x0: number, x1: number, baseY: number, amp: number, waves: number, bottom: number, phase = 0): SkPath {
  const key = `hill:${x0}:${x1}:${baseY}:${amp}:${waves}:${bottom}:${phase}`;
  let p = cache.get(key);
  if (p) return p;
  const b = Skia.PathBuilder.Make();
  b.moveTo(x0, bottom);
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = baseY - amp * (0.55 + 0.45 * Math.sin(t * Math.PI * 2 * waves + phase)) - amp * 0.25 * Math.sin(t * Math.PI * 5.3 * waves + phase * 2);
    b.lineTo(x, y);
  }
  b.lineTo(x1, bottom);
  b.close();
  p = b.detach();
  cache.set(key, p);
  return p;
}

/** Jagged mountain range for Frosty Peaks. Returns [mountain, snowcaps]. */
export function mountainPaths(x0: number, x1: number, baseY: number, height: number, peaks: number, seed = 1): [SkPath, SkPath] {
  const mountain: SkPathBuilder = Skia.PathBuilder.Make();
  const snow: SkPathBuilder = Skia.PathBuilder.Make();
  const step = (x1 - x0) / peaks;
  mountain.moveTo(x0, baseY);
  for (let i = 0; i < peaks; i++) {
    const h = height * (0.65 + 0.35 * Math.abs(Math.sin(seed + i * 2.3)));
    const px = x0 + step * (i + 0.5);
    const py = baseY - h;
    mountain.lineTo(px, py);
    mountain.lineTo(x0 + step * (i + 1), baseY - height * 0.2 * Math.abs(Math.cos(seed + i)));
    const cap = h * 0.28;
    snow.moveTo(px, py);
    snow.lineTo(px + step * 0.5 * (cap / h) * 1.05, py + cap);
    snow.lineTo(px + step * 0.12, py + cap * 0.75);
    snow.lineTo(px, py + cap * 1.05);
    snow.lineTo(px - step * 0.12, py + cap * 0.75);
    snow.lineTo(px - step * 0.5 * (cap / h) * 1.05, py + cap);
    snow.close();
  }
  mountain.lineTo(x1, baseY);
  mountain.close();
  return [mountain.detach(), snow.detach()];
}
