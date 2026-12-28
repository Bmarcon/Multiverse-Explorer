// The running game: one object that every system shares.
import { audio } from '../engine/audio.ts';
import { input } from '../engine/input.ts';
import { damp, dist, TAU } from '../engine/math.ts';
import { store, vibrate } from '../engine/storage.ts';
import { ITEMS } from '../content/items.ts';
import type { Force } from '../content/forces.ts';
import type { Status } from '../content/weapons.ts';
import { FlowField, GameMap, TILE, type Building, type Prop } from '../world/map.ts';
import type { Does, Wedge } from '../world/wedges.ts';
import { profile, type WorldProfile, rareOf, secretOf, secretly, type Rare } from '../world/profile.ts';
import type { Person } from '../world/people.ts';
import { Actor } from './actor.ts';
import * as S from './state.ts';
import { rule } from './rare/rules.ts';

/** A door somebody’s propped open: a round piece of another world, for as long as it lasts. */
export interface Ajar extends Wedge {
  seed: number; x: number; y: number;
  /** Which way the gun was pointing, a number that gives the edge its own shape, how long it’s been there, and how far open it is. */
  an: number; s: number; t: number; k: number;
  /** The squares it covers that haven’t gone back yet. `d` is how far they are from the middle, and "at" how far along they are the way the gun was pointing. */
  cells: { i: number; x: number; y: number; d: number; at: number; ice: boolean; bare?: boolean; /** How high it is, if there’s a tide in there, and whether it was water to begin with. */ sea?: number; lake?: boolean }[];
  /** The tide: how high every square is, and where the water’s got to. */
  sea?: { h: Float32Array; W: number; X0: number; Y0: number; lv: number; up: boolean; rung?: boolean };
  /** Where you could walk to before it opened. Only if there’s ice in it, or the water’s drawn back, since nothing else makes a floor. */
  home?: FlowField;
  /** Squares that have gone back since the picture was last touched up. */
  lost: { x: number; y: number }[];
  groan: number; bite: number; said: number;
  /** When each thing it does is next due, when you can next be stung, and how much it’s taken off a guardian. */
  next?: Partial<Record<Does, number>>; zap?: number; spent?: number;
}
export interface Speaker { name: string; portrait: string; pitch: number; actor?: Actor; /** What they’re wearing, if they aren’t in the room to be looked at. */ hue?: number }
export interface Choice { t: string; tag?: string; off?: string; v?: string }
export interface Ui {
  say(who: Speaker | null, text: string, o?: { emote?: number }): Promise<void>;
  choose(choices: Choice[], prompt?: string): Promise<number>;
  toast(text: string, icon?: number): void;
  banner(title: string, sub?: string): void;
  picture(id: string, lines: string[]): Promise<void>;
  open(panel: string, arg?: unknown): Promise<unknown>;
  fade(on: boolean, color?: string): Promise<void>;
  endTalk(): void;
  hud(): void;
  modal(): boolean;
}
export interface Shot { x: number; y: number; vx: number; vy: number; life: number; dmg: number; team: 'player' | 'foe'; sprite: number; r: number; pierce: number; hit: Set<number>; status?: [Status, number]; home?: boolean; back?: Actor; t: number; boom?: number; tint?: string; from?: Actor; /** What it does to things, when that isn’t what your weapon does. */ by?: Force; heavy?: boolean; root?: boolean; orbit?: number; z: number; proof?: boolean; on?: (a: Actor) => void; /** It’s been through a prism, and it only does that once. */ split?: boolean; /** Whoever fired it, if that was one of them. */ own?: Actor }
export interface Zone { x: number; y: number; r: number; life: number; max: number; kind: 'fire' | 'acid' | 'frost' | 'hush'; team: 'player' | 'foe'; dmg: number; tick: number; /** Whose it is if it’s nobody’s: a ring sees to its own. */ on?: (z: Zone) => void }
export interface Tele { shape: 'circle' | 'line' | 'cone'; x: number; y: number; r: number; ang: number; w: number; t: number; dur: number; foe: boolean; by?: Actor; /** Whoever put it there, even when it doesn’t move about with them. */ own?: Actor }
export interface Wave { x: number; y: number; r: number; speed: number; max: number; dmg: number; hit: boolean; status?: [Status, number]; color: string }
export interface Fx { sprite?: string; anim?: number; x: number; y: number; vx: number; vy: number; g: number; t: number; dur: number; size: number; color: string; rot?: number; scale?: number; grow?: number; tint?: string; flip?: boolean; ground?: boolean; /** The mark a swing leaves: whose, from where to where, how far out, and how thick. From and to being the same makes it a thrust. */ sweep?: { a: Actor; from: number; to: number; r: number; w: number } }
export interface Pickup { id: string; n: number; x: number; y: number; vx: number; vy: number; t: number; z: number; vz: number; left?: boolean }
export interface FloatText { text: string; x: number; y: number; t: number; color: string; big?: boolean; /** How long it stays, and how far it drifts to one side meanwhile. */ dur?: number; dx?: number }
export type SceneKind = 'garage' | 'citadel' | 'world' | 'interior' | 'under';

/** Damaged files are put aside under these names. The first is never written over. */
const ASIDE = ['bad', 'worse', 'worst'] as const;
export type SlotState = 'empty' | 'ok' | 'corrupt' | 'newer' | 'unreadable' | 'failed' | 'missing';
export class Game {
  save!: S.Save;
  set: S.Settings = { ...S.DEFAULTS };
  ui!: Ui;
  kind: SceneKind = 'garage';
  seed = -1;
  map!: GameMap;
  prof: WorldProfile | null = null;
  d: S.WorldDelta | null = null;
  people: Person[] = [];
  actors: Actor[] = [];
  player!: Actor;
  flow!: FlowField;
  flowT = 0;
  shots: Shot[] = []; zones: Zone[] = []; teles: Tele[] = []; waves: Wave[] = []; fx: Fx[] = []; pickups: Pickup[] = []; texts: FloatText[] = [];
  cam = { x: 0, y: 0, shake: 0, kx: 0, ky: 0, lead: { x: 0, y: 0 }, focus: null as { x: number; y: number } | null };
  time = 0; hitstop = 0; combatT = 0; busy = 0; recallT = -1; recallTo = -1; portal: { x: number; y: number; t: number; closing: boolean } | null = null;
  /** The doorway you fired. `t` counts from when it finished opening. */
  door: { x: number; y: number; to: number; t: number; open: boolean; clear: boolean } | null = null;
  /** Doors left ajar here. There’s one, or for a moment two, when a new one’s opening and the last is on its way out. */
  ajar: Ajar[] = [];
  /** You’ve opened one since you got here, so you may be standing somewhere nobody could have walked to. */
  wedged = false;
  /** Something big has just noticed you: a look at it, and its name. */
  look: { a: Actor; t: number } | null = null;
  gloom = 0; meter: { label: string; v: number; bad?: boolean } | null = null;
  slow = 0;                                                // seconds of slowed time left
  minute = 0; minuteHurt = 0;                              // the Borrowed Minute: what is left of it, and what a guardian has taken in it
  deep: { poi: string; pi: number; depth: number; order: number[]; levers: number; lit: number[]; boss: string; seen: Set<number> } | null = null;
  buffs = { stim: 0, cell: 0, stew: 0, dash: 0, cover: 0, phase: 0 };
  cds = { special: 0, item: 0, aid: 0, rift: 0, tool: 0 };
  target: { prop?: Prop; actor?: Actor; building?: Building; label: string; run?: () => void } | null = null;
  inside: { seed: number; building: Building; back: { x: number; y: number } } | null = null;
  boss: Actor | null = null;
  outside: { map: GameMap; actors: Actor[]; people: Person[]; pickups?: Pickup[] } | null = null;
  spawned = new Set<number>(); spawnedOut: Set<number> | null = null;
  waits: { t: number; ok: () => void }[] = [];
  autosaveT = 0; dead = false; ringOpen = false; resumed = false; liveScene = false; talking: Actor | null = null;
  view = { w: 480, h: 270 };
  /** Systems register here so that files stay independent. */
  /** `work` is for anything that counts as having done something where you are: gathered it, opened it, put it right. */
  hooks = { work: [] as ((n: number) => void)[], kill: [] as ((a: Actor) => void)[], enter: [] as (() => void)[], /** The few that still count when there’s no town to arrive in. */ road: [] as (() => void)[], under: [] as (() => void)[], tick: [] as ((dt: number) => void)[], pickup: [] as ((id: string, n: number) => void)[], end: [] as (() => void)[] };

  worked(n: number): void { for (const f of this.hooks.work) f(n); }

  /** Set by the renderer: is there a sprite with this name? */
  known: (sprite: string) => boolean = () => true;
  law(id: string): boolean { return this.prof?.law === id; }
  wears(id: string): boolean { return S.wears(this.save, id); }
  get hour(): number { if (this.kind === 'world' || this.kind === 'interior') { if (this.prof?.rare === 'midnight') return 0; if (this.prof?.rare === 'still' && this.d && !this.d.flags.ran) return 15 + 56 / 60; if (this.map?.loop) return this.d?.flags.met ? 16.02 : 15 + 51 / 60; if (this.prof?.law === 'night') return 21.5; if (this.prof?.law === 'noon') return 12; } return ((this.save.clock / 60 + (this.kind === 'world' || this.kind === 'interior' ? (this.prof?.night ?? 0) - 19 : 0)) % 24 + 24) % 24; }
  get night(): boolean { const h = this.hour; return h < 6 || h >= 20; }
  get danger(): number { return (this.prof?.danger ?? 1) + (this.kind === 'under' && this.deep ? (this.deep.depth - 1) * 1.5 : 0); }
  private lit = new Map<number, WorldProfile>(); private odd = new Map<number, Rare | null>(); private strange = new Map<number, WorldProfile>();
  /** A silent world that somebody answered has people in it again. */
  profile(seed: number): WorldProfile {
    const p = profile(seed, this.save?.zero ?? -1);
    if (!this.save?.lit.includes(seed)) {
      if (secretOf(seed) && this.save && seed !== this.save.zero && !this.save.plain?.includes(seed)) return secretly(seed);
      // The needle does not settle on some of them. One you knew before anybody had heard of such a thing stays as it was.
      let k = this.odd.get(seed); if (k === undefined) this.odd.set(seed, (k = this.save && seed !== this.save.zero && !this.save.plain?.includes(seed) ? rareOf(seed) ?? null : null));
      if (!k) return p;
      let q = this.strange.get(seed); if (!q) this.strange.set(seed, (q = { ...p, rare: k })); return q;
    }
    let q = this.lit.get(seed);
    if (!q) this.lit.set(seed, (q = { ...p, state: 'village', hush: false, people: 6 }));
    return q;
  }

  // ---- small helpers everyone uses
  toast(t: string, icon?: number): void { this.ui.toast(t, icon); }
  /** Words go straight up and stay long enough to be read. Numbers are quicker, and go off to alternate sides, so that a fast weapon does not bury anybody in them. */
  float(x: number, y: number, text: string, color = '#fff', big = false): void {
    const n = /^\+?\d+$/.test(text); this.texts.push({ text, x: x + (Math.random() - 0.5) * 8, y, t: 0, color, big, dur: n ? (big ? 0.85 : 0.7) : 0.95, ...(n ? { dx: (this.side = -this.side) * (12 + Math.random() * 12) } : {}) }); if (this.texts.length > 40) this.texts.shift();
  }
  private side = 1;
  /** With a direction, the picture is knocked that way first. */
  shake(n: number, dx = 0, dy = 0): void { this.cam.shake = Math.min(12, Math.max(this.cam.shake, n * this.set.shake)); if (dx || dy) { const k = Math.min(7, n * 1.1 * this.set.shake), m = Math.hypot(dx, dy); this.cam.kx = (dx / m) * k; this.cam.ky = (dy / m) * k; } if (n > 3) { const ms = Math.min(40, n * 5); if (input.source !== 'pad') vibrate(ms); else if (this.set.haptics) input.rumble(ms); } }
  sfx(name: Parameters<typeof audio.sfx>[0], x?: number, y?: number, pitch = 1): void {
    let v = 1;
    if (x !== undefined && this.player) v = Math.max(0, 1 - dist(x, y!, this.player.x, this.player.y) / 420);
    audio.sfx(name, v, pitch); rule.noise?.(name, v);
  }
  sparks(x: number, y: number, n: number, color: string, sp = 90, g = 160, size = 2): void {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); this.addFx({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g, dur: 0.25 + Math.random() * 0.35, size: size * (0.6 + Math.random() * 0.8), color }); }
  }
  /** A swing, seen in the air. `dir` is which way round it goes, and 0 goes straight in. */
  swoosh(a: Actor, r: number, arc: number, color: string, o: { dir?: number; w?: number; dur?: number; ang?: number } = {}): void {
    const an = o.ang ?? Math.atan2(a.fy, a.fx), dir = o.dir ?? 1, h = Math.min(Math.PI, arc / 2 + 0.15) * dir;
    this.addFx({ x: a.x, y: a.y, dur: o.dur ?? 0.2, color, sweep: { a, from: an - h, to: an + h, r, w: o.w ?? Math.min(22, r * 0.34) } });
  }
  addFx(o: Partial<Fx> & { x: number; y: number; dur: number }): void { if (this.fx.length < 420) this.fx.push({ vx: 0, vy: 0, g: 0, t: 0, size: 2, color: '#fff', ...o }); }
  drop(id: string, n: number, x: number, y: number): void {
    const a = Math.random() * TAU, v = 30 + Math.random() * 40;
    this.pickups.push({ id, n, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, z: 6, vz: 90 });
  }
  /** Bag first. What does not fit stays on the ground, so loot is never silently lost. */
  gain(id: string, n: number, quiet = false): number {
    if (id === 'credits') { if (this.wears('washer')) n = Math.round(n * 1.25); this.save.credits += n; if (!quiet) this.toast(`+${n} Rift Credits`, 36); this.sfx('coin'); return 0; }
    const left = S.give(this.save, id, n), got = n - left;
    if (got > 0) { if (!quiet) this.toast(`${ITEMS[id]!.name} × ${got}`, ITEMS[id]!.icon); this.hooks.pickup.forEach((h) => h(id, got)); }
    if (left > 0 && !quiet) this.toast('Bag full', 1);
    return left;
  }
  /** For what you were promised or paid for. Bag, then shelves, then kept for you until there is room. Never the floor. */
  award(id: string, n: number): void {
    const over = id === 'credits' ? (this.gain(id, n), 0) : S.give(this.save, id, n), got = n - over; if (id === 'credits') return;
    if (got > 0) { this.toast(`${ITEMS[id]!.name} × ${got}`, ITEMS[id]!.icon); this.hooks.pickup.forEach((h) => h(id, got)); }
    if (!over) return;
    const owed = S.owed(this.save, id), left = S.deliver(this.save, id, over) - owed;
    if (left < over) this.toast(`Bag full · ${ITEMS[id]!.name} × ${over - Math.max(0, left)} sent to your shelves`, 1);
    if (left > 0) this.toast(`No room · ${ITEMS[id]!.name} × ${left} kept for you at the garage`, 1);
  }
  /** Puts a bag slot on the ground. It stays there until you walk away from it, or pick it up on purpose. */
  discard(i: number): void {
    const x = this.save.bag[i]; if (!x) return;
    this.save.bag[i] = null; S.fixQuick(this.save);
    this.drop(x.id, x.n, this.player.x, this.player.y + 26); const k = this.pickups[this.pickups.length - 1]!; k.left = true; k.vx *= 0.4; k.vy *= 0.4;
  }
  fame(n: number): void {
    const a = S.renown(this.save);
    if (n > 0 && this.wears('medal')) n = Math.ceil(n * 1.25);
    this.save.fame = Math.max(0, this.save.fame + n);
    const b = S.renown(this.save);
    if (b > a) { this.ui.banner(`Renown ${b}`, S.RENOWN_NAME[b - 1]); this.sfx('level'); this.player.hp = Math.min(S.maxHp(this.save), this.player.hp + 20); this.player.maxHp = S.maxHp(this.save); }
  }
  hostiles(): Actor[] { return this.actors.filter((a) => a.team === 'foe' && !a.dead && !a.gone); }
  person(id: string): Actor | undefined { return this.actors.find((a) => a.person?.id === id && !a.gone); }
  /** Moves the whole flow field at most four times a second. */
  refreshFlow(dt: number): void { this.flowT -= dt; if (this.flowT <= 0 && this.flow) { this.flowT = 0.25; this.flow.compute(this.player.x, this.player.y, 58); } }
  inCombat(): boolean { return this.combatT > 0; }
  /** Nobody swings a wrench at home, unless somebody has broken in. */
  get atPeace(): boolean { return this.kind === 'garage' && !this.actors.some((a) => a.team === 'foe' && !a.dead && !a.gone); }

  updateCam(dt: number): void {
    const p = this.cam.focus ?? this.player, L = this.cam.lead, k = this.cam.focus ? 0 : this.player.moving ? 26 : 8;
    L.x = damp(L.x, this.player.fx * k, 2.5, dt);
    L.y = damp(L.y, this.player.fy * k * 0.7, 2.5, dt);
    const tx = p.x + (this.cam.focus ? 0 : L.x), ty = p.y - 16 + (this.cam.focus ? 0 : L.y);
    this.cam.x = damp(this.cam.x, tx, 7, dt);
    this.cam.y = damp(this.cam.y, ty, 7, dt);
    this.clampCam();
    this.cam.shake = Math.max(0, this.cam.shake - dt * 22); this.cam.kx = damp(this.cam.kx, 0, 13, dt); this.cam.ky = damp(this.cam.ky, 0, 13, dt);
  }
  /** Somebody is taking a picture: no words, no marks, nothing moving. */
  lens = false;
  clampCam(): void {
    const { w, h } = this.view, m = this.map;
    this.cam.x = m.pw <= w ? m.pw / 2 : Math.max(w / 2, Math.min(m.pw - w / 2, this.cam.x));
    this.cam.y = m.ph <= h ? m.ph / 2 : Math.max(h / 2, Math.min(m.ph - h / 2, this.cam.y));
  }
  snapCam(): void { this.cam.x = this.player.x; this.cam.y = this.player.y - 16; this.clampCam(); }

  // ---- persistence
  /** True once a write has failed, until one succeeds. */
  unsaved = false;
  /** Puts the save on disk. False when it could not, in which case the older file is still there. */
  persist(quiet = true, warn = true): boolean {
    if (!this.save) return false;
    this.save.hp = Math.max(1, Math.round(this.player?.hp ?? this.save.hp));
    const ok = store.write('save' + this.save.slot, S.encode(this.save));
    this.autosaveT = 0; this.unsaved = !ok;
    if (ok) store.write('at' + this.save.slot, String(Date.now()));
    if (ok && this.fresh) this.settle(this.save.slot);
    if (!ok && warn) this.toast('Not saved. Check free storage and try again.', 47);
    else if (ok && !quiet) this.toast(store.lasting() ? 'Game saved' : 'Kept until this page is closed', 53);
    return ok;
  }
  saveSettings(): void { store.write('settings', JSON.stringify(this.set)); }
  loadSettings(): void {
    this.set = { ...S.DEFAULTS };
    try { const q = JSON.parse(store.read('settings') ?? '{}') as Record<string, unknown>, set = this.set as unknown as Record<string, unknown>; for (const k of Object.keys(set)) if (typeof q[k] === typeof set[k] && (k !== 'difficulty' || ['story', 'normal', 'hard'].includes(q[k] as string))) set[k] = q[k]; } catch { /* unreadable: the usual settings */ }
  }
  loadSlot(i: number): S.Save | null { return S.decode(store.read('save' + i), i); }
  /** What is in a slot, and the last good copy of it when the file itself is no use. `missing` is a copy with no save beside it, which is not an empty slot. */
  slot(i: number): { state: SlotState; save?: S.Save; backup?: S.Save } {
    const q = store.look('save' + i), r = q.state === 'ok' ? S.readSave(q.text, i) : q;
    if (r.state === 'ok' && 'save' in r) return { state: 'ok', save: r.save };
    if (r.state === 'newer') return { state: 'newer' };
    const g = store.look('good' + i), c = g.state === 'ok' ? S.readSave(g.text, i) : g, backup = c.state === 'ok' && 'save' in c ? c.save : undefined;
    return { state: r.state !== 'empty' ? (r.state as SlotState) : c.state === 'empty' || c.state === 'corrupt' ? 'empty' : 'missing', backup };
  }
  /** Keeps a second copy of a file that is known to open. */
  backUp(i: number): boolean { const t = store.read('save' + i); return !!t && S.readSave(t, i).state === 'ok' && store.write('good' + i, t); }
  /** Puts the good copy back, and makes sure that it opens. What was there is kept beside it, byte for byte; if it cannot be kept, or the copy will not go in, everything is left or put back as it was. */
  restore(i: number): boolean {
    const save = 'save' + i, q = store.look(save), good = store.read('good' + i), { state, backup } = this.slot(i);
    if (!good || !backup || state === 'ok' || state === 'newer') return false;
    const put = () => store.write(save, good) && store.read(save) === good;
    if (state === 'missing') return put();
    const to = ASIDE.map((k) => k + i).find((k, n) => n === ASIDE.length - 1 || store.look(k).state === 'empty' || q.state === 'ok' && store.read(k) === q.text)!;
    if (!(q.state === 'ok' && store.read(to) === q.text)) { if (!store.remove(to) || !store.move(save, to)) return false; }
    if (put()) return true;
    const now = store.look(save); if (q.state === 'ok' && now.state === 'ok' && now.text === q.text) return false;
    if (store.remove(save)) store.move(to, save);
    return false;
  }
  /** Deletes a slot. Whatever still opens goes last, and the first thing that will not go stops it, so that a save is never half deleted into an empty slot. */
  erase(i: number): 'gone' | 'part' | 'same' {
    const last = this.slot(i).backup ? 'good' : 'save'; let n = 0;
    for (const k of [last === 'good' ? 'save' : 'good', ...ASIDE, last]) { const had = store.look(k + i).state !== 'empty'; if (!store.remove(k + i)) return n ? 'part' : 'same'; if (had) n++; }
    store.remove('at' + i); return 'gone';
  }
  /** A new game that has yet to be written down once. Until then, whatever it takes the place of can still be gone back to. */
  fresh = false;
  private settle(i: number): void { if (this.slot(i).state !== 'ok') return; this.fresh = false; if (!this.backUp(i)) store.remove('good' + i); for (const k of ASIDE) store.remove(k + i); }
  /** Forgets the profiles worked out for one save. */
  forget(): void { this.lit.clear(); this.odd.clear(); this.strange.clear(); }

  explore(): void {
    if (!this.d || this.kind !== 'world' || this.map.loop) return;
    const k = (this.map.w * TILE) / S.SEEN_W;
    S.markSeen(this.d, Math.floor(this.player.x / k), Math.floor(this.player.y / k));
  }
}
export const G = new Game();
