// The Door Wedge. The gun opens a door on a world you’ve been to and leaves it ajar, and a circle of the ground here goes by the rules over there.
// There’s one thing to learn about it: if your feet are in the circle, its rules apply to you. That’s true of everybody, and it’s why nothing in here asks who somebody is until the ground goes.
import { clamp, dist, TAU } from '../engine/math.ts';
import type { Sfx } from '../engine/audio.ts';
import { UPGRADE } from '../content/weapons.ts';
import { CELL, FlowField } from '../world/map.ts';
import { BEYOND, strange, wedgeOf, type Does, type Wedge } from '../world/wedges.ts';
import { carry, type Idea } from '../world/ideas.ts';
import type { Actor } from './actor.ts';
import { hurt } from './combat.ts';
import { ring, walk } from './folk.ts';
import { G, type Ajar } from './game.ts';
import { GOES, ajarAt, front, leaks, leftOf, rim, sideOf, within } from './ground.ts';
import { initAgain } from './again.ts';
import { caught, dips, feet, floats, initSwept, light } from './swept.ts';
import { noise2 } from '../engine/rng.ts';
import { DRY } from '../world/tide.ts';
import { initLeaks, pour, undo, wear } from './leaks.ts';
import { hint } from '../story/lib.ts';
import * as S from './state.ts';

/** How long it takes to open, and how long before the end you can tell. */
export const OPENS = 0.55, WARNS = 7.5;
/** Behind you there’s this much of it, so that you’re standing in it when it opens. */
const HEEL = 26;

// ---- what the dial wants to know ------------------------------------------------------------------------------------
/** The worse the world, the harder it is to hold the door. A rich one costs more, so that it never pays for itself. */
export const costOf = (w: Wedge): number => 1 + Math.round(w.hard * 2) + (w.does.some((d) => d === 'bounty' || d === 'still' || d === 'back' || d === 'tide' || d === 'loop') ? 1 : 0);
/** What this number does for you. A strange one only does the ordinary thing till you’ve seen it through, and `more` says so. */
export function mine(n: number, s = G.save): { w: Wedge; more: boolean } { const p = G.profile(n), d = p.rare && BEYOND[p.rare], won = !!s.worlds[n]?.flags.won; return { w: d && won ? strange(p, d) : carry(wedgeOf(p), knows.f(n, s)), more: !!d && !won }; }
/** What the people there have taken to, and brought along. ideas.ts keeps count. */
export const knows = { f: (_n: number, _s: S.Save): Idea[] => [] };
/** Whether you’ve got this one with you. Always, unless you’re on a route: then it’s the ones you packed and the places you’ve passed. */
export const pack = { ok: (_n: number): boolean => true };
/** What this number would do, and why it can’t if it can’t. */
export function offer(n: number, s = G.save): { w: Wedge | null; off?: string; more?: boolean } {
  if (!s.worlds[n]?.visits) return { w: null, off: 'Go there first' };
  const { w, more } = mine(n, s); if (n === s.zero) return { w: null, off: 'Nothing there would come through' };
  if (G.kind !== 'world') return { w, more, off: G.kind === 'citadel' ? 'Not in the Citadel' : 'Only out in a world' };
  if (n === G.seed) return { w, more, off: 'Already here' }; if (!pack.ok(n)) return { w, more, off: 'You didn’t pack that one' };
  const c = costOf(w); return S.count(s, 'rift') < c ? { w, more, off: `Needs ${c} rift crystal${c > 1 ? 's' : ''}` } : { w, more };
}
/** The few you’ve got to hand. Only ones that still do something. */
export const ready = (s = G.save): number[] => (s.ready ?? []).filter((n) => s.worlds[n]?.visits && n !== s.zero);
/** Puts one to hand, or puts it back. The one you’ve had longest makes room. */
export function keep(n: number, on: boolean, s = G.save): void {
  const l = (s.ready ?? []).filter((q) => q !== n); if (on) l.push(n);
  s.ready = l.slice(-S.READY_MAX); if (!s.ready.length) delete s.ready;
}

/** What it sounds like when it takes hold, and what colour it kicks up. */
const ARRIVES: Partial<Record<Does, [Sfx, number]>> = { still: ['tick', 0.45], back: ['unfold', 0.55], tide: ['splash', 0.45], loop: ['unfold', 1.35], ice: ['freeze', 0.8], storm: ['thunder', 1.1], embers: ['burn', 0.8], spores: ['acid', 0.7], wet: ['splash', 1.2], thick: ['splash', 0.7], wind: ['dodge', 0.5], night: ['quiet', 1.2], noon: ['perfect', 0.7], fog: ['quiet', 1.6], roots: ['rustle', 0.5], live: ['zap', 0.7], split: ['catch', 1.2], brittle: ['break', 1.5], mend: ['heal', 1], thirst: ['heal', 0.8], bounty: ['coin', 0.8], gentle: ['heal', 1.2], half: ['catch', 1.6], ebb: ['splash', 0.5], song: ['level', 0.8], cheer: ['level', 1.2], late: ['tick', 0.8], party: ['level', 1.4], snowballs: ['throw', 1], shanty: ['splash', 0.4], loose: ['rustle', 0.8], finish: ['hollow', 1], giants: ['growl', 0.8], tiny: ['blink', 1.4], swift: ['blink', 1], doubles: ['pulse', 1], lowgrav: ['unfold', 0.6] };
const DUST: Partial<Record<Does, string>> = { still: '#cfe4ff', back: '#d7b8ff', tide: '#a9e4ee', loop: '#c9d2e0', embers: '#ff9a4a', spores: '#c8a0ff', roots: '#8ac05a', wet: '#a9d3ee', thick: '#b8fff0', mend: '#b6ff9a', split: '#d8c0ff', live: '#ffe45e', loose: '#ffb23e', thirst: '#ff8fb4', finish: '#f0e2c0', night: '#8a80d0', noon: '#ffe9a8', bounty: '#ffd75e', storm: '#fff08a', giants: '#ffcf9a', ebb: '#a9d3ee', song: '#ffe9a8', cheer: '#ffb4d8', fog: '#dfe6ee' };
const sorts = (w: Ajar): Does[] => [...w.does, ...(w.other?.does ?? [])];

// ---- the circle ---------------------------------------------------------------------------------------------------------
/** Opens one in front of you, on a world you’ve been to. */
export function leaveAjar(n: number): boolean {
  const { w, off } = offer(n); if (!w || off) { G.sfx('uiBad'); if (off) G.toast(off, 62); return false; }
  const p = G.player, m = G.map, k = Math.hypot(p.fx, p.fy) || 1, fx = p.fx / k, fy = p.fy / k, x = clamp(p.x + fx * (w.r - HEEL), 40, m.pw - 40), y = clamp(p.y + fy * (w.r - HEEL), 40, m.ph - 40);
  S.take(G.save, 'rift', costOf(w)); if (!G.save.route && !G.save.ready?.includes(n) && ready().length < S.READY_MAX) keep(n, true);
  const has = (d: Does) => w.does.includes(d) || !!w.other?.does.includes(d), dry = has('ebb'), icy = has('ice') && !dry, wet = has('tide'), q: Ajar = { ...w, seed: n, x, y, ...(icy || dry || wet ? { home: home() } : {}), an: Math.atan2(fy, fx), s: (n % 97) / 7, t: 0, k: 0, cells: [], lost: [], groan: 0, bite: 1.6, said: 0 };
  for (let b = Math.floor((y - w.r * 1.1) / CELL); b <= (y + w.r * 1.1) / CELL; b++) for (let a = Math.floor((x - w.r * 1.1) / CELL); a <= (x + w.r * 1.1) / CELL; a++) {
    const X = a * CELL + CELL / 2, Y = b * CELL + CELL / 2, i = m.cell(X, Y), d = dist(X, Y, x, y); if (i < 0 || d > rim(q, Math.atan2(Y - y, X - x))) continue;
    q.cells.push({ i, x: X, y: Y, d, ...(wet ? { sea: 0, lake: m.solidAt(X, Y) === 2 || m.wet(X, Y) && !m.slickAt(X, Y) } : {}), ice: icy && sideOf(q, X, Y).does.includes('ice'), ...(dry && sideOf(q, X, Y).does.includes('ebb') ? { bare: true } : {}), at: (X - x) * fx + (Y - y) * fy + ((i * 37) % 23) - 11 });
  }
  if (wet) shelve(q);
  // The last one lets go as soon as this one’s taken hold, which is long enough to step from one to the other. With a second hinge it’s the one before that.
  for (const o of G.ajar.slice(0, G.ajar.length - (G.save.up.wedge2 ? 1 : 0))) o.life = Math.min(o.life, o.t + OPENS + GOES);
  G.ajar.push(q); G.wedged = true; if (p.act === 'idle') p.start('shoot', 0.3); p.kx -= fx * 120; p.ky -= fy * 120; G.shake(5, -fx, -fy); G.sfx('foldShot'); G.sfx('ajar', x, y);
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 170; G.addFx({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dur: 0.5 + Math.random() * 0.6, size: 2 + Math.floor(Math.random() * 2), color: Math.random() < 0.3 ? '#8ff5e4' : DUST[w.does[0]!] ?? '#ffffff' }); }
  hint('ajar', 'Whoever’s standing in the ring goes by its rules, and that means you too. When the edge flickers, get out', UPGRADE.wedge!.icon);
  return true;
}

// ---- when the ground goes -----------------------------------------------------------------------------------------------
/** Is there a way back on foot from here to where you come in? */
export function linked(x: number, y: number): boolean { const f = new FlowField(G.map), s = G.map.spawn; f.compute(s.x, s.y, 60000); return f.reach(x, y) !== 65535; }
/** The nearest place to these feet that you could walk home from, or the way in. For things that mustn’t be left on an island. Ice doesn’t count, and nor does the bottom: they’re going. */
export function ashore(x: number, y: number, f = home()): { x: number; y: number } {
  const ok = (a: number, b: number) => !G.map.blocked(a, b, 7) && !G.map.icedAt(a, b) && !G.map.bareAt(a, b) && f.reach(a, b) !== 65535; if (ok(x, y)) return { x, y };
  for (let r = 12; r < 900; r += 12) for (let a = 0; a < 24; a++) { const X = x + Math.cos((a / 24) * TAU) * r, Y = y + Math.sin((a / 24) * TAU) * r; if (ok(X, Y)) return { x: X, y: Y }; }
  return G.map.spawn;
}
/** Everywhere you can walk to from the way in. While a ring’s open, that’s as it was before. */
function home(): FlowField { const w = G.ajar.find((q) => q.home); if (w) return w.home!; const f = new FlowField(G.map), s = G.map.spawn; f.compute(s.x, s.y, 60000); return f; }
function wash(x: number, y: number, big = false): void {
  G.sfx('splash', x, y, big ? 0.8 : 1.1); G.addFx({ sprite: 'fx_13', x, y, dur: 0.4, scale: big ? 0.9 : 0.6, grow: 0.7, ground: true });
  for (let i = 0; i < (big ? 18 : 9); i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 60; G.addFx({ x, y: y - 4, vx: Math.cos(a) * v, vy: -70 - Math.random() * 90, g: 320, dur: 0.45 + Math.random() * 0.25, size: 2, color: i % 3 ? '#bfeaff' : '#ffffff' }); }
}
/** The floor’s turned back into water under somebody. Nobody’s ever left standing in it. */
function dunk(a: Actor, quiet: boolean): void {
  if (light(a) || !dips(a)) return;
  const mate = a.ally || a.pet, p = G.player, h = feet(a), was = { x: a.x, y: a.y }, deep = G.map.solidAt(a.x, a.y) === 2, q = mate && deep && a !== p ? G.map.nearestFree(p.x - p.fx * 20, p.y - p.fy * 20, h) : deep && a !== p ? ashore(a.x, a.y) : G.map.nearestFree(a.x, a.y, h);
  a.x = q.x; a.y = q.y; if (a.homeX !== undefined && G.map.blocked(a.homeX, a.homeY, h)) { a.homeX = q.x; a.homeY = q.y; }
  if (!deep || quiet) return;                                               // only on the edge of it, or nobody’s watching
  wash(was.x, was.y, a === p || a.r > 15); a.vx = a.vy = a.kx = a.ky = 0; a.dashing = false;
  if (a === p) {
    // A splash and a fright. It’s cold, and that’s all it is.
    p.act = 'idle'; p.hurtT = Math.max(p.hurtT, 0.9); p.st.chill = Math.max(p.st.chill ?? 0, 1.6); G.hitstop = Math.max(G.hitstop, 0.07); G.shake(7); G.float(q.x, q.y - 48, 'Cold!', '#bfeaff', true);
    if (!linked(q.x, q.y)) G.toast(G.save.up.line ? 'You’re cut off. The Rift Line will reach' : 'You’re cut off. The gun can still take you home', 62);
  } else if (a.team === 'foe') {
    // Whoever was after you takes it harder. A guardian just stands up again.
    const boss = !!a.def?.boss; if (!boss) a.start('stun', 1.4); a.soak = 5; if (boss && a.hp < 4) return; const n = a.maxHp * (boss ? 0.03 : a.elite ? 0.2 : 0.4); hurt(a, boss ? Math.min(n, a.hp - 2) : n, { from: p, by: 'blunt', pure: true, steady: true });
  } else if (a.person && !a.ally) a.say('I’m soaked!', 2, 50);
}
type Cell = Ajar['cells'][number];
/** Water you can stand on, or where it was. */
const floor = (c: Cell): boolean => c.ice || !!c.bare || c.sea !== undefined || !!G.map.tide;
/** Where the sea comes and goes by itself, a ring of anywhere else keeps it off for as long as it’s open. */
const hold = (c: Cell, w: Ajar): void => { const m = G.map; if (m.tide) m.hold(c.i, true); if (c.sea !== undefined) soak(c, w.sea!.lv); else if (c.bare) m.bare(c.i); else if (c.ice) m.freeze(c.i); };
const lose = (c: Cell, by: Cell[] = []): void => {
  const m = G.map; if (c.sea !== undefined) { m.drown(c.i); m.flood(c.i, false); for (const o of G.ajar) if (o.sea) o.sea.lv = -1; } if (c.bare && !by.some((q) => q.bare)) m.drown(c.i); if (c.ice && !by.some((q) => q.ice)) m.thaw(c.i); if (m.tide && !by.length) m.hold(c.i, false);
};
// ---- a tide in a ring -------------------------------------------------------------------------------------------------------
/** How many seconds it’s right out, how many it takes to come in, and the same the other way. It’s out when the door opens. */
export const SEA = { low: 4.2, in: 1.7, high: 3.8, out: 1.3 };
/** Which ground goes under first: whatever was water already, and then outwards from the middle. Doorsteps never do. */
function shelve(w: Ajar): void {
  const X0 = Math.floor((w.x - w.r * 1.1) / CELL) * CELL - CELL, Y0 = Math.floor((w.y - w.r * 1.1) / CELL) * CELL - CELL, W = Math.ceil((w.r * 2.2) / CELL) + 4, h = new Float32Array(W * W), m = G.map, lake = new Set(w.cells.filter((c) => c.lake).map((c) => c.i)), lo = lake.size > 8 ? 0.36 : 0.05;
  for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
    const x = X0 + a * CELL + CELL / 2, y = Y0 + b * CELL + CELL / 2, d = Math.min(1.2, dist(x, y, w.x, w.y) / w.r), v = noise2((w.seed & 0xffff) + 5, x / 46, y / 40) - 0.5, step = m.buildings.some((q) => Math.abs(q.x - x) < q.w / 2 + 18 && y > q.y - 30 && y < q.y + 26 || dist(x, y, q.doorX, q.doorY) < 38);
    h[b * W + a] = step ? DRY : lake.has(m.cell(x, y)) ? clamp(0.14 + v * 0.3 + d * 0.12, 0.03, 0.34) : clamp(lo + (0.93 - lo) * d * d + v * 0.22, lo, 0.95);
  }
  w.sea = { h, W, X0, Y0, lv: 0, up: false }; for (const c of w.cells) c.sea = h[Math.floor((c.y - Y0) / CELL) * W + Math.floor((c.x - X0) / CELL)]!;
}
/** Where the water’s got to, by the clock. Right at the end it goes out and stays out, so nothing’s left where it shouldn’t be. */
export function levelOf(w: Ajar): number {
  const all = SEA.low + SEA.in + SEA.high + SEA.out, t = Math.max(0, w.t - OPENS) % all, v = t < SEA.low ? 0 : t < SEA.low + SEA.in ? (t - SEA.low) / SEA.in : t < SEA.low + SEA.in + SEA.high ? 1 : 1 - (t - SEA.low - SEA.in - SEA.high) / SEA.out; return Math.min(v, clamp((leftOf(w) - GOES - 0.3) / 1.4, 0, 1));
}
const soak = (c: Cell, lv: number): void => { const m = G.map; if (c.lake) { if (lv > c.sea!) m.drown(c.i); else m.bare(c.i); if (lv > c.sea!) m.flood(c.i, true); else m.flood(c.i, false); } else m.flood(c.i, lv > c.sea!); };
function surge(w: Ajar): void {
  const s = w.sea!, to = levelOf(w), was = s.lv, k = Math.max(0, w.t - OPENS) % (SEA.low + SEA.in + SEA.high + SEA.out);
  // Somebody over there rings a bell before it turns, and you can only just hear it.
  const due = to === 0 && k > SEA.low - 1 && k < SEA.low && leftOf(w) > GOES + 3; if (due && !s.rung) G.sfx('toll', w.x, w.y, 1.35); s.rung = due; if (to === was) return; s.lv = to; if (was >= 0) s.up = to > was;
  if (was === 0 && to > 0) { G.sfx('splash', w.x, w.y, 0.42); G.sfx('dodge', w.x, w.y, 0.4); } else if (was === 1 && to < 1) G.sfx('splash', w.x, w.y, 0.6);
  for (const c of w.cells) if (was < 0 || (c.sea! < to) !== (c.sea! < was)) soak(c, to);
  if (to > was) { for (const a of [...G.actors]) if (within(w, a.x, a.y, 10)) caught(a, w); floats(); } G.flowT = Math.min(G.flowT, 0.12);
}
/** Lets these squares go. Another door may still be holding some of them. */
function release(w: Ajar, l: Ajar['cells']): void { const others = G.ajar.filter((o) => o !== w); for (const c of l) if (floor(c)) lose(c, others.flatMap((o) => o.cells.filter((q) => q.i === c.i && q.d <= o.k * o.r * 1.06))); }
function settle(quiet: boolean): void {
  for (const a of [...G.actors]) dunk(a, quiet);
  for (const k of G.pickups) if (G.map.solidAt(k.x, k.y) === 2) { const q = G.map.nearestFree(k.x, k.y, 5); k.x = q.x; k.y = q.y; k.vx = k.vy = 0; }
  G.flowT = 0;
}
/** Shuts everything at once and says nothing about it: you’re leaving, or you’ve fallen, or a story needs the room. Everybody’s put on dry land first. */
export function shutAll(): void {
  if (!G.ajar.length) return; const l = G.ajar, icy = l.some((w) => w.home) || !!G.map.tide; G.ajar = []; for (const w of l) for (const c of w.cells) lose(c); if (icy) { G.ajar = l; settle(true); G.ajar = []; } undo();
}

// ---- while it’s open ------------------------------------------------------------------------------------------------------
/** How bright the edge is. Steady, then not. */
export function glowOf(w: Ajar): number {
  const l = leftOf(w); if (l > WARNS) return 1; const u = 1 - clamp(l / WARNS, 0, 1), v = Math.sin(w.t * (7 + u * 16)) + Math.sin(w.t * (11 + u * 9) + 1.3);
  return G.set.calm ? 1 - u * 0.6 : clamp(1 - u * 0.35 + v * (0.16 + u * 0.26), 0.12, 1);
}
function tick(dt: number): void {
  if (G.wedged && !G.busy) wear(dt);
  if (!G.ajar.length) return;
  if (G.kind !== 'world' || G.d?.flags.norecall) { shutAll(); return; }
  if (G.busy || G.dead) return;                                             // talking to somebody. It’ll wait, like any other door
  for (const w of [...G.ajar]) {
    const was = w.k; w.t += dt; w.k = Math.max(w.k, clamp(w.t / OPENS, 0, 1));
    if (was < 1) { for (const c of w.cells) if (c.d <= w.k * w.r * 1.06 && c.d >= was * w.r * 1.06 - CELL) hold(c, w); G.flowT = 0; if (w.k >= 1) { for (const c of w.cells) hold(c, w); for (const d of sorts(w)) { const [n, v] = ARRIVES[d] ?? ['unfold', 0.8]; G.sfx(n, w.x, w.y, v); } } }
    if (w.k >= 1) pour(w, dt); if (w.k >= 1 && w.sea) surge(w);
    const left = leftOf(w);
    if (w.k >= 1 && left < WARNS && (w.groan -= dt) <= 0) { w.groan = 0.5 + left * 0.24; G.sfx('groan', w.x, w.y, 0.8 + Math.random() * 0.35 + (1 - left / WARNS) * 0.3); if (within(w, G.player.x, G.player.y)) G.shake(1.5 + (1 - left / WARNS) * 2); }
    // The other side’s as dangerous as it ever was. What comes off a bad one is cold enough to feel.
    if (w.k >= 1 && w.hard > 0.6 && sorts(w).includes('ice') && left > GOES && (w.bite -= dt) <= 0) {
      w.bite = 4.2 - w.hard * 1.2; let any = false; for (const a of G.actors) { if (light(a) || a.pet || a.ally || a.team === 'folk' || leaks(a.x, a.y)?.w !== w || !sideOf(w, a.x, a.y).does.includes('ice')) continue; a.st.chill = Math.max(a.st.chill ?? 0, a.def?.boss ? 0.5 : 1.3); any = true; }
      if (any) { G.sfx('freeze', w.x, w.y, 0.6); for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * w.r; G.addFx({ x: w.x + Math.cos(a) * d, y: w.y + Math.sin(a) * d, vx: 40, vy: -16, dur: 0.7, size: 2, color: '#e9fbff' }); } }
    }
    if (left < GOES) {
      const f = front(w), out = left <= 0, near = (c: { x: number; y: number }) => G.actors.some((a) => (a === G.player || a.ally || a.pet) && dist(a.x, a.y, c.x, c.y) < 22);
      // It goes from the far side, back towards where you fired from. The bit you’re standing on is the last to notice.
      const gone = w.cells.filter((c) => out || c.at > f && !near(c)); if (gone.length) {
        const s = new Set(gone); w.cells = w.cells.filter((c) => !s.has(c)); release(w, gone); w.lost.push(...gone);
        let n = 0; for (const c of gone) if (G.map.solidAt(c.x, c.y) === 2 && n++ < 6) { G.addFx({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 40, g: 260, dur: 0.4, size: 3, color: '#e9fbff' }); if (n === 1) G.sfx('crack', c.x, c.y, 0.8 + Math.random() * 0.5); }
        if (gone.some(floor)) settle(false);
      }
      if (out) { G.ajar = G.ajar.filter((o) => o !== w); G.sfx('fold', w.x, w.y, 0.7); }
    }
  }
}

// ---- people --------------------------------------------------------------------------------------------------------------------
const AWAY = ['Is that supposed to be there?', 'There’s weather in it.', 'I’ll stand over here, thanks.', 'Mind the edge! Is there an edge?', 'Were you born in a barn?', 'Whose is that?', 'I’m not stepping in somebody else’s weather.'];
const ABOUT: Partial<Record<Does, string[]>> = {
  loop: ['He went out of that side. He’s come in at this one.', 'I’ve lost my hat in there four times. It keeps coming back.', 'Is it one person going round, or a lot of people?'], tide: ['Is that the sea? We’re forty miles from the sea.', 'It’s gone. No, it’s back.', 'There’s a crab in my window box.'], still: ['Is that a photograph?', 'It moved. When you did. Do that again.', 'I left my cup in there. I can see it. It’s still steaming the same steam.'], back: ['That one’s got up again.', 'It’s making me want to say goodbye.', 'I felt better before I looked at it.'],
  ice: ['Shut the door, you’re letting the cold in.', 'My feet have gone numb looking at it.', 'You’ll catch your death in there.'], storm: ['My washing’s out!', 'That one had somebody’s name on it.'], embers: ['Is somebody burning toast?', 'Watch your sleeves.'], spores: ['Don’t breathe in. Don’t breathe out either.', 'I’ll be sneezing till Thursday.'],
  wet: ['It’s only raining there. Only there.', 'You’ll want a hat.'], thick: ['There’s a bubble. Why’s there a bubble?', 'It’s like looking into a tank.'], wind: ['Hold on to your hat. That was my hat.', 'It’s blowing one way. Just the one.'], night: ['Who turned that bit off?', 'It’s gone bedtime in there.'], noon: ['It’s lunchtime in there.', 'I burn easily.'], fog: ['Did you see where the pump went?', 'I can’t see my own gate.'],
  giants: ['Don’t come out that size.', 'I can see up your nose.'], tiny: ['Ooh, look at him. Don’t tread on him.', 'I had a doll’s house like that.'], gentle: ['Why’s it gone so polite?', 'The wolf’s sat down. I don’t like it.'], bounty: ['It smells of money.', 'Finders keepers, is it?'], mend: ['It smells of mint sauce.', 'My knee feels better just looking at it.'], thirst: ['Those flowers are looking at me.', 'I wouldn’t pick one.'],
  half: ['Is that half-time?', 'He’s put his gun down. He’s having an orange.'], ebb: ['I dropped a ring in there in the spring. Can you see a ring?', 'That’s what’s down there? It wants a sweep.'], song: ['I know this one.', 'It’s got a tune to it.'], cheer: ['Is it somebody’s birthday?', 'It smells of candles.'], late: ['It looks wide awake.'], party: ['I’m not dressed for that.', 'Is there cake? I can smell cake.'],
  snowballs: ['Hoy! Mind the windows!', 'That one had a stone in it.'], shanty: ['Way, hey. Sorry. It gets in your head.', 'My boots are over here. Keep it over there.'],
  finish: ['My gran had a rug like that.', 'I can feel it in my hip.'], roots: ['I only weeded that on Sunday.', 'It’s got hold of my broom.'], live: ['It’s humming. Should it hum?', 'My fillings hurt.'], loose: ['I’m not sweeping those up.', 'What was I saying?'], split: ['There’s three of everything in it.', 'Pretty. I don’t trust it.'], doubles: ['Did you hear that? Did you hear that?', 'I’ve said this already.'], swift: ['Slow down, I’m getting dizzy.', 'Is it teatime in there already?'], lowgrav: ['That pebble’s not coming down.', 'Hold on to the dog.'], brittle: ['Nobody sneeze.', 'You break it, you’ve bought it.'],
};
/** Nobody who lives here wants to be in it. They back off, turn round and have a look. */
function backOff(a: Actor, dt: number): boolean {
  const w = G.ajar.find((o) => within(o, a.x, a.y, 70)); if (!w || a.mode === 'inside' || a.mode === 'script') return false;
  if (w.said < 3 && w.t > 0.4 && !a.bubble && !a.person?.quiet) { const l = w.said ? AWAY : ABOUT[w.does[(w.seed + a.id) % w.does.length]!] ?? AWAY; a.say(l[(w.seed + a.id * 5 + w.said * 3) % l.length]!, 2.6, 48); w.said++; }
  const d = dist(a.x, a.y, w.x, w.y) || 1;
  if (!a.still && within(w, a.x, a.y, 22)) { walk(a, a.x + ((a.x - w.x) / d) * 40, a.y + ((a.y - w.y) / d) * 40, 74, dt); return true; }
  a.moving = false; a.face(w.x, w.y); return true;
}
export function initWedge(): void { initSwept(); G.hooks.tick.push(tick); initAgain(); ring.f = backOff; initLeaks(); }
export { GOES, ajarAt, front, leftOf, rim, within };
