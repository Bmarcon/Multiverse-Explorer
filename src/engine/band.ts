// The instruments. Every note is worked out once, as numbers, and only played back after that, which costs a phone far less than
// making the sound while you listen. Nothing is recorded and nothing is downloaded.
//
// Working one out can take a phone a few frames, so each is done a slice at a time: a maker stops at every `yield`, and whoever asked carries on when there’s a moment.
import { Rng, hashStr } from './rng.ts';

export type Inst =
  | 'piano' | 'epiano' | 'harp' | 'guitar' | 'koto' | 'bell' | 'box' | 'glass' | 'mallet' | 'kalimba' | 'bass'                                // struck and plucked
  | 'flute' | 'whistle' | 'clar' | 'reed' | 'organ' | 'brass' | 'pulse' | 'strings' | 'warm' | 'choir' | 'low' | 'synth';                     // held
export type Hit = 'kick' | 'thud' | 'taiko' | 'snare' | 'brush' | 'hat' | 'open' | 'shaker' | 'wood' | 'rim' | 'tom' | 'clap' | 'crash' | 'tri' | 'knock';
export interface Sound { buf: AudioBuffer; f: number; loop?: [number, number] }

const TAU = Math.PI * 2, RATE = 32000, SOFT = 22050;
export const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Work<T> = Generator<void, T, void>;

// ---- how a sound is made -------------------------------------------------------------------------------------------
/** One wave, dying away. */
function ring(d: Float32Array, f: number, amp: number, t60: number): void {
  if (f > RATE * 0.45 || amp < 0.002) return;
  const w = (TAU * f) / RATE, r = 10 ** (-3 / (t60 * RATE)), k = 2 * r * Math.cos(w), q = r * r, n = Math.min(d.length, Math.round(t60 * RATE * 1.1));
  let a = 0, b = (-amp * Math.sin(w)) / r;
  for (let i = 0; i < n; i++) { d[i]! += a; const x = k * a - q * b; b = a; a = x; }
}
/** The end of a recording never clicks. */
function tail(d: Float32Array, secs = 0.25): Float32Array { const n = Math.min(d.length, Math.round(secs * RATE)); for (let i = 0; i < n; i++) d[d.length - 1 - i]! *= i / n; return d; }
/** Something hard touching something: a scrap of noise with the top rounded off. */
function tap(d: Float32Array, amp: number, secs: number, soft: number, seed: number): void { const r = new Rng(seed); let lp = 0; const n = Math.round(secs * RATE); for (let i = 0; i < n && i < d.length; i++) { lp += (r.next() * 2 - 1 - lp) * soft; d[i]! += lp * amp * (1 - i / n) ** 2; } }
/** Bells, bars and strings hit with hammers: a handful of waves that don’t quite line up. */
function* struck(f: number, secs: number, parts: [number, number, number][], hit: [number, number, number] | null, seed = 1): Work<Float32Array> {
  const d = new Float32Array(Math.round(secs * RATE)); let n = 0; for (const [k, amp, t] of parts) { ring(d, f * k, amp, t); if (++n % 2 === 0) yield; } if (hit) tap(d, hit[0], hit[1], hit[2], seed); return tail(d);
}
/** A string: a bit of noise going round and round, a little duller each time. */
function* plucked(f: number, secs: number, o: { t60: number; dull: number; soft: number; at: number }): Work<Float32Array> {
  const d = new Float32Array(Math.round(secs * RATE)), D = RATE / f - o.dull, N = Math.ceil(D) + 3, line = new Float32Array(N), g = 10 ** (-3 / (o.t60 * f)), r = new Rng(Math.round(f * 7)), P = Math.max(4, Math.round(RATE / f)), ex = new Float32Array(P);
  let lp = 0, mean = 0; for (let i = 0; i < P * 2; i++) { lp += (r.next() * 2 - 1 - lp) * o.soft; if (i >= P) { ex[i - P] = lp; mean += lp / P; } }
  // Where along the string it was plucked takes some of the harmonics away, and that’s most of what makes a harp not a guitar.
  const q = Math.max(1, Math.round(P * o.at)); let w = 0, was = 0;
  for (let i = 0; i < d.length; i++) {
    let p = w - D; if (p < 0) p += N; const a = Math.floor(p), k = p - a, y = line[a]! * (1 - k) + line[a + 1 === N ? 0 : a + 1]! * k, x = i < P + q ? (i < P ? ex[i]! - mean : 0) - (i >= q && i - q < P ? ex[i - q]! - mean : 0) : 0;
    const out = x + g * ((1 - o.dull) * y + o.dull * was); was = y; line[w] = out; d[i] = out; if (++w === N) w = 0; if (i % 40000 === 39999) yield;
  }
  return tail(d);
}
interface Held { d: Float32Array[]; f: number; loop: [number, number]; rate: number }
const LOOP = 2, HEAD = 0.4;
/** Anything you blow, bow or hold down: one pitch and its harmonics, a few players a hair apart, and a wobble. The end meets the beginning, so it lasts as long as it has to. */
function* held(f: number, amps: (h: number) => number, o: { players?: number; cents?: number; vib?: number; breath?: number; wide?: boolean; rate?: number; seed: string }): Work<Held> {
  const R = o.rate ?? RATE, V = o.players ?? 1, sides = o.wide ? 2 : 1, len = Math.round((HEAD + LOOP) * R), base = Math.round(f * LOOP) / LOOP, A = [0], out: Float32Array[] = [];
  let top = 0; for (let h = 1; h <= 26 && h * f < R * 0.42; h++) { A.push(amps(h)); top = Math.max(top, A[h]!); } while (A.length > 2 && A[A.length - 1]! < top * 0.004) A.pop(); const H = A.length - 1;
  for (let c = 0; c < sides; c++) {
    const d = new Float32Array(len), r = new Rng(hashStr(o.seed + c + Math.round(f)));
    for (let v = 0; v < V; v++) {
      const crowd = V > 1 || sides > 1, off = crowd ? ((v + 0.5) / V - 0.5) * 2 * (c ? -1 : 1) + (sides > 1 ? (c ? 0.35 : -0.35) : 0) : 0, fv = Math.round(base * 2 ** ((off * (o.cents ?? 0)) / 1200) * LOOP) / LOOP, w = (TAU * fv) / R, ph = crowd ? r.next() * TAU : 0;
      const deep = o.vib ? 2 ** (o.vib / 1200) - 1 : 0, vw = (TAU * Math.round((4.7 + r.next() * 1.1) * LOOP)) / LOOP / R, vp = r.next() * TAU;
      // The wave is turned round by hand, a small step at a time, and the wobble only changes how big the step is.
      let x = Math.cos(ph), y = Math.sin(ph);
      for (let i = 0; i < len; ) {
        const k = deep * (crowd ? 1 : Math.min(1, i / (HEAD * R))), th = w * (1 + k * Math.sin(vw * (i + 8) + vp)), cs = Math.cos(th), sn = Math.sin(th);
        for (const e = Math.min(len, i + 16); i < e; i++) { const c2 = 2 * x; let b1 = 0, b2 = 0; for (let h = H; h; h--) { const b0 = A[h]! + c2 * b1 - b2; b2 = b1; b1 = b0; } d[i]! += b1 * y; const nx = x * cs - y * sn; y = y * cs + x * sn; x = nx; }
        if (i % 16000 === 0) yield;
      }
      yield;
    }
    if (o.breath) {
      // Air going past: noise that leans towards the note, so many times quieter than the note itself.
      const q = 0.97, k = 2 * q * Math.cos((TAU * base) / R), air = new Float32Array(len); let a = 0, b = 0, e = 0, f2 = 0; for (let i = 0; i < len; i++) { const n = r.next() * 2 - 1 + k * a - q * q * b; b = a; a = n; air[i] = n; e += n * n; f2 += d[i]! * d[i]!; } const g = o.breath * Math.sqrt(f2 / e); for (let i = 0; i < len; i++) d[i]! += air[i]! * g;
    }
    // What’s left of the difference between the two ends is folded into the last tenth of a second.
    const lo = Math.round(HEAD * R), fold = Math.round(0.1 * R); for (let i = 0; i < fold; i++) { const z = i / fold, j = len - fold + i; d[j] = d[j]! * (1 - z) + d[lo - fold + i]! * z; }
    out.push(d); yield;
  }
  return { d: out, f: base, loop: [HEAD, HEAD + LOOP], rate: R };
}

// ---- who is in the band ----------------------------------------------------------------------------------------------
/** Rolls the top off a list of harmonics. */
const roll = (f: number, hz: number, p = 2) => (h: number) => 1 / (1 + ((h * f) / hz) ** p);
/** Which vowel somebody is singing. */
const vowel = (f: number, F: [number, number, number][]) => (h: number) => { let a = 0.04 / h; for (const [hz, g, w] of F) a += g * Math.exp(-(((h * f - hz) / w) ** 2)); return a; };
const list = (...a: number[]) => (h: number) => a[h - 1] ?? 0;
type Make = (f: number) => Work<Float32Array | Held>;
const MAKE: Record<Inst, Make> = {
  piano: (f) => { const base = 5.2 * (262 / f) ** 0.4, parts: [number, number, number][] = []; for (let n = 1; n <= 12; n++) { const k = n * Math.sqrt(1 + 0.00035 * n * n), a = (Math.abs(Math.sin((Math.PI * n) / 7.3)) / n ** 1.15) * Math.exp((-n * f) / 2600), t = base / (1 + 0.42 * (n - 1)); parts.push([k, a, t], [k * 1.0006, a * 0.55, t * 1.3]); } return struck(f, Math.min(3.4, base), parts, [0.1, 0.02, 0.12], 5); },
  epiano: function* (f) { const d = new Float32Array(Math.round(2.8 * RATE)), w = (TAU * f) / RATE, top = f * 14 < RATE * 0.45; for (let i = 0; i < d.length; i++) { const t = i / RATE, p = w * i, e = Math.exp(-t * 1.5) * (1 - 0.12 * Math.sin(TAU * 4.6 * t)); d[i] = e * Math.sin(p + (1.5 * Math.exp(-t * 5) + 0.3) * Math.sin(p)) + (top && t < 0.4 ? 0.07 * Math.exp(-t * 16) * Math.sin(p * 14) : 0); if (i % 12000 === 11999) yield; } return tail(d); },
  harp: (f) => plucked(f, 2.6, { t60: Math.min(3.2, 2.6 * (330 / f) ** 0.35), dull: 0.42, soft: 0.32, at: 0.33 }),
  guitar: (f) => plucked(f, 2.2, { t60: Math.min(2.6, 1.9 * (330 / f) ** 0.4), dull: 0.36, soft: 0.45, at: 0.18 }),
  koto: (f) => plucked(f, 1.9, { t60: Math.min(2, 1.5 * (330 / f) ** 0.4), dull: 0.22, soft: 0.75, at: 0.1 }),
  bass: (f) => plucked(f, 1.8, { t60: 1.7, dull: 0.5, soft: 0.16, at: 0.3 }),
  bell: (f) => struck(f, 2.8, [[1, 1, 3], [2, 0.22, 2.2], [2.76, 0.42, 1.5], [5.4, 0.2, 0.7], [8.93, 0.08, 0.35]], null),
  box: (f) => struck(f, 1.9, [[1, 1, 1.9], [2.01, 0.1, 1.1], [5.93, 0.2, 0.36], [11.2, 0.05, 0.14]], [0.05, 0.006, 0.5], 3),
  glass: (f) => struck(f, 3, [[1, 1, 3.4], [1.003, 0.7, 3.4], [2.32, 0.3, 1.9], [4.25, 0.16, 1], [6.63, 0.07, 0.5]], null),
  mallet: (f) => struck(f, 1.2, [[1, 1, 1.05], [3.93, 0.3, 0.26], [9.6, 0.07, 0.08]], [0.16, 0.012, 0.25], 2),
  kalimba: (f) => struck(f, 1.6, [[1, 1, 1.5], [2.02, 0.12, 0.8], [5.8, 0.15, 0.15], [11.4, 0.04, 0.06]], [0.12, 0.016, 0.16], 4),
  flute: (f) => held(f, list(1, 0.34, 0.12, 0.05, 0.02), { vib: 16, breath: 0.07, seed: 'fl' }),
  whistle: (f) => held(f, list(1, 0.07, 0.03), { vib: 20, breath: 0.05, seed: 'wh' }),
  clar: (f) => held(f, list(1, 0.04, 0.46, 0.04, 0.2, 0.03, 0.08), { vib: 7, breath: 0.03, seed: 'cl' }),
  reed: (f) => held(f, (h) => (0.9 ** h / h ** 0.6) * roll(f, 2400)(h), { players: 2, cents: 7, vib: 5, seed: 're' }),
  organ: (f) => held(f, list(1, 0.55, 0.35, 0.4, 0.05, 0.16, 0, 0.14), { players: 2, cents: 5, vib: 6, seed: 'or' }),
  brass: (f) => held(f, (h) => (1 / h ** 0.7) * roll(f, 1500, 2.4)(h), { players: 2, cents: 8, vib: 8, seed: 'br' }),
  pulse: (f) => held(f, (h) => (Math.sin((Math.PI * h) / 4) / h) * roll(f, 2600)(h), { players: 2, cents: 6, vib: 9, seed: 'pu' }),
  strings: (f) => held(f, (h) => (1 / h) * roll(f, 1700)(h), { players: 2, cents: 11, vib: 6, wide: true, rate: SOFT, seed: 'st' }),
  warm: (f) => held(f, (h) => (1 / h) * roll(f, 620)(h), { players: 2, cents: 9, wide: true, rate: SOFT, seed: 'wa' }),
  choir: (f) => held(f, vowel(f, [[430, 1, 230], [860, 0.42, 200], [2500, 0.1, 420]]), { players: 2, cents: 12, vib: 14, wide: true, rate: SOFT, seed: 'ch' }),
  low: (f) => held(f, (h) => (1 / h ** 0.8) * roll(f, 1300)(h), { players: 2, cents: 9, rate: SOFT, seed: 'lo' }),
  synth: (f) => held(f, (h) => (1 / h ** 0.75) * roll(f, 1100, 2.6)(h), { players: 2, cents: 5, rate: SOFT, seed: 'sy' }),
};
/** How it’s played. `v` evens out how loud they are next to each other, `a` and `r` are how it starts and stops, and `ring` is for things nobody puts a hand on to stop. */
export const PLAY: Record<Inst, { v: number; a: number; r: number; ring?: true }> = {
  piano: { v: 1, a: 0, r: 0.5 }, epiano: { v: 0.9, a: 0, r: 0.4 }, harp: { v: 1, a: 0, r: 1, ring: true }, guitar: { v: 0.95, a: 0, r: 0.5 }, koto: { v: 0.8, a: 0, r: 0.6, ring: true }, bell: { v: 0.62, a: 0, r: 1, ring: true }, box: { v: 0.74, a: 0, r: 1, ring: true }, glass: { v: 0.6, a: 0, r: 1, ring: true }, mallet: { v: 1, a: 0, r: 1, ring: true }, kalimba: { v: 0.9, a: 0, r: 1, ring: true }, bass: { v: 1.25, a: 0, r: 0.2 },
  flute: { v: 0.62, a: 0.06, r: 0.22 }, whistle: { v: 0.56, a: 0.07, r: 0.24 }, clar: { v: 0.56, a: 0.05, r: 0.18 }, reed: { v: 0.44, a: 0.05, r: 0.16 }, organ: { v: 0.44, a: 0.02, r: 0.12 }, brass: { v: 0.62, a: 0.045, r: 0.2 }, pulse: { v: 0.6, a: 0.012, r: 0.12 },
  strings: { v: 0.42, a: 0.55, r: 0.9 }, warm: { v: 0.6, a: 0.6, r: 1 }, choir: { v: 0.5, a: 0.7, r: 1.1 }, low: { v: 0.36, a: 0.03, r: 0.14 }, synth: { v: 0.34, a: 0.01, r: 0.08 },
};

// ---- the shelf they are kept on ----------------------------------------------------------------------------------------
const STEP = 4, KEEP = 64, shelf = new Map<string, Sound>(), hits = new Map<Hit, AudioBuffer>();
let owner: BaseAudioContext | null = null, doing: { k: string; work: Work<Float32Array | Held>; f: number } | null = null;
const near = (midi: number) => Math.round(midi / STEP) * STEP, nameOf = (i: Inst, midi: number) => i + near(midi);
const mine = (c: BaseAudioContext) => { if (c !== owner) { owner = c; shelf.clear(); hits.clear(); doing = null; } };
/** Is this one worked out yet? */
export const ready = (c: BaseAudioContext, i: Inst, midi: number) => c === owner && shelf.has(nameOf(i, midi));
function keep(c: BaseAudioContext, k: string, d: Float32Array[], rate: number, f: number, loop?: [number, number]): Sound {
  // Every one comes off the shelf as loud as the next.
  let e = 0, n = 0; const from = loop ? Math.round(loop[0] * rate) : 0; for (const x of d) for (let i = from; i < x.length && i < from + rate * 0.35; i++) { e += x[i]! * x[i]!; n++; } const g = 0.13 / Math.max(1e-6, Math.sqrt(e / Math.max(1, n)));
  const buf = c.createBuffer(d.length, d[0]!.length, rate); d.forEach((x, i) => { const o = buf.getChannelData(i); for (let j = 0; j < x.length; j++) o[j] = x[j]! * g; });
  const s: Sound = { buf, f, ...(loop ? { loop } : {}) }; shelf.set(k, s); if (shelf.size > KEEP) shelf.delete(shelf.keys().next().value!); return s;
}
const done = (c: BaseAudioContext, k: string, f: number, q: Float32Array | Held) => (q instanceof Float32Array ? keep(c, k, [q], RATE, f) : keep(c, k, q.d, q.rate, q.f, q.loop));
/** Does a bit more towards one sound, and says whether it’s finished. */
export function prepare(c: BaseAudioContext, i: Inst, midi: number): boolean {
  mine(c); const k = nameOf(i, midi); if (shelf.has(k)) return true;
  if (doing?.k !== k) { const f = mtof(near(midi)); doing = { k, f, work: MAKE[i](f) }; }
  const q = doing.work.next(); if (!q.done) return false; const { f } = doing; doing = null; done(c, k, f, q.value); return true;
}
/** One instrument playing somewhere near one note. Bend it the rest of the way with `playbackRate`. */
export function sound(c: BaseAudioContext, i: Inst, midi: number): Sound {
  mine(c); const k = nameOf(i, midi), hit = shelf.get(k); if (hit) { shelf.delete(k); shelf.set(k, hit); return hit; }
  while (!prepare(c, i, midi)); return shelf.get(k)!;
}

// ---- things you hit --------------------------------------------------------------------------------------------------------
/** A skin: it starts high and drops, and the drop is most of what you hear. */
function skin(secs: number, hi: number, lo: number, fall: number, hold: number, slap: number, soft: number): Float32Array { const d = new Float32Array(Math.round(secs * RATE)); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * (lo + (hi - lo) * Math.exp(-t * fall))) / RATE; d[i] = Math.sin(p) * Math.exp(-t * hold); } tap(d, slap, 0.05, soft, 9); return tail(d, 0.05); }
/** Noise with everything under `hz` taken out, and a shape. */
function hiss(secs: number, hz: number, shape: (t: number) => number, top = 1): Float32Array { const d = new Float32Array(Math.round(secs * RATE)), r = new Rng(Math.round(hz)), k = Math.exp((-TAU * hz) / RATE); let hp = 0, was = 0, lp = 0; for (let i = 0; i < d.length; i++) { const x = r.next() * 2 - 1; hp = k * (hp + x - was); was = x; lp += (hp - lp) * top; d[i] = lp * shape(i / RATE); } return tail(d, 0.02); }
const mix = (a: Float32Array, b: Float32Array, k: number): Float32Array => { const d = new Float32Array(Math.max(a.length, b.length)); for (let i = 0; i < d.length; i++) d[i] = (a[i] ?? 0) + (b[i] ?? 0) * k; return d; };
const bars = (f: number, secs: number, parts: [number, number, number][], hit: [number, number, number] | null, seed?: number): Float32Array => { const w = struck(f, secs, parts, hit, seed); for (;;) { const q = w.next(); if (q.done) return q.value; } };
const HIT: Record<Hit, () => Float32Array> = {
  kick: () => skin(0.36, 150, 48, 34, 11, 0.25, 0.3), thud: () => skin(0.3, 96, 58, 26, 12, 0.12, 0.1), taiko: () => skin(0.9, 108, 62, 16, 5.2, 0.5, 0.16), tom: () => skin(0.42, 190, 112, 14, 9, 0.3, 0.25),
  snare: () => mix(hiss(0.22, 1300, (t) => Math.exp(-t * 19)), skin(0.16, 260, 180, 30, 24, 0, 0.1), 0.6), brush: () => hiss(0.24, 2200, (t) => Math.min(1, t * 60) * Math.exp(-t * 15), 0.6), clap: () => hiss(0.24, 900, (t) => (t < 0.03 ? Math.exp(-((t * 1000) % 10) * 0.35) : Math.exp(-(t - 0.03) * 22)), 0.7),
  hat: () => hiss(0.06, 7000, (t) => Math.exp(-t * 80)), open: () => hiss(0.32, 6500, (t) => Math.exp(-t * 12)), shaker: () => hiss(0.1, 5200, (t) => Math.min(1, t * 34) * Math.exp(-t * 38), 0.8), crash: () => hiss(1.8, 3600, (t) => Math.exp(-t * 2.8), 0.8),
  wood: () => bars(860, 0.14, [[1, 1, 0.12], [2.4, 0.4, 0.06]], [0.2, 0.004, 0.6]), rim: () => bars(1720, 0.07, [[1, 1, 0.05], [1.62, 0.6, 0.03]], [0.5, 0.004, 0.8]), tri: () => bars(3100, 1.6, [[1, 1, 1.8], [2.41, 0.5, 1.2], [3.3, 0.24, 0.7]], null), knock: () => mix(bars(210, 0.3, [[1, 1, 0.16], [2.3, 0.5, 0.09], [4.1, 0.24, 0.05]], [0.9, 0.012, 0.2], 6), skin(0.24, 130, 84, 30, 18, 0, 0.1), 0.8),
};
export function strike(c: BaseAudioContext, h: Hit): AudioBuffer {
  mine(c); const q = hits.get(h); if (q) return q;
  const d = HIT[h](); let top = 0; for (const x of d) top = Math.max(top, Math.abs(x));
  const b = c.createBuffer(1, d.length, RATE), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = (d[i]! / top) * 0.8; hits.set(h, b); return b;
}
/** The room they’re all sitting in. */
export function hall(c: BaseAudioContext, secs = 2): AudioBuffer {
  const R = c.sampleRate, n = Math.round(secs * R), b = c.createBuffer(2, n, R), pre = Math.round(0.016 * R);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), r = new Rng(41 + ch); let lp = 0, e = 0; for (let i = pre; i < n; i++) { const t = i / n, k = 0.62 * (1 - t) ** 1.5 + 0.05; lp += (r.next() * 2 - 1 - lp) * k; d[i] = lp * Math.exp(-6.2 * t) * Math.min(1, (i - pre) / (0.01 * R)); e += d[i]! * d[i]!; } const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i]! *= g; }
  return b;
}
