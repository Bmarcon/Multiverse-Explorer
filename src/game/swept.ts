// The water’s come in and somebody was standing where it’s come to. It picks them up and puts them down where it stops. Nobody drowns. It’s cold, it’s undignified, and it’s usually funnier when it’s them.
import { clamp, dist, TAU } from '../engine/math.ts';
import type { Actor } from './actor.ts';
import { playerState } from './combat.ts';
import { G, type Ajar } from './game.ts';
import { rim } from './ground.ts';
import { harm } from './leaks.ts';

type P2 = { x: number; y: number };
interface Adrift { a: Actor; from: P2; to: P2; t: number; dur: number; w?: Ajar; drip: number }
let l: Adrift[] = [];
export const adrift = (a: Actor): boolean => l.some((q) => q.a === a);
export const feet = (a: Actor): number => Math.min(8, a.r * 0.7);
/** Some part of a foot’s over water. */
export const dips = (a: Actor): boolean => { const h = feet(a); return ([[-h, -5], [h, -5], [-h, 1], [h, 1]] as const).some(([x, y]) => G.map.solidAt(a.x + x, a.y + y) === 2); };
/** The water’s nothing to do with them: they’re over it, or they aren’t here. */
export const light = (a: Actor): boolean => !!a.hover || a.gone || a.hidden || a.dead && a !== G.player;
/** Will it still be dry here when the water’s right up? */
export function stays(x: number, y: number, h = 7): boolean {
  const m = G.map; if (m.blocked(x, y, h)) return false; const i = m.cell(x, y);
  if (m.tide && !m.held.has(i) && !m.tide.stays(i)) return false;
  return !G.ajar.some((w) => { if (!w.sea) return false; const d = dist(x, y, w.x, w.y); return d < rim(w, Math.atan2(y - w.y, x - w.x)) + 6 && highAt(w, x, y) < 1; });
}
const highAt = (w: Ajar, x: number, y: number): number => { const s = w.sea!, a = Math.floor((x - s.X0) / 16), b = Math.floor((y - s.Y0) / 16); return s.h[b * s.W + a] ?? 9; };
export function dryland(x: number, y: number, h = 7): P2 {
  for (let r = 0; r < 900; r += 12) for (let a = 0, n = r ? 24 : 1; a < n; a++) { const X = x + Math.cos((a / 24) * TAU) * r, Y = y + Math.sin((a / 24) * TAU) * r; if (stays(X, Y, h)) return { x: X, y: Y }; }
  return G.map.nearestFree(x, y, h);
}
/** The far side of the ring from you, for choice. That’s the whole point of it. */
function away(a: Actor, w: Ajar): P2 {
  const p = G.player, h = feet(a); let best: P2 | null = null, k = 1e9;
  for (let i = 0; i < 28; i++) { const an = (i / 28) * TAU; for (const more of [12, 30]) { const r = rim(w, an) + more, x = w.x + Math.cos(an) * r, y = w.y + Math.sin(an) * r; if (!stays(x, y, h)) continue; const v = dist(x, y, a.x, a.y) - dist(x, y, p.x, p.y) * 0.9; if (v < k) { k = v; best = { x, y }; } break; } }
  return best ?? dryland(a.x, a.y, h);
}
const spray = (x: number, y: number, n: number, v: number): void => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; G.addFx({ x: x + Math.cos(a) * 7, y: y - 3, vx: Math.cos(a) * v, vy: -40 - Math.random() * v * 1.4, g: 300, dur: 0.35 + Math.random() * 0.25, size: 2, color: i % 3 ? '#bfeaff' : '#ffffff' }); } };
const OH = ['Every time.', 'I knew that. I knew that.', 'It’s only wet.', 'Forgot to count.', 'Ooh, that’s fresh.'];
/** Has it got to this one? `w` is the ring, if it’s a ring that’s doing it. */
export function caught(a: Actor, w?: Ajar, quiet = false): void {
  if (light(a) || adrift(a) || !dips(a)) return; const p = G.player, mine = a !== p && (a.ally || a.pet), h = feet(a), goes = l.find((q) => q.a === p);
  const near = goes ? goes.to : p, to = mine ? dryland(near.x - p.fx * 20, near.y - p.fy * 14, h) : w && a.team === 'foe' ? away(a, w) : dryland(a.x, a.y, h), d = dist(a.x, a.y, to.x, to.y);
  if (a.homeX !== undefined && a !== p) { a.homeX = to.x; a.homeY = to.y; }
  if (quiet || d < 5) { a.x = to.x; a.y = to.y; return; }
  const dur = clamp(d / 190, 0.32, 1.25); l.push({ a, from: { x: a.x, y: a.y }, to, t: 0, dur, w, drip: 0 }); a.vx = a.vy = a.kx = a.ky = 0; a.dashing = false; a.queue.length = 0; a.strike = undefined; if (a.script) a.script = undefined;
  G.sfx('splash', a.x, a.y, a === p || a.r > 15 ? 0.8 : 1.1); spray(a.x, a.y, a === p ? 16 : 8, 60); G.addFx({ sprite: 'fx_13', x: a.x, y: a.y, dur: 0.4, scale: 0.8, grow: 0.7, ground: true }); delete a.st.burn; a.soak = 6;
  if (a === p) { p.act = 'idle'; playerState.stun = Math.max(playerState.stun, dur); playerState.shield = false; p.hurtT = Math.max(p.hurtT, dur + 0.5); p.st.chill = Math.max(p.st.chill ?? 0, dur + 1.5); G.shake(4); G.float(p.x, p.y - 48, 'Cold!', '#bfeaff', true); }
  else if (a.team === 'foe') { a.start('stun', dur + (a.def?.boss ? 0.15 : 0.9)); G.teles = G.teles.filter((t) => t.by !== a); }
  else if (a.person && !mine) a.say(OH[(a.id + Math.floor(G.time)) % OH.length]!, 2.2, 50);
}
/** Whatever’s been dropped floats, and finds its own way to the edge. */
export function floats(): void { for (const k of G.pickups) if (G.map.solidAt(k.x, k.y) === 2) { const q = dryland(k.x, k.y, 5); k.x = q.x; k.y = q.y; k.vx = k.vy = 0; spray(k.x, k.y, 3, 24); } }
function land(q: Adrift): void {
  const { a, to } = q; a.x = to.x; a.y = to.y; a.vx = a.vy = 0; if (a.gone) return; spray(a.x, a.y, 6, 40);
  if (q.w && a.team === 'foe') harm(q.w, a, a.maxHp * (a.elite ? 0.07 : 0.12) + 3 + q.w.hard * 8, { by: 'blunt', stagger: 0.5 });
}
export function drifting(dt: number): void {
  if (!l.length) return; const over = l.filter((q) => (q.t += dt) >= q.dur || G.busy > 0 || q.a.gone);
  for (const q of l) { const k = clamp(q.t / q.dur, 0, 1), e = k * k * (3 - 2 * k), bob = Math.sin(q.t * 11) * 2; q.a.x = q.from.x + (q.to.x - q.from.x) * e; q.a.y = q.from.y + (q.to.y - q.from.y) * e + bob; q.a.vx = q.a.vy = q.a.kx = q.a.ky = 0; if ((q.drip -= dt) <= 0) { q.drip = 0.07; G.addFx({ x: q.a.x + (Math.random() - 0.5) * 14, y: q.a.y - 2, vx: (Math.random() - 0.5) * 30, vy: -10, dur: 0.5, size: 2 + Math.floor(Math.random() * 2), color: '#e6fbff' }); } }
  if (over.length) { l = l.filter((q) => !over.includes(q)); over.forEach(land); }
}
export function initSwept(): void { G.hooks.tick.push(drifting); G.hooks.end.push(() => { l = []; }); }
