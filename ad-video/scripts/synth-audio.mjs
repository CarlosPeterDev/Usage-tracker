// Original sound design for the Data Usage Tracker advertisement, synthesised in code (deterministic, no samples, no third-party audio).
// Every file written here is created by this script, so the audio has no external licence: it is released under the
// same terms as the rest of this repository. Run through prepare-assets.mjs.
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
const TAU = Math.PI * 2;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
}

const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) * d));

/** One-pole low-pass applied in place with a (possibly time-varying) cutoff function. */
function lowpass(x, fc) {
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    const c = typeof fc === 'function' ? fc(i / SR) : fc;
    const a = 1 - Math.exp((-TAU * c) / SR);
    y += a * (x[i] - y);
    x[i] = y;
  }
  return x;
}

/** Band-pass noise with a swept centre (state-variable filter). */
function sweptNoise(sec, f0, f1, q, seed, shape) {
  const r = rng(seed);
  const out = buf(sec);
  let low = 0, band = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, k = t / sec;
    const f = f0 * Math.pow(f1 / f0, k);
    const g = 2 * Math.sin((Math.PI * Math.min(f, 12000)) / SR);
    const n = r();
    low += g * band;
    const high = n - low - band / q;
    band += g * high;
    out[i] = band * shape(k);
  }
  return out;
}

/** Schroeder reverb (mono): four feedback combs into two all-pass stages, darkened, mixed with the dry signal. */
function reverb(x, tail = 2.0, mix = 0.35) {
  const len = x.length + Math.ceil(tail * SR);
  const wet = new Float32Array(len);
  for (const d of [0.0297, 0.0371, 0.0411, 0.0437]) {
    const n = Math.floor(d * SR), line = new Float32Array(n), fb = Math.pow(0.001, d / tail);
    let p = 0;
    for (let i = 0; i < len; i++) {
      const y = (i < x.length ? x[i] : 0) + line[p] * fb;
      line[p] = y;
      wet[i] += y * 0.25;
      p = (p + 1) % n;
    }
  }
  for (const d of [0.005, 0.0017]) {
    const n = Math.floor(d * SR), line = new Float32Array(n);
    let p = 0;
    for (let i = 0; i < len; i++) {
      const delayed = line[p], y = wet[i] + delayed * 0.7;
      line[p] = y;
      wet[i] = delayed - y * 0.7;
      p = (p + 1) % n;
    }
  }
  lowpass(wet, 5200);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) out[i] = (i < x.length ? x[i] : 0) + wet[i] * mix * 1.6;
  return out;
}

const norm = (x, peak) => {
  let m = 1e-9;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const g = peak / m;
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
};

function wav(chL, chR) {
  const n = chL.length, stereo = !!chR;
  const ch = stereo ? 2 : 1;
  const b = Buffer.alloc(44 + n * 2 * ch);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * ch, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * ch, 40);
  const q = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32000);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(q(chL[i]), 44 + i * 2 * ch);
    if (stereo) b.writeInt16LE(q(chR[i]), 46 + i * 4);
  }
  return b;
}

// ---------------------------------------------------------------- effects
function knock({ dur = 0.2, base = 330, gain = 0.9, seed = 1 }) {
  const out = buf(dur), r = rng(seed);
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    lp += 0.35 * (r() - lp);
    const click = lp * Math.exp(-t * 400);
    let body = 0;
    for (const [m, a, d] of [[1, 1, 38], [2.32, 0.55, 55], [3.9, 0.3, 80]]) body += a * Math.sin(TAU * base * m * t) * Math.exp(-t * d);
    out[i] = Math.tanh(gain * (0.9 * body + 1.3 * click));
  }
  return out;
}

function whoosh(sec, f0, f1, seed, peakAt = 0.55) {
  const shape = (k) => Math.pow(Math.sin(Math.PI * Math.pow(k, Math.log(0.5) / Math.log(peakAt))), 2);
  return norm(sweptNoise(sec, f0, f1, 1.4, seed, shape), 0.7);
}

function riser(sec) {
  const n = sweptNoise(sec, 220, 7000, 2.2, 11, (k) => Math.pow(k, 2.2));
  const out = buf(sec);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, k = t / sec;
    const f = 180 * Math.pow(6, k);
    out[i] = n[i] * 0.8 + 0.25 * Math.sin(TAU * f * t) * Math.pow(k, 2) * (0.7 + 0.3 * Math.sin(TAU * 14 * t));
  }
  return norm(out, 0.75);
}

function subBoom(sec, f0, f1, decay) {
  const out = buf(sec);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t * 14);
    ph += (TAU * f) / SR;
    out[i] = Math.sin(ph) * Math.exp(-t * decay);
  }
  return out;
}

function hit({ sec, sub0, sub1, subDecay, noiseDecay, noiseLp, metal, metalAmp, tail, mix, seed }) {
  const x = subBoom(sec, sub0, sub1, subDecay);
  const r = rng(seed);
  const n = buf(sec);
  for (let i = 0; i < n.length; i++) n[i] = r() * Math.exp((-i / SR) * noiseDecay);
  lowpass(n, noiseLp);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    let m = 0;
    for (const [mult, a] of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.93, 0.2]]) m += a * Math.sin(TAU * metal * mult * t) * Math.exp(-t * (3 + mult * 0.9));
    x[i] = x[i] * 0.95 + n[i] * 0.55 + m * metalAmp;
  }
  return norm(reverb(x, tail, mix), 0.95);
}

function bell(freq, sec, amp, idx = 2.2, ratio = 3.5, decay = 2.2) {
  const out = buf(sec);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const mod = idx * Math.exp(-t * 3.5) * Math.sin(TAU * freq * ratio * t);
    out[i] = amp * Math.sin(TAU * freq * t + mod) * env(t, 0.003, decay);
  }
  return out;
}

function mixInto(dst, src, at, gain = 1) {
  const o = Math.floor(at * SR);
  for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * gain;
}

function brand() {
  const x = buf(3.2);
  mixInto(x, bell(880, 3, 0.5, 1.6, 3.5, 1.6), 0);
  mixInto(x, bell(1318.5, 3, 0.35, 1.4, 3.5, 1.8), 0.09);
  mixInto(x, bell(1760, 3, 0.28, 1.2, 3.5, 2.0), 0.18);
  mixInto(x, bell(2637, 2.4, 0.12, 1.0, 3.5, 2.6), 0.26);
  mixInto(x, subBoom(2.2, 110, 55, 2.2), 0, 0.35);
  return norm(reverb(x, 2.4, 0.4), 0.8);
}


// ---------------------------------------------------------------- tracker-specific effects
function blip(freq = 1400) {
  const out = buf(0.09);
  for (let i = 0; i < out.length; i++) { const t = i / SR; out[i] = 0.6 * Math.sin(TAU * freq * t) * Math.exp(-t * 55); }
  return out;
}
function drain(sec) { // falling sweep: the plan emptying
  const out = buf(sec);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, k = t / sec;
    const f = 900 * Math.pow(0.12, k);
    ph += (TAU * f) / SR;
    out[i] = (Math.sin(ph) * 0.5 + Math.sin(ph * 2.01) * 0.15) * Math.sin(Math.PI * Math.min(1, k * 1.2)) * 0.8;
  }
  return reverb(lowpass(out, 3500), 1.2, 0.25);
}
function chime() {
  const x = buf(2.2);
  mixInto(x, bell(1318.5, 2, 0.4, 1.2, 3.5, 2.4), 0);
  mixInto(x, bell(1975.5, 2, 0.28, 1.0, 3.5, 2.8), 0.07);
  return norm(reverb(x, 1.6, 0.35), 0.7);
}

// ---------------------------------------------------------------- music (30 s, 120 BPM: one beat = 15 frames)
function music(sec) {
  const L = buf(sec), R = buf(sec);
  const add = (src, at, g, pan = 0) => {
    const o = Math.floor(at * SR);
    const gl = g * (1 - Math.max(0, pan)), gr = g * (1 + Math.min(0, pan));
    for (let i = 0; i < src.length && o + i < L.length; i++) { L[o + i] += src[i] * gl; R[o + i] += src[i] * gr; }
  };
  const pad = (freq, dur, amp, att = 1.0, rel = 1.2) => {
    const x = buf(dur + rel);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      const e = Math.min(1, t / att) * (t < dur ? 1 : Math.exp(-(t - dur) * (4 / rel)));
      let s = 0;
      for (const det of [-0.003, 0, 0.003]) for (let h = 1; h <= 4; h++) s += Math.sin(TAU * freq * (1 + det) * h * t) / (h * h * 0.6);
      x[i] = s * e * amp * 0.28;
    }
    return lowpass(x, 1500);
  };
  const pluck = (freq, dur, amp) => {
    const x = buf(dur);
    for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = amp * (Math.sin(TAU * freq * t) + 0.3 * Math.sin(TAU * freq * 2 * t)) * env(t, 0.004, 6); }
    return lowpass(x, 2800);
  };
  const tickHat = () => lowpass(sweptNoise(0.05, 6000, 9000, 1.2, 3, (k) => Math.exp(-k * 7)), 9000);
  const beat = 0.5;
  // chords: Am - F - C - G (roots one octave up from bass)
  const prog = [[110, [220, 261.6, 329.6]], [87.3, [174.6, 220, 261.6]], [130.8, [261.6, 329.6, 392]], [98, [196, 246.9, 293.7]]];
  // A 0-3.5: tension, drain
  add(pad(110, 3.8, 1, 1.6), 0, 0.9);
  add(sweptNoise(3.4, 200, 5000, 1.6, 5, (k) => Math.pow(k, 2.2) * 0.5), 0, 0.4);
  // B 3.5-8: the reveal: bells over a pad
  prog.forEach(([root, notes], c) => {
    const t0 = 3.5 + c * 1.15;
    add(pad(root, 1.3, 0.9, 0.3, 0.8), t0, 0.8);
    notes.concat(notes.slice().reverse()).forEach((f, i) => add(bell(f * 2, 1.0, 0.17, 0.9, 3.5, 3.4), t0 + i * beat * 0.19, 0.9, ((i % 2) - 0.5) * 0.6));
  });
  // C 8-23: groove: bass 8ths, pad, arpeggio, soft hats
  for (let t = 8, b = 0; t < 23; t += beat, b++) {
    const chord = prog[Math.floor(b / 4) % 4];
    add(pluck(chord[0], 0.42, 0.6), t, 1);
    add(pluck(chord[1][b % 3] * 2, 0.28, 0.16), t + beat / 2, 1, ((b % 2) - 0.5) * 0.7);
    add(tickHat(), t + beat / 2, 0.22, 0.3);
    if (b % 4 === 0) add(pad(chord[0] * 2, 2.0, 0.6, 0.5, 0.5), t, 0.7);
  }
  // D 23-26.5: calm: warm pad, slow bells
  add(pad(130.8, 3.8, 0.9, 0.9, 1.2), 23, 0.9);
  add(pad(196, 3.8, 0.6, 1.1, 1.2), 23, 0.7, 0.3);
  [523.3, 659.3, 784, 659.3].forEach((f, i) => add(bell(f, 1.5, 0.16, 0.8, 3.5, 2.8), 23.4 + i * 0.8, 0.9, (i % 2) - 0.5));
  // E 26.5-30: resolution on C major, long swell
  add(pad(130.8, 3.8, 1, 0.5, 1.6), 26.5, 1);
  add(pad(261.6, 3.8, 0.7, 0.6, 1.6), 26.5, 0.7, -0.3);
  add(pad(329.6, 3.8, 0.6, 0.7, 1.6), 26.5, 0.7, 0.3);
  add(subBoom(3.2, 65.4, 65.4, 0.8), 26.5, 0.45);
  // duck under the big hits, fade in/out
  const duck = (t) => {
    let g = 1;
    for (const [at, depth, hold, rec] of [[0, 0.4, 0.1, 1.0], [3.06, 0.6, 0.12, 1.0], [26.5, 0.35, 0.1, 0.8]]) {
      if (t >= at - 0.04 && t < at + hold) g *= 1 - depth;
      else if (t >= at + hold && t < at + hold + rec) g *= 1 - depth * Math.pow(1 - (t - at - hold) / rec, 2);
    }
    return g;
  };
  for (let i = 0; i < L.length; i++) {
    const t = i / SR, g = duck(t) * Math.min(1, t / 0.25) * Math.min(1, (sec - t) / 1.8);
    L[i] *= g; R[i] *= g;
  }
  lowpass(L, 9000); lowpass(R, 9000);
  let m = 1e-9;
  for (let i = 0; i < L.length; i += 7) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.55 / m;
  for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; }
  return [L, R];
}

export function synthAll(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const out = (name, x) => fs.writeFileSync(path.join(dir, name), x);
  out('whoosh.wav', wav(whoosh(0.5, 250, 3200, 3)));
  out('swish.wav', wav(whoosh(0.8, 500, 5200, 9, 0.45)));
  out('riser.wav', wav(riser(1.4)));
  out('tick.wav', wav(norm(lowpass(knock({ base: 1900, dur: 0.07, gain: 0.7, seed: 4 }), 6000), 0.5)));
  out('blip.wav', wav(blip()));
  out('drain.wav', wav(norm(drain(2.4), 0.8)));
  out('chime.wav', wav(chime()));
  out('hit_intro.wav', wav(hit({ sec: 2.4, sub0: 95, sub1: 38, subDecay: 2.2, noiseDecay: 14, noiseLp: 900, metal: 210, metalAmp: 0.12, tail: 2.2, mix: 0.4, seed: 31 })));
  out('impact.wav', wav(hit({ sec: 3.0, sub0: 110, sub1: 32, subDecay: 1.6, noiseDecay: 9, noiseLp: 2600, metal: 185, metalAmp: 0.25, tail: 2.4, mix: 0.5, seed: 77 })));
  out('brand.wav', wav(brand()));
  const [L, R] = music(30.2);
  out('music.wav', wav(L, R));
  console.log('audio synthesised in', dir);
}
