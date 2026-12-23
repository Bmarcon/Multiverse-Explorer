// What else the portal gun does. A doorway you fire and walk through, a short step, and a fold in the air.
import { input } from '../engine/input.ts';
import { angDiff, dist } from '../engine/math.ts';
import { UPGRADE } from '../content/weapons.ts';
import type { Actor } from './actor.ts';
import { assist, hurt, mouseWorld, playerState as P, rift, shoot, spend } from './combat.ts';
import { interrupt } from './foes.ts';
import { G } from './game.ts';
import * as S from './state.ts';
import { hint, key } from '../story/lib.ts';

export const HOLD = 0.32, FOLD = 5, FOLD_CD = 6, HALF = 24;
const up = (id: string) => !!G.save.up[id];
export const stepCost = () => Math.round((up('blink2') ? 16 : 22) * (G.wears('feather') ? 0.75 : 1) * (G.wears('fourway') ? 0.67 : 1));
export const stepLength = () => (up('blink2') ? 152 : 118);
export const foldCost = 34;

// ---- a doorway, in front of you ------------------------------------------------------------------------------------------
export const DOOR = { life: 22, far: 320, reach: 13 };
/** Somewhere ahead with room for a door: seen from here, stood on, and not on top of you. */
export function doorSpot(): { x: number; y: number } {
  const p = G.player, m = G.map, face = Math.atan2(p.fy, p.fx);
  for (const d of [60, 50, 42, 34]) for (const o of [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI]) {
    const down = Math.sin(face + o), x = p.x + Math.cos(face + o) * d, y = p.y + down * d * (down > 0 ? 1 + down * 0.65 : 0.9);          // a door is tall, and one below you would stand in front of you
    if (m.blocked(x, y, 9) || !m.clear(p.x, p.y, x, y) || crosses(p.x, p.y, x, y)) continue;
    if (m.props.some((q) => !q.gone && q.label && dist(q.x, q.y, x, y) < 22)) continue;
    return { x, y };
  }
  return m.nearestFree(p.x + p.fx * 34, p.y + p.fy * 34, 8);
}
/** Is there water, or anything else a foot will not go on, between here and there? */
function crosses(ax: number, ay: number, bx: number, by: number): boolean { const n = Math.ceil(dist(ax, ay, bx, by) / 8); for (let i = 1; i < n; i++) if (G.map.solidAt(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return true; return false; }

// ---- a short step --------------------------------------------------------------------------------------------------------------
/** The furthest place a step this way can end. Walls stop it. Water does not, as long as you could have walked round. */
export function landing(dx: number, dy: number, far = stepLength()): { x: number; y: number } | null {
  const p = G.player, m = G.map, k = Math.hypot(dx, dy) || 1; dx /= k; dy /= k;
  let wall = far; for (let d = 6; d <= far; d += 6) if (m.solidAt(p.x + dx * d, p.y + dy * d) === 1) { wall = d; break; }
  G.flow.compute(p.x, p.y, 58);
  for (let d = Math.min(far, wall); d >= HALF; d -= 4) {
    const x = p.x + dx * d, y = p.y + dy * d;
    if (x < 8 || y < 8 || x > m.pw - 8 || y > m.ph - 8 || m.blocked(x, y, 7) || !m.clear(p.x, p.y, x, y) || G.flow.reach(x, y) === 65535) continue;
    return { x, y };
  }
  return null;
}
/** Which way a caught shot goes: at the mouse, along the stick, or at whoever is most nearly in front. */
function aim(x: number, y: number, fx: number, fy: number): number {
  if (input.source === 'keyboard' && input.mouse.used) { const w = mouseWorld(); return Math.atan2(w.y + 6 - y, w.x - x); }
  if (input.aim.active) return Math.atan2(input.aim.y, input.aim.x);
  const face = Math.atan2(fy, fx); let best: Actor | null = null, bs = Infinity;
  for (const a of G.actors) { if (a.team !== 'foe' || a.dead || a.gone || a.away > 0 || a.hidden) continue; const d = dist(x, y, a.x, a.y); if (d > 340) continue; const s = d + Math.abs(angDiff(face, Math.atan2(a.y - y, a.x - x))) * 90; if (s < bs) { bs = s; best = a; } }
  return best ? Math.atan2(best.y - 6 - y, best.x - x) : face;
}
/** Shots that were nearly on you, and that the step goes through. They come out of the far door, pointing the other way. */
function snatch(x0: number, y0: number, x1: number, y1: number): number {
  if (!up('catch')) return 0;
  const len = dist(x0, y0, x1, y1) || 1, dx = (x1 - x0) / len, dy = (y1 - y0) / len, wide = up('catch2'), near = wide ? 128 : 86; let n = 0;
  for (const s of G.shots) {
    if (s.team !== 'foe' || s.orbit !== undefined) continue;
    const ax = (s.x - x0) * dx + (s.y - y0) * dy, off = Math.abs((s.x - x0) * dy - (s.y - y0) * dx);
    if (ax < -14 || ax > len + 10 || off > (wide ? 26 : 18) + s.r || dist(s.x, s.y, x0, y0) > near + s.r) continue;
    const an = aim(x1, y1, dx, dy) + (n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.12 : 0), v = Math.min(420, Math.max(230, Math.hypot(s.vx, s.vy) * 1.5));
    s.x = x1 + Math.cos(an) * 16; s.y = y1 + Math.sin(an) * 12; s.vx = Math.cos(an) * v; s.vy = Math.sin(an) * v; s.team = 'player'; s.dmg = s.dmg * 2.6 + 6; s.life = Math.max(1.3, s.life); s.t = 0; s.hit.clear(); s.from = G.player; s.tint = '#66ffe3'; s.proof = false; n++;
  }
  return n;
}
export function step(mx: number, my: number): boolean {
  const p = G.player, m = Math.hypot(mx, my), dx = m > 0.2 ? mx / m : p.fx, dy = m > 0.2 ? my / m : p.fy, to = landing(dx, dy);
  if (!to) { G.sfx('uiBad'); return false; }
  if (!spend(stepCost())) { G.sfx('uiBad'); G.toast('Low energy', 56); return false; }
  const from = { x: p.x, y: p.y };
  P.shield = false; P.charge = 0; P.stale = true; p.act = 'idle'; p.actT = 0; p.vx = p.vy = p.kx = p.ky = 0; p.fx = dx; p.fy = dy;
  p.x = to.x; p.y = to.y; G.buffs.dash = Math.max(G.buffs.dash, 0.2);
  for (const [q, s] of [[from, -0.5], [to, 0.4]] as const) G.addFx({ sprite: 'fx_12', x: q.x, y: q.y - 18, dur: 0.3, scale: 0.9, grow: s });
  for (let i = 1; i < 6; i++) G.addFx({ x: from.x + ((to.x - from.x) * i) / 6, y: from.y - 16 + ((to.y - from.y) * i) / 6, dur: 0.22 + i * 0.03, size: 3, color: '#66ffe3' });
  G.sfx('blink');
  const n = snatch(from.x, from.y, to.x, to.y);
  if (n) { G.sfx('catch'); G.hitstop = Math.max(G.hitstop, 0.09); G.shake(4, dx, dy); G.save.energy = Math.min(S.maxEnergy(G.save), G.save.energy + 12 * n); p.face(p.x + Math.cos(aim(p.x, p.y, dx, dy)) * 20, p.y + Math.sin(aim(p.x, p.y, dx, dy)) * 20); G.float(p.x, p.y - 50, n > 1 ? `Returned × ${n}` : 'Returned!', '#66ffe3', true); }
  for (const f of stepped) f();
  return true;
}
/** Anything that wants to know you have just made a noise like that. */
export const stepped: (() => void)[] = [];

// ---- a fold in the air ------------------------------------------------------------------------------------------------------------
/** Who can be put away. Big ones, people, and anybody the story is not finished with, only stagger. */
export const folds = (a: Actor): boolean => !!a.def && !a.def.boss && !a.person && a.stop === undefined && !a.held && !a.yielded && a.mode !== 'script' && a.team === 'foe';
export function fold(a: Actor): void {
  if (a.dead || a.gone || a.away > 0) return;
  hurt(a, 4, { from: G.player }); if (a.dead || a.gone) return;
  G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 16, dur: 0.45, scale: 1.2, grow: -1 }); G.sfx('fold', a.x, a.y);
  if (!folds(a)) { if (a.held || a.yielded || a.mode === 'script') return; if (!interrupt(a, 0.6) && a.act === 'idle') a.start('stun', a.def?.boss ? 0.5 : 1.2); a.expose = Math.max(a.expose, 2); G.float(a.x, a.y - 44 * a.scale, 'Too much to fold', '#9ff5e4'); return; }
  a.away = up('trap2') ? FOLD + 3 : FOLD; a.hidden = true; a.act = 'idle'; a.strike = undefined; a.dashing = false; a.tick = 0; a.kx = a.ky = a.vx = a.vy = 0; a.bubble = undefined; G.teles = G.teles.filter((t) => t.by !== a);
  G.float(a.x, a.y - 40, 'Folded', '#9ff5e4', true);
}
/** Back where they were, facing the wrong way. */
export function unfold(a: Actor): void {
  a.away = 0; a.hidden = false; const q = G.map.nearestFree(a.x, a.y, 8); a.x = q.x; a.y = q.y; a.fx = -a.fx; a.start('stun', 1.6); a.expose = Math.max(a.expose, up('trap2') ? 4 : 2.4); a.cd = Math.max(a.cd, 0.6);
  G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 16, dur: 0.4, scale: 0.4, grow: 1 }); G.sfx('unfold', a.x, a.y);
}
export function castFold(): boolean {
  const p = G.player;
  if (G.cds.rift > 0) { G.sfx('uiBad'); G.toast('The gun’s still cooling', 62); return false; }
  if (!spend(foldCost)) { G.sfx('uiBad'); G.toast('Low energy', 56); return false; }
  const t = input.source === 'keyboard' && input.mouse.used ? null : assist(250, 1.5); if (t) p.face(t.x, t.y);
  const an = t ? Math.atan2(t.y - p.y, t.x - p.x) : aim(p.x, p.y, p.fx, p.fy); p.fx = Math.cos(an); p.fy = Math.sin(an);
  G.cds.rift = FOLD_CD; P.shield = false; P.stale = true; p.start('shoot', 0.22);
  shoot({ x: p.x + p.fx * 16, y: p.y + p.fy * 12, ang: an, speed: 360, life: 0.72, dmg: 0, team: 'player', sprite: 12, r: 11, on: fold });
  G.sfx('foldShot'); G.shake(2, -p.fx, -p.fy); return true;
}

// ---- one button --------------------------------------------------------------------------------------------------------------------------
/** Tap to step. Hold for the fold, once you have it. Until then there is nothing to wait for, so it goes at once. */
rift.f = (dt, mx, my, free) => {
  G.cds.rift = Math.max(0, G.cds.rift - dt);
  if (!up('blink') || G.atPeace) { P.rift = 0; return; }
  const two = up('trap');
  if (input.pressed('rift') && free) { if (two) P.rift = 0.001; else { step(mx, my); return; } }
  if (P.rift <= 0) return;
  if (!free) { P.rift = 0; return; }
  if (input.held('rift')) { P.rift += dt; if (P.rift >= HOLD) { P.rift = 0; castFold(); } } else { P.rift = 0; step(mx, my); }
};
rift.unfold = unfold;
/** Said once for each, the first time you are out with it. */
export function initGun(): void {
  G.hooks.tick.push(() => {
    if (G.busy || G.kind !== 'world' || !up('blink')) return;
    hint('rift1', `${key('rift')}: step through a short portal, past enemies and shots`, UPGRADE.blink!.icon);
    if (up('catch') && G.time % 7 < 0.02) hint('rift2', 'Step through a shot as it reaches you to send it back', UPGRADE.catch!.icon);
    if (up('trap') && G.time % 9 < 0.02) hint('rift3', `Hold ${key('rift')} to fold one enemy away for a while`, UPGRADE.trap!.icon);
  });
}
