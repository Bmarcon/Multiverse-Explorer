// What comes through. ground.ts knows which rules hold where, and this is everything that happens by itself inside a ring: weather that lands on you, air you shouldn’t breathe, creatures losing interest.
// Two promises. Nobody on your side is ever hurt by any of it, and it never finishes a guardian for you.
import { damp, dist, TAU } from '../engine/math.ts';
import { material } from '../content/enemies.ts';
import type { Force } from '../content/forces.ts';
import type { Status } from '../content/weapons.ts';
import type { Does } from '../world/wedges.ts';
import type { Actor } from './actor.ts';
import { afflict, arc, hurt, later, leak, playerState, type Hit } from './combat.ts';
import { ring, walk } from './folk.ts';
import { bolt, interrupt, tele } from './foes.ts';
import { G, type Ajar, type Shot } from './game.ts';
import { leaks, leftOf, murk, pushed, rim, sideOf, sized, within } from './ground.ts';

const boss = (a: Actor): boolean => !!a.def?.boss;
const mate = (a: Actor): boolean => a.ally || a.pet;
/** Anybody in the fight who’s there to be got at. */
const live = (a: Actor): boolean => !a.dead && !a.gone && !a.hidden && a.away <= 0 && !a.held && (a === G.player || a.team === 'foe');
const inIt = (d: Does): Actor[] => G.actors.filter((a) => live(a) && pushed(d, a) > 0);
/** Danger over there, as a number from one to ten again. */
const fierce = (w: Ajar): number => 1 + w.hard * 9;

/** The most a ring can take off a guardian by itself, as a share of all it’s got. */
const MOST = 0.08;
/** Done by the ring and not by anybody. It’s steady, so nothing you’re wearing makes any difference to it. */
export function harm(w: Ajar, a: Actor, n: number, o: { status?: [Status, number]; by?: Force; kx?: number; ky?: number; stagger?: number } = {}): void {
  if (mate(a) || a.team === 'folk') return; if (a === G.player) { hurt(a, n, { status: o.status, kx: o.kx, ky: o.ky }); return; }
  if (boss(a)) { n = Math.min(n * 0.5, a.maxHp * MOST - (w.spent ?? 0), a.hp - 2); if (n < 1) { afflict(a, o.status); return; } w.spent = (w.spent ?? 0) + n; }
  hurt(a, n, { from: G.player, steady: true, ...o });
}
/** Somewhere in the ring that’s going by this rule. Half a ring might be. */
function spot(w: Ajar, d: Does): { x: number; y: number } | null {
  for (let i = 0; i < 12; i++) { const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * rim(w, an) * 0.92, x = w.x + Math.cos(an) * r, y = w.y + Math.sin(an) * r; if (sideOf(w, x, y).does.includes(d) && within(w, x, y)) return { x, y }; }
  return null;
}
/** Every so often, for as long as it’s open. */
function every(w: Ajar, d: Does, dt: number, gap: number): boolean { const l = (w.next ??= {}); l[d] = (l[d] ?? gap * 0.35) - dt; if (l[d]! > 0) return false; l[d] = gap * (0.75 + Math.random() * 0.5); return true; }
/** Where something’s about to come down. Your own lot can read a mark on the ground as well as you can. */
const marks: { x: number; y: number; r: number; t: number }[] = [];
function duck(a: Actor, dt: number): boolean {
  const m = marks.find((q) => dist(q.x, q.y, a.x, a.y) < q.r + 12); if (!m) return false;
  const d = dist(m.x, m.y, a.x, a.y), an = d > 1 ? Math.atan2(a.y - m.y, a.x - m.x) : a.id; walk(a, a.x + Math.cos(an) * 60, a.y + Math.sin(an) * 60, 130, dt); return true;
}
const mote = (x: number, y: number, color: string, o: { vx?: number; vy?: number; g?: number; dur?: number; size?: number } = {}): void => { G.addFx({ x, y, vx: 0, vy: -18, dur: 0.6, size: 2, color, ...o }); };
const puff = (a: Actor, color: string, n = 3): void => { for (let i = 0; i < n; i++) mote(a.x + (Math.random() - 0.5) * 18, a.y - 8 - Math.random() * 22 - a.hover, color, { vy: -14 - Math.random() * 16 }); };

// ---- things that happen by themselves ----------------------------------------------------------------------------------
const TICKS: Partial<Record<Does, (w: Ajar, dt: number) => void>> = {
  storm(w, dt) {
    if (!every(w, 'storm', dt, 3.7 - w.hard)) return; const p = G.player, foes = inIt('storm').filter((a) => a !== p), u = Math.random(), near = foes.length && u < 0.36 ? foes[Math.floor(Math.random() * foes.length)]! : u > 0.62 && pushed('storm', p) ? p : null;
    const j = near === p ? 70 : 16, q = near ? { x: near.x + (Math.random() - 0.5) * j, y: near.y + (Math.random() - 0.5) * j } : spot(w, 'storm'); if (!q) return;
    const r = 38, wait = 1.1 - w.hard * 0.2, d = fierce(w); tele({ shape: 'circle', x: q.x, y: q.y, r, dur: wait }); marks.push({ ...q, r, t: wait });
    later(wait, () => { if (!G.ajar.includes(w)) return; for (const a of [...G.actors]) if (live(a) && dist(a.x, a.y - 8, q.x, q.y) < r + a.r) harm(w, a, a === p ? 9 + d * 2 : 12 + d * 3, { status: ['shock', a === p ? 0.4 : 0.6], by: 'spark', stagger: 0.5 }); bolt(q.x, q.y, r); });
  },
  embers(w, dt) {
    if (!every(w, 'embers', dt, 1.7 - w.hard * 0.5)) return; const l = inIt('embers'), a = Math.random() < 0.5 ? l[Math.floor(Math.random() * l.length)] : undefined, q = a ? { x: a.x + (Math.random() - 0.5) * 60, y: a.y + (Math.random() - 0.5) * 44 } : spot(w, 'embers'); if (!q || !sideOf(w, q.x, q.y).does.includes('embers') || G.map.solidAt(q.x, q.y) === 1) return;
    const T = 0.85, r = 21, d = fierce(w); tele({ shape: 'circle', x: q.x, y: q.y, r, dur: T }); marks.push({ ...q, r, t: T });
    for (let i = 0; i < 5; i++) mote(q.x + (i - 2) * 2 + 14, q.y - 116 - i * 7, i % 2 ? '#ff7a3a' : '#ffd08a', { vx: -14 / T, vy: 116 / T, dur: T + i * 0.05, size: 3 });
    later(T, () => {
      if (!G.ajar.includes(w)) return; if (G.map.solidAt(q.x, q.y) === 2) { G.sfx('acid', q.x, q.y, 1.6); for (let i = 0; i < 4; i++) G.addFx({ sprite: 'fx_13', x: q.x + (Math.random() - 0.5) * 20, y: q.y - 6, vy: -18, dur: 0.6, scale: 0.4, grow: 0.5, tint: '#f0f8ff' }); return; }
      G.sfx('burn', q.x, q.y, 1.2); G.sparks(q.x, q.y - 4, 7, '#ffb45e', 80); const life = 2.4 + w.hard * 1.6;
      G.zones.push({ x: q.x, y: q.y, r, life, max: life, kind: 'fire', team: 'foe', dmg: 0, tick: 0, on: (z) => { for (const a of [...G.actors]) if (live(a) && dist(a.x, a.y - 4, z.x, z.y) < z.r + (a === G.player ? 2 : a.r * 0.6)) harm(w, a, a === G.player ? 2 + d * 0.5 : 2 + d * 0.6, { status: ['burn', a === G.player ? 0.4 : 0.22], by: 'heat' }); } });
    });
  },
  spores(w, dt) {
    for (const a of inIt('spores')) {
      if (!breathes(a)) continue; const long = (a === G.player ? 3.4 : boss(a) ? 3.6 : 1.9) - w.hard * 0.8; a.air += dt; if (a.air > long * 0.5 && Math.random() < dt * 9) puff(a, '#b8e07a', 1);
      if (a.air > long) { a.air = -7; if (a === G.player && (a.st.poison ?? 0) <= 0) G.float(a.x, a.y - 50, 'Cough!', '#a5e65a'); afflict(a, ['poison', 1], a !== G.player); }
    }
  },
  roots(w, dt) {
    if (!every(w, 'roots', dt, 3 - w.hard * 1.1)) return; const l = inIt('roots').filter((a) => a !== G.player && !a.hover && a.pin <= 0), a = l[Math.floor(Math.random() * l.length)]; if (!a) return;
    a.pin = boss(a) ? 0.6 : 1.3 + w.hard * 0.8; snare(a);
  },
  wet(w, dt) { douse('wet'); if (every(w, 'wet', dt, 8 - w.hard * 2)) crackle('wet'); },
  thick(_w, _dt) { douse('thick'); },
  mend(w, dt) {
    if (!every(w, 'mend', dt, 0.5)) return;
    for (const a of G.actors) {
      if (a.dead || a.gone || a.hidden || a.downT > 0 || boss(a) || a.team === 'folk' || a.hp >= a.maxHp || !pushed('mend', a)) continue;
      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * (a.team === 'foe' ? 0.005 + w.hard * 0.004 : 0.008 + w.hard * 0.007)); if (Math.random() < 0.5) puff(a, Math.random() < 0.5 ? '#b6ff9a' : '#7de08a', 1);
    }
  },
  noon(w, dt) {
    if (!every(w, 'noon', dt, 0.5)) return;
    for (const a of inIt('noon')) if (a.def?.hush) { harm(w, a, a.maxHp * (0.014 + w.hard * 0.007), { by: 'heat' }); puff(a, '#fff3c0', 4); }
  },
  gentle() {
    for (const a of inIt('gentle')) {
      if (!a.aggro || a.sore || !tame(a)) continue; rest(a); if (!a.bubble) a.emote(44, 1.3);
    }
  },
  // They’ve been running about all afternoon. They put their hands on their knees.
  half() {
    for (const a of inIt('half')) if (a.aggro && !a.sore && man(a)) { rest(a); if (!a.bubble) { a.emote(84, 1.2); a.say(BREATHER[Math.floor(Math.random() * BREATHER.length)]!, 2.4); } }
  },
  party(w, dt) {
    if (!every(w, 'party', dt, 4.4)) return; const l = inIt('party').filter((a) => a !== G.player); if (!l.length) return; G.sfx('level', w.x, w.y, 1.3);
    for (const a of l) { a.start('stun', boss(a) ? 0.5 : 1.5); a.queue.length = 0; a.dashing = false; a.hop = boss(a) ? 0.5 : 1.5; a.face(a.x + (Math.random() - 0.5), a.y + 1); G.teles = G.teles.filter((t) => t.by !== a); for (let i = 0; i < 4; i++) mote(a.x + (i - 1.5) * 9, a.y - 34 * a.scale - a.hover, ['#ff8fb4', '#ffe45e', '#7ff5e2', '#c8a0ff'][i]!, { vx: (i - 1.5) * 14, vy: -26, dur: 0.9, size: 3 }); }
  },
  snowballs(w, dt) {
    if (!every(w, 'snowballs', dt, 0.62 - w.hard * 0.14)) return; const l = inIt('snowballs').filter((a) => a !== G.player && a.act !== 'stun'), a = l[Math.floor(Math.random() * l.length)]; if (!a) return;
    const t = inIt('snowballs').filter((q) => q !== a && q !== G.player).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0]; if (!t) return;
    const T = 0.34, x = a.x, y = a.y - 20 * a.scale - a.hover, X = t.x, Y = t.y - 16 - t.hover; a.cd = Math.max(a.cd, 0.8); a.face(t.x, t.y); G.sfx('throw', x, y, 1.3); G.addFx({ x, y, vx: (X - x) / T, vy: (Y - y) / T - 110, g: 220 / T, dur: T, size: 5, color: '#ffffff' });
    later(T, () => { if (t.dead || t.gone || !G.ajar.includes(w)) return; const m = dist(x, y, X, Y) || 1; harm(w, t, 4 + fierce(w) * 1.3, { status: ['chill', 0.3], stagger: 0.5, kx: ((X - x) / m) * 90, ky: ((Y - y) / m) * 90 }); G.sfx('hit', X, Y, 1.5); for (let i = 0; i < 9; i++) mote(X, Y, '#ffffff', { vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, g: 260, dur: 0.4, size: 2 }); });
  },
  shanty(w, dt) {
    if (!every(w, 'shanty', dt, 5 - w.hard)) return; G.sfx('splash', w.x, w.y, 0.55); G.sfx('level', w.x, w.y, 0.7); const T = 0.7, R = w.r * 0.95;
    for (let s = 0; s < 5; s++) later((s / 5) * T, () => { if (!G.ajar.includes(w)) return; const r = ((s + 0.6) / 5) * R; for (let i = 0; i < 22; i++) { const an = (i / 22) * TAU + s, c = Math.cos(an), v = Math.sin(an); mote(w.x + c * r, w.y + v * r, i % 3 ? '#bfeaff' : '#ffffff', { vx: c * 130, vy: v * 130 - 60, g: 260, dur: 0.42, size: i % 2 ? 3 : 4 }); }
      for (const a of inIt('shanty')) { if (a === G.player) continue; const d = dist(a.x, a.y, w.x, w.y); if (d > r + 22 || d < r - R / 5 - 6) continue; const k = boss(a) ? 60 : 420; a.kx += ((a.x - w.x) / (d || 1)) * k; a.ky += ((a.y - w.y) / (d || 1)) * k; a.soak = 5; if (!boss(a)) interrupt(a, 0.5); } });
  },
  night(_w, dt) { lose('night', dt); },
  fog(_w, dt) { lose('fog', dt); },
};
/** Lost interest, and whatever it was in the middle of doing. */
function rest(a: Actor): void { a.aggro = false; a.lostT = 1.4; a.act = 'idle'; a.strike = undefined; a.queue.length = 0; a.dashing = false; a.guardX = undefined; a.vx *= 0.2; a.vy *= 0.2; G.teles = G.teles.filter((t) => t.by !== a); }
/** Somebody who’d know what half-time was. */
export const man = (a: Actor): boolean => !!a.def?.human && !a.def.boss;
const BREATHER = ['Hang on. Hang on.', 'Is it half-time?', 'I’ve got a stitch.', 'Anybody got an orange?', 'Good game, this.'];
/** Nothing with a motor in it breathes, and neither do the quiet ones. Whatever’s poison already grew up in it. */
const breathes = (a: Actor): boolean => a === G.player || !!a.def && !['machine', 'quiet'].includes(material(a.def)) && a.def.status?.[0] !== 'poison';
export const tame = (a: Actor): boolean => !!a.def && !a.def.human && !a.def.boss && !a.def.hush && !a.person;
function snare(a: Actor): void { G.sfx('rustle', a.x, a.y, 0.7); for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU, r = a.r + 5; for (let j = 0; j < 3; j++) mote(a.x + Math.cos(an) * (r - j * 3), a.y + Math.sin(an) * r * 0.6 - j * 4, j ? '#7ac04a' : '#5a3a22', { vy: -3, dur: 0.5 + j * 0.12, size: 3 }); } }
/** Nothing stays alight in the wet. That goes for you, and it’s worth running for. */
function douse(d: Does): void { for (const a of G.actors) if (a.st.burn && !a.gone && pushed(d, a)) { delete a.st.burn; G.sfx('acid', a.x, a.y, 1.5); G.addFx({ sprite: 'fx_13', x: a.x, y: a.y - 16, vy: -16, dur: 0.6, scale: 0.6, grow: 0.6, tint: '#f0f8ff' }); } }
/** With everything soaked and a door open on a storm, now and then one starts by itself. */
function crackle(d: Does): void {
  const l = inIt(d).filter((a) => a !== G.player && !a.st.shock && a.jolt <= 0), a = l.find((q) => l.some((o) => o !== q && dist(o.x, o.y, q.x, q.y) < 150)) ?? l[0]; if (!a) return;
  arc(a.x + 6, a.y - 90, a.x, a.y - 14, '#9feaff'); G.sfx('zap', a.x, a.y, 1.2); afflict(a, ['shock', 1], true);
}
/** Whoever’s after you, once there’s dark between you. They go and look where they last saw you. */
function lose(d: Does, dt: number): void {
  const p = G.player; if (G.boss) return;
  for (const a of G.actors) {
    if (a.team !== 'foe' || a.dead || a.gone || !a.aggro || boss(a) || a.tag === 'siege' || !(pushed(d, p) || pushed(d, a))) continue;
    a.blind = dist(a.x, a.y, p.x, p.y) > 88 && a.hurtT < 0.55 && a.act === 'idle' ? a.blind + dt : Math.max(0, a.blind - dt * 2); if (a.blind < 1.1) continue;
    a.blind = 0; a.aggro = false; a.lostT = 2.6; a.guardX = p.x + (Math.random() - 0.5) * 60; a.guardY = p.y + (Math.random() - 0.5) * 60; a.queue.length = 0; a.emote(48, 1.4);
  }
}

// ---- when a blow lands ----------------------------------------------------------------------------------------------------
/** Somebody in the ring’s been hit, by somebody and not by the ring. */
leak.hit = (a: Actor, n: number, h: Hit): void => {
  const q = leaks(a.x, a.y); if (!q || h.steady || h.pure) return; const { w } = q, me = a === G.player, by = h.from, x = a.x, y = a.y - 14 - a.hover;
  if (me || a.team === 'foe') for (const d of q.does) {
    if (d === 'thirst' && by && by !== a && !by.dead) {
      const got = by === G.player ? Math.min(by.maxHp * 0.045, 1 + n * (0.05 + 0.05 * w.hard)) : Math.min(by.maxHp * (boss(by) ? 0.006 : 0.08), n * 0.6); if (by.hp >= by.maxHp) continue; const was = Math.floor(by.hp); by.hp = Math.min(by.maxHp, by.hp + got);
      for (let i = 0; i < 6; i++) { const k = i / 6; mote(x + (by.x - x) * k, y + (by.y - 14 - y) * k, i % 2 ? '#ff8fb4' : '#ffd7e4', { vy: -8, dur: 0.3 + k * 0.3 }); } if (by === G.player && Math.floor(by.hp) > was) G.float(by.x, by.y - 46, `+${Math.floor(by.hp) - was}`, '#b6ff9a');
    }
    if (d === 'doubles') later(0.34, () => { if (a.dead || a.gone || a.held || a.yielded || a.team === 'folk') return; // or the second one lands on somebody with their hands up
      G.addFx({ sprite: 'fx_14', x: a.x, y: a.y - 14 - a.hover, dur: 0.25, scale: 0.6, grow: 0.8, tint: '#c8b8ff' }); if (me) hurt(a, n * 0.35, { pure: true, kx: (h.kx ?? 0) * 0.3, ky: (h.ky ?? 0) * 0.3 }); else hurt(a, n * (0.35 + 0.25 * w.hard) * (boss(a) ? 0.4 : 1), { from: by, by: h.by, steady: true, kx: (h.kx ?? 0) * 0.4, ky: (h.ky ?? 0) * 0.4 }); });
    if (d === 'live' && G.time > (me ? w.zap ?? 0 : 0) && (me || a.jolt <= 0) && Math.random() < (me ? 0.2 : 0.35) + w.hard * 0.2) { if (me) w.zap = G.time + 4; for (let i = 0; i < 3; i++) arc(x, y, x + (Math.random() - 0.5) * 46, a.y + (Math.random() - 0.5) * 14, '#ffe45e'); G.sfx('zap', x, y, 1.3); afflict(a, ['shock', 1], !me); }
    if (d === 'loose') { if (me) { if (playerState.charge > 0) { playerState.charge = 0; a.act = 'idle'; G.float(a.x, a.y - 50, 'Where was I?', '#ffb23e'); } } else if (h.heavy && interrupt(a, 0.8 + w.hard * 0.5)) { G.float(a.x, a.y - 50 * a.scale, 'Forgot', '#ffb23e', true); for (let i = 0; i < 6; i++) mote(x, y, i % 2 ? '#e8542c' : '#ffb23e', { vx: (Math.random() - 0.5) * 90, vy: -30, g: 90, dur: 0.7, size: 3 }); } }
    if ((d === 'gentle' && tame(a) || d === 'half' && man(a)) && !me && (by === G.player || by?.ally)) a.sore = true;
    if (d === 'lowgrav' && !me && !boss(a) && Math.hypot(h.kx ?? 0, h.ky ?? 0) > 260) a.shoved = 0.5;
  }
};
/** They were in the middle of charging. */
leak.trip = (a: Actor): void => {
  if (boss(a)) { a.dashX *= 0.9; a.dashY *= 0.9; return; } a.dashing = false; a.tick = 0; a.kx = a.dashX * 0.35; a.ky = a.dashY * 0.35; a.start('stun', 1.3); a.expose = Math.max(a.expose, 1.6); snare(a); G.float(a.x, a.y - 44, 'Tripped', '#c8ffb0', true); G.sfx('hitHeavy', a.x, a.y, 0.8);
};

// ---- things in the air ------------------------------------------------------------------------------------------------------
const TINGE: Partial<Record<Does, [Status, number, string]>> = { embers: ['burn', 0.4, '#ff9a4a'], spores: ['poison', 0.4, '#a5e65a'], storm: ['shock', 0.2, '#fff08a'], live: ['shock', 0.2, '#fff08a'] };
/** A shot goes by whatever it’s flying over, so it can change on the way. Says how fast time’s going for it. */
leak.shot = (s: Shot, dt: number): number => {
  if (s.orbit !== undefined) return 1; const q = leaks(s.x, s.y); if (!q) return 1; let k = 1;
  for (const d of q.does) {
    if (d === 'thick') k *= 0.45 - q.w.hard * 0.08; else if (d === 'swift') k *= 1.3; else if (d === 'wind' && !s.back) { const v = (320 + 260 * q.w.hard) * dt; s.vx += Math.cos(q.w.an) * v; s.vy += Math.sin(q.w.an) * v; }
    const t = TINGE[d] ?? (d === 'ice' && q.w.hard > 0.6 ? (['chill', 0.35, '#bfe9ff'] as const) : undefined); if (t && !s.status) { s.status = [t[0], t[1]]; s.tint = t[2]; }
    if (d === 'split' && !s.split && !s.boom && !s.back && !s.on && !s.root) {
      s.split = true; s.dmg *= 0.6; const an = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy); for (const o of [-0.26, 0.26]) G.shots.push({ ...s, hit: new Set(s.hit), vx: Math.cos(an + o) * v, vy: Math.sin(an + o) * v });
      G.addFx({ sprite: 'fx_14', x: s.x, y: s.y - s.z, dur: 0.18, scale: 0.4, grow: 0.6, tint: '#d8c0ff' }); G.sfx('catch', s.x, s.y, 1.5);
    }
  }
  return k;
};

// ---- the clock ---------------------------------------------------------------------------------------------------------------
/** While one’s properly open. */
export function pour(w: Ajar, dt: number): void { if (leftOf(w) < 0.4) return; for (const d of new Set([...w.does, ...(w.other?.does ?? [])])) TICKS[d]?.(w, dt); }
/** Whatever’s left of it on people afterwards. They go back to the size they were. */
export function wear(dt: number): void {
  for (let i = marks.length - 1; i >= 0; i--) if ((marks[i]!.t -= dt) <= 0) marks.splice(i, 1);
  for (const a of G.actors) { if (a.air && !pushed('spores', a)) a.air = a.air > 0 ? Math.max(0, a.air - dt) : Math.min(0, a.air + dt); const to = sized(a); if (a.size !== to) { a.size = damp(a.size, to, 7, dt); if (Math.abs(a.size - to) < 0.01) a.size = to; } if (a.blind && !murk(a) && !murk(G.player)) a.blind = 0; }
}
/** Shut all at once, so everybody’s their own size again, and got their breath, straight away. */
export function undo(): void { marks.length = 0; for (const a of G.actors) { a.size = 1; a.air = a.blind = 0; } }
export function initLeaks(): void { ring.duck = duck; G.hooks.end.push(() => { marks.length = 0; }); }
