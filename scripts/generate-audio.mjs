#!/usr/bin/env node
/**
 * Generates the placeholder sound effects and music loop as small mono WAV files.
 *
 *   node scripts/generate-audio.mjs
 *
 * Everything is synthesised from scratch, so it is free to use. To swap in real audio,
 * drop a file with the same name into assets/sounds or assets/music (or change the
 * mapping in src/audio/sounds.ts) and delete the generated one.
 */
import { Buffer } from 'node:buffer';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SR = 22050;
const TAU = Math.PI * 2;

// Deterministic noise so regenerating gives identical files.
let seed = 1234567;
const rand = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const noise = () => rand() * 2 - 1;

const buf = (sec) => new Float32Array(Math.round(sec * SR));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const clamp = (v) => Math.max(-1, Math.min(1, v));

function lowpass(data, cutoff) {
  const rc = 1 / (TAU * cutoff);
  const dt = 1 / SR;
  const alpha = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    y += alpha * (data[i] - y);
    data[i] = y;
  }
  return data;
}

function highpass(data, cutoff) {
  const rc = 1 / (TAU * cutoff);
  const dt = 1 / SR;
  const alpha = rc / (rc + dt);
  let prevX = 0;
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    y = alpha * (y + x - prevX);
    prevX = x;
    data[i] = y;
  }
  return data;
}

function normalize(data, peak = 0.85) {
  let max = 0;
  for (const v of data) max = Math.max(max, Math.abs(v));
  if (max > 0) for (let i = 0; i < data.length; i++) data[i] = (data[i] / max) * peak;
  // Short fade at both ends to avoid clicks.
  const fade = Math.min(200, data.length >> 2);
  for (let i = 0; i < fade; i++) {
    data[i] *= i / fade;
    data[data.length - 1 - i] *= i / fade;
  }
  return data;
}

function writeWav(rel, data) {
  const path = join(ROOT, rel);
  mkdirSync(dirname(path), { recursive: true });
  const bytes = Buffer.alloc(44 + data.length * 2);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(36 + data.length * 2, 4);
  bytes.write('WAVE', 8);
  bytes.write('fmt ', 12);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(SR, 24);
  bytes.writeUInt32LE(SR * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) bytes.writeInt16LE(Math.round(clamp(data[i]) * 32767), 44 + i * 2);
  writeFileSync(path, bytes);
  console.log(`wrote ${rel} (${(bytes.length / 1024).toFixed(1)} KB)`);
}

/** Sine with a frequency curve f(t), integrated so sweeps are smooth. */
function sweep(sec, f, amp = (t) => 1, shape = Math.sin) {
  const out = buf(sec);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    ph += (TAU * f(t)) / SR;
    out[i] = shape(ph) * amp(t);
  }
  return out;
}

const tri = (ph) => (2 / Math.PI) * Math.asin(Math.sin(ph));
const square = (ph) => (Math.sin(ph) >= 0 ? 0.6 : -0.6);
const saw = (ph) => ((ph / TAU) % 1) * 2 - 1;

function mix(...tracks) {
  const len = Math.max(...tracks.map((t) => t.length));
  const out = new Float32Array(len);
  for (const t of tracks) for (let i = 0; i < t.length; i++) out[i] += t[i];
  return out;
}

function noiseBurst(sec, a, d, cutoffLo, cutoffHi) {
  const out = buf(sec);
  for (let i = 0; i < out.length; i++) out[i] = noise() * env(i / SR, a, d);
  if (cutoffHi) lowpass(out, cutoffHi);
  if (cutoffLo) highpass(out, cutoffLo);
  return out;
}

// ---------------------------------------------------------------- effects
const sfx = {
  tap: () =>
    sweep(
      0.09,
      (t) => 620 + t * 4000,
      (t) => env(t, 0.003, 0.03),
    ),

  creak: () => {
    const s = sweep(
      0.75,
      (t) => 95 + 40 * Math.sin(t * 9) + t * 30,
      (t) => env(t, 0.05, 0.35) * (0.6 + 0.4 * Math.sin(t * 60)),
      saw,
    );
    return lowpass(s, 1400);
  },

  stretch: () =>
    sweep(
      0.45,
      (t) => 180 + t * 700 + 18 * Math.sin(t * 70),
      (t) => Math.min(1, t * 12) * (1 - t / 0.5),
      tri,
    ),

  whoosh: () => {
    const out = buf(0.5);
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      out[i] = noise() * Math.sin((Math.PI * t) / 0.5) ** 2;
    }
    return highpass(lowpass(out, 2200), 300);
  },

  woodCrack: () =>
    mix(
      noiseBurst(0.3, 0.001, 0.05, 400, 5000),
      sweep(
        0.3,
        (t) => 160 - t * 200,
        (t) => env(t, 0.002, 0.06) * 0.8,
        tri,
      ),
    ),

  iceShatter: () => {
    const pings = [2400, 3100, 3700, 2900, 4300].map((f, k) => {
      const delay = Math.round(k * 0.035 * SR);
      const p = sweep(
        0.55,
        () => f,
        (t) => env(t, 0.001, 0.09) * 0.5,
      );
      const out = buf(0.6);
      out.set(p.subarray(0, out.length - delay), delay);
      return out;
    });
    return mix(noiseBurst(0.6, 0.001, 0.12, 2500), ...pings);
  },

  stoneThud: () =>
    mix(
      sweep(
        0.45,
        (t) => 85 - t * 40,
        (t) => env(t, 0.002, 0.12),
      ),
      noiseBurst(0.45, 0.002, 0.06, 0, 900).map((v) => v * 0.6),
    ),

  splat: () =>
    mix(
      noiseBurst(0.3, 0.004, 0.07, 200, 1800),
      sweep(
        0.3,
        (t) => 300 - t * 600,
        (t) => env(t, 0.003, 0.05) * 0.5,
      ),
    ),

  goblinDefeat: () =>
    mix(
      sweep(
        0.5,
        (t) => 520 * Math.pow(0.25, t / 0.5) + 30 * Math.sin(t * 50),
        (t) => env(t, 0.01, 0.25),
        square,
      ),
      noiseBurst(0.5, 0.001, 0.05, 1000).map((v) => v * 0.4),
    ),

  goblinLaugh: () => {
    const out = buf(1.1);
    const hits = [0, 0.2, 0.4, 0.62];
    hits.forEach((h, k) => {
      const f0 = 330 - k * 25;
      const s = sweep(
        0.17,
        (t) => f0 + 60 * Math.sin(t * 40),
        (t) => env(t, 0.01, 0.06),
        square,
      );
      lowpass(s, 1800);
      out.set(s.subarray(0, Math.min(s.length, out.length - Math.round(h * SR))), Math.round(h * SR));
    });
    return out;
  },

  starChime: () =>
    mix(
      sweep(
        0.9,
        () => 1318.5,
        (t) => env(t, 0.002, 0.3),
      ),
      sweep(
        0.9,
        () => 1975.5,
        (t) => env(t, 0.002, 0.2) * 0.5,
      ),
      sweep(
        0.9,
        () => 2637,
        (t) => env(t, 0.002, 0.12) * 0.3,
      ),
    ),

  pop: () =>
    sweep(
      0.15,
      (t) => 900 - t * 3000,
      (t) => env(t, 0.002, 0.04),
    ),

  boom: () =>
    mix(
      noiseBurst(0.9, 0.003, 0.22, 0, 1400),
      sweep(
        0.9,
        (t) => 70 - t * 30,
        (t) => env(t, 0.004, 0.3),
      ),
      noiseBurst(0.2, 0.001, 0.03, 1500).map((v) => v * 0.5),
    ),

  boost: () =>
    mix(
      sfx.whoosh(),
      sweep(
        0.5,
        (t) => 200 + t * 900,
        (t) => env(t, 0.02, 0.2) * 0.4,
        saw,
      ),
    ),

  winJingle: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const out = buf(1.4);
    notes.forEach((f, k) => {
      const start = Math.round(k * 0.14 * SR);
      const len = k === notes.length - 1 ? 1.0 : 0.3;
      const s = mix(
        sweep(
          len,
          () => f,
          (t) => env(t, 0.005, len / 3),
          tri,
        ),
        sweep(
          len,
          () => f * 2,
          (t) => env(t, 0.005, len / 5) * 0.3,
        ),
      );
      for (let i = 0; i < s.length && start + i < out.length; i++) out[start + i] += s[i];
    });
    return out;
  },

  failJingle: () => {
    const notes = [392, 369.99, 349.23, 293.66];
    const out = buf(1.6);
    notes.forEach((f, k) => {
      const start = Math.round(k * 0.28 * SR);
      const len = k === notes.length - 1 ? 0.8 : 0.3;
      const s = sweep(
        len,
        (t) => f * (1 + 0.01 * Math.sin(t * 30)),
        (t) => env(t, 0.01, len / 2),
        tri,
      );
      for (let i = 0; i < s.length && start + i < out.length; i++) out[start + i] += s[i];
    });
    return out;
  },
};

// ---------------------------------------------------------------- music
function music() {
  const bpm = 128;
  const beat = 60 / bpm;
  const bars = 8;
  const total = Math.round(bars * 4 * beat * SR);
  const out = new Float32Array(total);
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const add = (startSec, durSec, f, vol, shape, decay) => {
    const start = Math.round(startSec * SR);
    const len = Math.round(durSec * SR);
    let ph = 0;
    for (let i = 0; i < len && start + i < total; i++) {
      const t = i / SR;
      ph += (TAU * f) / SR;
      const a = Math.min(1, t / 0.008) * Math.exp(-t / decay) * Math.min(1, (len - i) / 300);
      out[start + i] += shape(ph) * a * vol;
    }
  };

  // C – G – Am – F, twice. Bouncy bass on every beat, offbeat chord stabs, a simple tune.
  const prog = [
    [48, [60, 64, 67]],
    [43, [59, 62, 67]],
    [45, [60, 64, 69]],
    [41, [60, 65, 69]],
  ];
  const melody = [
    [72, 0.5],
    [74, 0.5],
    [76, 1],
    [79, 1],
    [76, 1],
    [74, 0.5],
    [76, 0.5],
    [74, 1],
    [71, 1],
    [67, 1],
    [69, 0.5],
    [71, 0.5],
    [72, 1],
    [76, 1],
    [72, 1],
    [72, 0.5],
    [74, 0.5],
    [77, 1],
    [76, 0.5],
    [74, 0.5],
    [72, 1],
    [72, 0.5],
    [74, 0.5],
    [76, 1],
    [79, 1],
    [81, 1],
    [79, 0.5],
    [76, 0.5],
    [74, 1],
    [71, 1],
    [74, 1],
    [72, 0.5],
    [71, 0.5],
    [69, 1],
    [72, 1],
    [76, 1],
    [77, 1],
    [76, 0.5],
    [74, 0.5],
    [72, 2],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const [bass, chord] = prog[bar % 4];
    const t0 = bar * 4 * beat;
    for (let b = 0; b < 4; b++) {
      add(t0 + b * beat, beat * 0.9, midi(b % 2 ? bass + 12 : bass), 0.32, tri, 0.25);
      for (const n of chord) add(t0 + (b + 0.5) * beat, beat * 0.4, midi(n), 0.07, square, 0.08);
      // hi-hat
      const hs = Math.round((t0 + (b + 0.5) * beat) * SR);
      for (let i = 0; i < 0.05 * SR && hs + i < total; i++) out[hs + i] += noise() * Math.exp(-i / (0.012 * SR)) * 0.05;
      // soft kick
      add(t0 + b * beat, 0.15, 60, 0.25, Math.sin, 0.05);
    }
  }
  let t = 0;
  for (const [n, d] of melody) {
    add(t * beat, d * beat * 0.95, midi(n), 0.13, tri, 0.35);
    add(t * beat, d * beat * 0.95, midi(n + 12), 0.03, Math.sin, 0.2);
    t += d;
  }
  // gentle limiter
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  for (let i = 0; i < total; i++) out[i] = Math.tanh((out[i] / max) * 1.2) * 0.7;
  return out;
}

for (const [name, make] of Object.entries(sfx)) writeWav(`assets/sounds/${name}.wav`, normalize(make()));
writeWav('assets/music/orchard-theme.wav', music());
