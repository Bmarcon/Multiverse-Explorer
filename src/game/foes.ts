// Enemies. Every attack is announced: wind-up first, damage second.
import { angDiff, damp, dist, TAU } from '../engine/math.ts';
import { BOSS, BROOD, ENEMIES, dmgScale, hpScale, type EnemyDef } from '../content/enemies.ts';
import type { SpawnGroup } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { Actor, move } from './actor.ts';
import { blast, fair, hurt, later, leak, marks, rift, shoot, statuses } from './combat.ts';
import { FIRM, grip } from './footing.ts';
import { drift, fleet, given, holds, murk, pushed } from './ground.ts';
import { G, type Tele } from './game.ts';
import { doer, pace } from './pace.ts';
import { turned, wane } from './wane.ts';
import * as S from './state.ts';
import { rule } from './rare/rules.ts';
import { hint } from '../story/lib.ts';

export function makeFoe(id: string | EnemyDef, x: number, y: number, o: { group?: number; tag?: string; elite?: boolean; danger?: number; name?: string } = {}): Actor {
  const def = typeof id === 'string' ? ENEMIES[id]! : id, d = o.danger ?? G.danger, a = new Actor('foe', def.sprite, x, y);
  a.def = def;
  a.human = !!def.human;
  a.hover = def.hover ?? 0;
  a.r = def.r;
  a.level = d;
  a.elite = !!o.elite;
  a.scale = o.elite ? 1.22 : 1;
  const law = G.kind === 'world' && !def.human && !o.tag ? G.prof?.law : undefined, big = law === 'giants' ? 1.6 : law === 'tiny' ? 0.62 : 1;
  a.scale *= big; a.r *= big;
  a.maxHp = a.hp = Math.round(def.hp * (def.boss ? BOSS.hp : 1) * hpScale(d) * (o.elite ? 1.9 : 1) * (law === 'giants' ? 2 : law === 'tiny' ? 0.45 : 1) * (G.set.difficulty === 'hard' ? 1.2 : G.set.difficulty === 'story' ? 0.8 : 1));
  a.group = o.group;
  a.tag = o.tag;
  a.cd = 0.5 + Math.random();
  a.bossName = o.name ?? (def.boss ? def.name : undefined);
  a.strafe = Math.random() < 0.5 ? 1 : -1;
  a.fx = Math.random() < 0.5 ? 1 : -1; a.fy = 0;
  G.actors.push(a);
  return a;
}
/** A person who has decided to fight you. */
export function folkDef(p: Person): EnemyDef {
  const gun = ['guard', 'hunter', 'smith', 'drifter'].includes(p.job), k = p.danger;
  return { id: 'folk', name: p.name, sprite: p.sprite, human: true, hp: 46 + k * 9, dmg: 7 + k * 1.4, speed: 58 + k * 2.4, ai: gun && k > 3 ? 'ranged' : 'melee', range: gun && k > 3 ? 165 : 36, wind: Math.max(0.32, 0.6 - k * 0.03), cd: Math.max(0.8, 1.7 - k * 0.09), r: 9, shot: { sprite: 9, speed: 200 + k * 10 }, drops: [], credits: 6 + k * 3, fame: k };
}
export function spawnGroup(g: SpawnGroup): Actor[] {
  const out: Actor[] = [];
  const n = G.prof?.law === 'tiny' && !g.tag && !g.elite ? g.n * 2 + 1 : g.n;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, d = g.n === 1 ? 0 : g.r * (0.3 + Math.random() * 0.6), q = G.map.nearestFree(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d, 9);
    out.push(makeFoe(g.enemy, q.x, q.y, { group: g.i, tag: g.tag, elite: g.elite }));
  }
  return out;
}
/** Groups wake when you get near and sleep when you leave, so a big world stays cheap. */
export const deepKey = (k: string) => `u${G.deep?.poi}:${G.deep?.depth}:${k}`;
/** Something living here that the others would sooner not meet. lodgers.ts knows. */
export const shoo = { f: (_g: SpawnGroup): boolean => false };
export function updateGroups(): void {
  if ((G.kind !== 'world' && G.kind !== 'under') || !G.d) return;
  if (G.kind === 'under') { for (const g of G.map.groups) if (!G.spawned.has(g.i) && dist(G.player.x, G.player.y, g.x, g.y) < 520 && !(g.tag === 'deepboss' && G.d.opened[deepKey('boss')])) { G.spawned.add(g.i); spawnGroup(g); } return; }
  const p = G.player, today = S.day(G.save);
  for (const g of G.map.groups) {
    const d = dist(p.x, p.y, g.x, g.y);
    if (d < 680 && !G.spawned.has(g.i)) {
      const c = G.d.cleared[g.i];
      if (c !== undefined && (c === -1 || c > today)) continue;
      if (c !== undefined && d < 420) continue;                // never pop in on screen
      if (shoo.f(g)) continue;
      G.spawned.add(g.i);
      spawnGroup(g);
    } else if (d > 980 && G.spawned.has(g.i)) {
      const mine = G.actors.filter((a) => a.group === g.i && !a.dead);
      if (mine.some((a) => dist(a.x, a.y, p.x, p.y) < 700)) continue;
      G.spawned.delete(g.i);
      G.actors = G.actors.filter((a) => a.group !== g.i);
    }
  }
}
export function groupCleared(i: number): boolean { return !G.actors.some((a) => a.group === i && !a.dead && !a.gone); }

export const dmgOf = (a: Actor, k = 1) => (a.scale > 1.5 ? 1.3 : a.scale < 0.7 ? 0.6 : 1) * a.def!.dmg * (a.def!.boss ? BOSS.dmg : 1) * dmgScale(a.level) * k * (a.elite ? 1.25 : 1) * (a.enraged ? 1.12 : 1) * given(a);
export const tele = (t: Partial<Tele> & { shape: Tele['shape']; x: number; y: number; dur: number }): Tele => { const q: Tele = { r: 40, ang: 0, w: 24, t: 0, foe: true, own: doer.a, ...t }; G.teles.push(q); return q; };

/** Something you’ve let out goes for whatever’s nearest. You count as a bit further off than you are. */
function prey(a: Actor): Actor | undefined {
  let best: Actor | undefined, bd = 340; for (const q of G.actors) if (q !== a && q.team === 'foe' && !q.dead && !q.gone && !q.hidden && !q.held && !q.yielded && !(q.wild > 0) && q.away <= 0) { const d = dist(a.x, a.y, q.x, q.y); if (d < bd) { best = q; bd = d; } }
  if (a.glad) return best; const d = dist(a.x, a.y, G.player.x, G.player.y) * 1.25; return !G.dead && !G.busy && d < Math.min(bd, 150) ? G.player : best;
}
/** What happens when it’s had enough. pocket.ts knows. */
export const spent = { f: (_a: Actor): void => {} };
/** Player first, but a companion in its face will do. Somebody asking for trouble comes before either. */
function target(a: Actor): Actor {
  if (a.wild > 0) return prey(a) ?? G.player;
  const l = a.lure; if (l && l.t > 0 && !l.at.downT && !l.at.gone) return l.at;
  let best = G.player, bd = dist(a.x, a.y, G.player.x, G.player.y) * 0.85;
  for (const q of G.actors) if (fair(q) && !q.gone && !q.hidden) { const d = dist(a.x, a.y, q.x, q.y); if (d < bd) { best = q; bd = d; } }
  return best;
}
function steer(a: Actor, tx: number, ty: number, sp: number, dt: number, direct = false): void {
  let dx = tx - a.x, dy = ty - a.y;
  const m = Math.hypot(dx, dy) || 1;
  dx /= m; dy /= m;
  if (!direct && !a.hover && !G.map.clear(a.x, a.y, tx, ty)) { const f = G.flow?.dir(a.x, a.y); if (f && dist(tx, ty, G.player.x, G.player.y) < 60) { dx = f.x; dy = f.y; } }
  // Keep out of each other's boots.
  for (const o of G.actors) if (o !== a && !o.dead && !o.gone && o.team === 'foe') { const d = dist(a.x, a.y, o.x, o.y), w = a.r + o.r + 3; if (d < w && d > 0.1) { dx += ((a.x - o.x) / d) * 0.9; dy += ((a.y - o.y) / d) * 0.9; } }
  const n = Math.hypot(dx, dy) || 1;
  const g = Math.min(7, grip(a)); a.vx = damp(a.vx, (dx / n) * sp, g, dt);
  a.vy = damp(a.vy, (dy / n) * sp, g, dt);
  a.moving = sp > 4;
  if (a.act === 'idle') { a.fx = damp(a.fx, dx / n, 9, dt); a.fy = damp(a.fy, dy / n, 9, dt); }
}
const stop = (a: Actor, dt: number) => { const g = Math.min(10, grip(a)); a.vx = damp(a.vx, 0, g, dt); a.vy = damp(a.vy, 0, g, dt); a.moving = false; };

/** Cuts off whatever they were about to do, and takes its mark off the ground. Big ones can only be caught early, and some things cannot be called back at all. */
export function interrupt(a: Actor, secs: number): boolean {
  if (a.act !== 'wind' && !a.dashing || a.def?.boss && (a.act !== 'wind' || a.steady || a.actT > a.actDur * 0.5)) return false;
  a.dashing = false; a.tick = 0; a.strike = undefined; a.start('stun', a.def?.boss ? Math.min(secs, 0.6) : secs);
  G.teles = G.teles.filter((t) => t.by !== a);
  return true;
}
export function wind(a: Actor, t: number, strike: () => void, recover = 0.35): void {
  a.start('wind', Math.max(0.29, a.enraged ? t * 0.85 : t));             // never less warning than anybody could use
  a.strike = strike; a.steady = false; a.aims = undefined;
  a.cd = a.def!.cd * (0.8 + Math.random() * 0.5) * (a.enraged ? 0.75 : 1) + recover;
}
function hitCone(a: Actor, reach: number, half: number, k = 1, push = 150): void {
  const an = Math.atan2(a.fy, a.fx);
  for (const q of marks(a)) {
    const d = dist(a.x, a.y, q.x, q.y) - q.r;
    if (d < reach && (Math.abs(angDiff(an, Math.atan2(q.y - a.y, q.x - a.x))) < half || d < a.r * 0.7)) hurt(q, dmgOf(a, k), { from: a, kx: Math.cos(an) * push, ky: Math.sin(an) * push, status: a.def!.status });
  }
}
export function fireAt(a: Actor, ang: number, k = 0.85, o: { speed?: number; sprite?: number; r?: number; boom?: number; life?: number; proof?: boolean } = {}): void {
  const s = a.def!.shot!;
  shoot({ x: a.x + Math.cos(ang) * (a.r + 4), y: a.y + Math.sin(ang) * a.r * 0.6, ang, speed: o.speed ?? s.speed, life: o.life ?? 2.2, dmg: dmgOf(a, k), team: 'foe', sprite: o.sprite ?? s.sprite, r: o.r ?? 6, status: a.def!.status, boom: o.boom, proof: o.proof, tint: a.def!.hush ? '#b8b8d8' : undefined });
}
export function dashAt(a: Actor, t: Actor, windT: number, speed: number, len: number, k = 1.1): void {
  a.face(t.x, t.y);
  const an = Math.atan2(t.y - a.y, t.x - a.x);
  tele({ shape: 'line', x: a.x, y: a.y, ang: an, r: len, w: a.r * 1.6, dur: windT, by: a });
  wind(a, windT, () => { a.dashing = true; a.dashX = Math.cos(an) * speed; a.dashY = Math.sin(an) * speed; a.start('strike', len / speed); a.tick = k; G.sfx('dodge', a.x, a.y, 0.7); }, 0.5);
}

// ---- ordinary behaviour ------------------------------------------------------------------
export function attack(a: Actor, t: Actor, d: number): void {
  const e = a.def!;
  a.face(t.x, t.y);
  if (e.ai === 'charger') { dashAt(a, t, e.wind, 300, Math.min(190, d + 60)); return; }
  if (e.ai === 'ranged' || e.ai === 'turret') {
    if (a.elite && a.pattern++ % 3 === 2) { M.orb!(a, t, d); return; }
    wind(a, e.wind, () => { a.face(t.x, t.y); const an = Math.atan2(t.y - a.y, t.x - a.x), n = a.elite || (a.level > 6 && !e.human) ? 3 : 1; for (let i = 0; i < n; i++) fireAt(a, an + (i - (n - 1) / 2) * 0.22); G.sfx(e.human || e.ai === 'turret' ? 'shoot' : 'zap', a.x, a.y, 0.85); a.start('strike', 0.2); }); a.aims = t;
    return;
  }
  if (e.ai === 'lobber') {
    if (d < 56) { tele({ shape: 'circle', x: a.x, y: a.y, r: 50, dur: e.wind, by: a }); wind(a, e.wind, () => { blast(a.x, a.y, 50, dmgOf(a), { team: 'foe', from: a, status: e.status }); G.addFx({ sprite: 'fx_5', x: a.x, y: a.y - 8, dur: 0.35, scale: 1.2, grow: 0.4 }); a.start('strike', 0.2); }); return; }
    const x = t.x + t.vx * 0.35, y = t.y + t.vy * 0.35;
    const c = tele({ shape: 'circle', x, y, r: 34, dur: e.wind + 0.45, by: a });
    wind(a, e.wind, () => { c.by = undefined; lob(a, x, y, 34, 0.45); a.start('strike', 0.2); });
    return;
  }
  tele({ shape: 'cone', x: a.x, y: a.y, ang: Math.atan2(t.y - a.y, t.x - a.x), r: e.range + a.r + 6, w: 1.5, dur: e.wind, by: a });
  wind(a, e.wind, () => { a.kx += a.fx * 130; a.ky += a.fy * 130; hitCone(a, e.range + 12, 0.95); G.sfx('swing', a.x, a.y, 0.75); G.swoosh(a, e.range + a.r + 4, 1.5, FOE, { dir: a.strafe }); a.start('strike', 0.22); });
}
/** Something thrown in an arc: it lands where the circle is. */
function lob(a: Actor, x: number, y: number, r: number, time: number, pool = true, kind: 'acid' | 'fire' | 'hush' | 'frost' = 'acid'): void {
  const k = a.def!.shot?.sprite ?? 10, x0 = a.x, y0 = a.y - 20;
  for (let i = 0; i < 6; i++) later((i / 6) * time, () => { const q = i / 6; G.addFx({ sprite: 'fx_' + k, x: x0 + (x - x0) * q, y: y0 + (y - y0) * q - Math.sin(q * 3.14) * 46, dur: time / 5, scale: 0.7 }); });
  later(time, () => { blast(x, y, r, dmgOf(a, 0.9), { team: 'foe', from: a, status: a.def!.status }); G.addFx({ sprite: kind === 'fire' ? 'fx_2' : kind === 'frost' ? 'fx_4' : kind === 'hush' ? 'fx_6' : 'fx_5', x, y: y - 6, dur: 0.35, scale: r / 34, grow: 0.3 }); G.sfx(kind === 'fire' ? 'boom' : kind === 'frost' ? 'freeze' : 'acid', x, y); if (pool) G.zones.push({ x, y, r: r * 0.8, life: 2.6, max: 2.6, kind, team: 'foe', dmg: dmgOf(a, 0.25), tick: 0.4 }); });
}

/** The colour of being hit, so that nobody has to work out whose swing that was. */
const FOE = '#ff8f7a';
// ---- bosses: a deck of moves each, and a harder deck when hurt -----------------------------
type Move = (a: Actor, t: Actor, d: number) => void;
export const M: Record<string, Move> = {
  slam: (a) => { const r = a.r + 62; tele({ shape: 'circle', x: a.x, y: a.y, r, dur: a.def!.wind, by: a }); wind(a, a.def!.wind, () => { blast(a.x, a.y, r, dmgOf(a, 1.15), { team: 'foe', from: a, push: 240, status: a.def!.status }); G.addFx({ sprite: 'fx_13', x: a.x, y: a.y, dur: 0.4, scale: r / 40, grow: 0.4, ground: true }); G.shake(8); G.sfx('boom', a.x, a.y); a.start('strike', 0.3); }); },
  wave: (a) => { tele({ shape: 'circle', x: a.x, y: a.y, r: a.r + 16, dur: a.def!.wind, by: a }); wind(a, a.def!.wind, () => { const n = a.enraged ? 2 : 1; for (let i = 0; i < n; i++) later(i * 0.55, () => { G.waves.push({ x: a.x, y: a.y, r: 14, speed: 175, max: 270, dmg: dmgOf(a, 0.85), hit: false, status: a.def!.status, color: a.def!.hush ? '#d7d7ff' : a.def!.id === 'slagking' ? '#ff9a4a' : '#bfefff' }); G.sfx('hitHeavy', a.x, a.y); G.shake(5); }); a.start('strike', 0.4); }, 0.7); },
  charge: (a, t, d) => { dashAt(a, t, a.def!.wind, 360, Math.min(330, d + 110), 1.25); if (a.enraged) a.queue.push(() => dashAt(a, target(a), 0.45, 390, 280, 1.1)); },
  volley: (a, t) => { wind(a, a.def!.wind * 0.8, () => { const an = Math.atan2(t.y - a.y, t.x - a.x), n = a.enraged ? 7 : 5; for (let i = 0; i < n; i++) fireAt(a, an + (i - (n - 1) / 2) * 0.2, 0.75); G.sfx('shoot', a.x, a.y, 0.7); a.start('strike', 0.25); }); a.aims = t; },
  ring: (a) => { wind(a, a.def!.wind, () => { const n = a.enraged ? 18 : 12; for (let w = 0; w < (a.enraged ? 2 : 1); w++) later(w * 0.4, () => { for (let i = 0; i < n; i++) fireAt(a, ((i + w * 0.5) / n) * TAU, 0.7); G.sfx('zap', a.x, a.y, 0.6); }); a.start('strike', 0.4); }); },
  rain: (a, t) => { wind(a, 0.4, () => { const n = a.enraged ? 7 : 5; for (let i = 0; i < n; i++) later(i * 0.26, () => { const x = t.x + t.vx * 0.3 + (Math.random() - 0.5) * (i ? 90 : 10), y = t.y + t.vy * 0.3 + (Math.random() - 0.5) * (i ? 80 : 10); tele({ shape: 'circle', x, y, r: 36, dur: 0.75 }); later(0.3, () => lob(a, x, y, 36, 0.45, i % 2 === 0, (a.def!.hush ? 'hush' : a.def!.id === 'rimeback' ? 'frost' : a.def!.id === 'slagking' ? 'fire' : 'acid'))); }); a.start('strike', 0.9); }, 1); },
  burst: (a, t) => { wind(a, a.def!.wind * 0.7, () => { for (let i = 0; i < (a.enraged ? 9 : 6); i++) later(i * 0.085, () => { if (a.dead) return; a.face(t.x, t.y); fireAt(a, Math.atan2(t.y - a.y, t.x - a.x) + (Math.random() - 0.5) * 0.18, 0.55); G.sfx('shoot', a.x, a.y, 0.9); }); a.start('strike', 0.8); }); a.aims = t; },
  beam: (a, t) => { a.face(t.x, t.y); const an = Math.atan2(t.y - a.y, t.x - a.x), w = a.def!.wind + 0.2; tele({ shape: 'line', x: a.x, y: a.y, ang: an, r: 380, w: 26, dur: w, by: a }); wind(a, w, () => { for (const q of [G.player, ...G.actors.filter((o) => o.ally)]) { const ax = (q.x - a.x) * Math.cos(an) + (q.y - a.y) * Math.sin(an), off = Math.abs(-(q.x - a.x) * Math.sin(an) + (q.y - a.y) * Math.cos(an)); if (ax > 0 && ax < 380 && off < 18) hurt(q, dmgOf(a, 1.35), { from: a, kx: Math.cos(an) * 200, ky: Math.sin(an) * 200, status: a.def!.status }); } for (let i = 0; i < 380; i += 6) G.addFx({ x: a.x + Math.cos(an) * i, y: a.y - 12 + Math.sin(an) * i, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, dur: 0.25 + Math.random() * 0.2, size: 6, color: a.def!.hush ? '#e8e8ff' : '#ffd36b' }); G.sfx('rail', a.x, a.y, 0.7); G.shake(6); a.start('strike', 0.35); }); },
  blink: (a, t) => { G.addFx({ sprite: 'fx_6', x: a.x, y: a.y - 18, dur: 0.35, scale: 1, grow: -0.6 }); G.sfx('portal', a.x, a.y, 1.5); const an = Math.random() * TAU, q = G.map.nearestFree(t.x + Math.cos(an) * 54, t.y + Math.sin(an) * 46, 9); a.x = q.x; a.y = q.y; a.face(t.x, t.y); G.addFx({ sprite: 'fx_6', x: a.x, y: a.y - 18, dur: 0.35, scale: 1.1, grow: 0.4 }); a.cd = 0.16; a.queue.push(() => M.combo!(a, t, dist(a.x, a.y, t.x, t.y))); },
  combo: (a, t) => { a.face(t.x, t.y); const hit = (k: number, wd: number, next?: () => void) => { const an = Math.atan2(t.y - a.y, t.x - a.x); a.face(t.x, t.y); tele({ shape: 'cone', x: a.x, y: a.y, ang: an, r: 58, w: 1.5, dur: wd, by: a }); wind(a, wd, () => { a.kx += a.fx * 200; a.ky += a.fy * 200; hitCone(a, 50, 0.95, k); G.sfx('swing', a.x, a.y); G.swoosh(a, 58, 1.7, a.def!.id === 'grey' ? '#a9bcff' : FOE, { dir: next ? 1 : -1 }); a.start('strike', 0.16); if (next) { a.queue.push(next); a.cd = 0.05; } }); }; hit(0.8, 0.36, () => hit(0.8, 0.26, a.enraged ? () => hit(1.2, 0.34) : undefined)); },
  roll: (a, t) => { const an = Math.atan2(t.y - a.y, t.x - a.x) + (Math.random() < 0.5 ? 1.4 : -1.4); a.dashing = false; a.kx = Math.cos(an) * 420; a.ky = Math.sin(an) * 420; G.sfx('dodge', a.x, a.y); a.cd = 0.4; a.start('recover', 0.25); },
  bombs: (a, t) => { wind(a, 0.45, () => { for (let i = 0; i < 3; i++) { const x = t.x + (i - 1) * 56, y = t.y + (Math.random() - 0.5) * 50; tele({ shape: 'circle', x, y, r: 44, dur: 0.95 }); later(0.35, () => lob(a, x, y, 44, 0.6, a.enraged, 'fire')); } a.start('strike', 0.3); }); },
  summon: (a) => { wind(a, 0.9, () => { const id = BROOD[a.def!.id] ?? 'shadeling', have = G.actors.filter((q) => q.tag === 'add' && !q.dead).length; for (let i = have; i < Math.min(4, have + (a.enraged ? 3 : 2)); i++) { const an = Math.random() * TAU, q = G.map.nearestFree(a.x + Math.cos(an) * 90, a.y + Math.sin(an) * 80, 9), f = makeFoe(id, q.x, q.y, { tag: 'add', danger: Math.max(1, a.level - 2) }); f.aggro = true; G.addFx({ sprite: 'fx_13', x: q.x, y: q.y - 8, dur: 0.4, scale: 0.8, grow: 0.5 }); } G.sfx('alert', a.x, a.y, 0.6); a.start('strike', 0.3); }); },
  pools: (a, t) => { wind(a, 0.5, () => { for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU, x = t.x + Math.cos(an) * 78, y = t.y + Math.sin(an) * 66; tele({ shape: 'circle', x, y, r: 30, dur: 0.8 }); later(0.8, () => G.zones.push({ x, y, r: 30, life: 5, max: 5, kind: 'hush', team: 'foe', dmg: dmgOf(a, 0.3), tick: 0 })); } G.sfx('quiet', a.x, a.y); a.start('strike', 0.3); }); },
  spiral: (a) => { wind(a, a.def!.wind * 0.8, () => { const n = a.enraged ? 30 : 20, s = Math.random() * TAU, w = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) later(i * 0.055, () => { if (a.dead) return; for (let k = 0; k < 2; k++) fireAt(a, s + w * i * 0.42 + k * Math.PI, 0.6); if (i % 3 === 0) G.sfx('zap', a.x, a.y, 0.9); }); a.start('strike', n * 0.055 + 0.25); }, 0.6); },
  // Slow, heavy, and a forcefield only gets in its way. Walk round it, roll through it, or send it back.
  orb: (a, t) => { wind(a, a.def!.wind + 0.1, () => { for (let i = 0; i < (a.enraged ? 2 : 1); i++) later(i * 0.55, () => { if (a.dead || a.away > 0) return; a.face(t.x, t.y); fireAt(a, Math.atan2(t.y - a.y, t.x - a.x), a.def!.boss ? 1.15 : 1.3, { speed: 132, r: 13, life: 3.4, proof: true }); G.sfx('hollow', a.x, a.y, 0.7); }); a.start('strike', 0.35); }); a.aims = t; if (G.shots.length < 400) hint('orb', G.save.up.catch ? 'A ringed shot goes through a forcefield. Step through it to send it back' : 'A ringed shot goes through a forcefield. Get out of its way', 55); },
  // A fence round you, and then the middle. There is time to walk over it, and it costs less than staying.
  pen: (a, t) => { wind(a, 0.55, () => { const x = t.x, y = t.y, kind = a.def!.hush ? 'hush' as const : a.def!.status?.[0] === 'burn' ? 'fire' as const : a.def!.status?.[0] === 'chill' ? 'frost' as const : 'acid' as const; for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU, X = x + Math.cos(an) * 80, Y = y + Math.sin(an) * 68; tele({ shape: 'circle', x: X, y: Y, r: 27, dur: 0.7 }); later(0.7, () => { G.zones.push({ x: X, y: Y, r: 26, life: 1.9, max: 1.9, kind, team: 'foe', dmg: dmgOf(a, 0.3), tick: 0 }); G.addFx({ sprite: 'fx_13', x: X, y: Y, dur: 0.3, scale: 0.6, grow: 0.3, ground: true }); }); } later(0.7, () => tele({ shape: 'circle', x, y, r: 50, dur: 1.2 })); later(1.9, () => { if (a.dead) return; blast(x, y, 50, dmgOf(a, 1.1), { team: 'foe', from: a, status: a.def!.status }); G.addFx({ sprite: 'fx_3', x, y: y - 8, dur: 0.35, scale: 1.3, grow: 0.5 }); G.sfx('boom', x, y); G.shake(5); }); a.start('strike', 0.5); }, 0.9); },
  thunder: (a, t) => { wind(a, 0.45, () => { const n = a.enraged ? 8 : 5; for (let i = 0; i < n; i++) later(i * 0.34, () => { if (a.dead) return; strikeAt(t.x + t.vx * 0.4, t.y + t.vy * 0.4, 34, 0.62, dmgOf(a, 0.95), a); }); a.start('strike', 0.6); }, 1.1); },
  cross: (a) => { const w = a.def!.wind + 0.15, go = (off: number, d: number) => { for (let i = 0; i < 4; i++) { const an = off + (i / 4) * TAU; tele({ shape: 'line', x: a.x, y: a.y, ang: an, r: 260, w: 24, dur: d }); } const x = a.x, y = a.y; later(d, () => { if (a.dead) return; for (let i = 0; i < 4; i++) { const an = off + (i / 4) * TAU; for (let k = 1; k < 7; k++) G.addFx({ sprite: 'fx_3', x: x + Math.cos(an) * k * 40, y: y + Math.sin(an) * k * 40, dur: 0.22, scale: 0.7 }); for (const q of [G.player, ...G.actors.filter((o) => o.ally)]) { const ax = (q.x - x) * Math.cos(an) + (q.y - y) * Math.sin(an), o = Math.abs(-(q.x - x) * Math.sin(an) + (q.y - y) * Math.cos(an)); if (ax > 0 && ax < 260 && o < 17) hurt(q, dmgOf(a, 1.05), { from: a, kx: Math.cos(an) * 160, ky: Math.sin(an) * 160, status: a.def!.status }); } } G.sfx('rail', x, y); G.shake(5); }); }; go(0, w); if (a.enraged) later(w * 0.75, () => go(Math.PI / 4, w)); wind(a, w, () => a.start('strike', 0.35), 0.5); a.steady = true; },
};
/** Lightning: a circle on the ground, a breath, then the sky. */
export function strikeAt(x: number, y: number, r: number, wait: number, dmg: number, from?: Actor): void {
  tele({ shape: 'circle', x, y, r, dur: wait });
  later(wait, () => { blast(x, y, r, dmg, { team: 'foe', from, status: ['shock', 0.4] }); bolt(x, y, r); });
}
/** What it looks like when it gets there. */
export function bolt(x: number, y: number, r: number): void { for (let i = 0; i < 5; i++) G.addFx({ sprite: 'fx_7', x: x + (Math.random() - 0.5) * 10, y: y - 14 - i * 34, dur: 0.2, scale: 1.1, rot: Math.PI / 2 }); G.addFx({ sprite: 'fx_13', x, y, dur: 0.35, scale: r / 40, grow: 0.4, ground: true }); G.sfx('zap', x, y, 0.5); G.shake(4); }
/** Moves that only one person has. */
export const OWN: Record<string, Move> = {};
export const DECK: Record<string, { near: string[]; far: string[]; rage: string[] }> = {
  rimeback: { near: ['slam', 'slam', 'wave'], far: ['charge', 'rain'], rage: ['summon', 'charge', 'wave'] },
  slagking: { near: ['slam', 'wave'], far: ['charge', 'rain'], rage: ['rain', 'charge', 'summon'] },
  colossus: { near: ['slam', 'wave'], far: ['rain', 'charge'], rage: ['wave', 'slam', 'summon'] },
  anchorcrab: { near: ['slam', 'wave'], far: ['volley', 'charge'], rage: ['volley', 'wave', 'summon'] },
  choirmother: { near: ['slam', 'ring'], far: ['rain', 'ring', 'volley'], rage: ['summon', 'ring', 'rain', 'pen'] },
  warden: { near: ['slam', 'ring'], far: ['beam', 'burst', 'orb'], rage: ['beam', 'summon', 'ring', 'orb'] },
  vance: { near: ['combo', 'roll'], far: ['burst', 'bombs', 'volley'], rage: ['summon', 'bombs', 'burst', 'roll'] },
  grey: { near: ['combo', 'roll', 'slam'], far: ['blink', 'burst', 'blink'], rage: ['blink', 'ring', 'pools', 'beam'] },
  wyrm: { near: ['slam', 'ring'], far: ['charge', 'rain', 'beam'], rage: ['charge', 'rain', 'ring', 'summon', 'orb'] },
  mascot: { near: ['slam', 'combo', 'ring'], far: ['bombs', 'burst', 'charge', 'orb'], rage: ['bombs', 'spiral', 'summon', 'cross'] },
  leviathan: { near: ['slam', 'wave'], far: ['charge', 'rain', 'volley'], rage: ['wave', 'spiral', 'charge', 'summon'] },
  stormroc: { near: ['slam', 'wave'], far: ['charge', 'thunder', 'volley'], rage: ['thunder', 'charge', 'spiral', 'summon'] },
  honeyqueen: { near: ['ring', 'slam'], far: ['volley', 'rain', 'spiral', 'orb'], rage: ['summon', 'spiral', 'rain', 'pen'] },
  onilord: { near: ['combo', 'slam', 'wave'], far: ['charge', 'bombs'], rage: ['charge', 'combo', 'cross', 'summon'] },
  ossuary: { near: ['slam', 'ring'], far: ['summon', 'volley', 'rain'], rage: ['summon', 'cross', 'spiral', 'wave', 'pen'] },
  clockwork: { near: ['slam', 'combo', 'wave'], far: ['beam', 'charge', 'burst', 'orb'], rage: ['cross', 'summon', 'spiral', 'beam', 'orb'] },
  mirror: { near: ['combo', 'roll', 'ring'], far: ['blink', 'volley', 'blink'], rage: ['blink', 'cross', 'spiral', 'pen'] },
  quiet: { near: ['slam', 'wave', 'pools'], far: ['charge', 'ring', 'pools'], rage: ['summon', 'charge', 'beam', 'wave', 'ring'] },
};
function bossMove(a: Actor, t: Actor, d: number): void {
  if (a.queue.length) { a.queue.shift()!(); return; }
  const k = a.def!.deck ?? DECK[a.def!.id]!, pool = a.enraged && a.pattern % 2 ? k.rage : d < 96 + a.r ? k.near : k.far;
  const m = pool[Math.floor(Math.random() * pool.length)]!; (M[m] ?? OWN[m]!)(a, t, d);
  a.pattern++;
}

/** They will come up to a light, and round it, and not into it. */
function shy(a: Actor): void {
  for (const l of rule.lights) {
    const d = dist(a.x, a.y, l.x, l.y) || 1, r = l.r + a.r * 0.4; if (d > r + 8) continue;
    const ux = (a.x - l.x) / d, uy = (a.y - l.y) / d, out = a.vx * ux + a.vy * uy, want = d < r ? 110 : 0; if (out < want) { a.vx += ux * (want - out); a.vy += uy * (want - out); } if (a.dashing) a.dashing = false;
  }
}
const e0 = (a: Actor) => !!a.def?.boss || a.r > 15;                         // too big to be knocked anywhere
// ---- every frame ----------------------------------------------------------------------------
export function updateFoes(real: number): void { try { each(real); } finally { doer.a = undefined; } }
function each(real: number): void {
  const p = G.player;
  let winding = 0;
  for (const a of G.actors) if (a.team === 'foe' && !a.dead && a.away <= 0 && a.act === 'wind' && !a.def?.boss && !(a.wild > 0)) winding++;
  const tokens = 2 + (G.danger > 6 ? 1 : 0);
  G.boss = null;
  for (const a of G.actors) {
    if (a.team !== 'foe' || a.gone || a.mode === 'script') continue;
    // Waiting for you to move. It hasn’t forgotten you.
    const dt = a.dead ? real : real * pace(a); doer.a = a;
    if (dt < real * 0.02) { a.flash = Math.max(0, a.flash - real); if (a.aggro && dist(a.x, a.y, p.x, p.y) < 420) G.combatT = Math.max(G.combatT, 1.4); continue; }
    a.t += dt;
    a.flash = Math.max(0, a.flash - dt);
    a.hurtT = Math.max(0, a.hurtT - dt * 0.4);
    if (a.dead) { a.modeT += dt; if (a.hitT > 0 && !e0(a)) move(G.map, a, a.hx * 90 * dt, a.hy * 90 * dt); if (a.modeT > 0.5) a.gone = true; continue; }
    const far = dist(a.x, a.y, p.x, p.y);
    if (a.away > 0) { G.combatT = Math.max(G.combatT, 1.4); if ((a.away -= dt) <= 0) rift.unfold(a); continue; }
    if (far > 900) continue;
    const e = a.def!;
    statuses(a, dt);
    if (a.dead || !wane(a, dt)) continue;
    a.pin = Math.max(0, a.pin - dt); a.expose = Math.max(0, a.expose - dt); if (a.lure && ((a.lure.t -= dt) <= 0 || a.lure.at.gone || a.lure.at.downT > 0)) a.lure = undefined;
    if (e.boss && a.aggro) { G.boss = a; if (!a.enraged && a.hp < a.maxHp * 0.5) { a.enraged = true; G.shake(7); G.sfx(e.hush ? 'quiet' : 'alert', a.x, a.y, 0.5); G.addFx({ sprite: 'fx_3', x: a.x, y: a.y - 20, dur: 0.5, scale: 1.6, grow: 1 }); a.queue.length = 0; a.cd = 0.5; } }
    if (a.hidden) continue;
    if (a.wild > 0) { if ((a.wild -= dt) <= 0) { a.wild = 0; spent.f(a); } else a.aggro = !!prey(a); }
    const t = target(a), d = dist(a.x, a.y, t.x, t.y) - a.r * 0.6;
    const slow = fleet(a) * (a.st.chill ? 0.55 : 1) * (a.enraged ? 1.18 : 1) * (a.pin > 0 ? (e.boss ? 0.6 : 0) : 1);
    if (a.st.shock || a.act === 'stun') {
      if (a.act === 'stun') { a.actT += dt; if (a.actT >= a.actDur) a.act = 'idle'; }
      if (G.teles.some((q) => q.by === a)) G.teles = G.teles.filter((q) => q.by !== a);
      stop(a, dt);
    } else if (a.act === 'wind') {
      a.actT += dt; stop(a, dt);
      if (a.actT >= a.actDur) { a.act = 'idle'; const s = a.strike; a.strike = undefined; s?.(); }
    } else if (a.act === 'strike' || a.act === 'recover') {
      a.actT += dt;
      if (a.dashing && !a.hover && pushed('roots', a)) leak.trip(a);
      if (a.dashing) {
        a.vx = a.dashX; a.vy = a.dashY;
        if (!a.hitDone) for (const q of marks(a)) if (dist(a.x, a.y, q.x, q.y) < a.r + q.r + 5) { a.hitDone = true; const m = Math.hypot(a.dashX, a.dashY); hurt(q, dmgOf(a, a.tick), { from: a, kx: (a.dashX / m) * 260, ky: (a.dashY / m) * 260, status: e.status }); break; }
        if (Math.random() < 0.4) G.addFx({ sprite: 'fx_13', x: a.x, y: a.y, dur: 0.3, scale: 0.4, grow: 0.3, ground: true });
      } else stop(a, dt);
      if (a.actT >= a.actDur) { a.act = 'idle'; if (a.dashing) { a.dashing = false; a.tick = 0; } }
    } else if (!a.aggro) {
      // Unaware: potter about near home, or look into something thrown.
      a.modeT -= dt; a.lostT = Math.max(0, a.lostT - dt);
      // A big one that has lost you gets its breath back on the way home, not all at once.
      if (e.boss && !a.yielded && a.hp < a.maxHp && far > 200 && !turned(a)) { a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.08 * dt); if (a.hp > a.maxHp * 0.9) a.enraged = false; }
      if (a.lure) { const l = a.lure.at; if (dist(a.x, a.y, l.x, l.y) > 26 + a.r) steer(a, l.x, l.y, e.speed * slow, dt, true); else { stop(a, dt); a.face(l.x, l.y); } if (far < 60) alert(a); }
      else if (a.guardX !== undefined && a.lostT > 0) { if (dist(a.x, a.y, a.guardX, a.guardY!) > 24) steer(a, a.guardX, a.guardY!, e.speed * 0.8 * slow, dt, true); else stop(a, dt); }
      else {
        a.guardX = undefined;
        if (a.modeT <= 0) { a.modeT = 1.5 + Math.random() * 3; const an = Math.random() * TAU, r = e.boss ? 0 : 20 + Math.random() * 50; a.tx = a.homeX + Math.cos(an) * r; a.ty = a.homeY + Math.sin(an) * r; }
        if (e.speed && dist(a.x, a.y, a.tx, a.ty) > 10 && dist(a.x, a.y, a.homeX, a.homeY) < 400) steer(a, a.tx, a.ty, e.speed * 0.4 * slow, dt, true); else if (dist(a.x, a.y, a.homeX, a.homeY) > 200) steer(a, a.homeX, a.homeY, e.speed * slow, dt, true); else stop(a, dt);
        const sight = ((e.boss ? 190 : e.human ? 185 : 150) + a.level * 5) * (G.wears('moth') && !e.boss ? 0.65 : 1) * rule.sight * (murk(p) || murk(a) ? 0.38 : pushed('noon', p) ? 1.35 : 1);
        if (a.lostT <= 0 && !(a.wild > 0) && far < sight && !(G.kind === 'world' && !a.sore && holds('gentle', a) && !e.human && !e.boss && !e.hush) && !a.glad && !(e.human && !e.boss && !a.sore && holds('half', a)) && !G.busy && !G.dead && G.map.clear(a.x, a.y, p.x, p.y)) alert(a);
      }
    } else {
      a.cd -= dt; a.foeT += dt;
      if (e.boss) {
        if (a.cd <= 0) bossMove(a, t, d);
        else if (e.speed) { const want = e.human ? 88 : 46; if (d > want) steer(a, t.x, t.y, e.speed * slow, dt); else if (e.human) steer(a, t.x + (a.y - t.y) * a.strafe * 2, t.y - (a.x - t.x) * a.strafe * 2, e.speed * 0.7 * slow, dt, true); else { stop(a, dt); a.fx = damp(a.fx, (t.x - a.x) / (d + 1), 6, dt); } }
      } else {
        const see = e.ai === 'melee' || e.ai === 'flyer' ? d < e.range + 4 : d < e.range && G.map.clear(a.x, a.y, t.x, t.y);
        if (a.cd <= 0 && see && (winding < tokens || e.ai === 'turret' || a.wild > 0) && !(a.pin > 0 && e.ai === 'charger')) { attack(a, t, d); winding++; }
        else if (e.ai === 'ranged' || e.ai === 'lobber') {
          const keep = e.range * 0.72;
          if (d > keep + 22 || !G.map.clear(a.x, a.y, t.x, t.y)) steer(a, t.x, t.y, e.speed * slow, dt);
          else if (d < keep - 40) steer(a, a.x * 2 - t.x, a.y * 2 - t.y, e.speed * 0.8 * slow, dt, true);
          else { steer(a, a.x + (t.y - a.y) * a.strafe, a.y - (t.x - a.x) * a.strafe, e.speed * 0.45 * slow, dt, true); if (Math.random() < dt * 0.5) a.strafe *= -1; a.fx = (t.x - a.x) / (d + 1); a.fy = (t.y - a.y) / (d + 1); }
        } else if (e.speed) {
          // Waiting for a turn: circle rather than queue.
          const near = e.ai === 'charger' ? e.range * 0.7 : e.range * 0.6;
          if (d > near + 6) steer(a, t.x, t.y, e.speed * slow, dt);
          else steer(a, t.x + (a.y - t.y) * a.strafe * 1.4, t.y - (a.x - t.x) * a.strafe * 1.4, e.speed * 0.5 * slow, dt, true);
        }
      }
      // Leash: far from home or out of sight for a while, and they give up. Never while they are still being hit.
      const lost = !(a.wild > 0 || t.wild > 0) && (far > (e.boss ? 460 : 330) || (a.hurtT <= 0 && dist(a.x, a.y, a.homeX, a.homeY) > (a.tag === 'hunt' || a.tag === 'siege' ? 9999 : e.boss ? 820 : 560)));
      a.lostT = lost ? a.lostT + dt : 0;
      if (a.lostT > (e.boss ? 4 : 2.2)) { a.aggro = false; a.lostT = 2; a.act = 'idle'; a.queue.length = 0; if (!e.boss && !turned(a)) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.3); a.emote(48, 1); }
      else if (!lost && far < 420 && !(a.wild > 0 && t !== p)) G.combatT = Math.max(G.combatT, 1.4);
    }
    if (rule.lights.length && !a.human && (!e.boss || G.prof?.rare === 'midnight')) shy(a);
    const ox = a.x, oy = a.y, g = grip(a), blown = drift(a); move(G.map, a, (a.vx + a.kx + (blown ? blown.x : 0)) * dt, (a.vy + a.ky + (blown ? blown.y : 0)) * dt);
    // Whatever’s about to happen round somebody who’s sliding happens where they’ve slid to, so the mark on the ground goes with them.
    if ((g < FIRM || blown) && a.act === 'wind') for (const q of G.teles) if (q.by === a && Math.abs(q.x - ox) < 1 && Math.abs(q.y - oy) < 1) { q.x = a.x; q.y = a.y; }
    a.kx = damp(a.kx, 0, Math.min(8, g * 1.2), dt); a.ky = damp(a.ky, 0, Math.min(8, g * 1.2), dt);
    if (a.moving) a.moveT += dt * Math.max(0.5, Math.hypot(a.vx, a.vy) / Math.max(30, e.speed));
    if (a.bubble) { a.bubble.t += dt; if (a.bubble.t > a.bubble.dur) a.bubble = undefined; }
  }
}
export function alert(a: Actor): void {
  if (a.aggro) return;
  a.aggro = true; a.lostT = 0; a.foeT = 0;
  a.cd = 0.45 + Math.random() * 0.6;
  a.emote(47, 0.8);
  G.sfx('alert', a.x, a.y, a.def?.boss ? 0.5 : 1);
  for (const q of G.actors) if (q !== a && q.team === 'foe' && !q.aggro && !q.dead && (q.group === a.group || dist(q.x, q.y, a.x, a.y) < 120)) { q.aggro = true; q.lostT = 0; q.cd = 0.8 + Math.random(); }
  if (a.def?.boss && !a.seen && !G.busy && !G.liveScene) { a.seen = true; G.boss = a; G.look = { a, t: 1.25 }; G.sfx(a.def.hush ? 'quiet' : 'growl', undefined, undefined, 0.6); }
  if (a.def?.boss && a.bossName) G.ui.banner(a.bossName, a.def.id === 'quiet' ? 'It knows her shape' : undefined);
}
/** Remembers a group that has been beaten. Runs before anything that asks whether a camp is empty. */
export function recordClear(a: Actor): void { if (a.group !== undefined && G.kind === 'world' && groupCleared(a.group)) G.d!.cleared[a.group] = a.tag === 'apex' || a.tag === 'relay' || a.tag === 'camp' ? -1 : S.day(G.save) + 2; }
