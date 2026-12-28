// The Endless Road, let out into somebody else’s field. You walk out of one side of the ring and you come in at the other. So does whoever’s after you, for as long as it takes them to work it out, and so does anything that’s been thrown.
import { dist, TAU } from '../engine/math.ts';
import type { Actor } from './actor.ts';
import { G, type Ajar, type Shot } from './game.ts';
import { GOES, leaks, leftOf, rim, within } from './ground.ts';
import { harm } from './leaks.ts';
import { feet } from './swept.ts';

type P2 = { x: number; y: number };
interface Gone { in: boolean; x: number; y: number; n: number }
/** How long you’ve got to stand at the edge before it lets go of you, how near the edge that is, and how many times round before they’ve worked it out. */
export const LETS = 0.7, NEAR = 34, TWIGS = 2;
let who = new Map<Actor, Gone>(), what = new Map<Shot, { in: boolean; n: number }>(), ring: Ajar | null = null, held = 0, free = false, /** Whether it’s ever had hold of you. Just inside the edge it hasn’t, till you go in. */ hooked = false;
/** Whether it’s let go of you, and how nearly. */
export const letGo = (): number => (free ? 1 : Math.min(1, held / LETS));
const loops = (w: Ajar): boolean => w.k >= 1 && leftOf(w) > GOES && w.does.includes('loop');
/** The open ground nearest to straight across, just inside. Nothing at all, if it’s all water or wall over there. */
export function across(w: Ajar, a: P2, h = 7): P2 | null {
  const an = Math.atan2(a.y - w.y, a.x - w.x) + Math.PI;
  for (const inside of [9, 22, 38, 56]) for (const turn of [0, 0.1, -0.1, 0.22, -0.22, 0.38, -0.38, 0.6, -0.6]) { const r = rim(w, an + turn) - inside, x = w.x + Math.cos(an + turn) * r, y = w.y + Math.sin(an + turn) * r; if (!G.map.blocked(x, y, h)) return { x, y }; }
  return null;
}
const ripple = (x: number, y: number): void => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; G.addFx({ x: x + Math.cos(a) * 7, y: y - 14 + Math.sin(a) * 11, vx: Math.cos(a) * 34, vy: Math.sin(a) * 34, dur: 0.34, size: 2, color: i % 2 ? '#e6fffa' : '#7ff5e2' }); } };
const HUH = ['Hang on.', 'I’ve been here.', 'Didn’t I just—?', 'That’s my own footprint.', 'I was going the OTHER way.'], AHA = ['Right. I’ve got it now.', 'Oh, very clever.', 'Stand STILL! Everybody stand still!'];
/** Out of one side and in at the other. Says whether there was anywhere to come in. */
function round(a: Actor, w: Ajar, q: Gone): boolean {
  const to = across(w, a, feet(a)); if (!to) return false; const p = G.player, dx = to.x - a.x, dy = to.y - a.y, was = { x: a.x, y: a.y }; ripple(a.x, a.y); a.x = to.x; a.y = to.y; q.n++; ripple(a.x, a.y); G.flowT = 0;
  if (a === p) {
    // The picture comes with you, so it’s everywhere else that seems to have moved.
    G.cam.x += dx; G.cam.y += dy; G.sfx('unfold', a.x, a.y, 1.35); for (const t of G.teles) if (t.own === p) { t.x += dx; t.y += dy; }
    for (const [i, f] of G.actors.filter((o) => (o.ally || o.pet) && !o.gone && !o.hidden && (within(w, o.x, o.y) || dist(o.x, o.y, was.x, was.y) < 120)).entries()) { const s = G.map.nearestFree(to.x + (to.x < w.x ? 1 : -1) * 6, to.y + 14 + i * 12, 7); f.x = s.x; f.y = s.y; f.vx = f.vy = 0; who.set(f, { in: within(w, f.x, f.y), x: f.x, y: f.y, n: 0 }); }
    // They were right behind you. It takes them a moment to see that they still are, only the other way round.
    for (const f of G.actors) if (f.team === 'foe' && f.aggro && !f.dead && !f.gone && within(w, f.x, f.y) && dist(f.x, f.y, was.x, was.y) < 190 && f.act !== 'strike') f.start('stun', f.def?.boss ? 0.2 : 0.55);
  } else { G.sfx('unfold', a.x, a.y, 1.1); if (a.human && a.team === 'foe' && !a.bubble) a.say(q.n >= TWIGS ? AHA[a.id % AHA.length]! : HUH[(a.id + q.n) % HUH.length]!, 1.9); else if (a.team === 'foe') a.emote(49, 1.1); }
  return true;
}
/** They’re not made to go round. Your friends go where you go, and nobody who lives here wants to be in it in the first place. */
function lets(a: Actor, w: Ajar, q: Gone): boolean {
  const p = G.player; if (a === p) return free || !hooked; if (a.script || a.team === 'folk' || a.away > 0) return true; if (a.ally || a.pet) return !within(w, p.x, p.y); return q.n >= (a.def?.boss ? 1 : TWIGS);
}
/** Anything thrown goes round three times at the most, a bit weaker each time. By then it’s nobody’s in particular. */
function thrown(w: Ajar): void {
  for (const s of G.shots) {
    if (s.orbit !== undefined || s.back) continue; const now = within(w, s.x, s.y), q = what.get(s); if (!q) { what.set(s, { in: now, n: 0 }); continue; }
    if (q.in && !now && q.n < 3) { const an = Math.atan2(s.y - w.y, s.x - w.x) + Math.PI, r = rim(w, an) - 6; s.x = w.x + Math.cos(an) * r; s.y = w.y + Math.sin(an) * r; s.hit.clear(); s.dmg *= 0.85; s.life = Math.max(s.life, (w.r * 2.2) / (Math.hypot(s.vx, s.vy) || 1)); q.n++; ripple(s.x, s.y); G.sfx('unfold', s.x, s.y, 1.7); q.in = true; continue; }
    q.in = now; if (!q.n || s.team !== 'foe' || s.life <= 0) continue;
    const a = G.actors.find((f) => f.team === 'foe' && !f.dead && !f.gone && !(f.away > 0) && dist(f.x, f.y - 6, s.x, s.y) < f.r + s.r); if (!a) continue; const v = Math.hypot(s.vx, s.vy) || 1; s.life = 0;
    harm(w, a, s.dmg * 1.4 + 2, { kx: (s.vx / v) * 80, ky: (s.vy / v) * 80, status: s.status, stagger: 0.5 }); if (a.human && !a.dead) a.say(a === s.own ? 'Ow! That was MINE!' : 'Who threw that?', 1.8, 51);
  }
  for (const s of what.keys()) if (!G.shots.includes(s)) what.delete(s);
}
function tick(dt: number): void {
  const w = G.ajar.length ? [...G.ajar].reverse().find(loops) : undefined; if (!w) { if (ring) clear(); return; } if (G.busy || G.dead) return; if (ring !== w) { clear(); ring = w; }
  const p = G.player;
  for (const a of [p, ...G.actors.filter((o) => o !== p)]) {
    if (a.gone || a.hidden || a.dead && a !== p) { who.delete(a); continue; } const now = within(w, a.x, a.y), q = who.get(a); if (!q) { who.set(a, { in: now, x: a.x, y: a.y, n: 0 }); continue; }
    // A step, a roll or a shove. If they’ve gone further than that in one go, they’ve found some other way out.
    if (q.in && !now && dist(a.x, a.y, q.x, q.y) < 90 && !lets(a, w, q) && round(a, w, q)) { q.in = true; if (a === p) held = 0; } else q.in = now; q.x = a.x; q.y = a.y;
  }
  const away = rim(w, Math.atan2(p.y - w.y, p.x - w.x)) - dist(p.x, p.y, w.x, w.y), inside = within(w, p.x, p.y);
  // Stand still by the edge and it lets go of you. Go back to the middle and it’s got you again.
  if (!inside || leaks(p.x, p.y)?.w !== w) { held = 0; free = hooked = false; } else if (!hooked) hooked = away > NEAR; else if (away > NEAR * 2) { held = 0; free = false; } else if (!free) { if (away < NEAR && Math.hypot(p.vx, p.vy) < 14 && p.act === 'idle' && !p.dashing) { held += dt; if (held >= LETS) { free = true; G.sfx('quiet', p.x, p.y, 1.8); ripple(p.x, p.y); G.float(p.x, p.y - 48, 'It’s let go', '#7ff5e2'); } } else held = Math.max(0, held - dt * 2); }
  thrown(w);
}
function clear(): void { who = new Map(); what = new Map(); ring = null; held = 0; free = hooked = false; }
/** Where you’d come in if you kept going, once you’re nearly at the edge, and how near that is. The picture puts you there, faintly. */
export function coming(): { x: number; y: number; k: number } | null {
  const w = ring; if (!w || free || !hooked || G.dead) return null; const p = G.player, d = dist(p.x, p.y, w.x, w.y), an = Math.atan2(p.y - w.y, p.x - w.x), away = rim(w, an) - d; if (away < 0 || away > 52 || !within(w, p.x, p.y)) return null;
  const q = across(w, p, feet(p)); if (!q) return null; const o = Math.atan2(q.y - w.y, q.x - w.x), r = dist(q.x, q.y, w.x, w.y) + away; return { x: w.x + Math.cos(o) * r, y: w.y + Math.sin(o) * r, k: 1 - away / 52 };
}
export function initAgain(): void { G.hooks.tick.push(tick); G.hooks.end.push(clear); }
