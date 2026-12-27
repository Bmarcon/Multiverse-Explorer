// One thing each of them can do when you ask, and will do anyway if you are clearly not going to.
import { input } from '../engine/input.ts';
import { keyName } from '../engine/keys.ts';
import { clamp, dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ABILITY, CACHES, CACHE_HOME, NOSE } from '../content/abilities.ts';
import { ENEMIES } from '../content/enemies.ts';
import { FlowField, type GameMap } from '../world/map.ts';
import { Actor } from './actor.ts';
import { blast, foesNear, hurt, later } from './combat.ts';
import { crewOf } from './crew.ts';
import { point } from './edges.ts';
import { interrupt } from './foes.ts';
import { dog, nose, walk } from './folk.ts';
import { G } from './game.ts';
import { loot, propHooks, spill } from './interact.ts';
import { heardFirst } from './places.ts';
import * as S from './state.ts';

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
const hint = (id: string, t: string, icon: number) => { const s = G.save.story; if (!G.set.hints || s['h_' + id]) return; s['h_' + id] = 1; G.toast(t, icon); };
export const aidKey = (who: string) => ({ keyboard: keyName('aid'), pad: 'the d-pad', touch: `${who}’s picture` })[input.source];

// ---- who, and whether there is any point ---------------------------------------------------------------------------
/** The friend beside you, if they are one of the four and on their feet. Somebody who only came to hold a door does not count. */
export function mate(): { a: Actor; c: S.Companion } | undefined {
  for (const a of G.actors) if (a.ally && !a.gone && a.tag !== 'guest') { const c = crewOf(a); if (c?.story && ABILITY[c.story] && G.save.active === `${c.seed}:${c.id}`) return { a, c }; }
  return undefined;
}
const REACH = 300;
/** Anybody it could be done to. Not people whose fight is about to end in words, and nobody in the middle of a scene. */
const within = (x: number, y: number, r: number) => G.hostiles().filter((f) => f.def && !f.hidden && !f.held && !f.yielded && f.mode !== 'script' && dist(f.x, f.y, x, y) < r + f.r);
const awake = () => within(G.player.x, G.player.y, REACH).filter((f) => f.aggro);
const able = (a: Actor) => a.downT <= 0 && dist(a.x, a.y, G.player.x, G.player.y) < REACH;
let full = 1;
const m0 = (id: string) => mate()?.c.name.split(' ')[0] ?? id;
export interface AidView { who: 'crew' | 'dog'; id: string; name: string; portrait: string; hue: number; left: number }
/** What the button would do this second. Nothing, most of the time. */
export function view(): AidView | null {
  if (!G.player || G.busy || G.dead || G.kind === 'garage' || G.kind === 'citadel') return null;
  const m = mate();
  if (m && able(m.a) && (G.inCombat() ? awake().length : m.c.story === 'sable' && within(G.player.x, G.player.y, 210).some((f) => !f.aggro && !f.def!.boss))) return { who: 'crew', id: m.c.story!, name: ABILITY[m.c.story!]!.name, portrait: m.c.portrait, hue: m.c.hue ?? 0, left: clamp(G.cds.aid / full, 0, 1) };
  if (scent && !lead && !G.inCombat()) return { who: 'dog', id: 'crumb', name: NOSE.name, portrait: 'crumb', hue: 0, left: 0 };
  return null;
}
/** Do it. False if there is nobody to, or nothing to do it to. */
export function ask(unasked = false): boolean {
  const v = view(); if (!v || v.left > 0) return false;
  if (v.who === 'dog') { if (unasked) return false; follow(); return true; }
  const { a, c } = mate()!, k = ABILITY[c.story!]!;
  DO[c.story!]!(a, !!c.gift);
  full = k.cd * (unasked ? 1.35 : 1); G.cds.aid = full;
  a.say(pick(unasked ? k.unasked : k.lines), 1.9);
  return true;
}

// ---- the four of them ------------------------------------------------------------------------------------------------------
export let decoy: { a: Actor; t: number; loud: boolean; map: GameMap; tick: number } | null = null;
const big = (f: Actor) => (f.def!.boss ? 1e5 : 0) + (f.elite ? 1e3 : 0) + f.maxHp;
const lure = (f: Actor, at: Actor, secs: number, boss: number) => { f.lure = { at, t: f.def!.boss ? boss : secs }; };
const DO: Record<string, (a: Actor, better: boolean) => void> = {
  // The worst of them stops where it is. The others would rather have her.
  runa: (a, better) => {
    const l = awake().sort((x, y) => big(y) - big(x)), held = l.slice(0, better ? 2 : 1);
    held.forEach((f, i) => {
      const d = dist(a.x, a.y, f.x, f.y), t = Math.max(0.08, d / 620); a.face(f.x, f.y);
      later(i * 0.14, () => { G.addFx({ sprite: 'weapons_14', x: a.x, y: a.y - 16, vx: (f.x - a.x) / t, vy: (f.y - a.y + 12) / t, dur: t, scale: 0.5, rot: Math.atan2(f.y - a.y, f.x - a.x) }); G.sfx('throw', a.x, a.y, 1.2); });
      later(i * 0.14 + t, () => { if (f.dead || f.gone || f.held || f.team !== 'foe') return; interrupt(f, 0.5); f.pin = 4; hurt(f, 4 + S.renown(G.save), { from: a }); G.sfx('hit', f.x, f.y); G.sparks(f.x, f.y - 2, 8, '#e9e2cf', 70); });
    });
    for (const f of l) if (!held.includes(f)) lure(f, a, 5, 1.5);
    G.addFx({ sprite: 'fx_15', x: a.x, y: a.y - 14, dur: 0.45, scale: 0.8, grow: 1.6 }); G.sfx('alert', a.x, a.y, 0.8); a.start('light', 0.25);
  },
  // Somewhere they can all see it, and away from you.
  sable: (a, better) => {
    const p = G.player, l = within(p.x, p.y, REACH), n = Math.max(1, l.length), cx = l.reduce((q, f) => q + f.x, 0) / n, cy = l.reduce((q, f) => q + f.y, 0) / n, an = Math.atan2(cy - p.y, cx - p.x);
    let at = { x: a.x + a.fx * 40, y: a.y + a.fy * 40 }, best = -Infinity;
    for (let i = 0; i < 7; i++) { const t = an + (i - 3) * 0.42, q = G.map.nearestFree(p.x + Math.cos(t) * 140, p.y + Math.sin(t) * 112, 8), k = dist(q.x, q.y, p.x, p.y) - dist(q.x, q.y, cx, cy) * 0.5 - Math.abs(i - 3) * 4 - (G.map.clear(a.x, a.y, q.x, q.y) ? 0 : 200); if (k > best) { best = k; at = q; } }
    const T = 0.42, g = 620, map = G.map; a.face(at.x, at.y); a.start('light', 0.25); G.sfx('throw', a.x, a.y);
    G.addFx({ sprite: 'keep_59', x: a.x, y: a.y - 16, vx: (at.x - a.x) / T, vy: (at.y - a.y + 12) / T - (g * T) / 2, g, dur: T, scale: 0.42 });
    later(T, () => { if (G.map !== map) return; drop(); const q = new Actor('wild', 'keep_59', at.x, at.y); decoy = { a: q, t: better ? 7.5 : 5, loud: better, map, tick: 0 }; G.sfx('pickup', q.x, q.y, 0.7); G.sparks(q.x, q.y - 4, 6, '#ffd9a0', 60); for (const f of within(q.x, q.y, 250)) lure(f, q, decoy.t, 1.2); });
  },
  // Nothing that has not left the ground yet will.
  thessaly: (a, better) => {
    const p = G.player, r = 190; G.waves.push({ x: a.x, y: a.y, r: 12, speed: 620, max: r, dmg: 0, hit: true, color: '#f0c8ff' }); G.sfx('pulse', a.x, a.y);
    for (const [x, y] of [[-14, -46], [12, -54], [2, -38]] as const) G.addFx({ sprite: 'icons_107', x: a.x + x, y: a.y + y, vy: -20, dur: 0.8, scale: 0.4 });
    for (const f of G.hostiles()) { if (f.held || f.yielded || f.mode === 'script' || !f.def || dist(f.x, f.y, a.x, a.y) > r + f.r && dist(f.x, f.y, p.x, p.y) > 120 + f.r) continue; if (interrupt(f, 1.2)) { f.emote(50, 1); G.sparks(f.x, f.y - 20, 6, '#f0c8ff', 80); } else if (!f.def.boss) f.cd = Math.max(f.cd, 0.9); }
    if (better) for (const s of G.shots) if (s.team === 'foe' && dist(s.x, s.y, a.x, a.y) < r) { s.team = 'player'; s.vx *= -1.3; s.vy *= -1.3; s.life = Math.max(s.life, 1); s.hit.clear(); s.from = a; s.tint = '#f0c8ff'; }
  },
  // She has seen how it stands.
  juno: (a, better) => {
    const p = G.player, l = awake().sort((x, y) => (x.def!.boss ? -1e4 : 0) - (y.def!.boss ? -1e4 : 0) || (x.elite ? -90 : 0) + dist(x.x, x.y, p.x, p.y) - (y.elite ? -90 : 0) - dist(y.x, y.y, p.x, p.y));
    for (const f of better ? l : l.slice(0, 1)) { f.expose = 6; if (f.def && ENEMIES[f.def.id] && !f.person && S.note(G.save, 'read', f.def.id)) G.toast(`${f.def.name} · Juno’s notes are in the codex`, 127); G.addFx({ sprite: 'icons_5', x: f.x, y: f.y - 24, dur: 0.5, scale: 1.4, grow: -0.9 }); }
    if (l[0]) a.face(l[0].x, l[0].y); G.sfx('perfect', a.x, a.y, 1.3);
  },
};
function drop(): void { if (decoy) decoy.a.gone = true; decoy = null; }
function tickDecoy(dt: number): void {
  const q = decoy; if (!q) return;
  if (q.map !== G.map || G.busy) { drop(); return; }
  q.t -= dt; q.a.t += dt; q.tick -= dt;
  if (q.tick <= 0) { q.tick = 0.45; G.sfx('dial', q.a.x, q.a.y, 0.6); for (const f of within(q.a.x, q.a.y, 240)) if (!f.def!.boss && !f.lure) lure(f, q.a, q.t, 0); }
  if (q.t > 0) return;
  const { x, y } = q.a; drop();
  G.addFx({ sprite: q.loud ? 'fx_2' : 'fx_13', x, y: y - 8, dur: 0.4, scale: q.loud ? 1.6 : 0.6, grow: 0.4 });
  if (!q.loud) return;
  G.sfx('boom', x, y, 1.3); G.shake(4); blast(x, y, 84, 12 + S.renown(G.save) * 3, { push: 160, from: mate()?.a });
  for (const f of foesNear(x, y, 84)) if (!f.held) f.start('stun', f.def?.boss ? 0.3 : 1.2);
}
/** You are in a bad way, and have been for long enough to have said so. */
let worry = 0;
function tickTrouble(dt: number): void {
  G.cds.aid = Math.max(0, G.cds.aid - dt);
  const p = G.player, near = G.inCombat() && !G.busy && !G.dead ? awake() : [], bad = near.length > 0 && (p.hp < p.maxHp * 0.35 && near.some((f) => dist(f.x, f.y, p.x, p.y) < 160) || near.filter((f) => dist(f.x, f.y, p.x, p.y) < 110).length >= 3);
  worry = bad ? worry + dt : 0;
  // Thessaly waits for somebody to raise an arm. A note is no use to people who are only standing there.
  if (worry > 0.9 && G.cds.aid <= 0 && (mate()?.c.story !== 'thessaly' || near.some((f) => f.act === 'wind' || f.dashing))) { worry = 0; ask(true); }
}

// ---- Crumb -----------------------------------------------------------------------------------------------------------------------
const SALT = 0xc4b5, ZERO = () => G.save.zero;
/** Where somebody buried something, once. The same place every time, somewhere you can walk to and would not. */
export function cacheSpot(m: GameMap, seed: number): { x: number; y: number } | null {
  const r = new Rng(hash32(seed, SALT)), f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000);
  for (let i = 0; i < 160; i++) {
    const x = Math.round(r.range(0.1, 0.9) * m.pw), y = Math.round(r.range(0.1, 0.9) * m.ph), k = i < 90 ? 1 : 0.6;
    if (m.blocked(x, y, 14, false) || [-34, 34].some((o) => m.blocked(x + o, y, 8, false) || m.blocked(x, y + o, 8, false)) || !f.dir(x, y) || dist(x, y, m.spawn.x, m.spawn.y) < 420 * k || m.buildings.some((b) => dist(b.x, b.y, x, y) < 230 * k) || m.pois.some((q) => dist(q.x, q.y, x, y) < 170 * k) || m.props.some((q) => !q.gone && dist(q.x, q.y, x, y) < 40)) continue;
    return { x, y };
  }
  return null;
}
let cache: { x: number; y: number; dug: boolean } | null = null, scent = false, sniffT = 0, lead: { f: FlowField; dig: number; bark: number; t: number } | null = null;
let warned = new Set<number>(), hush = 0, look = 1, told = '';
export const caches = () => ({ cache, scent, leading: !!lead });
const keen = () => Number(G.save.story.crumbDug ?? 0) >= 3;
function enter(): void {
  cache = null; scent = false; lead = null; warned = new Set(); hush = 6; look = 1; sniffT = 2;
  if (G.kind !== 'world' || !G.save.dog || G.seed === ZERO() || G.d!.flags.cache) return;
  const q = cacheSpot(G.map, G.seed); if (q) cache = { ...q, dug: false };
}
function follow(): void {
  const a = dog(); if (!a || !cache) return;
  const f = new FlowField(G.map); f.compute(cache.x, cache.y, 60000);
  lead = { f, dig: 0, bark: 0, t: 0 }; G.sfx('bark', a.x, a.y); a.emote(63, 1.2);
}
/** Runs on ahead, looks back, and waits if you are slow. */
function trot(a: Actor, dt: number): boolean {
  if (!lead || !cache || a.tag === 'critter') return false;
  const p = G.player, far = dist(a.x, a.y, p.x, p.y), d = dist(a.x, a.y, cache.x, cache.y);
  if (G.inCombat() || G.busy || G.dead || far > 400 || G.kind !== 'world') { if (!G.busy) lead = null; a.moving = false; return !!lead; }
  if (d < 14) {
    a.moving = false; lead.dig += dt; a.hop = 0.1; a.fy = 1;
    if (Math.random() < dt * 14) G.addFx({ x: a.x + (Math.random() - 0.5) * 10, y: a.y, vx: (Math.random() - 0.5) * 90, vy: -60 - Math.random() * 60, g: 320, dur: 0.5, size: 3, color: '#8a6844' });
    if (lead.dig > 1.7) unearth(a);
    return true;
  }
  if (far > 150) { a.moving = false; a.face(p.x, p.y); if ((lead.bark -= dt) <= 0) { lead.bark = 3.5; a.emote(47, 1); G.sfx('bark', a.x, a.y); } return true; }
  lead.t += dt; const q = lead.f.dir(a.x, a.y);
  if (q) walk(a, a.x + q.x * 24, a.y + q.y * 24, 128, dt, 1); else walk(a, cache.x, cache.y, 128, dt, 4);
  if (a.line > 2) { a.line = 0; const n = G.map.nearestFree(a.x + (q?.x ?? 0) * 30, a.y + (q?.y ?? 0) * 30, 7); a.x = n.x; a.y = n.y; }
  if (Math.random() < dt * 3) G.addFx({ sprite: 'icons_63', x: a.x, y: a.y, dur: 1.6, scale: 0.28, ground: true });
  return true;
}
function unearth(a: Actor): void {
  lead = null; scent = false; if (!cache || cache.dug) return; cache.dug = true;
  G.sfx('break', cache.x, cache.y); G.sparks(cache.x, cache.y, 12, '#8a6844', 90);
  G.map.add({ sprite: 'pr_extra_12', x: cache.x, y: cache.y + 12, bw: 0, bh: 0, kind: 'use', tag: 'crumbcache', label: 'What Crumb found' });
  a.emote(44, 2); G.sfx('bark', a.x, a.y);
}
async function open(): Promise<void> {
  const s = G.save, d = G.d!; if (d.flags.cache) return;
  d.flags.cache = 1; const n = (s.story.crumbDug = Number(s.story.crumbDug ?? 0) + 1), better = keen() && n > 3, p = G.map.byTag.get('crumbcache');
  await G.ui.say(null, G.seed === 808 ? CACHE_HOME : CACHES[hash32(G.seed, SALT + 1) % CACHES.length]!);
  spill(loot('crumbcache', better ? 2 : 1), G.player.x, G.player.y + 10); G.sfx('quest'); if (p) p.label = undefined;
  if (n === 3) { G.toast(NOSE.better, 63); G.sfx('level'); }
}
function tickNose(dt: number): void {
  const a = dog(), p = G.player, calm = a && a.downT <= 0 && G.kind === 'world' && !G.busy && !G.dead && !G.inCombat();
  scent = !!calm && !!cache && !cache.dug && dist(cache.x, cache.y, p.x, p.y) < (keen() ? 1000 : 680);
  if (scent && !lead && (sniffT -= dt) <= 0) {
    sniffT = 13; const c = cache!, k = dist(c.x, c.y, a!.x, a!.y) || 1;
    a!.face(c.x, c.y); a!.emote(63, 1.8); G.sfx('whine', a!.x, a!.y, 1.4);
    for (let i = 1; i < 5; i++) G.addFx({ sprite: 'icons_63', x: a!.x + ((c.x - a!.x) / k) * i * 24, y: a!.y + ((c.y - a!.y) / k) * i * 24, dur: 0.8 + i * 0.25, scale: 0.35, ground: true });
    hint('nose', `${NOSE.does}. Press ${aidKey('Crumb')} to follow her`, 63);
  }
  hush -= dt; look -= dt;
  if (!calm || look > 0) return;
  look = 0.6; if (hush > 0) return;
  const q = danger(); if (!q) return;
  warned.add(q.g.i); hush = 15; growl(q.g.x, q.g.y, q.icon);
}
/** She has heard something. She does not think much of it. */
export function growl(x: number, y: number, icon = 52): boolean {
  const a = dog(); if (!a || a.downT > 0 || G.busy) return false;
  a.face(x, y); a.moving = false; a.emote(icon, 2.2); G.sfx('growl', a.x, a.y); point('growl', x, y, icon, 7, { bad: true });
  hint('growl', NOSE.first, 63); return true;
}
/** People lying in wait, whatever runs the place, or a hush. Close enough to matter and not yet close enough to see. */
export function danger(): { g: GameMap['groups'][number]; icon: number } | undefined {
  const p = G.player, d = G.d; if (!d) return undefined; const today = S.day(G.save), r = keen() ? 760 : 580; let best: { g: GameMap['groups'][number]; icon: number } | undefined, bd = r;
  for (const g of G.map.groups) {
    const e = ENEMIES[g.enemy]!, c = d.cleared[g.i], k = dist(g.x, g.y, p.x, p.y), icon = e.hush ? 49 : g.tag === 'apex' || e.boss ? 52 : g.elite || e.human && g.tag ? 47 : 0;
    if (!icon || warned.has(g.i) || k > bd || k < 260 || c !== undefined && (c === -1 || c > today)) continue;
    if (G.spawned.has(g.i) && !G.actors.some((a) => a.group === g.i && !a.dead && !a.gone)) continue;
    best = { g, icon }; bd = k;
  }
  return best;
}

export function initAid(): void {
  nose.f = trot; heardFirst.f = (x, y) => growl(x, y, 47);
  G.hooks.enter.push(enter);
  G.hooks.tick.push((dt) => {
    if (input.pressed('aid') && !G.busy && !G.dead && !G.ui.modal() && !ask() && view()) G.sfx('uiBad');
    tickDecoy(dt); tickTrouble(dt); tickNose(dt);
    const v = view(); if (v?.who === 'crew' && !v.left && told !== v.id) { told = v.id; hint('aid_' + v.id, `${ABILITY[v.id]!.does}. Press ${aidKey(m0(v.id))}`, 54); }
  });
  G.hooks.end.push(() => { drop(); worry = 0; full = 1; cache = null; scent = false; lead = null; warned = new Set(); hush = 0; told = ''; });
  propHooks.push(async (p) => { if (p.tag !== 'crumbcache') return false; await open(); return true; });
}
