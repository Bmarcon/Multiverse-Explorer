// Nobody can listen to a test, so this does what can be done without ears: the bars add up, the tune sits on its chords, the instruments are in tune,
// nothing clicks where it goes round, and there is something to play everywhere you can stand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MODES, TUNES, chords, invent, score, sung, type Chord, type Mode } from '../src/engine/tunes.ts';
import { PLAY, mtof, prepare, sound, strike, type Hit, type Inst } from '../src/engine/band.ts';
import { Rng } from '../src/engine/rng.ts';

const semi = (mode: Mode, deg: number) => MODES[mode][(((deg - 1) % 7) + 7) % 7]! + 12 * Math.floor((deg - 1) / 7), inIt = (m: number, c: Chord) => c.tones.some((q) => (((m - q) % 12) + 12) % 12 === 0);
const src = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? src(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));

test('every song anybody asks for has been written', () => {
  const asked = new Set<string>(); for (const f of src('src')) for (const m of readFileSync(f, 'utf8').matchAll(/(?:song: |music\(|audio\.play\()'([a-z]+)'/g)) asked.add(m[1]!);
  assert.ok(asked.size > 20); for (const n of asked) assert.ok(TUNES[n], `nothing called ${n}`);
});
for (const [name, t] of Object.entries(TUNES)) test(`${name}: the bars add up and the tune sits on its chords`, () => {
  const bar = t.bar ?? 8;
  for (const v of [t.A, t.B]) {
    if (!v) continue; const line = chords(v[0], MODES[t.mode]), notes = sung(v[1], bar); assert.equal(line.length, v[1].split('|').length * 2, 'as many bars of tune as of chords');
    notes.forEach((n, i) => {
      const m = semi(t.mode, n.deg) + n.sharp, c = line[Math.floor(n.s / (bar / 2))]!, next = notes[i + 1]; if (next) assert.ok(Math.abs(semi(t.mode, next.deg) + next.sharp - m) <= 12, `a leap of more than an octave in bar ${Math.floor(n.s / bar) + 1}`);
      if (n.s % (bar / 2) || inIt(m, c)) return; const over = (((m - c.tones[0]!) % 12) + 12) % 12, falls = next && Math.abs(next.deg - n.deg) === 1 && inIt(semi(t.mode, next.deg) + next.sharp, c); assert.ok(falls || [2, 3, 4, 10, 11].includes(over), `bar ${Math.floor(n.s / bar) + 1}: ${n.deg} has nothing to do with the chord under it`);
    });
  }
});
test('the same number always plays the same, and two numbers hardly ever do', () => {
  const heard = new Set<string>();
  for (const name of Object.keys(TUNES)) for (let n = 1; n < 30; n++) {
    const a = score(name, n * 101)!, k = JSON.stringify(a); assert.equal(JSON.stringify(score(name, n * 101)), k); heard.add(k); assert.ok(a.steps > 0 && a.parts.some((p) => p.role === 'lead'));
    for (const p of a.parts) { assert.ok(p.notes.length, `${name}: ${p.role} has nothing to do`); let was = 0; for (const q of p.notes) { assert.ok(q.s >= was && q.s < a.steps && q.n > 0 && q.v > 0 && q.v <= 1.01, `${name} ${p.role}`); was = q.s; if (p.inst !== 'kit') assert.ok(q.m >= 28 && q.m <= 92, `${name}: ${p.role} on ${q.m}`); } }
  }
  // A few, like the one for an empty world, are the same eight bars wherever you are, in a handful of keys.
  assert.ok(heard.size > Object.keys(TUNES).length * 29 * 0.95, `${heard.size}`);
});
test('the eight bars each number makes up stay in reach and land on the chord', () => {
  for (const [name, t] of Object.entries(TUNES)) { const line = chords((t.B ?? t.A)[0], MODES[t.mode]), bar = t.bar ?? 8, own = sung(t.A[1], bar).map((n) => n.deg), lo = Math.min(...own), hi = Math.max(...own);
    for (let n = 0; n < 40; n++) for (const q of invent(new Rng(n), t, line)) { assert.ok(q.deg >= lo && q.deg <= hi, `${name} ${n}: ${q.deg}`); assert.ok(!t.skip?.includes((q.deg - 1) % 7 + 1), `${name} plays a note it leaves out`); if (q.s % (bar / 2) === 0) assert.ok(inIt(semi(t.mode, q.deg), line[Math.floor(q.s / (bar / 2))]!), `${name} ${n} at ${q.s}`); } }
});

// ---- the instruments ---------------------------------------------------------------------------------------------------------------------
class Buf { d: Float32Array[]; length: number; sampleRate: number; constructor(ch: number, n: number, r: number) { this.d = Array.from({ length: ch }, () => new Float32Array(n)); this.length = n; this.sampleRate = r; } get duration(): number { return this.length / this.sampleRate; } get numberOfChannels(): number { return this.d.length; } getChannelData(i: number) { return this.d[i]!; } }
const ctx = { sampleRate: 44100, createBuffer: (c: number, n: number, r: number) => new Buf(c, n, r) } as unknown as BaseAudioContext;
/** How strong one pitch is in a stretch of sound. */
const at = (d: Float32Array, from: number, n: number, w: number): number => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), x = d[from + i]! * h; a += x * Math.cos(w * i); b += x * Math.sin(w * i); } return Math.hypot(a, b); };
for (const inst of Object.keys(PLAY) as Inst[]) test(`the ${inst} is in tune, and doesn’t click`, () => {
  for (const m of inst === 'bass' || inst === 'low' || inst === 'synth' ? [40, 48, 60] : [52, 64, 76]) {
    let slices = 1; while (!prepare(ctx, inst, m)) slices++; assert.ok(slices > 1, 'done all at once, so the screen would wait for it');
    const s = sound(ctx, inst, m), d = s.buf.getChannelData(0), r = s.buf.sampleRate, from = Math.round(r * (s.loop ? 0.4 : 0.06)), n = Math.round(r * 0.6); let top = 0, peak = 0; for (const x of d) { assert.ok(Number.isFinite(x)); peak = Math.max(peak, Math.abs(x)); } assert.ok(peak > 0.05 && peak < 1.6, `peak ${peak}`);
    let best = 0; for (let c = -24; c <= 24; c += 2) { const v = at(d, from, n, (2 * Math.PI * s.f * 2 ** (c / 1200)) / r); if (v > top) { top = v; best = c; } } assert.ok(Math.abs(best) <= 16, `${best} cents out at ${m}`);   // the wobble in a voice or a whistle is as wide as that assert.ok(Math.abs(1200 * Math.log2(s.f / mtof(Math.round(m / 4) * 4))) < 6);
    if (s.loop) for (let c = 0; c < s.buf.numberOfChannels || c < 1; c++) { const a: number = Math.round(s.loop[0] * r), b: number = Math.round(s.loop[1] * r) - 1; let step = 0; for (let i = a; i < b; i++) step = Math.max(step, Math.abs(d[i + 1]! - d[i]!)); assert.ok(Math.abs(d[a]! - d[b]!) <= step * 1.05, `clicks where it goes round, at ${m}`); } else assert.ok(Math.abs(d[d.length - 1]!) < 0.002, 'stops dead');
  }
});
test('every drum makes a noise and ends quietly', () => { for (const h of ['kick', 'thud', 'taiko', 'snare', 'brush', 'hat', 'open', 'shaker', 'wood', 'rim', 'tom', 'clap', 'crash', 'tri', 'knock'] as Hit[]) { const d = strike(ctx, h).getChannelData(0); let top = 0; for (const x of d) { assert.ok(Number.isFinite(x)); top = Math.max(top, Math.abs(x)); } assert.ok(Math.abs(top - 0.8) < 0.001, h); assert.ok(Math.abs(d[d.length - 1]!) < 0.01, h); } });

// ---- who is playing --------------------------------------------------------------------------------------------------------------------------
import { Audio } from '../src/engine/audio.ts';
test('a fight with a name to it borrows the band, and gives it back', () => {
  const a = new Audio() as unknown as { play(n: string, s?: number): void; guest(n: string | null, t: number): void; song: string };
  a.play('meadow', 42); a.guest(null, 0); assert.equal(a.song, 'meadow:42'); a.guest('boss', 100); assert.equal(a.song, 'boss:42'); a.guest(null, 1500); assert.equal(a.song, 'boss:42', 'too soon'); a.guest('boss', 1600); a.guest('arena', 1700); assert.equal(a.song, 'arena:42'); a.guest(null, 3000); a.guest(null, 4200); assert.equal(a.song, 'meadow:42');
  // Walking into another world in the middle of it is the end of it.
  a.guest('boss', 5000); a.play('frost', 7); a.guest(null, 9000); assert.equal(a.song, 'frost:7');
  // Silence, and anything the story has put on, stays on.
  for (const n of ['quiet', 'boss', 'ending']) { a.play(n); a.guest('arena', 10000); assert.equal(a.song, n + ':0'); a.guest(null, 20000); assert.equal(a.song, n + ':0'); }
});
