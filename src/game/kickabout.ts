// The raiders have brought a ball. Two rucksacks at one end, two at the other, and it can only end level.
// You play by walking into it. Swing at it and it goes further. Nobody can be hurt, and nobody’s keeping proper score except the person who’s wrong.
import { TAU, clamp, dist } from '../engine/math.ts';
import { PITCH } from '../content/ideas.ts';
import type { GameMap, Prop } from '../world/map.ts';
import { Actor } from './actor.ts';
import { put, spot, stranger } from './echoes.ts';
import { walk } from './folk.ts';
import { G } from './game.ts';
import * as S from './state.ts';

type P2 = { x: number; y: number };
const any = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const LASTS = 60, HALF = 156, MOUTH = 34;
interface Side { l: Actor[]; score: number; goal: P2 }
interface Match { c: P2; ball: Prop; vx: number; vy: number; z: number; vz: number; t: number; home: Side; away: Side; mine: number; rest: number; over: number; props: Prop[]; last: Actor | null; held: number; map: GameMap }
let on: Match | null = null, asked: Prop | undefined;
export const playing = (): Match | null => on;
/** Somewhere flat enough, near enough to the houses, and wide enough for two goals. */
function pitch(): P2 | null {
  const m = G.map, c = m.centre, free = (x: number, y: number) => !m.blocked(x, y, 14);
  let best: P2 | null = null, most = 0;
  for (let r = 0; r <= 420; r += 60) for (let i = 0; i < (r ? 12 : 1); i++) {
    const an = (i / 12) * TAU, x = c.x + Math.cos(an) * r, y = c.y + 50 + Math.sin(an) * r * 0.8; let n = 0, all = 0; for (let a = -HALF - 24; a <= HALF + 24; a += 30) for (let b = -90; b <= 90; b += 30) { all++; if (free(x + a, y + b)) n++; }
    if (free(x, y) && free(x - HALF, y) && free(x + HALF, y) && dist(x, y, m.spawn.x, m.spawn.y) > 120 && n / all - r / 3000 > most) { most = n / all - r / 3000; best = { x, y }; }
  }
  return most > 0.62 ? best : null;
}
/** Sets one going, if there’s room and anybody to play. */
export function kickOff(): boolean {
  if (on || G.kind !== 'world') return false; const c = pitch(); if (!c) return false;
  const free = G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.hidden && !a.still && !a.person.story && !a.script && a.mode !== 'inside' && a.mode !== 'script').sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y)).slice(0, 3);
  if (!free.length) return false;
  const props: Prop[] = [], goal = (s: number): P2 => { const x = c.x + HALF * s; for (const d of [-1, 1]) props.push(G.map.add({ sprite: 'pr_idea_1', x, y: c.y + d * MOUTH + 8, bw: 0, bh: 0, kind: 'deco', scale: 0.62, flip: d * s > 0 })); return { x, y: c.y }; };
  const away: Actor[] = []; for (let i = 0; i < 3; i++) { const q = G.map.nearestFree(c.x + 60 + i * 34, c.y + (i - 1) * 56, 9), a = stranger(i ? 'raider' : 'gunner', q, { hue: 0 }); a.emote(i ? 84 : 47, 1.6); away.push(a); G.addFx({ sprite: 'fx_13', x: q.x, y: q.y - 12, dur: 0.6, scale: 1.1, grow: 0.5 }); }
  for (const a of free) { a.mode = 'script'; a.partner = undefined; a.bubble = undefined; }
  const ball = G.map.add({ sprite: 'pr_idea_8', x: c.x, y: c.y, bw: 0, bh: 0, kind: 'deco', scale: 0.74, lift: 0 });
  on = { c, ball, vx: 0, vy: 0, z: 0, vz: 0, t: LASTS, home: { l: free, score: 0, goal: goal(-1) }, away: { l: away, score: 0, goal: goal(1) }, mine: 0, rest: 1.8, over: 0, props, last: null, held: 0, map: G.map }; if (asked && !asked.gone) G.map.removeProp(asked);
  G.sfx('alert'); G.ui.banner('Half-time shouldn’t be long', 'The raiders have brought a ball'); away[0]!.say(any(PITCH.come), 3); G.toast('Walk into the ball to play', 84); return true;
}
function kick(m: Match, by: Actor, dx: number, dy: number, v: number): void {
  const d = Math.hypot(dx, dy) || 1; m.vx = (dx / d) * v; m.vy = (dy / d) * v; m.vz = v * 0.28; m.last = by; m.held = 0.22; G.sfx('hit', m.ball.x, m.ball.y, 1.5);
  for (let i = 0; i < 4; i++) G.addFx({ x: m.ball.x, y: m.ball.y, vx: -m.vx * 0.12 + (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, g: 160, dur: 0.3, size: 2, color: '#d8c8a8' });
}
function scored(m: Match, s: Side): void {
  s.score++; G.sfx('level', undefined, undefined, 1.1); G.sparks(m.ball.x, m.ball.y - 10, 18, '#ffe9a8', 90); const me = m.last === G.player && s === m.home; if (me) m.mine++;
  G.ui.banner(`${m.home.score} – ${m.away.score}`, me ? 'That was you' : s === m.home ? 'The town scores' : 'The raiders score'); for (const a of s.l) { a.hop = 1.4; } any(s.l).say(any(PITCH.goal), 2.2, 84);
  m.rest = 1.6; m.ball.x = m.c.x; m.ball.y = m.c.y; m.vx = m.vy = m.vz = m.z = 0; m.last = null;
}
/** It’s always level in the end. If it isn’t, one of them gets taken back. */
function whistle(m: Match): void {
  const s = G.save, d = G.d!, back = m.home.score !== m.away.score; const n = back ? Math.min(m.home.score, m.away.score) : m.home.score; G.sfx('quest'); G.ui.banner(`${n} – ${n}`, back ? PITCH.back : 'All square. Everybody shakes hands');
  for (const a of [...m.home.l, ...m.away.l]) { a.hop = 0.8; a.emote(44, 1.8); } any(m.away.l).say(any(PITCH.off), 3, 84); m.over = 3.4;
  d.flags.match = S.day(s); for (const q of G.people) S.addRel(S.mem(d, q.id), 5); G.fame(3); s.helped++; G.player.hp = G.player.maxHp; G.sfx('heal');
  G.gain('credits', 20 + G.danger * 6 + m.mine * 15); for (let i = 0; i < Math.min(3, m.mine); i++) G.drop(['screws', 'cloth', 'battery', 'copper'][(G.seed + i) % 4]!, 1, m.c.x + i * 14, m.c.y); G.toast('Oranges all round. You feel better', 44);
}
export function stop(): void { const m = on; on = null; if (!m) return; for (const p of [...m.props, m.ball]) G.map.removeProp(p); for (const a of m.away.l) { if (!a.gone) G.addFx({ sprite: 'fx_13', x: a.x, y: a.y - 12, dur: 0.6, scale: 1.1, grow: 0.5 }); a.gone = true; } for (const a of m.home.l) if (a.mode === 'script') { a.mode = 'idle'; a.modeT = 2; a.moving = false; } if (asked) askMatch(asked); }
export function tickMatch(dt: number): void {
  const m = on; if (!m) return; if (G.kind !== 'world' || G.map !== m.map) { on = null; return; } if (G.busy || G.dead) return;
  if (m.over) { if ((m.over -= dt) <= 0) stop(); return; }
  if (dist(G.player.x, G.player.y, m.c.x, m.c.y) > 900 || G.inCombat() && G.hostiles().some((a) => a.aggro && dist(a.x, a.y, m.c.x, m.c.y) < 300)) { stop(); return; }
  const b = m.ball, p = G.player; m.held -= dt; if (m.rest > 0) m.rest -= dt; else m.t -= dt;
  // The ball. It’s leather, and it’s heavier than it looks.
  const nx = b.x + m.vx * dt, ny = b.y + m.vy * dt; if (G.map.blocked(nx, b.y, 6)) m.vx *= -0.6; else b.x = nx; if (G.map.blocked(b.x, ny, 6)) m.vy *= -0.6; else b.y = ny;
  const drag = Math.exp(-1.25 * dt); m.vx *= drag; m.vy *= drag; m.z += m.vz * dt; m.vz -= 260 * dt; if (m.z <= 0) { m.z = 0; m.vz = m.vz < -40 ? -m.vz * 0.5 : 0; } b.lift = m.z; b.rot = (b.rot ?? 0) + (m.vx * dt) / 9;
  if (Math.abs(b.x - m.c.x) > HALF + 90 || Math.abs(b.y - m.c.y) > 150) { m.vx = (m.c.x - b.x) * 1.4; m.vy = (m.c.y - b.y) * 1.4; m.vz = 90; m.last = null; }
  if (m.rest <= 0 && Math.abs(b.y - m.c.y) < MOUTH - 2 && Math.abs(b.x - m.c.x) > HALF && Math.abs(b.x - m.c.x) < HALF + 40) { scored(m, b.x > m.c.x ? m.home : m.away); return; }
  // You.
  const near = dist(p.x, p.y, b.x, b.y), hit = (p.act === 'light' || p.act === 'heavy') && near < 44 && m.held <= 0.05;
  if (m.held <= 0 && (hit || near < 19 && p.moving)) { const way = p.moving && !hit ? [b.x - p.x + p.vx * 0.2, b.y - p.y + p.vy * 0.2] : [p.fx, p.fy]; kick(m, p, way[0]!, way[1]!, hit ? 330 : clamp(Math.hypot(p.vx, p.vy) * 1.7, 120, 240)); }
  // Everybody else. Whoever’s nearest goes for it, and the rest stand where they think a good player would.
  for (const [s, foe] of [[m.home, m.away], [m.away, m.home]] as const) {
    const l = s.l.filter((a) => !a.gone && !a.dead && !a.ally), first = [...l].sort((q, r) => dist(q.x, q.y, b.x, b.y) - dist(r.x, r.y, b.x, b.y))[0];
    l.forEach((a, i) => {
      if (a.mode !== 'script') a.mode = 'script'; if (a.script) return; const own = s.goal.x, to = foe.goal;
      if (a === first && m.rest <= 0) { const bx = b.x + Math.sign(own - m.c.x) * 9, d = dist(a.x, a.y, b.x, b.y); if (d < 17 && m.held <= 0) { a.face(to.x, to.y); kick(m, a, to.x - b.x, to.y + (Math.random() - 0.5) * 190 - b.y, 170 + Math.random() * 90); } else walk(a, d < 30 ? b.x : bx, b.y, 74, dt, 3); }
      else if (!walk(a, own + (b.x - own) * (0.25 + i * 0.22), m.c.y + (i - 1) * 62 + (b.y - m.c.y) * 0.3, 52, dt, 8)) return; else { a.moving = false; a.face(b.x, b.y); }
    });
  }
  if (m.t <= 0) whistle(m);
}
/** Somebody to ask, on the days you feel like it. */
export function askMatch(at: P2): void {
  asked = undefined; const q = spot(at.x, at.y, 40, 260); if (!q) return; const done = () => G.d!.flags.match === S.day(G.save);
  asked = put('pr_idea_8', q, { bw: 0, bh: 0, scale: 0.62, label: done() ? 'A muddy ball' : 'A ball' }, async () => {
    if (on) return; if (done()) { await G.ui.say(null, PITCH.done); return; } if (await G.ui.choose([{ t: 'Shout for the raiders', tag: 'talk' }, { t: 'Not today', tag: 'bye' }], PITCH.ask) !== 0) return; if (!kickOff()) G.toast('There’s nobody about to play', 84);
  });
}
