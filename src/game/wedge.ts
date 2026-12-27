// The Door Wedge. The gun opens a door on a world you’ve been to and leaves it ajar, and a circle of the ground here goes by the rules over there.
// There’s one thing to learn about it: if your feet are in the circle, its rules apply to you. That’s true of everybody, and it’s why nothing in here asks who somebody is until the ground goes.
import { clamp, dist, TAU } from '../engine/math.ts';
import { UPGRADE } from '../content/weapons.ts';
import { CELL, FlowField } from '../world/map.ts';
import { wedgeOf, type Wedge } from '../world/wedges.ts';
import type { Actor } from './actor.ts';
import { hurt } from './combat.ts';
import { ring, walk } from './folk.ts';
import { G, type Ajar } from './game.ts';
import { hint } from '../story/lib.ts';
import * as S from './state.ts';

/** How long it takes to open, how long before the end you can tell, and how long the ground takes to go. */
export const OPENS = 0.55, WARNS = 7.5, GOES = 3;
/** Behind you there’s this much of it, so that you’re standing in it when it opens. */
const HEEL = 26;

// ---- what the dial wants to know ------------------------------------------------------------------------------------
export const costOf = (w: Wedge): number => 1 + Math.round(w.hard * 2);
/** What this number would do, and why it can’t if it can’t. */
export function offer(n: number, s = G.save): { w: Wedge | null; off?: string } {
  if (!s.worlds[n]?.visits) return { w: null, off: 'Go there first' };
  const w = wedgeOf(G.profile(n)); if (!w) return { w, off: 'Nothing there would come through' };
  if (G.kind !== 'world') return { w, off: G.kind === 'citadel' ? 'Not in the Citadel' : 'Only out in a world' };
  if (n === G.seed) return { w, off: 'Already here' };
  const c = costOf(w); return S.count(s, 'rift') < c ? { w, off: `Needs ${c} rift crystal${c > 1 ? 's' : ''}` } : { w };
}
/** The few you’ve got to hand. Only ones that still do something. */
export const ready = (s = G.save): number[] => (s.ready ?? []).filter((n) => s.worlds[n]?.visits && wedgeOf(G.profile(n)));
/** Puts one to hand, or puts it back. The one you’ve had longest makes room. */
export function keep(n: number, on: boolean, s = G.save): void {
  const l = (s.ready ?? []).filter((q) => q !== n); if (on) l.push(n);
  s.ready = l.slice(-S.READY_MAX); if (!s.ready.length) delete s.ready;
}

// ---- the circle ---------------------------------------------------------------------------------------------------------
/** How far the edge is from the middle, that way. It’s nearly round. */
export const rim = (w: Ajar, an: number): number => w.r * (1 + Math.sin(an * 3 + w.s) * 0.035 + Math.sin(an * 5 - w.s * 2) * 0.02);
export const within = (w: Ajar, x: number, y: number, more = 0): boolean => { const d = dist(x, y, w.x, w.y); return d < w.r * 1.06 + more && d < rim(w, Math.atan2(y - w.y, x - w.x)) * w.k + more; };
/** Is this spot going by somebody else’s rules? The newest door has the last word. */
export function ajarAt(x: number, y: number): Ajar | undefined { for (let i = G.ajar.length - 1; i >= 0; i--) if (within(G.ajar[i]!, x, y)) return G.ajar[i]; return undefined; }
export const leftOf = (w: Ajar): number => w.life - w.t;
/** How far along the ground has gone, counted from the far side. Everything short of it still holds. */
export const front = (w: Ajar): number => w.r * 1.1 - clamp((GOES - leftOf(w)) / (GOES - 0.35), 0, 1) * w.r * 2.2;

/** Opens one in front of you, on a world you’ve been to. */
export function leaveAjar(n: number): boolean {
  const { w, off } = offer(n); if (!w || off) { G.sfx('uiBad'); if (off) G.toast(off, 62); return false; }
  const p = G.player, m = G.map, k = Math.hypot(p.fx, p.fy) || 1, fx = p.fx / k, fy = p.fy / k, x = clamp(p.x + fx * (w.r - HEEL), 40, m.pw - 40), y = clamp(p.y + fy * (w.r - HEEL), 40, m.ph - 40);
  S.take(G.save, 'rift', costOf(w)); if (!G.save.ready?.includes(n) && ready().length < S.READY_MAX) keep(n, true);
  const q: Ajar = { ...w, seed: n, x, y, home: home(), an: Math.atan2(fy, fx), s: (n % 97) / 7, t: 0, k: 0, cells: [], lost: [], groan: 0, bite: 1.6, said: 0 };
  for (let b = Math.floor((y - w.r * 1.1) / CELL); b <= (y + w.r * 1.1) / CELL; b++) for (let a = Math.floor((x - w.r * 1.1) / CELL); a <= (x + w.r * 1.1) / CELL; a++) {
    const X = a * CELL + CELL / 2, Y = b * CELL + CELL / 2, i = m.cell(X, Y), d = dist(X, Y, x, y); if (i < 0 || d > rim(q, Math.atan2(Y - y, X - x))) continue;
    q.cells.push({ i, x: X, y: Y, d, at: (X - x) * fx + (Y - y) * fy + ((i * 37) % 23) - 11 });
  }
  // The last one lets go as soon as this one’s taken hold, which is long enough to step from one to the other.
  for (const o of G.ajar) o.life = Math.min(o.life, o.t + OPENS + GOES);
  G.ajar.push(q); G.wedged = true; if (p.act === 'idle') p.start('shoot', 0.3); p.kx -= fx * 120; p.ky -= fy * 120; G.shake(5, -fx, -fy); G.sfx('foldShot'); G.sfx('ajar', x, y);
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 170; G.addFx({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dur: 0.5 + Math.random() * 0.6, size: 2 + Math.floor(Math.random() * 2), color: Math.random() < 0.3 ? '#8ff5e4' : w.biome === 'glass' ? '#ffe2ae' : '#ffffff' }); }
  hint('ajar', 'Whoever’s standing in the ring goes by its rules, and that means you too. When the edge flickers, get out', UPGRADE.wedge!.icon);
  return true;
}

// ---- when the ground goes -----------------------------------------------------------------------------------------------
const feet = (a: Actor): number => Math.min(8, a.r * 0.7);
/** Some part of a foot’s over water that a moment ago was a floor. */
const dips = (a: Actor): boolean => { const h = feet(a); return ([[-h, -5], [h, -5], [-h, 1], [h, 1]] as const).some(([x, y]) => G.map.solidAt(a.x + x, a.y + y) === 2); };
const light = (a: Actor): boolean => !!a.hover || a.gone || a.hidden || a.dead && a !== G.player;
/** Is there a way back on foot from here to where you come in? */
export function linked(x: number, y: number): boolean { const f = new FlowField(G.map), s = G.map.spawn; f.compute(s.x, s.y, 60000); return f.reach(x, y) !== 65535; }
/** The nearest place to these feet that you could walk home from, or the way in. For things that mustn’t be left on an island. Ice doesn’t count: it’s going. */
export function ashore(x: number, y: number, f = home()): { x: number; y: number } {
  const ok = (a: number, b: number) => !G.map.blocked(a, b, 7) && !G.map.icedAt(a, b) && f.reach(a, b) !== 65535; if (ok(x, y)) return { x, y };
  for (let r = 12; r < 900; r += 12) for (let a = 0; a < 24; a++) { const X = x + Math.cos((a / 24) * TAU) * r, Y = y + Math.sin((a / 24) * TAU) * r; if (ok(X, Y)) return { x: X, y: Y }; }
  return G.map.spawn;
}
/** Everywhere you can walk to from the way in. While a ring’s open, that’s as it was before. */
function home(): FlowField { const w = G.ajar[0]; if (w) return w.home; const f = new FlowField(G.map), s = G.map.spawn; f.compute(s.x, s.y, 60000); return f; }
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
/** Lets these squares go. Another door may still be holding some of them. */
function release(w: Ajar, l: Ajar['cells']): void { for (const c of l) if (!G.ajar.some((o) => o !== w && o.cells.some((q) => q.i === c.i && q.d <= o.k * o.r * 1.06))) G.map.thaw(c.i); }
function settle(quiet: boolean): void {
  for (const a of [...G.actors]) dunk(a, quiet);
  for (const k of G.pickups) if (G.map.solidAt(k.x, k.y) === 2) { const q = G.map.nearestFree(k.x, k.y, 5); k.x = q.x; k.y = q.y; k.vx = k.vy = 0; }
  G.flowT = 0;
}
/** Shuts everything at once and says nothing about it: you’re leaving, or you’ve fallen, or a story needs the room. Everybody’s put on dry land first. */
export function shutAll(): void {
  if (!G.ajar.length) return; for (const w of G.ajar) for (const c of w.cells) G.map.thaw(c.i); settle(true); G.ajar = [];
}

// ---- while it’s open ------------------------------------------------------------------------------------------------------
/** How bright the edge is. Steady, then not. */
export function glowOf(w: Ajar): number {
  const l = leftOf(w); if (l > WARNS) return 1; const u = 1 - clamp(l / WARNS, 0, 1), v = Math.sin(w.t * (7 + u * 16)) + Math.sin(w.t * (11 + u * 9) + 1.3);
  return G.set.calm ? 1 - u * 0.6 : clamp(1 - u * 0.35 + v * (0.16 + u * 0.26), 0.12, 1);
}
function tick(dt: number): void {
  if (!G.ajar.length) return;
  if (G.kind !== 'world' || G.d?.flags.norecall) { shutAll(); return; }
  if (G.busy || G.dead) return;                                             // talking to somebody. It’ll wait, like any other door
  for (const w of [...G.ajar]) {
    const was = w.k; w.t += dt; w.k = Math.max(w.k, clamp(w.t / OPENS, 0, 1));
    if (was < 1) { for (const c of w.cells) if (c.d <= w.k * w.r * 1.06 && c.d >= was * w.r * 1.06 - CELL) G.map.freeze(c.i); G.flowT = 0; if (w.k >= 1) { for (const c of w.cells) G.map.freeze(c.i); G.sfx('freeze', w.x, w.y, 0.8); } }
    const left = leftOf(w);
    if (w.k >= 1 && left < WARNS && (w.groan -= dt) <= 0) { w.groan = 0.5 + left * 0.24; G.sfx('groan', w.x, w.y, 0.8 + Math.random() * 0.35 + (1 - left / WARNS) * 0.3); if (within(w, G.player.x, G.player.y)) G.shake(1.5 + (1 - left / WARNS) * 2); }
    // The other side’s as dangerous as it ever was. What comes off a bad one is cold enough to feel.
    if (w.k >= 1 && w.hard > 0.6 && left > GOES && (w.bite -= dt) <= 0) {
      w.bite = 4.2 - w.hard * 1.2; let any = false; for (const a of G.actors) { if (light(a) || a.pet || a.ally || a.team === 'folk' || !within(w, a.x, a.y)) continue; a.st.chill = Math.max(a.st.chill ?? 0, a.def?.boss ? 0.5 : 1.3); any = true; }
      if (any) { G.sfx('freeze', w.x, w.y, 0.6); for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * w.r; G.addFx({ x: w.x + Math.cos(a) * d, y: w.y + Math.sin(a) * d, vx: 40, vy: -16, dur: 0.7, size: 2, color: '#e9fbff' }); } }
    }
    if (left < GOES) {
      const f = front(w), out = left <= 0, near = (c: { x: number; y: number }) => G.actors.some((a) => (a === G.player || a.ally || a.pet) && dist(a.x, a.y, c.x, c.y) < 22);
      // It goes from the far side, back towards where you fired from. The bit you’re standing on is the last to notice.
      const gone = w.cells.filter((c) => out || c.at > f && !near(c)); if (gone.length) {
        const s = new Set(gone); w.cells = w.cells.filter((c) => !s.has(c)); release(w, gone); w.lost.push(...gone);
        let n = 0; for (const c of gone) if (G.map.solidAt(c.x, c.y) === 2 && n++ < 6) { G.addFx({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 40, g: 260, dur: 0.4, size: 3, color: '#e9fbff' }); if (n === 1) G.sfx('crack', c.x, c.y, 0.8 + Math.random() * 0.5); }
        settle(false);
      }
      if (out) { G.ajar = G.ajar.filter((o) => o !== w); G.sfx('fold', w.x, w.y, 0.7); }
    }
  }
}

// ---- people --------------------------------------------------------------------------------------------------------------------
const AWAY = ['Is that supposed to be there?', 'There’s weather in it.', 'I’ll stand over here, thanks.', 'Mind the edge! Is there an edge?', 'Were you born in a barn?', 'Whose is that?', 'I’m not stepping in somebody else’s weather.'];
const COLD = [...AWAY, 'Shut the door, you’re letting the cold in.', 'My feet have gone numb looking at it.', 'You’ll catch your death in there.'];
/** Nobody who lives here wants to be in it. They back off, turn round and have a look. */
function backOff(a: Actor, dt: number): boolean {
  const w = G.ajar.find((o) => within(o, a.x, a.y, 70)); if (!w || a.mode === 'inside' || a.mode === 'script') return false;
  if (w.said < 3 && w.t > 0.4 && !a.bubble && !a.person?.quiet) { const l = w.biome === 'frost' ? COLD : AWAY; a.say(l[(w.seed + a.id * 5 + w.said * 3) % l.length]!, 2.6, 48); w.said++; }
  const d = dist(a.x, a.y, w.x, w.y) || 1;
  if (!a.still && within(w, a.x, a.y, 22)) { walk(a, a.x + ((a.x - w.x) / d) * 40, a.y + ((a.y - w.y) / d) * 40, 74, dt); return true; }
  a.moving = false; a.face(w.x, w.y); return true;
}
export function initWedge(): void { G.hooks.tick.push(tick); ring.f = backOff; }
