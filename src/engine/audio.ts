// All sound is made here, so the game ships no audio files and needs no network. The instruments are in band.ts and the tunes are in tunes.ts.
import { Rng } from './rng.ts';
import { MODES, score, type Note, type Part, type Score } from './tunes.ts';
import { PLAY, hall, mtof, prepare, ready, sound, strike, type Hit, type Inst } from './band.ts';

export type Sfx =
  | 'step' | 'swing' | 'swingHeavy' | 'hit' | 'hitHeavy' | 'hurt' | 'kill' | 'shoot' | 'zap' | 'burn' | 'freeze' | 'acid' | 'boom' | 'rail'
  | 'shieldUp' | 'block' | 'perfect' | 'shieldBreak' | 'dodge' | 'pickup' | 'coin' | 'craft' | 'upgrade' | 'heal' | 'ui' | 'uiBack' | 'uiBad'
  | 'open' | 'portal' | 'portalOpen' | 'dial' | 'talk' | 'quest' | 'level' | 'bark' | 'whine' | 'alert' | 'quiet' | 'door' | 'throw' | 'break' | 'kettle' | 'thunder' | 'growl' | 'pulse' | 'rustle'
  | 'blink' | 'catch' | 'fold' | 'foldShot' | 'unfold' | 'clank' | 'whirr' | 'hollow' | 'finish' | 'tick' | 'ajar' | 'groan' | 'crack' | 'splash' | 'toll';

/** How hard each thing gets hit, next to the others. */
const LOUD: Record<Hit, number> = { kick: 0.6, thud: 0.55, taiko: 0.6, snare: 0.5, brush: 0.3, hat: 0.16, open: 0.16, shaker: 0.17, wood: 0.24, rim: 0.2, tom: 0.6, clap: 0.4, crash: 0.3, tri: 0.12, knock: 0.45 };
/** How loud everybody is, how far to one side they sit, and how much of the room you hear them through. */
const SEAT: Record<string, { v: number; pan: number; wet: number; echo?: number }> = {
  lead: { v: 0.62, pan: 0.06, wet: 0.9, echo: 0.22 }, second: { v: 0.3, pan: -0.34, wet: 1 }, pad: { v: 0.2, pan: 0, wet: 0.8 }, arp: { v: 0.26, pan: 0.36, wet: 0.8, echo: 0.1 }, bass: { v: 0.5, pan: 0, wet: 0.12 }, drums: { v: 0.42, pan: -0.08, wet: 0.35 },
};
/** What you can hear when nobody is making a noise. */
export type Life = 'birds' | 'crickets' | 'gulls' | 'frogs' | 'drips' | 'chimes' | 'embers';
interface Air { rain?: number; radio?: boolean; gale?: number; crowd?: number; life?: Life }
/** Added to the time something is wanted, when it’s only wanted if there’s a fight, or good news. */
const LATER = 1e5;
const FIRM = new Set(['', 'quiet', 'boss', 'ending', 'title']);
interface Seat { part: Part; dry: GainNode; i: number }
/** One tune, and everybody playing it. When it changes, the old lot fade out while the new lot come in. */
interface Deck { id: string; score: Score; out: GainNode; wet: GainNode; seats: Seat[]; step: number; next: number; todo: { i: Inst; m: number; s: number }[] }

export class Audio {
  ctx: BaseAudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private echo!: DelayNode;
  /** What goes into the room from the music, and from everything else. */
  private musicWet!: GainNode;
  private sfxWet!: GainNode;
  private vol = { music: 0.6, sfx: 0.8 };
  private song = '';
  private kept: { name: string; seed: number } | null = null;
  private heard = 0;
  private now: Score | null = null;
  private deck: Deck | null = null;
  private combat = 0;
  private fought = -99;
  private live = true;
  private seen = 0;
  private space = 0;
  private wind: { src: AudioBufferSourceNode; g: GainNode } | null = null;
  private last = new Map<string, number>();
  private want: Air = {};
  private drops: GainNode | null = null;
  private nextWord = 0;
  private nextCrowd = 0;
  private nextLife = 0;
  private low = 1;

  /** Must be called from a user gesture on mobile. */
  unlock(ctx?: BaseAudioContext): void {
    if (!this.ctx) {
      const AC = ctx ? null : window.AudioContext;
      if (!ctx && !AC) return;
      this.ctx = ctx ?? new AC!({ latencyHint: 'interactive' });
      this.build();
    }
    if (!ctx && this.ctx.state === 'suspended') void (this.ctx as AudioContext).resume();
  }
  suspend(): void {
    if (this.ctx && 'suspend' in this.ctx) void (this.ctx as AudioContext).suspend().catch(() => {});
  }
  private build(): void {
    const c = this.ctx!;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    this.master = c.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(comp).connect(c.destination);
    this.musicBus = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    const room = c.createConvolver();
    room.normalize = false;
    room.buffer = hall(c);
    room.connect(this.master);
    this.musicWet = c.createGain();
    this.musicWet.connect(room);
    this.sfxWet = c.createGain();
    this.sfxWet.gain.value = 0;
    this.sfxBus.connect(this.sfxWet).connect(room);
    this.echo = c.createDelay(1);
    this.echo.delayTime.value = 0.34;
    const fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter();
    fb.gain.value = 0.34;
    wet.gain.value = 0.3;
    lp.type = 'lowpass';
    lp.frequency.value = 1900;
    this.echo.connect(lp).connect(fb).connect(this.echo);
    lp.connect(wet).connect(this.musicBus);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0), r = new Rng(7);
    for (let i = 0; i < d.length; i++) d[i] = r.next() * 2 - 1;
    this.noise = n;
    this.setVolumes(this.vol.music, this.vol.sfx);
  }
  setVolumes(music: number, sfx: number): void {
    this.vol = { music, sfx };
    if (!this.ctx) return;
    for (const g of [this.musicBus, this.musicWet]) g.gain.setTargetAtTime(music * 2.4 * this.low, this.ctx.currentTime, 0.1);
    this.sfxBus.gain.setTargetAtTime(sfx * 0.9, this.ctx.currentTime, 0.02);
  }

  // ---- music -------------------------------------------------------------
  /** Every number has its own way of playing it: the key, the pace, who takes the tune, and eight bars nobody else has. */
  play(name: string, seed = 0): void {
    const id = name + ':' + seed;
    this.kept = null;
    if (this.song === id) return;
    const q = score(name, seed);
    if (!q) return;
    this.song = id;
    this.now = q;
    this.setWind(q.wind);
  }
  /** Somebody or something nearby has a tune of its own: a fight with a name to it, or a circus. The one that was on comes back a little after they stop. Call it every frame. */
  guest(name: string | null, now = performance.now()): void {
    if (name) this.heard = now;
    const [is, n] = this.song.split(':') as [string, string | undefined];
    // Silence is there for a reason, and so is anything the story has put on.
    if (name && name !== is && !(this.kept === null && FIRM.has(is))) { const was = this.kept ?? { name: is, seed: Number(n ?? 0) }; this.play(name, was.seed); this.kept = was; }
    else if (!name && this.kept && now - this.heard > 2400) this.play(this.kept.name, this.kept.seed);
  }
  /** 0 calm, 1 full combat: brings the drums in under whatever is playing. */
  setCombat(v: number): void {
    if (v > 0 && this.ctx) this.fought = this.ctx.currentTime;
    this.combat = v;
  }
  /** How much of a cave you are standing in, from 0 to 1. Footsteps and swords ring in it. */
  setSpace(v: number): void {
    this.space = v;
    if (this.ctx) this.sfxWet.gain.setTargetAtTime(v, this.ctx.currentTime, 0.4);
  }
  /** Sits everybody down for a new tune, and lets the last lot fade. */
  private seat(q: Score, id: string): void {
    const c = this.ctx!, t = c.currentTime, was = this.deck, out = c.createGain(), wet = c.createGain();
    if (was) { for (const g of [was.out, was.wet]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.35); } setTimeout(() => { was.out.disconnect(); was.wet.disconnect(); }, 4000); }
    out.connect(this.musicBus); wet.connect(this.musicWet); out.gain.value = q.gain; wet.gain.value = q.wet * q.gain;
    const seats = q.parts.map((part): Seat => {
      const k = SEAT[part.role]!, dry = c.createGain(), pan = c.createStereoPanner(), send = c.createGain(); dry.gain.value = k.v; pan.pan.value = k.pan; send.gain.value = k.wet;
      dry.connect(pan).connect(out); pan.connect(send).connect(wet); if (k.echo) { const e = c.createGain(); e.gain.value = k.echo * q.gain; dry.connect(e).connect(this.echo); }
      return { part, dry, i: 0 };
    });
    // Everything they will need, soonest first, to be worked out a little every frame.
    const todo: Deck['todo'] = [], seen = new Set<string>(), want = (i: Inst, m: number, s: number) => { const k = i + Math.round(m / 4); if (!seen.has(k)) { seen.add(k); todo.push({ i, m, s }); } };
    for (const n of q.parts.flatMap((p) => (p.inst === 'kit' ? [] : p.notes.map((x) => ({ i: p.inst as Inst, m: x.m, s: x.s + (p.fight ? LATER : 0) })))).sort((a, b) => a.s - b.s)) want(n.i, n.m, n.s);
    for (const i of ['mallet', 'harp', 'bell'] as const) for (const k of [1, 3, 5, 8, 10]) want(i, this.up(k, q), LATER);
    this.echo.delayTime.setTargetAtTime(Math.min(0.9, 45 / q.bpm), t, 0.05);
    this.deck = { id, score: q, out, wet, seats, step: 0, next: t + (was ? 0.5 : 0.15), todo };
  }
  private setWind(level: number): void {
    const c = this.ctx;
    if (!c) return;
    if (!this.wind) {
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      src.buffer = this.noise;
      src.loop = true;
      f.type = 'bandpass';
      f.frequency.value = 420;
      f.Q.value = 0.8;
      lfo.frequency.value = 0.11;
      lg.gain.value = 190;
      lfo.connect(lg).connect(f.frequency);
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.musicBus);
      src.start();
      lfo.start();
      this.wind = { src, g };
    }
    this.wind.g.gain.setTargetAtTime((level + (this.want.gale ?? 0)) * 0.16, c.currentTime, 1.2);
  }
  // ---- the room you are in ------------------------------------------------------------------------
  /** Rain on a roof, wind round the corner of it, and a wireless with somebody talking on it. Anything left out stops. */
  air(want: Air): void { const was = this.want.gale ?? 0; this.want = want; if (this.ctx) { this.rain(want.rain ?? 0); if (was || want.gale) this.setWind(this.now?.wind ?? 0); } }
  private rain(level: number): void {
    const c = this.ctx!;
    if (!this.drops) {
      if (!level) return;
      const src = c.createBufferSource(), hi = c.createBiquadFilter(), lo = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.noise; src.loop = true; src.playbackRate.value = 0.8;
      hi.type = 'highpass'; hi.frequency.value = 500; lo.type = 'lowpass'; lo.frequency.value = 3200;
      g.gain.value = 0; src.connect(hi).connect(lo).connect(g).connect(this.sfxBus); src.start();
      this.drops = g;
    }
    this.drops.gain.setTargetAtTime(level * 0.09, c.currentTime, 0.8);
  }
  /** Nobody can make out the words. It is the shape of somebody talking: a few syllables, a breath, a drop at the end. */
  private babble(t: number, as?: { f: number; n: number; v: number }): void {
    const r = (n: number) => { const x = Math.sin((t + n) * 1271.3) * 43758.5; return x - Math.floor(x); }, n = as?.n ?? 3 + Math.floor(r(1) * 7), who = as?.f ?? (r(2) < 0.5 ? 112 : 176), v = as?.v ?? 1;
    let at = t;
    for (let i = 0; i < n; i++) { const len = 0.09 + r(i + 5) * 0.12, f = who * (1.12 - (i / n) * 0.28 + r(i + 9) * 0.16); this.burst(at, len, 700 + r(i + 13) * 1400, 0.02 * v, 'bandpass'); this.tone(f, at, len, 'sawtooth', 0.012 * v, { a: 0.02, lp: 900 + r(i + 17) * 900, to: f * 0.94 }); at += len + 0.02 + r(i + 21) * 0.05; }
    if (!as) this.nextWord = at + 0.3 + r(3) * (r(4) < 0.25 ? 3.4 : 0.9);
  }
  /** Something small, a little way off, minding its own business. */
  private creature(k: Life, t: number): void {
    const r = Math.random, far = 0.35 + r() * 0.65, chirp = (f: number, at: number, len: number, to: number, v: number, type: OscillatorType = 'sine') => this.tone(f, at, len, type, v * far, { a: Math.min(0.012, len / 3), to: f * to }); let wait = 2 + r() * 5, at = t;
    if (k === 'birds') { const f = 2300 + r() * 1900, up = r() < 0.5 ? 1.28 : 0.78; for (let i = 2 + Math.floor(r() * 4); i; i--) { const len = 0.05 + r() * 0.05; chirp(f * (0.88 + r() * 0.24), at, len, up, 0.03); at += len + 0.03 + r() * 0.07; } }
    else if (k === 'crickets') { const f = 4100 + r() * 500; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) chirp(f, t + j * 0.42 + i * 0.034, 0.026, 1, 0.012); wait = 1.3 + r() * 2.4; }
    else if (k === 'gulls') { for (let i = 1 + Math.floor(r() * 3); i; i--) { chirp(1050 + r() * 200, at, 0.12, 1.5, 0.024, 'triangle'); chirp(1650, at + 0.1, 0.26, 0.62, 0.024, 'triangle'); at += 0.42 + r() * 0.2; } wait = 5 + r() * 9; }
    else if (k === 'frogs') { const f = 150 + r() * 90; for (let i = 2 + Math.floor(r() * 3); i; i--) { for (let j = 0; j < 4; j++) chirp(f, at + j * 0.03, 0.028, 1.2, 0.05, 'sawtooth'); at += 0.3 + r() * 0.15; } wait = 2.5 + r() * 5; }
    else if (k === 'drips') { const f = 800 + r() * 900; chirp(f, t, 0.07, 1.9, 0.05); if (r() < 0.4) chirp(f * 1.2, t + 0.17, 0.06, 1.8, 0.03); wait = 1 + r() * 4.5; }
    else if (k === 'chimes') { for (let i = 1 + Math.floor(r() * 4); i; i--) { this.note('bell', { m: this.up(1 + Math.floor(r() * 7)) + 12 }, at, 0.4, 0.07 * far, this.sfxBus); at += 0.1 + r() * 0.3; } wait = 4 + r() * 7; }
    else { for (let i = 1 + Math.floor(r() * 4); i; i--) { this.burst(at, 0.02 + r() * 0.02, 1500 + r() * 2600, 0.09 * far); at += 0.03 + r() * 0.16; } wait = 0.5 + r() * 2.6; }
    this.nextLife = at + wait;
  }
  /** One person, said out loud: as high as they are, and about as long as what they said. */
  speak(pitch: number, long: number, vol = 1): void { const c = this.ctx; if (c) this.babble(c.currentTime + 0.02, { f: 142 * pitch, n: Math.max(2, Math.min(14, Math.round(long / 5))), v: vol }); }
  /** Turns the tune down to a part of itself, and back up at 1. */
  duck(v: number): void { this.low = v; if (this.ctx) for (const g of [this.musicBus, this.musicWet]) g.gain.setTargetAtTime(this.vol.music * 2.4 * v, this.ctx.currentTime, 0.7); }
  /** Schedules a little ahead of time. Call every frame. */
  update(until?: number): void {
    const c = this.ctx, s = this.now;
    if (!c || !s) return;
    if (this.want.rain && !this.drops) this.rain(this.want.rain);
    if (this.want.radio && c.currentTime > this.nextWord) this.babble(c.currentTime + 0.03);
    if (this.want.crowd && c.currentTime > this.nextCrowd) { const k = this.want.crowd, x = Math.random(); this.babble(c.currentTime + 0.03, { f: 90 + x * x * 190, n: 3 + Math.floor(Math.random() * 8), v: 0.35 + 0.5 * Math.random() }); this.nextCrowd = c.currentTime + (0.16 + Math.random() * 0.5) / k; }
    if (this.want.life && c.currentTime > this.nextLife) this.creature(this.want.life, c.currentTime + 0.03);
    if (!this.wind && s.wind) this.setWind(s.wind);
    if (this.deck?.id !== this.song) this.seat(s, this.song);
    const d = this.deck!, horizon = until ?? c.currentTime + 0.22;
    // A few thousandths of a second at a time on the instruments, so that nothing on the screen ever waits for them. A slow machine has fewer frames to do it in, so each does more.
    this.live = until === undefined;
    if (this.live) {
      const t0 = performance.now(), spare = Math.max(4, Math.min(40, (t0 - this.seen) * 0.2)); this.seen = t0;
      while (d.todo.length && performance.now() - t0 < spare) if (prepare(c, d.todo[0]!.i, d.todo[0]!.m)) d.todo.shift();
    }
    if (d.next < c.currentTime - 0.3) d.next = c.currentTime + 0.02;
    while (d.next < horizon) {
      // Nobody starts until they’ve got what they need for the next two bars.
      if (this.live && d.step < s.steps && d.todo.length && d.todo[0]!.s < d.step + s.bar * 2) { d.next = c.currentTime + 0.12; break; }
      this.beat(d, d.next); d.next += 30 / s.bpm; d.step++;
    }
  }
  /** Everybody plays whatever they have for this step. */
  private beat(d: Deck, t: number): void {
    const q = d.score, at = d.step % q.steps, len = 30 / q.bpm, fight = this.combat > 0 || t - this.fought < 1.5;
    for (const s of d.seats) {
      if (at === 0) s.i = 0;
      for (const l = s.part.notes; s.i < l.length && l[s.i]!.s < at + 1; s.i++) {
        const n = l[s.i]!; if (n.s < at || (s.part.fight && !fight)) continue;
        // Nobody is a machine: a hair early or late, and a little louder or softer.
        const h = Math.sin((d.step + s.i * 7.7 + n.m) * 91.7) * 43758.5, r = h - Math.floor(h), late = (at % 2 ? q.swing * len : 0) + r * 0.009;
        const when = t + (n.s - at) * len + late, v = n.v * (0.92 + r * 0.16) * (s.part.fight ? 0.6 + this.combat * 0.4 : 1);
        if (s.part.inst === 'kit') this.hit(n.h!, when, v, s.dry, n.h === 'hat' || n.h === 'shaker' ? 0.96 + r * 0.1 : 1); else this.note(s.part.inst, n, when, n.n * len, v, s.dry);
      }
    }
  }
  private note(inst: Inst, n: Pick<Note, 'm'>, t: number, len: number, vol: number, to: AudioNode): void {
    const c = this.ctx!; if (this.live && !ready(c, inst, n.m)) { this.deck?.todo.unshift({ i: inst, m: n.m, s: LATER }); return; }
    const s = sound(c, inst, n.m), p = PLAY[inst], src = c.createBufferSource(), g = c.createGain(), v = vol * p.v, off = t + (p.ring ? Math.max(len, s.buf.duration) : Math.max(0.05, len * (s.loop ? 0.96 : 1)));
    src.buffer = s.buf; src.playbackRate.value = mtof(n.m) / s.f; if (s.loop) { src.loop = true; src.loopStart = s.loop[0]; src.loopEnd = s.loop[1]; }
    if (p.a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(p.a, len * 0.6)); } else g.gain.setValueAtTime(v, t);
    if (!p.ring) { g.gain.setValueAtTime(v, Math.max(t + Math.min(p.a, len * 0.6), off - 0.01)); g.gain.setTargetAtTime(0, off, p.r / 4); }
    src.connect(g).connect(to); src.start(t); src.stop(off + (p.ring ? 0.05 : p.r * 1.4));
  }
  /** A step of the chord that sounds like good news in whatever key is playing, somewhere a small bell would sit. */
  private up(k: number, q: Pick<Score, 'key' | 'mode'> | null = this.now): number {
    const mode = MODES[q?.mode ?? 'maj'], from = mode[2] === 4 || mode[4] !== 7 || mode[6] === 11 ? 0 : 2, deg = k - 1 + from; let m = (q?.key ?? 65) + mode[deg % 7]! + 12 * Math.floor(deg / 7), top = (q?.key ?? 65); while (top < 66) { top += 12; m += 12; } while (top > 77) { top -= 12; m -= 12; } return m;
  }
  /** Good news: a few notes in the same key as the tune, so they never argue with it. */
  private cheer(inst: Inst, steps: number[], gap: number, vol: number, at = 0): void { const c = this.ctx!, t = c.currentTime + at, was = this.live; this.live = false; steps.forEach((k, i) => this.note(inst, { m: this.up(k) }, t + i * gap, 0.4, vol * (0.85 + 0.15 * (i / Math.max(1, steps.length - 1))), this.sfxBus)); this.live = was; }
  private hit(h: Hit, t: number, vol: number, to: AudioNode, rate = 1): void {
    const c = this.ctx!, src = c.createBufferSource(), g = c.createGain(); src.buffer = strike(c, h); src.playbackRate.value = rate; g.gain.value = vol * LOUD[h]; src.connect(g).connect(to); src.start(t);
  }

  // ---- voices ------------------------------------------------------------
  private tone(f: number, t: number, len: number, type: OscillatorType, vol: number, o: { a?: number; to?: number; bus?: AudioNode; lp?: number; det?: number; vib?: number } = {}): void {
    const c = this.ctx!, g = c.createGain(), osc = c.createOscillator(), a = o.a ?? 0.004;
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let out: AudioNode = g;
    if (o.lp) {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = o.lp;
      g.connect(lp);
      out = lp;
    }
    osc.connect(g);
    if (o.det) {
      const b = c.createOscillator();
      b.type = type;
      b.frequency.value = f;
      b.detune.value = o.det;
      b.connect(g);
      b.start(t);
      b.stop(t + len + 0.02);
    }
    if (o.vib) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5;
      lg.gain.value = f * 0.004;
      l.connect(lg).connect(osc.frequency);
      l.start(t);
      l.stop(t + len);
    }
    const bus = o.bus ?? this.sfxBus;
    out.connect(bus);
    if (bus === this.echo) out.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }
  private burst(t: number, len: number, freq: number, vol: number, type: BiquadFilterType = 'bandpass', bus: AudioNode = this.sfxBus, to?: number): void {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise;
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
    f.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(bus);
    s.start(t, (t * 7.3) % 1.5, len + 0.05);
  }
  sfx(name: Sfx, vol = 1, pitch = 1): void {
    const c = this.ctx;
    if (!c || vol <= 0.02) return;
    const t = c.currentTime, prev = this.last.get(name) ?? -1;
    if (t - prev < 0.035) return;        // stop stacks of the same sound clipping
    this.last.set(name, t);
    const v = vol, p = pitch * (0.96 + ((t * 997) % 1) * 0.08);
    const T = (f: number, len: number, type: OscillatorType, vv: number, to?: number, at = 0) => this.tone(f * p, t + at, len, type, vv * v, { to: to ? to * p : undefined });
    const N = (len: number, f: number, vv: number, type: BiquadFilterType = 'bandpass', to?: number, at = 0) => this.burst(t + at, len, f * p, vv * v, type, this.sfxBus, to);
    const H = (h: Hit, vv: number, rate = 1, at = 0) => this.hit(h, t + at, vv * v, this.sfxBus, rate * p);
    switch (name) {
      case 'step': N(0.05, 700, 0.05, 'lowpass'); break;
      // A bell with some weight to it. A low pitch is one with the sea on top of it.
      case 'toll': for (const [f, len, vv] of [[196, 3.2, 0.17], [392.6, 2.2, 0.09], [466, 1.6, 0.06], [588, 1.2, 0.04], [1046, 0.5, 0.03]] as const) T(f, len, 'sine', vv); N(0.05, 1800, 0.05); break;
      case 'rustle': N(0.12, 3400, 0.05, 'bandpass', 2200); N(0.09, 4200, 0.03, 'bandpass', 3000, 0.07); break;
      case 'swing': N(0.13, 1400, 0.22, 'bandpass', 500); break;
      case 'swingHeavy': N(0.24, 900, 0.34, 'bandpass', 240); break;
      case 'hit': H('knock', 0.62, 1.35); T(190, 0.08, 'triangle', 0.16, 70); N(0.06, 2100, 0.26); break;
      case 'hitHeavy': H('taiko', 0.7, 1.5); H('snare', 0.55, 0.8); T(130, 0.2, 'triangle', 0.24, 42); N(0.14, 900, 0.36, 'lowpass'); break;
      case 'hurt': H('tom', 0.55, 0.9); T(280, 0.16, 'sawtooth', 0.1, 95); N(0.09, 700, 0.2); break;
      case 'kill': H('knock', 0.6, 0.8); H('snare', 0.4, 0.7); T(260, 0.26, 'triangle', 0.18, 48); N(0.32, 1500, 0.22, 'lowpass', 180); break;
      case 'shoot': T(760, 0.09, 'square', 0.12, 170); N(0.06, 2600, 0.2); break;
      case 'zap': T(1300, 0.13, 'sawtooth', 0.11, 210); T(1700, 0.08, 'square', 0.06, 500, 0.04); break;
      case 'burn': N(0.3, 600, 0.24, 'lowpass', 1500); break;
      case 'freeze': T(1900, 0.2, 'sine', 0.12, 2700); T(2500, 0.24, 'triangle', 0.06, 1700, 0.04); break;
      case 'acid': N(0.22, 1100, 0.16, 'bandpass', 2500); T(340, 0.18, 'sine', 0.1, 620); break;
      case 'boom': H('taiko', 1.1, 0.62); T(100, 0.48, 'sine', 0.38, 28); N(0.6, 900, 0.46, 'lowpass', 80); N(0.12, 3200, 0.2); break;
      case 'rail': T(2300, 0.34, 'sawtooth', 0.14, 70); N(0.2, 3200, 0.3); break;
      case 'shieldUp': T(320, 0.2, 'sine', 0.18, 720); break;
      case 'block': H('rim', 1.3, 0.62); T(520, 0.13, 'triangle', 0.2, 350); N(0.06, 3200, 0.14); break;
      case 'perfect': H('rim', 1.2, 0.9); this.cheer('bell', [5, 8], 0.05, 0.62 * v); break;
      case 'shieldBreak': T(600, 0.4, 'triangle', 0.2, 75); N(0.3, 3500, 0.26, 'highpass'); H('crash', 0.8, 1.3); break;
      case 'dodge': N(0.16, 520, 0.24, 'bandpass', 1500); break;
      case 'pickup': this.cheer('mallet', [5, 8], 0.06, 0.4 * v); break;
      case 'coin': this.cheer('bell', [8, 10], 0.055, 0.24 * v); N(0.03, 6500, 0.05, 'highpass'); break;
      case 'craft': H('knock', 0.55, 1.5); N(0.05, 2400, 0.16); H('knock', 0.6, 1.2, 0.15); N(0.05, 2400, 0.16, 'bandpass', undefined, 0.15); this.cheer('mallet', [5, 8], 0.07, 0.2 * v, 0.24); break;
      case 'upgrade': this.cheer('mallet', [1, 3, 5, 8, 10], 0.075, 0.34 * v); this.cheer('bell', [8], 0, 0.3 * v, 0.32); H('crash', 0.35, 1.2, 0.3); break;
      case 'heal': this.cheer('harp', [3, 5, 8, 10], 0.06, 0.13 * v); this.cheer('bell', [8], 0, 0.12 * v, 0.2); break;
      case 'ui': H('wood', 0.62, 1.25); break;
      case 'uiBack': H('wood', 0.62, 0.84); break;
      case 'uiBad': H('knock', 0.4, 0.85); H('knock', 0.36, 0.72, 0.09); break;
      case 'open': H('knock', 0.6, 1.1); N(0.09, 1300, 0.12); this.cheer('harp', [1, 3, 5, 8], 0.045, 0.11 * v, 0.05); break;
      case 'portal': T(90, 0.9, 'sawtooth', 0.14, 480); T(700, 0.9, 'sine', 0.14, 1900); N(0.9, 400, 0.24, 'bandpass', 3600); break;
      case 'portalOpen': T(130, 1.2, 'sine', 0.24, 60); N(1.1, 2600, 0.16, 'bandpass', 300); T(980, 0.7, 'sine', 0.08, 240); break;
      case 'dial': H('wood', 0.5, 1.6); T(880, 0.1, 'sine', 0.13); break;
      case 'talk': T(330, 0.035, 'triangle', 0.09); break;
      case 'quest': this.cheer('harp', [1, 3, 5, 8], 0.1, 0.18 * v); this.cheer('bell', [5, 8], 0.1, 0.3 * v, 0.3); break;
      case 'level': this.cheer('mallet', [1, 1, 3, 5, 8], 0.095, 0.38 * v); this.cheer('harp', [1, 3, 5, 8, 10], 0.03, 0.14 * v, 0.38); this.cheer('bell', [8], 0, 0.3 * v, 0.42); H('crash', 0.5, 1, 0.38); break;
      case 'bark': T(420, 0.09, 'sawtooth', 0.2, 190); N(0.07, 900, 0.22); T(380, 0.1, 'sawtooth', 0.18, 170, 0.17); break;
      case 'whine': T(900, 0.5, 'sine', 0.12, 520); break;
      case 'alert': T(500, 0.08, 'square', 0.1); T(750, 0.14, 'square', 0.1, undefined, 0.08); break;
      case 'quiet': T(70, 1.8, 'sine', 0.34, 38); T(74, 1.8, 'sine', 0.3, 41); break;
      case 'door': H('knock', 1.1, 0.7); N(0.1, 320, 0.3, 'lowpass'); break;
      case 'throw': N(0.2, 800, 0.16, 'bandpass', 1900); break;
      case 'kettle': T(700, 1.5, 'sine', 0.05, 1500, 0.3); T(1404, 1.5, 'sine', 0.03, 1520, 1.3); N(1.6, 2600, 0.05, 'bandpass', 4200, 0.2); break;
      case 'thunder': N(1.8, 260, 0.34, 'lowpass', 60); N(1.1, 180, 0.24, 'lowpass', 50, 0.5); T(58, 1.6, 'sine', 0.16, 30, 0.1); break;
      case 'growl': T(92, 0.55, 'sawtooth', 0.12, 70); T(97, 0.55, 'sawtooth', 0.1, 74, 0.03); N(0.5, 260, 0.14, 'lowpass'); break;
      case 'pulse': T(311, 0.8, 'sine', 0.2, 309); T(466, 0.9, 'triangle', 0.12, 462, 0.04); T(622, 1, 'sine', 0.1, 618, 0.08); break;
      case 'blink': T(300, 0.12, 'sine', 0.2, 1500); N(0.12, 900, 0.2, 'bandpass', 3600); T(1500, 0.12, 'triangle', 0.1, 420, 0.07); break;
      case 'catch': T(520, 0.1, 'triangle', 0.2, 1040); T(1040, 0.4, 'sine', 0.2, 1560, 0.06); N(0.18, 3000, 0.2, 'bandpass', 900, 0.05); break;
      case 'foldShot': T(180, 0.22, 'sawtooth', 0.12, 620); T(900, 0.18, 'sine', 0.12, 300); break;
      case 'fold': T(820, 0.42, 'sine', 0.2, 60); N(0.36, 2600, 0.24, 'bandpass', 180); break;
      case 'unfold': T(70, 0.34, 'sine', 0.24, 720); N(0.26, 240, 0.24, 'bandpass', 2600); break;
      case 'clank': H('rim', 1.3, 0.55); T(1240, 0.12, 'triangle', 0.1, 1130); T(1870, 0.1, 'triangle', 0.1, 1760); N(0.05, 4200, 0.22); break;
      case 'whirr': T(150, 0.12, 'sawtooth', 0.12, 330); N(0.08, 2600, 0.24, 'highpass'); T(2100, 0.05, 'square', 0.05, 900, 0.03); break;
      case 'hollow': T(96, 0.26, 'sine', 0.3, 52); T(388, 0.22, 'sine', 0.08, 372); break;
      case 'finish': H('taiko', 1, 1.1); H('snare', 0.7, 0.7); T(130, 0.34, 'triangle', 0.26, 34); N(0.3, 1200, 0.36, 'lowpass', 120); break;
      case 'tick': H('wood', 0.8, 1.7); break;
      case 'ajar': H('taiko', 0.7, 0.8); T(96, 1.5, 'sine', 0.28, 52); T(392, 1.2, 'triangle', 0.1, 588, 0.08); T(784, 1.3, 'sine', 0.07, 1176, 0.16); N(1.7, 420, 0.34, 'bandpass', 2400, 0.05); break;
      case 'groan': T(142, 0.75, 'sawtooth', 0.06, 98); T(88, 0.85, 'triangle', 0.24, 116, 0.05); T(1240, 0.1, 'sine', 0.05, 420, 0.42); N(0.1, 1900, 0.14, 'bandpass', 800, 0.42); break;
      case 'crack': H('rim', 0.9, 1.35); N(0.07, 3800, 0.24, 'highpass'); T(1500, 0.09, 'triangle', 0.1, 480); N(0.12, 900, 0.14, 'lowpass', undefined, 0.05); break;
      case 'splash': N(0.38, 1500, 0.4, 'lowpass', 280); N(0.3, 3400, 0.18, 'bandpass', 1200, 0.07); T(230, 0.22, 'sine', 0.18, 84); break;
      case 'break': H('wood', 1.1, 0.6); H('knock', 0.6, 1.2); N(0.2, 2100, 0.32, 'bandpass', 500); break;
    }
  }
  /** A tiny voice: each speaker has a pitch. */
  voice(pitch: number): void {
    this.sfx('talk', 1, pitch);
  }
}
export const audio = new Audio();
