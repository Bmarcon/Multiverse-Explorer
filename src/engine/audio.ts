// All sound is synthesised, so the game ships no audio files and needs no network.
import { Rng, hashStr } from './rng.ts';

export type Sfx =
  | 'step' | 'swing' | 'swingHeavy' | 'hit' | 'hitHeavy' | 'hurt' | 'kill' | 'shoot' | 'zap' | 'burn' | 'freeze' | 'acid' | 'boom' | 'rail'
  | 'shieldUp' | 'block' | 'perfect' | 'shieldBreak' | 'dodge' | 'pickup' | 'coin' | 'craft' | 'upgrade' | 'heal' | 'ui' | 'uiBack' | 'uiBad'
  | 'open' | 'portal' | 'portalOpen' | 'dial' | 'talk' | 'quest' | 'level' | 'bark' | 'whine' | 'alert' | 'quiet' | 'door' | 'throw' | 'break' | 'kettle' | 'thunder' | 'growl' | 'pulse' | 'rustle'
  | 'blink' | 'catch' | 'fold' | 'foldShot' | 'unfold' | 'clank' | 'whirr' | 'hollow' | 'finish' | 'tick';

export interface Song {
  root: number;            // midi note
  scale: number[];
  chords: number[][];      // scale degrees
  bpm: number;
  lead: OscillatorType;
  pad: number;             // pad level 0..1
  arp: number;             // arpeggio level
  drums: number;           // 0..1
  sparse: number;          // chance a melody step rests
  wind?: number;           // noise bed level
}
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], PHRYG = [0, 1, 3, 5, 7, 8, 10];
const C = (...r: number[]) => r.map((x) => [x, x + 2, x + 4]);
export const SONGS: Record<string, Song> = {
  title: { root: 57, scale: MINOR, chords: C(0, 5, 2, 6), bpm: 76, lead: 'triangle', pad: 0.9, arp: 0.6, drums: 0, sparse: 0.45, wind: 0.2 },
  garage: { root: 53, scale: MAJOR, chords: C(0, 5, 3, 4), bpm: 80, lead: 'triangle', pad: 0.7, arp: 0.4, drums: 0.35, sparse: 0.5 },
  citadel: { root: 55, scale: DORIAN, chords: C(0, 3, 0, 4), bpm: 98, lead: 'square', pad: 0.5, arp: 0.7, drums: 0.7, sparse: 0.35 },
  frost: { root: 60, scale: MINOR, chords: C(0, 5, 3, 4), bpm: 70, lead: 'sine', pad: 0.9, arp: 0.5, drums: 0.12, sparse: 0.5, wind: 0.55 },
  ash: { root: 50, scale: PHRYG, chords: C(0, 1, 0, 5), bpm: 84, lead: 'sawtooth', pad: 0.7, arp: 0.25, drums: 0.55, sparse: 0.55, wind: 0.35 },
  verdant: { root: 55, scale: MAJOR, chords: C(0, 3, 5, 4), bpm: 88, lead: 'triangle', pad: 0.6, arp: 0.7, drums: 0.3, sparse: 0.35 },
  fungal: { root: 52, scale: LYDIAN, chords: C(0, 1, 5, 1), bpm: 72, lead: 'sine', pad: 1, arp: 0.6, drums: 0.15, sparse: 0.45 },
  glass: { root: 54, scale: PHRYG, chords: C(0, 1, 4, 0), bpm: 78, lead: 'triangle', pad: 0.8, arp: 0.35, drums: 0.35, sparse: 0.5, wind: 0.45 },
  drowned: { root: 51, scale: DORIAN, chords: C(0, 6, 3, 0), bpm: 74, lead: 'sine', pad: 0.9, arp: 0.6, drums: 0.2, sparse: 0.45, wind: 0.3 },
  meadow: { root: 57, scale: MAJOR, chords: C(0, 4, 5, 3), bpm: 92, lead: 'triangle', pad: 0.5, arp: 0.65, drums: 0.35, sparse: 0.3 },
  crystal: { root: 59, scale: LYDIAN, chords: C(0, 4, 1, 5), bpm: 82, lead: 'sine', pad: 0.8, arp: 0.9, drums: 0.15, sparse: 0.4 },
  city: { root: 48, scale: MINOR, chords: C(0, 3, 5, 6), bpm: 66, lead: 'triangle', pad: 0.8, arp: 0.2, drums: 0.15, sparse: 0.65, wind: 0.4 },
  neon: { root: 50, scale: MINOR, chords: C(0, 5, 2, 6), bpm: 104, lead: 'square', pad: 0.8, arp: 0.9, drums: 0.8, sparse: 0.4 },
  reef: { root: 53, scale: LYDIAN, chords: C(0, 4, 1, 3), bpm: 68, lead: 'sine', pad: 1, arp: 0.8, drums: 0.08, sparse: 0.45, wind: 0.25 },
  autumn: { root: 57, scale: [0, 2, 3, 7, 8, 12, 14], chords: C(0, 3, 1, 4), bpm: 76, lead: 'triangle', pad: 0.6, arp: 0.5, drums: 0.25, sparse: 0.42, wind: 0.2 },
  sky: { root: 60, scale: LYDIAN, chords: C(0, 1, 4, 3), bpm: 90, lead: 'triangle', pad: 0.8, arp: 0.8, drums: 0.25, sparse: 0.35, wind: 0.5 },
  bloom: { root: 58, scale: MAJOR, chords: C(0, 3, 1, 4), bpm: 100, lead: 'triangle', pad: 0.5, arp: 0.8, drums: 0.45, sparse: 0.28 },
  bone: { root: 50, scale: [0, 2, 3, 5, 7, 8, 11], chords: C(0, 3, 4, 0), bpm: 112, lead: 'triangle', pad: 0.5, arp: 0.6, drums: 0.5, sparse: 0.32 },
  deep: { root: 46, scale: PHRYG, chords: C(0, 1, 3, 0), bpm: 62, lead: 'sine', pad: 1, arp: 0.35, drums: 0.12, sparse: 0.6, wind: 0.5 },
  arena: { root: 52, scale: DORIAN, chords: C(0, 3, 4, 6), bpm: 128, lead: 'square', pad: 0.5, arp: 0.8, drums: 0.9, sparse: 0.3 },
  circus: { root: 55, scale: MAJOR, chords: C(0, 4, 0, 3), bpm: 126, lead: 'square', pad: 0.4, arp: 0.8, drums: 0.5, sparse: 0.15 },
  lonely: { root: 52, scale: MINOR, chords: C(0, 0, 5, 3), bpm: 56, lead: 'sine', pad: 0.7, arp: 0, drums: 0, sparse: 0.8, wind: 0.6 },
  midnight: { root: 47, scale: MINOR, chords: C(0, 5, 0, 3), bpm: 60, lead: 'sine', pad: 1, arp: 0.25, drums: 0, sparse: 0.7, wind: 0.5 },
  mirror: { root: 57, scale: [0, 2, 3, 6, 7, 8, 11], chords: C(0, 4, 0, 1), bpm: 80, lead: 'triangle', pad: 0.7, arp: 0.8, drums: 0.1, sparse: 0.55 },
  sleeping: { root: 55, scale: MAJOR, chords: C(0, 3, 0, 4), bpm: 46, lead: 'sine', pad: 0.9, arp: 0.2, drums: 0, sparse: 0.7, wind: 0.2 },
  quiet: { root: 45, scale: PHRYG, chords: C(0, 1, 0, 1), bpm: 52, lead: 'sine', pad: 0.9, arp: 0, drums: 0, sparse: 0.85, wind: 0.8 },
  boss: { root: 50, scale: PHRYG, chords: C(0, 5, 1, 4), bpm: 138, lead: 'sawtooth', pad: 0.6, arp: 0.9, drums: 1, sparse: 0.25 },
  ending: { root: 57, scale: MAJOR, chords: C(0, 4, 5, 3), bpm: 68, lead: 'triangle', pad: 1, arp: 0.7, drums: 0, sparse: 0.3 },
};

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class Audio {
  ctx: BaseAudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private echo!: DelayNode;
  private vol = { music: 0.6, sfx: 0.8 };
  private song = '';
  private now: Song | null = null;
  private isBoss = false;
  private nextStep = 0;
  private step = 0;
  private melody: (number | null)[] = [];
  private combat = 0;
  private wind: { src: AudioBufferSourceNode; g: GainNode } | null = null;
  private last = new Map<string, number>();
  private want: { rain?: number; radio?: boolean; gale?: number; crowd?: number } = {};
  private drops: GainNode | null = null;
  private nextWord = 0;
  private nextCrowd = 0;
  private low = 1;

  /** Must be called from a user gesture on mobile. */
  unlock(ctx?: BaseAudioContext): void {
    if (!this.ctx) {
      const AC = ctx ? null : window.AudioContext;
      if (!ctx && !AC) return;
      this.ctx = ctx ?? new AC!({ latencyHint: 'interactive' });
      this.build();
    }
    if ('resume' in this.ctx && this.ctx.state === 'suspended') void (this.ctx as AudioContext).resume();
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
    this.nextStep = c.currentTime + 0.1;
  }
  setVolumes(music: number, sfx: number): void {
    this.vol = { music, sfx };
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(music * 2.4 * this.low, this.ctx.currentTime, 0.1);
    this.sfxBus.gain.setTargetAtTime(sfx * 0.9, this.ctx.currentTime, 0.02);
  }

  // ---- music -------------------------------------------------------------
  /** Every number has its own tune: the seed picks the key, the pace and the melody. */
  play(name: string, seed = 0): void {
    const id = name + ':' + seed;
    if (this.song === id) return;
    this.song = id;
    this.step = 0;
    const base = SONGS[name];
    if (!base) return;
    const r = new Rng((hashStr(name) + seed) >>> 0), s: Song = seed ? { ...base, root: base.root + r.int(-3, 3), bpm: Math.round(base.bpm * r.range(0.92, 1.09)) } : base;
    this.now = s; this.isBoss = name === 'boss';
    // A phrase plus an answer: bars 1-2 repeat with a changed ending, so it feels written.
    const phrase: (number | null)[] = [];
    let deg = 4;
    for (let i = 0; i < 16; i++) {
      if (r.chance(s.sparse) && i % 8 !== 0) { phrase.push(null); continue; }
      deg = Math.max(0, Math.min(11, deg + r.pick([-2, -1, -1, 0, 1, 1, 2, 3])));
      phrase.push(deg);
    }
    const answer = phrase.map((n, i) => (i < 11 ? n : n === null ? null : Math.max(0, n - 2)));
    answer[15] = 0;
    this.melody = [...phrase, ...answer];
    this.setWind(s.wind ?? 0);
  }
  /** 0 calm, 1 full combat: adds drums and drive without changing the tune. */
  setCombat(v: number): void {
    this.combat = v;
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
  air(want: { rain?: number; radio?: boolean; gale?: number; crowd?: number }): void { const was = this.want.gale ?? 0; this.want = want; if (this.ctx) { this.rain(want.rain ?? 0); if (was || want.gale) this.setWind(this.now?.wind ?? 0); } }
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
  /** One person, said out loud: as high as they are, and about as long as what they said. */
  speak(pitch: number, long: number, vol = 1): void { const c = this.ctx; if (c) this.babble(c.currentTime + 0.02, { f: 142 * pitch, n: Math.max(2, Math.min(14, Math.round(long / 5))), v: vol }); }
  /** Turns the tune down to a part of itself, and back up at 1. */
  duck(v: number): void { this.low = v; if (this.ctx) this.musicBus.gain.setTargetAtTime(this.vol.music * 2.4 * v, this.ctx.currentTime, 0.7); }
  /** Schedules a little ahead of time. Call every frame. */
  update(until?: number): void {
    const c = this.ctx, s = this.now;
    if (!c || !s) return;
    if (this.want.rain && !this.drops) this.rain(this.want.rain);
    if (this.want.radio && c.currentTime > this.nextWord) this.babble(c.currentTime + 0.03);
    if (this.want.crowd && c.currentTime > this.nextCrowd) { const k = this.want.crowd, x = Math.random(); this.babble(c.currentTime + 0.03, { f: 90 + x * x * 190, n: 3 + Math.floor(Math.random() * 8), v: 0.35 + 0.5 * Math.random() }); this.nextCrowd = c.currentTime + (0.16 + Math.random() * 0.5) / k; }
    if (!this.wind && s.wind) this.setWind(s.wind);
    const horizon = until ?? c.currentTime + 0.16;
    if (this.nextStep < c.currentTime - 0.3) this.nextStep = c.currentTime + 0.02;
    while (this.nextStep < horizon) {
      this.tick(s, this.nextStep);
      this.nextStep += 60 / s.bpm / 2;
      this.step++;
    }
  }
  private tick(s: Song, t: number): void {
    const st = this.step, bar = Math.floor(st / 8) % s.chords.length, chord = s.chords[bar]!, beat = st % 8;
    const note = (deg: number, oct = 0) => s.root + s.scale[((deg % 7) + 7) % 7]! + 12 * (Math.floor(deg / 7) + oct);
    const len = 60 / s.bpm / 2;
    if (beat === 0 && s.pad) for (const d of chord) this.tone(mtof(note(d)), t, len * 8.4, 'triangle', 0.05 * s.pad, { a: 0.5, bus: this.musicBus, lp: 1100, det: 7 });
    if (beat === 0 || beat === 5) this.tone(mtof(note(chord[0]!, -2)), t, len * 2.6, 'triangle', 0.17, { a: 0.012, bus: this.musicBus, lp: 520 });
    if (s.arp && st % 2 === 0) this.tone(mtof(note(chord[(st / 2) % 3]!, 1)), t, len * 1.5, 'sine', 0.045 * s.arp, { a: 0.006, bus: this.echo });
    // The melody sits out every third pass, which leaves room to breathe.
    const pass = Math.floor(st / 32) % 3, m = this.melody[st % 32];
    if (pass !== 2 && m !== null && m !== undefined) this.tone(mtof(note(m, 0)), t, len * 1.7, s.lead, s.lead === 'sawtooth' ? 0.03 : s.lead === 'square' ? 0.028 : 0.075, { a: 0.02, bus: this.echo, lp: 2000, vib: 5 });
    const dr = Math.max(s.drums, this.combat);
    if (dr > 0) {
      if (beat === 0 || (dr > 0.6 && beat === 5)) this.kick(t, 0.3 * dr);
      if (beat === 4) this.burst(t, 0.1, 1700, 0.13 * dr, 'bandpass', this.musicBus);
      if (dr > 0.25 && st % 2 === 1) this.burst(t, 0.03, 7000, 0.035 * dr, 'highpass', this.musicBus);
    }
    if (this.combat > 0.4 && !this.isBoss) this.tone(mtof(note(chord[0]!, -1)), t, len * 0.8, 'sawtooth', 0.03 * this.combat, { a: 0.004, bus: this.musicBus, lp: 900 });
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
  private kick(t: number, vol: number): void {
    this.tone(120, t, 0.16, 'sine', vol, { to: 42, a: 0.002, bus: this.musicBus });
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
    switch (name) {
      case 'step': N(0.05, 700, 0.05, 'lowpass'); break;
      case 'rustle': N(0.12, 3400, 0.05, 'bandpass', 2200); N(0.09, 4200, 0.03, 'bandpass', 3000, 0.07); break;
      case 'swing': N(0.13, 1400, 0.22, 'bandpass', 500); break;
      case 'swingHeavy': N(0.24, 900, 0.34, 'bandpass', 240); break;
      case 'hit': T(210, 0.09, 'square', 0.12, 80); N(0.07, 1900, 0.28); break;
      case 'hitHeavy': T(150, 0.2, 'square', 0.18, 42); N(0.16, 900, 0.42, 'lowpass'); break;
      case 'hurt': T(300, 0.17, 'sawtooth', 0.14, 95); N(0.1, 700, 0.2); break;
      case 'kill': T(260, 0.3, 'square', 0.13, 48); N(0.32, 1500, 0.24, 'lowpass', 180); break;
      case 'shoot': T(760, 0.09, 'square', 0.12, 170); N(0.06, 2600, 0.2); break;
      case 'zap': T(1300, 0.13, 'sawtooth', 0.11, 210); T(1700, 0.08, 'square', 0.06, 500, 0.04); break;
      case 'burn': N(0.3, 600, 0.24, 'lowpass', 1500); break;
      case 'freeze': T(1900, 0.2, 'sine', 0.12, 2700); T(2500, 0.24, 'triangle', 0.06, 1700, 0.04); break;
      case 'acid': N(0.22, 1100, 0.16, 'bandpass', 2500); T(340, 0.18, 'sine', 0.1, 620); break;
      case 'boom': T(100, 0.48, 'sine', 0.45, 28); N(0.5, 900, 0.5, 'lowpass', 90); break;
      case 'rail': T(2300, 0.34, 'sawtooth', 0.14, 70); N(0.2, 3200, 0.3); break;
      case 'shieldUp': T(320, 0.2, 'sine', 0.18, 720); break;
      case 'block': T(520, 0.13, 'triangle', 0.24, 350); N(0.06, 3200, 0.14); break;
      case 'perfect': T(880, 0.35, 'triangle', 0.22); T(1320, 0.42, 'sine', 0.18, undefined, 0.05); break;
      case 'shieldBreak': T(600, 0.4, 'sawtooth', 0.18, 75); N(0.3, 3500, 0.3, 'highpass'); break;
      case 'dodge': N(0.16, 520, 0.24, 'bandpass', 1500); break;
      case 'pickup': T(660, 0.08, 'triangle', 0.18); T(990, 0.12, 'triangle', 0.18, undefined, 0.06); break;
      case 'coin': T(1180, 0.07, 'square', 0.07); T(1570, 0.16, 'square', 0.07, undefined, 0.06); break;
      case 'craft': N(0.05, 2400, 0.26); T(420, 0.08, 'square', 0.1); N(0.05, 2400, 0.26, 'bandpass', undefined, 0.14); T(630, 0.16, 'square', 0.1, undefined, 0.14); break;
      case 'upgrade': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.24, 'triangle', 0.18, undefined, i * 0.08)); break;
      case 'heal': [440, 554, 659].forEach((f, i) => T(f, 0.26, 'sine', 0.18, undefined, i * 0.06)); break;
      case 'ui': T(620, 0.04, 'square', 0.06); break;
      case 'uiBack': T(420, 0.06, 'square', 0.06, 300); break;
      case 'uiBad': T(180, 0.14, 'square', 0.1, 130); break;
      case 'open': T(300, 0.1, 'triangle', 0.16, 460); N(0.08, 1200, 0.12); break;
      case 'portal': T(90, 0.9, 'sawtooth', 0.14, 480); T(700, 0.9, 'sine', 0.14, 1900); N(0.9, 400, 0.24, 'bandpass', 3600); break;
      case 'portalOpen': T(130, 1.2, 'sine', 0.24, 60); N(1.1, 2600, 0.16, 'bandpass', 300); T(980, 0.7, 'sine', 0.08, 240); break;
      case 'dial': T(700, 0.06, 'sine', 0.14); T(1050, 0.06, 'sine', 0.1); break;
      case 'talk': T(330, 0.035, 'triangle', 0.09); break;
      case 'quest': [587, 740, 880].forEach((f, i) => T(f, 0.3, 'triangle', 0.17, undefined, i * 0.11)); break;
      case 'level': [392, 523, 659, 784, 1047].forEach((f, i) => T(f, 0.34, 'square', 0.07, undefined, i * 0.09)); break;
      case 'bark': T(420, 0.09, 'sawtooth', 0.2, 190); N(0.07, 900, 0.22); T(380, 0.1, 'sawtooth', 0.18, 170, 0.17); break;
      case 'whine': T(900, 0.5, 'sine', 0.12, 520); break;
      case 'alert': T(500, 0.08, 'square', 0.1); T(750, 0.14, 'square', 0.1, undefined, 0.08); break;
      case 'quiet': T(70, 1.8, 'sine', 0.34, 38); T(74, 1.8, 'sine', 0.3, 41); break;
      case 'door': N(0.1, 320, 0.4, 'lowpass'); T(140, 0.12, 'triangle', 0.2, 90); break;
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
      case 'clank': T(1240, 0.12, 'square', 0.07, 1130); T(1870, 0.1, 'triangle', 0.1, 1760); N(0.05, 4200, 0.26); break;
      case 'whirr': T(150, 0.12, 'sawtooth', 0.12, 330); N(0.08, 2600, 0.24, 'highpass'); T(2100, 0.05, 'square', 0.05, 900, 0.03); break;
      case 'hollow': T(96, 0.26, 'sine', 0.3, 52); T(388, 0.22, 'sine', 0.08, 372); break;
      case 'finish': T(130, 0.34, 'square', 0.16, 34); N(0.3, 1200, 0.4, 'lowpass', 120); T(660, 0.3, 'triangle', 0.1, 330, 0.02); break;
      case 'tick': T(1500, 0.03, 'square', 0.09); N(0.02, 5000, 0.12); break;
      case 'break': N(0.2, 2100, 0.36, 'bandpass', 500); T(240, 0.1, 'square', 0.1, 90); break;
    }
  }
  /** A tiny voice: each speaker has a pitch. */
  voice(pitch: number): void {
    this.sfx('talk', 1, pitch);
  }
}
export const audio = new Audio();
