// Offline soundtrack for the October 1973 film: a rhythmic cinematic score
// (D minor, 92 BPM) sectioned per scene, plus timeline-synced SFX — all
// synthesized from scratch into a 44.1 kHz stereo WAV. No samples, no network.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTimeline } from '../src/october/script.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR = 44100;
const { durations } = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'timeline.json'), 'utf8'));
const tl = buildTimeline(durations);
const DUR = tl.duration + 2.0;
const N = Math.ceil(DUR * SR);

const music = [new Float32Array(N), new Float32Array(N)];
const sfx = [new Float32Array(N), new Float32Array(N)];

// ------------------------------------------------------------------ utils
let seed = 19731006;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; };
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const DB = g => Math.pow(10, g / 20);
const NOTE = { D2: 73.42, A2: 110.0, Bb2: 116.54, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, C5: 523.25, D5: 587.33, F5: 698.46, A5: 880.0, D2s: 73.42 };

function write(buf, i, l, r) {
  if (i < 0 || i >= N) return;
  buf[0][i] += l;
  buf[1][i] += r;
}

/** simple ADSR-ish gain for a note starting at local time t over dur */
function amp(t, dur, a = 0.005, rel = null) {
  const r = rel ?? Math.min(0.08, dur * 0.4);
  if (t < 0 || t > dur) return 0;
  if (t < a) return t / a;
  if (t > dur - r) return Math.max(0, (dur - t) / r);
  return 1;
}

let OFF = 0; // scheduling offset: SFX kits write relative times, we shift them here
function tone(buf, at, dur, freq, gain, opts = {}) {
  const { type = 'sine', pan = 0, attack = 0.006, release = null, detune = 0, lfo = 0, lfoRate = 5, harmonics = 0 } = opts;
  at += OFF;
  const i0 = Math.round(at * SR);
  const n = Math.round(dur * SR);
  const gl = gain * Math.SQRT1_2 * (1 - pan) * Math.SQRT1_2 * 2;
  const gr = gain * Math.SQRT1_2 * (1 + pan) * Math.SQRT1_2 * 2;
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = freq * (1 + detune) * (lfo ? 1 + lfo * Math.sin(2 * Math.PI * lfoRate * t) : 1);
    phase += (2 * Math.PI * f) / SR;
    let v;
    if (type === 'saw') v = ((phase / (2 * Math.PI)) % 1) * 2 - 1;
    else if (type === 'tri') v = Math.abs(((phase / (2 * Math.PI)) % 1) * 4 - 2) - 1;
    else v = Math.sin(phase);
    if (harmonics) v += harmonics * Math.sin(2 * phase) * 0.5 + harmonics * 0.5 * Math.sin(3 * phase);
    const a = amp(t, dur, attack, release);
    write(buf, i0 + k, v * a * gl, v * a * gr);
  }
}

function noiseBuf(n) {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = rnd();
  return b;
}
const WHITE = noiseBuf(SR * 4);

function noiseVoice(buf, at, dur, gain, opts = {}) {
  const { kind = 'lp', f0 = 1200, f1 = null, q = 0.7, pan = 0, attack = 0.003, curve = 2, hp = 0 } = opts;
  at += OFF;
  const i0 = Math.round(at * SR);
  const n = Math.round(dur * SR);
  const gl = gain * (1 - pan) * Math.SQRT1_2;
  const gr = gain * (1 + pan) * Math.SQRT1_2;
  let lpL = 0, lpR = 0, hpL = 0, hpR = 0, off = Math.floor(Math.abs(rnd()) * 3000);
  for (let k = 0; k < n; k++) {
    const t = k / SR, p = t / dur;
    const fc = f1 != null ? f0 * Math.pow(f1 / f0, p) : f0;
    const a = Math.min(1, t / attack) * Math.pow(1 - p, curve);
    const x1 = WHITE[(off + k) % WHITE.length];
    const x2 = WHITE[(off + k + 1777) % WHITE.length];
    const kf = 1 - Math.exp((-2 * Math.PI * fc) / SR);
    lpL += (x1 - lpL) * kf; lpR += (x2 - lpR) * kf;
    let y1 = lpL, y2 = lpR;
    if (kind === 'hp') { y1 = x1 - lpL; y2 = x2 - lpR; }
    if (kind === 'bp') { hpL += (x1 - lpL - hpL) * kf; hpR += (x2 - lpR - hpR) * kf; y1 = hpL * 1.6; y2 = hpR * 1.6; }
    if (hp) { // extra highpass stage
      const kh = 1 - Math.exp((-2 * Math.PI * hp) / SR);
      hpL += (y1 - hpL) * kh; hpR += (y2 - hpR) * kh;
      y1 -= hpL; y2 -= hpR;
    }
    write(buf, i0 + k, y1 * a * gl, y2 * a * gr);
  }
}

// --------------------------------------------------------------- SFX kit
const SFX = {
  titleHit(g) {
    tone(sfx, 0, 2.2, 41, 0.9 * g, { type: 'sine', release: 1.6, attack: 0.002 });
    tone(sfx, 0, 0.5, 82, 0.5 * g, { type: 'sine', release: 0.4 });
    noiseVoice(sfx, 0, 1.4, 0.5 * g, { kind: 'lp', f0: 5200, f1: 300, curve: 2.4 });
    noiseVoice(sfx, -0.9, 0.9, 0.16 * g, { kind: 'hp', f0: 2600, f1: 7000, curve: 0.6, attack: 0.4 });
  },
  whoosh(g, dark = false) {
    noiseVoice(sfx, 0, 0.85, 0.34 * g, { kind: 'bp', f0: dark ? 220 : 420, f1: dark ? 900 : 3400, curve: 1.1, attack: 0.12 });
  },
  sceneCut(g) {
    noiseVoice(sfx, 0, 0.6, 0.3 * g, { kind: 'bp', f0: 600, f1: 4200, curve: 1.4, attack: 0.05 });
    tone(sfx, 0, 0.9, 55, 0.4 * g, { type: 'sine', release: 0.7 });
  },
  barrage(g) {
    for (let i = 0; i < 7; i++) {
      const at = i * 0.34 + rnd() * 0.12;
      noiseVoice(sfx, at, 1.1, (0.34 + rnd() * 0.2) * g, { kind: 'lp', f0: 3400 + rnd() * 2200, f1: 240, curve: 2.6 });
      tone(sfx, at, 0.7, 44 + rnd() * 24, 0.34 * g, { type: 'sine', release: 0.5 });
      if (i % 2) noiseVoice(sfx, at + 0.05, 0.2, 0.3 * g, { kind: 'hp', f0: 2400, curve: 3 });
    }
    noiseVoice(sfx, 0.1, 3.4, 0.14 * g, { kind: 'lp', f0: 700, f1: 260, curve: 1.2, attack: 0.3 });
  },
  thud(g) {
    tone(sfx, 0, 1.0, 47, 0.7 * g, { type: 'sine', release: 0.8 });
    noiseVoice(sfx, 0, 0.4, 0.3 * g, { kind: 'lp', f0: 2600, f1: 300, curve: 2.6 });
  },
  stampClose(g) {
    noiseVoice(sfx, 0, 0.28, 0.5 * g, { kind: 'lp', f0: 5200, f1: 700, curve: 3.4 });
    tone(sfx, 0, 0.5, 92, 0.4 * g, { type: 'sine', release: 0.4 });
  },
  tick(g) {
    tone(sfx, 0, 0.09, 1240, 0.2 * g, { type: 'sine', release: 0.07 });
    tone(sfx, 0.02, 0.07, 1860, 0.12 * g, { type: 'sine', release: 0.05 });
  },
  pulse(g) {
    tone(sfx, 0, 0.7, 62, 0.35 * g, { type: 'sine', release: 0.55 });
    noiseVoice(sfx, 0, 0.3, 0.12 * g, { kind: 'lp', f0: 900, f1: 240, curve: 2 });
  },
  cardIn(g) {
    noiseVoice(sfx, 0, 0.4, 0.3 * g, { kind: 'bp', f0: 900, f1: 4800, curve: 1.6, attack: 0.04 });
    tone(sfx, 0.3, 0.5, 180, 0.16 * g, { type: 'tri', release: 0.4 });
  },
  clockTick(g) {
    tone(sfx, 0, 0.07, 2100, 0.22 * g, { type: 'sine', release: 0.05 });
    tone(sfx, 0.16, 0.07, 1650, 0.2 * g, { type: 'sine', release: 0.05 });
    tone(sfx, 0.32, 0.07, 2100, 0.22 * g, { type: 'sine', release: 0.05 });
  },
  waterBreach(g) {
    noiseVoice(sfx, 0, 0.9, 0.4 * g, { kind: 'lp', f0: 7000, f1: 500, curve: 2.2, attack: 0.02 });
    noiseVoice(sfx, 0.05, 0.7, 0.2 * g, { kind: 'hp', f0: 3200, f1: 6500, curve: 1.4 });
    tone(sfx, 0, 0.4, 140, 0.14 * g, { type: 'tri', release: 0.3 });
  },
  bridgeClank(g) {
    for (const f of [523, 812, 1297, 1733]) tone(sfx, 0, 0.5, f, 0.13 * g, { type: 'sine', release: 0.42 });
    noiseVoice(sfx, 0, 0.16, 0.34 * g, { kind: 'hp', f0: 2600, curve: 3 });
    tone(sfx, 0.02, 0.6, 66, 0.4 * g, { type: 'sine', release: 0.5 });
  },
  flagRise(g) {
    tone(sfx, 0, 0.8, 420, 0.16 * g, { type: 'sine', release: 0.6, lfo: 0.01, lfoRate: 6 });
    tone(sfx, 0.1, 0.7, 630, 0.12 * g, { type: 'sine', release: 0.55 });
    noiseVoice(sfx, 0, 0.5, 0.14 * g, { kind: 'hp', f0: 5200, f1: 8600, curve: 1.6 });
    tone(sfx, 0.35, 1.2, 880, 0.1 * g, { type: 'sine', release: 1.0 });
  },
  flare(g) {
    noiseVoice(sfx, 0, 0.9, 0.3 * g, { kind: 'bp', f0: 700, f1: 5200, curve: 1.3, attack: 0.08 });
  },
  repel(g) {
    noiseVoice(sfx, 0, 0.5, 0.3 * g, { kind: 'bp', f0: 2400, f1: 400, curve: 1.8 });
    tone(sfx, 0.35, 0.5, 70, 0.3 * g, { type: 'sine', release: 0.4 });
  },
  tankCollision(g) {
    tone(sfx, 0, 1.8, 40, 1.0 * g, { type: 'sine', release: 1.5, attack: 0.002 });
    noiseVoice(sfx, 0, 1.3, 0.55 * g, { kind: 'lp', f0: 6000, f1: 260, curve: 2.4 });
    for (const f of [311, 466, 740]) tone(sfx, 0.03, 0.7, f, 0.1 * g, { type: 'saw', release: 0.6 });
    noiseVoice(sfx, 0.06, 0.5, 0.3 * g, { kind: 'hp', f0: 2400, f1: 5600, curve: 2.2 });
  },
  nightWhoosh(g) { SFX.whoosh(g, true); },
  battleBurst(g) {
    for (let i = 0; i < 3; i++) {
      const at = i * 0.4 + rnd() * 0.15;
      noiseVoice(sfx, at, 0.7, 0.34 * g, { kind: 'lp', f0: 4200, f1: 320, curve: 2.6 });
      tone(sfx, at, 0.5, 50 + rnd() * 30, 0.3 * g, { type: 'sine', release: 0.4 });
    }
  },
  boom(g) {
    tone(sfx, 0, 2.4, 38, 1.0 * g, { type: 'sine', release: 2.0 });
    noiseVoice(sfx, 0, 1.8, 0.5 * g, { kind: 'lp', f0: 5200, f1: 220, curve: 2.2 });
    noiseVoice(sfx, 0.04, 0.7, 0.32 * g, { kind: 'hp', f0: 1800, f1: 5200, curve: 2 });
  },
  encircle(g) {
    tone(sfx, 0, 2.2, 52, 0.5 * g, { type: 'sine', release: 1.9 });
    noiseVoice(sfx, 0, 2.0, 0.2 * g, { kind: 'bp', f0: 300, f1: 1400, curve: 1.1, attack: 0.5 });
    tone(sfx, 1.4, 1.0, 98, 0.3 * g, { type: 'tri', release: 0.9 });
  },
  gong(g) {
    for (const [f, a] of [[174, 1], [261, .6], [392, .42], [523, .3], [690, .2]]) {
      tone(sfx, 0, 3.4, f, 0.3 * a * g, { type: 'sine', release: 3.2, attack: 0.004, lfo: 0.004, lfoRate: 4.7 });
    }
    noiseVoice(sfx, 0, 0.3, 0.3 * g, { kind: 'hp', f0: 3200, curve: 3 });
  },
  coinRise(g) {
    [660, 880, 1320, 1760].forEach((f, i) => tone(sfx, i * 0.13, 0.3, f, 0.14 * g, { type: 'sine', release: 0.26 }));
  },
  shipHorn(g) {
    for (const f of [155.6, 233.0, 311.1]) tone(sfx, 0, 1.7, f, 0.22 * g, { type: 'sine', attack: 0.14, release: 0.5, lfo: 0.006, lfoRate: 5.5 });
    tone(sfx, 1.8, 1.5, 155.6, 0.16 * g, { type: 'sine', attack: 0.12, release: 0.6 });
  },
  rise(g) {
    noiseVoice(sfx, 0, 2.6, 0.24 * g, { kind: 'hp', f0: 400, f1: 7000, curve: 0.4, attack: 0.6 });
    tone(sfx, 0, 2.6, 220, 0.1 * g, { type: 'saw', attack: 1.4, release: 0.6, lfo: 0.02, lfoRate: 6 });
  },
  finalHit(g) {
    tone(sfx, 0, 3.6, 36.7, 1.1 * g, { type: 'sine', release: 3.2 });
    tone(sfx, 0, 2.6, 73.4, 0.5 * g, { type: 'sine', release: 2.3 });
    noiseVoice(sfx, 0, 2.4, 0.5 * g, { kind: 'lp', f0: 7000, f1: 300, curve: 2 });
    for (const f of [293.7, 370, 440, 587.3]) tone(sfx, 0.02, 3.0, f, 0.11 * g, { type: 'sine', release: 2.8 });
    noiseVoice(sfx, -1.6, 1.6, 0.2 * g, { kind: 'hp', f0: 2600, f1: 8800, curve: 0.3, attack: 1.2 });
  }
};

// ------------------------------------------------------------------ score
const BPM = 92;
const BEAT = 60 / BPM;
const sceneById = id => tl.scenes.find(s => s.id === id);

function section(id) { const s = sceneById(id); return [s.start, s.end]; }

/** pad stack (soft saw/sine cluster) */
function pad(buf, at, dur, freqs, gain, opts = {}) {
  for (const f of freqs) {
    tone(buf, at, dur, f, gain / freqs.length, { type: opts.type || 'sine', attack: opts.attack ?? dur * 0.2, release: opts.release ?? dur * 0.3, detune: 0.004, lfo: opts.lfo ?? 0.003, lfoRate: 4.3, harmonics: opts.harmonics ?? 0 });
    tone(buf, at, dur, f * 1.006, gain / freqs.length * 0.7, { type: 'sine', attack: opts.attack ?? dur * 0.2, release: opts.release ?? dur * 0.3 });
  }
}

function kick(buf, at, gain = 1, tune = 1) {
  const dur = 0.55;
  const i0 = Math.round(at * SR), n = Math.round(dur * SR);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = (44 + 96 * Math.exp(-t * 17)) * tune;
    ph += (2 * Math.PI * f) / SR;
    const a = Math.exp(-t * 7.2) * Math.min(1, t / 0.002);
    const v = Math.sin(ph) * a * 0.9;
    write(buf, i0 + k, v, v);
  }
  noiseVoice(buf, at, 0.05, 0.16 * gain, { kind: 'lp', f0: 3600, curve: 4 });
}

function tom(buf, at, gain = 1, f0 = 150) {
  const dur = 0.5;
  const i0 = Math.round(at * SR), n = Math.round(dur * SR);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = f0 * (0.65 + 0.35 * Math.exp(-t * 12));
    ph += (2 * Math.PI * f) / SR;
    const a = Math.exp(-t * 9) * Math.min(1, t / 0.003);
    const v = (Math.sin(ph) + 0.4 * Math.sin(2 * ph)) * a * 0.5 * gain;
    write(buf, i0 + k, v, v);
  }
}

function tek(buf, at, gain = 1) { // darbuka high slap
  noiseVoice(buf, at, 0.14, 0.3 * gain, { kind: 'bp', f0: 2600, f1: 1400, curve: 3 });
  tone(buf, at, 0.12, 340, 0.14 * gain, { type: 'sine', release: 0.1 });
}
function dum(buf, at, gain = 1) {
  tone(buf, at, 0.3, 88, 0.4 * gain, { type: 'sine', release: 0.26 });
  noiseVoice(buf, at, 0.1, 0.2 * gain, { kind: 'lp', f0: 1800, curve: 3.4 });
}
function shaker(buf, at, gain = 1) {
  noiseVoice(buf, at, 0.09, 0.11 * gain, { kind: 'hp', f0: 5200, curve: 2.6 });
}

function brass(buf, at, freqs, gain, dur = 0.9) {
  for (const f of freqs) {
    tone(buf, at, dur, f, gain / freqs.length, { type: 'saw', attack: 0.03, release: dur * 0.55, detune: 0.003 });
    tone(buf, at, dur, f / 2, gain / freqs.length * 0.6, { type: 'tri', attack: 0.03, release: dur * 0.55 });
  }
  noiseVoice(buf, at, 0.2, gain * 0.1, { kind: 'bp', f0: 1800, f1: 5200, curve: 2 });
}

function crash(buf, at, gain = 1) {
  noiseVoice(buf, at, 2.2, 0.3 * gain, { kind: 'hp', f0: 3400, f1: 6800, curve: 1.4, attack: 0.01 });
}

/** eighth-note ostinato over a chord pattern (D minor colouring) */
function ostinato(buf, from, to, gain, step = BEAT / 2, pattern = null) {
  const pat = pattern || [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.A3, NOTE.F4, NOTE.A3, NOTE.D4, NOTE.C4];
  let idx = 0;
  for (let t = from; t < to; t += step, idx++) {
    const f = pat[idx % pat.length];
    tone(buf, t, step * 0.92, f, gain, { type: 'saw', attack: 0.004, release: step * 0.5, detune: (idx % 3 - 1) * 0.002 });
    if (idx % 2 === 1) shaker(buf, t, gain * 5);
  }
}

function heartbeat(buf, from, to, gain) {
  for (let t = from; t < to; t += 1.304) {
    kick(buf, t, gain * 0.8, 0.92);
    kick(buf, t + 0.24, gain * 0.5, 0.86);
  }
}

// ------------------------------------------------------------ section plan
const hook = section('hook'), context = section('context'), prep = section('prep'),
  crossing = section('crossing'), stalemate = section('stalemate'), counter = section('counter'),
  ceasefire = section('ceasefire'), aftermath = section('aftermath'), meaning = section('meaning');

// low drone bed (whole film)
pad(music, 0, DUR, [NOTE.D2, NOTE.A2], 0.16, { attack: 2.5, release: 2.5 });
pad(music, 0, DUR, [NOTE.D3], 0.05, { attack: 4, release: 3, harmonics: 0.3 });

// hook: heartbeat + tension
heartbeat(music, hook[0] + 1.2, hook[1], 0.5);
noiseVoice(music, hook[0], hook[1] - hook[0], 0.02, { kind: 'lp', f0: 420, f1: 300, curve: 0.4, attack: 2 });

// context: soft ostinato + pulse
ostinato(music, context[0] + 1.4, context[1], 0.075);
for (let t = context[0] + 1.4; t < context[1]; t += BEAT * 2) dum(music, t, 0.4);

// prep: stronger ostinato, half-time kick, riser into crossing
ostinato(music, prep[0] + 0.5, prep[1] - 2.6, 0.1);
for (let t = prep[0] + 0.5; t < prep[1] - 2.6; t += BEAT * 2) { kick(music, t, 0.55); dum(music, t + BEAT, 0.5); }
(function riserIntoCrossing() {
  const at = crossing[0] - 2.6;
  noiseVoice(sfx, at, 2.6, 0.3, { kind: 'hp', f0: 300, f1: 7600, curve: 0.35, attack: 0.5 });
  tone(sfx, at, 2.6, 110, 0.12, { type: 'saw', attack: 1.6, release: 0.4, lfo: 0.03, lfoRate: 7 });
})();

// crossing: full drive
(function crossingScore() {
  const [a, b] = crossing;
  ostinato(music, a, b, 0.14);
  for (let t = a, i = 0; t < b; t += BEAT, i++) {
    kick(music, t, 0.95);
    if (i % 4 === 2) tom(music, t + BEAT * 0.5, 0.7, 132);
    dum(music, t, 0.75);
    tek(music, t + BEAT * 0.5, 0.7);
    if (i % 8 === 7) tom(music, t + BEAT * 0.75, 0.6, 108);
  }
  brass(music, a + 0.05, [NOTE.D3, NOTE.A3, NOTE.D4], 0.5, 1.4);
  crash(music, a + 0.05, 0.8);
  // accent at the flags moment (s11)
  const s11 = tl.segments.find(s => s.id === 's11');
  brass(music, s11.start + 0.2, [NOTE.D3, NOTE.F3, NOTE.A3, NOTE.D4], 0.42, 1.2);
})();

// stalemate: keep the drive, add toms
(function stalemateScore() {
  const [a, b] = stalemate;
  ostinato(music, a, b, 0.11, BEAT / 2, [NOTE.D3, NOTE.A3, NOTE.Bb3, NOTE.A3, NOTE.G3, NOTE.A3, NOTE.D4, NOTE.A3]);
  for (let t = a, i = 0; t < b; t += BEAT, i++) {
    kick(music, t, 0.85);
    dum(music, t, 0.65);
    if (i % 2 === 1) tek(music, t + BEAT * 0.5, 0.55);
    if (i % 8 === 4) tom(music, t, 0.7, 120);
  }
  const s14 = tl.segments.find(s => s.id === 's14');
  brass(music, s14.start + 0.5, [NOTE.Bb2, NOTE.F3, NOTE.Bb3], 0.4, 1.1);
})();

// counter: darker half-time
(function counterScore() {
  const [a, b] = counter;
  pad(music, a, b - a, [NOTE.D2, NOTE.Bb2, NOTE.F3], 0.14, { attack: 1.2, release: 1.2, harmonics: 0.25 });
  ostinato(music, a + 1, b, 0.06, BEAT, [NOTE.D3, NOTE.D3, NOTE.C4, NOTE.Bb3]);
  for (let t = a, i = 0; t < b; t += BEAT * 2, i++) {
    kick(music, t, 0.8);
    tom(music, t + BEAT, 0.5, 96);
  }
})();

// ceasefire: drop to sustain + gong
(function ceasefireScore() {
  const [a, b] = ceasefire;
  pad(music, a, b - a + 1.5, [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.F4], 0.17, { attack: 1.4, release: 2.2, harmonics: 0.2 });
  pad(music, a, b - a, [NOTE.D2], 0.12, { attack: 1.0, release: 1.6 });
})();

// aftermath: warm rebuild (Bb – F – Dm colour, light darbuka)
(function aftermathScore() {
  const [a, b] = aftermath;
  const chords = [
    [NOTE.Bb2, NOTE.F3, NOTE.Bb3, NOTE.D4],
    [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4],
    [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.F4],
    [NOTE.Bb2, NOTE.F3, NOTE.D4, NOTE.F4]
  ];
  const bar = BEAT * 4;
  let ci = 0;
  for (let t = a; t < b; t += bar, ci++) {
    pad(music, t, Math.min(bar * 1.05, b - t + 0.6), chords[ci % 4], 0.15, { attack: bar * 0.18, release: bar * 0.4 });
  }
  ostinato(music, a + bar, b, 0.075, BEAT / 2, [NOTE.D4, NOTE.A3, NOTE.F4, NOTE.A3, NOTE.D4, NOTE.A3, NOTE.C4, NOTE.A3]);
  for (let t = a + bar, i = 0; t < b; t += BEAT, i++) {
    kick(music, t, 0.55);
    dum(music, t, 0.5);
    if (i % 2 === 1) tek(music, t + BEAT * 0.5, 0.4);
  }
})();

// meaning: choir-ish resolve + fade
(function meaningScore() {
  const [a, b] = meaning;
  pad(music, a, b - a, [NOTE.D3, NOTE.A3, NOTE.D4], 0.16, { attack: 1.6, release: 2.6, harmonics: 0.35, lfo: 0.005 });
  pad(music, a + 2.5, b - a - 2.5, [NOTE.F4, NOTE.A4, NOTE.D5], 0.1, { attack: 2.2, release: 2.4, harmonics: 0.4, lfo: 0.006 });
  for (let t = a; t < Math.min(b - 3, a + 9); t += BEAT * 2) { kick(music, t, 0.5); dum(music, t + BEAT, 0.45); }
  // fade the music out over the last 3 s
  const fadeFrom = Math.round((b - 3) * SR);
  for (let i = Math.max(0, fadeFrom); i < N; i++) {
    const g = Math.max(0, 1 - (i - fadeFrom) / (3 * SR));
    music[0][i] *= g; music[1][i] *= g;
  }
})();

// ------------------------------------------------------------- SFX events
// Scene-cut whooshes (one per scene boundary after the hook)
for (const sc of tl.scenes.slice(1)) {
  OFF = Math.max(0, sc.start - 0.18);
  if (sc.id === 'ceasefire') { SFX.whoosh(0.7, true); }
  else if (sc.id === 'crossing') { SFX.sceneCut(1.0); }
  else SFX.whoosh(0.5, sc.id === 'counter');
  OFF = 0;
}
for (const ev of tl.events) {
  const fn = SFX[ev.type];
  if (!fn) { console.warn('unhandled event', ev.type); continue; }
  OFF = Math.max(0, ev.t + (ev.type === 'whoosh' ? -0.12 : 0));
  fn(ev.gain ?? 1);
  OFF = 0;
}

// ------------------------------------------------------- duck under voice
const duck = new Float32Array(N).fill(1);
for (const seg of tl.segments) {
  const a = Math.round(seg.start * SR), b = Math.round((seg.end + 0.3) * SR);
  const rin = Math.round(0.14 * SR), rout = Math.round(0.35 * SR);
  const iFrom = Math.max(0, a - rin), iTo = Math.min(N, b + rout);
  for (let i = iFrom; i < iTo; i++) {
    let g = 0.4;
    if (i < a) g = 1 - 0.6 * ((i - (a - rin)) / rin);
    else if (i > b) g = 0.4 + 0.6 * Math.min(1, (i - b) / rout);
    if (g < duck[i]) duck[i] = g;
  }
}

// ------------------------------------------------------------- mix + WAV
const out = new Int16Array(N * 2);
let peak = 0;
const mixed = new Float32Array(N * 2);
for (let i = 0; i < N; i++) {
  const d = duck[i];
  const l = music[0][i] * d + sfx[0][i] * (0.55 + 0.45 * d);
  const r = music[1][i] * d + sfx[1][i] * (0.55 + 0.45 * d);
  mixed[i * 2] = l; mixed[i * 2 + 1] = r;
  const a = Math.abs(l) > Math.abs(r) ? Math.abs(l) : Math.abs(r);
  if (a > peak) peak = a;
}
const norm = peak > 0 ? 0.92 / peak : 1;
let sumSq = 0;
for (let i = 0; i < N * 2; i++) {
  let v = mixed[i] * norm;
  v = Math.tanh(v * 1.15) / Math.tanh(1.15); // gentle soft-clip
  out[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
  sumSq += v * v;
}
const rms = Math.sqrt(sumSq / (N * 2));

const dir = path.join(root, 'out');
fs.mkdirSync(dir, { recursive: true });
const wavPath = path.join(dir, 'soundtrack.wav');
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + out.length * 2, 4); header.write('WAVE', 8);
header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22); header.writeUInt32LE(SR, 24); header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32); header.writeUInt16LE(16, 34);
header.write('data', 36); header.writeUInt32LE(out.length * 2, 40);
fs.writeFileSync(wavPath, Buffer.concat([header, Buffer.from(out.buffer, out.byteOffset, out.length * 2)]));

console.log(`SOUNDTRACK OK: ${wavPath}`);
console.log(`  duration ${DUR.toFixed(1)}s  peak ${(20 * Math.log10(peak * norm)).toFixed(1)} dBFS  rms ${(20 * Math.log10(rms)).toFixed(1)} dBFS`);
console.log(`  scenes ${tl.scenes.length}  segments ${tl.segments.length}  events ${tl.events.length}`);
