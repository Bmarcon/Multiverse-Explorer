import { input } from '../engine/input.ts';
import { angDiff, clamp, damp, dist, TAU } from '../engine/math.ts';
import { material, type Material } from '../content/enemies.ts';
import type { Force } from '../content/forces.ts';
import { ITEMS } from '../content/items.ts';
import { WEAPONS, mkMul, type Status, type WeaponDef } from '../content/weapons.ts';
import { Actor, move } from './actor.ts';
import { grip } from './footing.ts';
import { drift, fleet, flung, given, holds, leaks, murk, nightAt, pushed, taken } from './ground.ts';
import { G, type Shot } from './game.ts';
import { breath, doer, pace, paceAt, paceMark, paceShot, world } from './pace.ts';
import { turned, weighed } from './wane.ts';
import { fade, felled, landed as after, mixed, plenty, useTool, weigh } from './match.ts';
import { DISH, type Meal } from '../content/kitchen.ts';
import { isTool } from '../content/tools.ts';
import { rule } from './rare/rules.ts';
import * as S from './state.ts';

const P = { combo: 0, comboT: 0, regenWait: 0, shield: false, shieldT: 9, charge: 0, sprint: false, going: 0, step: 0, burst: 0, burstT: 0, stun: 0, fireT: 0, rift: 0, stale: false, stow: false, swapT: 0, from: 0 };
export const playerState = P;
export const resetCombat = () => { Object.assign(P, { combo: 0, comboT: 0, regenWait: 0, shield: false, charge: 0, sprint: false, going: 0, burst: 0, stun: 0, fireT: 0, rift: 0, stale: false, stow: false, swapT: 0 }); G.recallT = -1; G.door = null; G.minute = 0; G.buffs.stim = G.buffs.cell = G.buffs.stew = G.buffs.dash = G.buffs.cover = G.buffs.phase = 0; };
const diffTaken = () => ({ story: 0.55, normal: 1, hard: 1.4 })[G.set.difficulty];
const weapon = (): { def: WeaponDef; mul: number } | null => { const w = P.stow ? null : S.weaponOf(G.save); return w ? { def: WEAPONS[w.id]!, mul: mkMul(w.mk) * (G.buffs.stim > 0 ? 1.15 : 1) } : null; };
export function spend(n: number, wait = 0.55): boolean { if (G.save.energy < n) return false; G.save.energy -= n; P.regenWait = Math.max(P.regenWait, wait); return true; }

// ---- hurting things -----------------------------------------------------------
export function afflict(a: Actor, st: [Status, number] | undefined, force = false): void {
  if (st && a === G.player && ((st[0] === 'burn' && (G.wears('cinder') || S.ate(G.save, 'dine_stew'))) || (st[0] === 'poison' && (G.wears('gill') || S.ate(G.save, 'dine_noodle'))) || (st[0] === 'hush' && (G.wears('bell') || S.ate(G.save, 'dine_noodle'))))) return;
  if (st && a !== G.player && !force && G.wears('brooch')) st = [st[0], st[1] * 1.6];
  if (!st || a.dead) return;
  if (force || Math.random() < st[1]) {
    const dur = { burn: 3, chill: 2.6, shock: a === G.player && (rule.tide > 0.5 || pushed('wet', a) || pushed('thick', a)) ? 1.2 : 0.8, poison: 4.5, hush: 3 }[st[0]];
    a.st[st[0]] = Math.max(a.st[st[0]] ?? 0, a.def?.boss ? dur * 0.45 : dur);
    mixed(a, st[0]);
  }
}
/** The portal gun’s other button. It lives in gun.ts, which needs everything in here. */
export const rift = { f: (_dt: number, _mx: number, _my: number, _free: boolean): void => {}, unfold: (_a: Actor): void => {} };
/** What a door left ajar has to say about a blow, a dash or a shot. leaks.ts knows, and only gets asked while there’s one open. */
export const leak = { hit: (_a: Actor, _n: number, _h: Hit): void => {}, trip: (_a: Actor): void => {}, shot: (_s: Shot, _dt: number): number => 1 };
export interface Hit { proof?: boolean; from?: Actor; kx?: number; ky?: number; status?: [Status, number]; stagger?: number; pure?: boolean; /** No luck in it, good or bad. The water isn’t aiming. */ steady?: boolean; /** A slow one, with everything behind it. */ heavy?: boolean; own?: boolean; /** What sort of blow, when it isn’t your weapon’s own. */ by?: Force; worth?: number }
export function hurt(a: Actor, dmg: number, h: Hit = {}): void {
  if (a.dead || a.gone || a.mode === 'inside' || a.away > 0) return;
  if (a === G.player) return hurtPlayer(dmg, h);
  if (a.downT > 0 || a.held || a.glad && (h.from === G.player || h.from?.ally)) return;
  if (a.guard) { G.sfx('block', a.x, a.y, 1.2); G.sparks(a.x, a.y - 18, 5, '#ffd0ec', 110); a.kx += (h.kx ?? 0) * 0.25; a.ky += (h.ky ?? 0) * 0.25; if (h.from === G.player) G.float(a.x, a.y - 44, 'Blocked', '#ffd0ec'); return; }
  if (h.steady) h = { ...h }; else if (h.from === G.player) { h = { ...h }; dmg = weigh(a, dmg * edge(a), h); } else if (h.from?.ally && S.ate(G.save, 'dine_dumpling')) dmg *= 1.25;
  // Bitten by something from somewhere else entirely. It hadn’t planned for that.
  if (h.from && h.from.wild > 0 && a.team === 'foe') dmg *= WILD * (a.def?.boss ? 0.5 : 1);
  if (!h.steady && a.expose > 0 && (h.from === G.player || h.from?.ally)) dmg *= a.def?.boss ? 1.2 : 1.35;
  if (!h.steady) dmg *= taken(a) * (h.from === G.player || h.from?.ally ? given(h.from) : 1);
  // Somebody you walked up to in the dark.
  if (G.ajar.length && !h.steady && !a.aggro && a.team === 'foe' && !a.def?.boss && h.from === G.player && (murk(a) || murk(G.player))) { dmg *= 1.7; G.float(a.x, a.y - 56, 'Never saw you', '#c8b8ff'); }
  const far = flung(a); if (far !== 1) h = { ...h, kx: (h.kx ?? 0) * far, ky: (h.ky ?? 0) * far };
  const crit = !h.steady && Math.random() < (h.from === G.player && G.wears('eye') ? 0.17 : 0.08);
  let n = Math.max(1, Math.round(dmg * (h.steady ? 1 : 0.92 + Math.random() * 0.16) * (crit ? 1.6 : 1) * (!h.steady && a.st.hush && !a.def?.hush ? 1.15 : 1)));
  if (turned(a)) { const q = Math.round(weighed(a, n, h)); if (q <= 0) return mended(a, -q, h); n = q; }
  a.hp -= n;
  a.flash = 0.12;
  a.hurtT = 1;
  const w = a.def?.boss ? 0.12 : a.r > 15 ? 0.45 : 1;
  a.kx += (h.kx ?? 0) * w;
  a.ky += (h.ky ?? 0) * w;
  struck(a, h, crit);
  afflict(a, h.status);
  if (h.stagger && !a.def?.boss && a.act === 'wind') a.start('stun', h.stagger);
  G.float(a.x, a.y - 34 * a.scale - a.hover, String(n), crit ? '#ffd75e' : a.team === 'player' ? '#ff8a80' : (h.worth ?? 1) >= 1.2 ? '#c8ffb0' : (h.worth ?? 1) <= 0.85 ? '#b4b4c8' : '#fff', crit);
  if (h.from === G.player) after(a, h, n, crit);
  if (h.from === G.player || h.from?.ally) { G.combatT = 5; a.aggro = true; a.lostT = 0; } else if (h.from && h.from.wild > 0) { a.aggro = true; a.lostT = 0; }
  if (G.ajar.length) leak.hit(a, n, h);
  if (G.minute > 0 && a.def?.boss && (G.minuteHurt += n) >= a.maxHp * 0.08) spare();
  // People give up before they die. What happens after that is a choice, made in words.
  if (a.person && !a.ally && !a.yielded && a.hp <= 0) a.hp = 1;
  if (a.stop !== undefined && a.hp < a.maxHp * a.stop) return hold(a);
  if (a.hp <= 0) return kill(a, h.from);
}

/** Somewhere it goes the other way round. It’s knocked back and it’s cross, and it’s better than it was. */
function mended(a: Actor, n: number, h: Hit): void {
  if (!h.from) return; const w = a.def?.boss ? 0.12 : a.r > 15 ? 0.45 : 1; a.flash = 0.12; a.hurtT = 1; a.kx += (h.kx ?? 0) * w; a.ky += (h.ky ?? 0) * w; struck(a, h, false);
  if (h.stagger && !a.def?.boss && a.act === 'wind') a.start('stun', h.stagger); G.combatT = 5; a.aggro = true; a.lostT = 0; if (n < 1) return;
  a.hp = Math.min(a.maxHp, a.hp + n); G.float(a.x, a.y - 34 * a.scale - a.hover, `+${n}`, '#8df59a', n > 20); G.sfx('heal', a.x, a.y, 0.6);
  for (let i = 0; i < 6; i++) { const an = Math.random() * TAU; G.addFx({ x: a.x + Math.cos(an) * (a.r + 16), y: a.y - 14 - a.hover + Math.sin(an) * 16, vx: -Math.cos(an) * 50, vy: -Math.sin(an) * 50, dur: 0.3, size: 2, color: i % 2 ? '#8df59a' : '#d7b8ff' }); }
}

/** What comes off them, and what it sounds like. */
const MADE: Record<Material, { sfx: 'hit' | 'clank' | 'whirr' | 'hollow'; c: string; n: number; g: number; size: number }> = {
  flesh: { sfx: 'hit', c: '#ffb7a0', n: 4, g: 200, size: 2 }, armour: { sfx: 'clank', c: '#ffe9a8', n: 7, g: 320, size: 2 }, machine: { sfx: 'whirr', c: '#8fe6ff', n: 6, g: 120, size: 2 }, quiet: { sfx: 'hollow', c: '#5a5a78', n: 5, g: -70, size: 3 },
};
const madeOf = (a: Actor) => MADE[a.def ? material(a.def) : 'flesh'];
/** They give way in the direction they were pushed. Burning and poison do not push anybody. */
function struck(a: Actor, h: Hit, crit: boolean): void {
  let x = h.kx ?? 0, y = h.ky ?? 0; if (!x && !y) { if (!h.from) return; x = a.x - h.from.x; y = a.y - h.from.y; }
  const m = Math.hypot(x, y) || 1, q = madeOf(a); a.hx = x / m; a.hy = y / m; a.hitT = crit ? 1.3 : 1;
  G.sfx(q.sfx, a.x, a.y, crit ? 1.15 : a.def?.boss ? 0.8 : 1);
  for (let i = 0; i < q.n; i++) { const an = Math.atan2(a.hy, a.hx) + (Math.random() - 0.5) * 1.3, v = 60 + Math.random() * 110; G.addFx({ x: a.x, y: a.y - 14 - a.hover, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 20, g: q.g, dur: 0.2 + Math.random() * 0.25, size: q.size, color: q.c }); }
}
/** The last blow, and more of it when it was the last of them. */
function finisher(a: Actor): void {
  const q = madeOf(a), last = !G.actors.some((f) => f !== a && f.team === 'foe' && !f.dead && !f.gone && f.aggro && dist(f.x, f.y, a.x, a.y) < 460), big = !!a.def?.boss;
  for (let i = 0; i < (last || big ? 16 : 8); i++) { const an = Math.atan2(a.hy, a.hx) + (Math.random() - 0.5) * 1.6, v = 80 + Math.random() * 190; G.addFx({ x: a.x, y: a.y - 14 - a.hover, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 40, g: q.g, dur: 0.35 + Math.random() * 0.35, size: q.size + 1, color: q.c }); }
  if (big) return;
  G.hitstop = Math.max(G.hitstop, last ? 0.12 : 0.06); G.shake(last ? 5 : 3, a.hx, a.hy); if (last) G.sfx('finish', a.x, a.y);
}

/** What your relics and your reading have to say about hitting this one. */
function edge(a: Actor): number {
  let k = 1;
  if (a.def?.boss && G.wears('crown')) k *= 1.15;
  if (a.def?.hush && G.wears('cube')) k *= 1.25;
  if (G.kind === 'world' && G.wears('cap') && nightAt(G.player)) k *= 1.18;
  if (a.act === 'stun' && G.wears('card')) k *= 1.3;
  if (a.def && !a.def.boss && (G.save.codex.kills[a.def.id] ?? 0) >= 25) k *= 1.08;
  return k;
}
/** Some fights end in words. However hard the last blow was, they stop here, once, and nothing is counted as a death. */
function hold(a: Actor): void { spare(); a.held = true; a.pin = a.expose = 0; a.lure = undefined; a.hp = Math.max(1, a.maxHp * a.stop! * 0.95); a.act = 'idle'; a.strike = undefined; a.queue = []; a.dashing = false; a.st = {}; a.kx = a.ky = 0; }
/** Things there’s never two of. */
const DEAR = ['rift', 'null', 'watch'];
export function kill(a: Actor, from?: Actor): void {
  if (a.dead || a.held) return;
  if (a.stop !== undefined) return hold(a);
  if (a.ally || a.pet) { a.hp = 0; a.downT = 14; a.act = 'idle'; G.float(a.x, a.y - 40, 'Down!', '#ff8a80', true); return; }
  a.dead = true;
  a.hp = 0;
  if (a.team === 'foe') spare();
  G.sfx(a.def?.boss ? 'boom' : 'kill', a.x, a.y);
  G.sparks(a.x, a.y - 14, a.def?.boss ? 40 : 12, a.def?.hush ? '#4a4a5e' : a.human ? '#d9a08a' : '#ffd9a0', a.def?.boss ? 180 : 100);
  G.addFx({ sprite: a.def?.hush ? 'fx_6' : 'fx_13', x: a.x, y: a.y - 12, dur: 0.4, scale: a.def?.boss ? 2 : 0.8, grow: 0.8 });
  if (a.def?.boss) { G.shake(9); G.hitstop = 0.18; }
  if (a.def) {
    const rich = (a.elite ? 1.4 : 1) * (G.wears('clover') ? 1.3 : 1) * plenty() * (a.scale > 1.5 ? 1.6 : 1);
    // A borrowed seam never gives back what it cost to borrow.
    const lent = pushed('bounty', a) > 0;
    for (let twice = holds('bounty', a) ? 2 : 1; twice > 0; twice--) for (const [id, p, lo, hi] of a.def.drops) if (!(lent && twice === 1 && DEAR.includes(id)) && Math.random() < p * rich) G.drop(id, lo + Math.floor(Math.random() * (hi - lo + 1)), a.x, a.y);
    const cr = Math.round(a.def.credits * (0.8 + G.danger * 0.08) * (a.elite ? 2 : 1));
    if (cr && (a.human || a.def.boss || Math.random() < 0.4)) G.drop('credits', cr, a.x, a.y);
  }
  if (from === G.player || from?.ally) { finisher(a); felled(a); }
  if (from?.kept) from.kept.won = (from.kept.won ?? 0) + 1;
  a.onDeath?.();
  G.hooks.kill.forEach((k) => k(a));
  if (from === G.player || from?.ally) { G.save.kills++; if (G.wears('fork')) G.player.hp = Math.min(G.player.maxHp, G.player.hp + 3); }
}

/** The Coward’s Shield thinks more of you the worse things are going. */
const nerve = (): number => (G.wears('coward') ? 0.2 + 1.1 * (G.player.hp / G.player.maxHp) : 1);
function hurtPlayer(dmg: number, h: Hit): void {
  const p = G.player;
  if (G.dead || G.busy || (p.act === 'dodge' && p.actT < 0.24) || G.buffs.dash > 0) return;
  let n = dmg * diffTaken() * S.armour(G.save) * (S.ate(G.save, 'dine_pie') ? 0.86 : 1) * taken(p);
  if (P.shield && !h.pure && !h.proof) {
    const win = G.save.up.field1 ? 0.26 : 0.18;
    if (P.shieldT < win) {
      G.sfx('perfect'); G.hitstop = 0.07; G.shake(3);
      G.addFx({ sprite: 'fx_3', x: p.x, y: p.y - 18, dur: 0.3, scale: 0.7, grow: 1 });
      G.save.energy = Math.min(S.maxEnergy(G.save), G.save.energy + 14);
      if (G.wears('glass')) G.slow = 1.6;
      if (G.wears('locket')) { for (const a of foesNear(p.x, p.y, 100)) { afflict(a, ['chill', 1], true); a.start('stun', a.def?.boss ? 0.4 : 1.4); } G.addFx({ sprite: 'fx_4', x: p.x, y: p.y - 10, dur: 0.45, scale: 2.2, grow: 0.5 }); G.sfx('freeze'); }
      if (h.from && h.from !== p && dist(h.from.x, h.from.y, p.x, p.y) < 90) { h.from.start('stun', h.from.def?.boss ? 0.7 : 1.2); hurt(h.from, dmg * 0.8, { from: p }); }
      return;
    }
    const cost = G.buffs.cell > 0 ? 0 : n * (G.save.up.field1 ? 0.7 : 1) * (G.wears('halo') ? 0.67 : 1) * nerve();
    if (G.save.energy >= cost) { G.save.energy -= cost; P.regenWait = 0.8; G.sfx('block'); G.shake(2); p.kx += (h.kx ?? 0) * 0.4; p.ky += (h.ky ?? 0) * 0.4; G.addFx({ sprite: 'fx_14', x: p.x, y: p.y - 20, dur: 0.18, scale: 0.5 }); return; }
    n *= 0.5; P.shield = false; P.stun = 0.7; G.save.energy = 0;
    G.sfx('shieldBreak'); G.sparks(p.x, p.y - 18, 20, '#66ffe3', 130);
  }
  if (p.hurtT > 0 && !h.pure) return;
  if (G.minute > 0) { p.flash = 0.1; p.hurtT = 0.42; p.kx += h.kx ?? 0; p.ky += h.ky ?? 0; G.combatT = 5; G.sfx('block'); return; }
  n = Math.max(1, Math.round(n));
  p.hp -= n;
  p.flash = 0.16;
  p.hurtT = h.pure ? 0 : 0.42;
  const far = leaks(p.x, p.y) ? flung(p) : 1;
  p.kx += (h.kx ?? 0) * far;
  p.ky += (h.ky ?? 0) * far;
  if (h.kx || h.ky) { const m = Math.hypot(h.kx ?? 0, h.ky ?? 0); p.hx = (h.kx ?? 0) / m; p.hy = (h.ky ?? 0) / m; p.hitT = 1.2; }
  if (!h.pure) { G.combatT = 5; G.sfx('hurt'); G.shake(4, h.kx, h.ky); if (!G.save.up.recall2) { P.rift = 0; if (G.recallT >= 0) { G.recallT = -1; G.door = null; G.toast('You were hit, and the portal closed', 47); } } }
  afflict(p, h.status);
  G.float(p.x, p.y - 46, String(n), '#ff6b6b', n > 20);
  if (G.ajar.length) leak.hit(p, n, h);
  if (p.hp <= 0 && G.wears('second') && G.d && G.d.flags.second !== G.d.visits) { G.d.flags.second = G.d.visits; p.hp = Math.round(p.maxHp * 0.35); p.hurtT = 1.6; G.slow = 1.2; G.sfx('heal'); G.toast('Second Heart kept you alive', 44); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 18, dur: 0.8, scale: 1.6, grow: 0.8 }); return; }
  if (p.hp <= 0 && G.wears('minute') && G.d && G.d.flags.minute !== G.d.visits) { G.d.flags.minute = G.d.visits; p.hp = 1; p.hurtT = 1; p.st = {}; G.minute = MINUTE; G.minuteHurt = 0; G.slow = 0.8; G.sfx('perfect', undefined, undefined, 0.5); G.ui.banner('Borrowed', 'Defeat an enemy before it runs out'); return; }
  if (p.hp <= 0) { p.hp = 0; onPlayerDeath(); }
}
/** The Second Heart goes first, because it asks for nothing. This one wants paying for. */
export const MINUTE = 5;
/** Somebody went down while the hand was moving. */
function spare(): void {
  if (G.minute <= 0) return;
  const p = G.player; G.minute = 0; p.hp = Math.max(p.hp, Math.round(p.maxHp * 0.3)); p.hurtT = 1.2;
  G.sfx('heal'); G.sfx('level'); G.ui.banner('Paid back', 'You’re still here'); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 18, dur: 0.8, scale: 1.6, grow: 0.8 });
}
function tickMinute(dt: number): void {
  if (G.minute <= 0) return;
  const was = Math.ceil(G.minute); G.minute -= dt; G.combatT = Math.max(G.combatT, 1);
  if (Math.ceil(G.minute) !== was && G.minute > 0) G.sfx('ui', undefined, undefined, 0.7);
  if (G.minute <= 0) { G.minute = 0; G.player.hp = 0; onPlayerDeath(); }
}
let onPlayerDeath: () => void = () => {};
export const setPlayerDeath = (f: () => void) => { onPlayerDeath = f; };

/** Who a foe may go for, besides you. Nothing in any universe goes for Crumb. */
export const fair = (q: Actor): boolean => (q.ally || q.pet && q.tag === 'critter') && !q.downT || q.wild > 0 && !q.dead && !q.gone && q.away <= 0;
/** How much harder something let out of the gun hits the rest of them than it would you, so that a brawl’s over before you’ve got bored. */
export const WILD = 2.2;
/** Everybody a blow of theirs could land on. Something you’ve let out isn’t on anybody’s side, so it’s you and all the rest of them, and never itself. */
export const marks = (by?: Actor): Actor[] => (by && by.wild > 0 ? [...(by.glad ? [] : [G.player]), ...G.actors.filter((q) => q !== by && q.team === 'foe' && !q.dead && !q.gone)] : [G.player, ...G.actors.filter(fair)]);
/** Everything the player's side may hit. Folk are only hit by melee aimed right at them. */
export function foesNear(x: number, y: number, r: number): Actor[] { return G.actors.filter((a) => a.team === 'foe' && !a.dead && !a.gone && a.away <= 0 && dist(a.x, a.y - 8, x, y) < r + a.r); }
export function blast(x: number, y: number, r: number, dmg: number, o: { status?: [Status, number]; team?: 'player' | 'foe'; push?: number; from?: Actor; force?: boolean; heavy?: boolean; by?: Force } = {}): void {
  const foe = o.team === 'foe';
  for (const a of foe ? marks(o.from) : foesNear(x, y, r)) {
    const d = dist(a.x, a.y - 8, x, y);
    if (d > r + a.r) continue;
    const an = Math.atan2(a.y - y, a.x - x), k = o.push ?? 120;
    hurt(a, dmg, { from: o.from ?? (foe ? undefined : G.player), kx: Math.cos(an) * k, ky: Math.sin(an) * k, status: o.status, stagger: 0.5, heavy: o.heavy, by: o.by });
    if (o.force) afflict(a, o.status, true);
  }
}
export function shoot(o: Partial<Shot> & { x: number; y: number; ang: number; speed: number; life: number; dmg: number; team: Shot['team']; sprite: number }): Shot {
  const s: Shot = { vx: Math.cos(o.ang) * o.speed, vy: Math.sin(o.ang) * o.speed, r: 5, pierce: 0, hit: new Set(), t: 0, z: 16, own: doer.a, ...o };
  G.shots.push(s);
  return s;
}

/** Nearest foe roughly where the player is pointing. Generous on touch, strict with a mouse. */
export function assist(reach: number, spread = 1.1): Actor | null {
  const p = G.player, face = Math.atan2(p.fy, p.fx);
  let best: Actor | null = null, bs = Infinity;
  for (const a of G.actors) {
    if (a.dead || a.gone || a.team !== 'foe' || a.away > 0) continue;
    const d = dist(p.x, p.y, a.x, a.y) - a.r;
    if (d > reach) continue;
    const off = Math.abs(angDiff(face, Math.atan2(a.y - p.y, a.x - p.x)));
    if (off > spread && d > 34) continue;
    const sc = d + off * 60;
    if (sc < bs) { bs = sc; best = a; }
  }
  return best;
}
function aimAt(reach: number): void {
  const p = G.player;
  if (input.source === 'keyboard' && input.mouse.used) {
    const w = mouseWorld();
    p.face(w.x, w.y + 14);
    return;
  }
  if (input.aim.active) { p.face(p.x + input.aim.x * 50, p.y + input.aim.y * 50); return; }
  const t = assist(reach, input.source === 'touch' ? 1.9 : 1.4);
  if (t) p.face(t.x, t.y);
}
export let mouseWorld = (): { x: number; y: number } => ({ x: G.player.x + G.player.fx * 50, y: G.player.y + G.player.fy * 50 });
export const setMouseWorld = (f: typeof mouseWorld) => { mouseWorld = f; };

function melee(def: WeaponDef, dmg: number, reach: number, arc: number, o: { push?: number; stagger?: number; force?: boolean; heavy?: boolean } = {}): boolean {
  if (G.wears('tooth')) dmg *= 1.12;
  const p = G.player, face = Math.atan2(p.fy, p.fx);
  let any = false; reach *= p.size;
  for (const a of G.actors) {
    if (a.dead || a.gone || a === p || a.ally || a.pet || a.mode === 'inside' || a.away > 0) continue;
    const d = dist(p.x, p.y, a.x, a.y) - a.r, off = Math.abs(angDiff(face, Math.atan2(a.y - p.y, a.x - p.x)));
    if (a.team !== 'foe') { if (a.passive && d < reach && off < arc / 2) { hurt(a, dmg, { from: p }); any = true; } continue; }
    if (d > reach || (off > arc / 2 && d > 6)) continue;
    any = true;
    const k = o.push ?? 130;
    hurt(a, dmg, { from: p, kx: p.fx * k, ky: p.fy * k, status: def.status, stagger: o.stagger ?? 0, heavy: o.heavy });
    if (o.force) afflict(a, def.status, true);
    else if (G.wears('cinder') && Math.random() < 0.14) afflict(a, ['burn', 1], true);
    G.addFx({ sprite: 'fx_14', x: a.x - p.fx * a.r * 0.6, y: a.y - 14 - a.hover, dur: 0.14, scale: 0.45, rot: Math.random() * 6 });
  }
  if (any && def.id === 'yesterday') landed(p.x + p.fx * 30, p.y + p.fy * 24, dmg);
  if (any) { G.hitstop = Math.max(G.hitstop, 0.045); G.shake(2, p.fx, p.fy); }
  hitProps(p.x + p.fx * reach * 0.7, p.y + p.fy * reach * 0.7, 22);
  return any;
}
/** Barrels, crates and dry scenery break, now and then usefully. */
function hitProps(x: number, y: number, r: number): void {
  if (G.kind !== 'world' && G.kind !== 'under') return;
  for (const q of G.map.props) {
    if (q.gone || q.kind !== 'deco' || !(G.kind === 'under' ? /_4$/ : /_13$/).test(q.sprite) || Math.abs(q.x - x) > r + q.bw / 2 || Math.abs(q.y - 8 - y) > r + 8) continue;
    G.map.removeProp(q);
    if (G.d && G.kind === 'world') G.d.gone[q.id] = S.day(G.save) + 4;
    G.sfx('break', q.x, q.y);
    G.sparks(q.x, q.y - 14, 14, '#a9764a', 110);
    if (Math.random() < 0.55) G.drop(['screws', 'cloth', 'scrap', 'herb'][Math.floor(Math.random() * 4)]!, 1 + Math.floor(Math.random() * 3), q.x, q.y);
    if (Math.random() < 0.3) G.drop('credits', 2 + Math.floor(Math.random() * 5), q.x, q.y);
  }
}

const muzzle = (d = 18) => ({ x: G.player.x + G.player.fx * d, y: G.player.y + G.player.fy * d * 0.7 });
const BACK = new Set(['disc', 'rang']);
function fire(def: WeaponDef, dmg: number, ang: number, o: Partial<Shot> & { speed?: number } = {}): Shot {
  const s = def.shot!, m = muzzle();
  if (def.id === 'honey') o = { boom: 58, r: 9, ...o };
  if (def.id === 'bubble') o = { r: 9, ...o };
  if (def.id === 'horn') o = { r: 15, ...o };
  return shoot({ ...m, ang: ang + (Math.random() - 0.5) * (s.spread ?? 0.03), speed: s.speed, life: s.life * (G.wears('spyglass') ? 1.33 : 1), dmg, team: 'player', sprite: s.sprite, pierce: s.pierce ?? 0, status: def.status, tint: def.tint, home: def.id === 'hive', back: BACK.has(def.id) ? G.player : undefined, r: BACK.has(def.id) ? 11 : def.id === 'ember' ? 9 : 6, ...o });
}
/** The bright moment at the end of the barrel. Something thrown has no barrel. */
const flare = (def: WeaponDef, k = 0.3): void => { if (BACK.has(def.id) || def.id === 'ember' || def.id === 'bubble') return; const m = muzzle(20); G.addFx({ sprite: 'fx_14', x: m.x, y: m.y - 16, dur: 0.07, scale: k, grow: k * 0.6, rot: Math.random() * 6, tint: def.tint }); };
const quick = (): number => (S.fitted(G.save, 'fd_sky') ? 0.88 : 1);
const faceAng = () => Math.atan2(G.player.fy, G.player.fx);

/** One barrel is quick and direct. The other is slow, large and comes round the side. Every seventh pull they both go, and nobody was ready. */
let turn = 0;
function argue(def: WeaponDef, dmg: number, both = false): void {
  const p = G.player, an = faceAng(), n = turn++ % 7, quick = n % 2 === 0;
  if (n === 5) { G.sfx('tick'); G.sfx('tick', undefined, undefined, 0.7); G.float(p.x, p.y - 52, 'No, MY turn', '#8fd0ff'); }
  if (n === 6 || both) { for (const s of [-1, 1]) fire(def, dmg * 1.5, an + s * 0.16, s < 0 ? { sprite: 9, speed: 520, tint: '#ff9a6a' } : { sprite: 8, speed: 300, r: 11, tint: '#8fd0ff' }); p.kx -= p.fx * 260; p.ky -= p.fy * 260; G.shake(5, -p.fx, -p.fy); G.sfx('boom', undefined, undefined, 1.5); return; }
  if (quick) { fire(def, dmg, an, { tint: '#ff9a6a' }); G.sfx('shoot', undefined, undefined, 1.25); }
  else { const s = Math.floor(turn / 2) % 2 ? 1 : -1; fire(def, dmg * 1.35, an + s * 0.42, { sprite: 8, speed: 250, r: 11, life: 1.2, home: true, tint: '#8fd0ff' }); G.sfx('throw', undefined, undefined, 0.8); }
}
function light(def: WeaponDef, mul: number): void {
  const p = G.player;
  if (def.kind === 'ranged') {
    if (P.fireT > 0) return;
    // An ordinary shot barely holds up the recharge, so a gun can keep going for as long as you can aim it.
    if (!spend(def.energy, 0.1)) { if (input.pressed('light')) G.sfx('uiBad'); return; }
    aimAt(260);
    P.fireT = (def.rate / (G.buffs.stim > 0 ? 1.25 : 1)) * quick();
    p.start('shoot', 0.16);
    if (def.id === 'argument') { argue(def, def.dmg * mul); p.kx -= p.fx * 12; p.ky -= p.fy * 12; return; }
    for (let i = 0; i < (def.shot!.count ?? 1); i++) fire(def, def.dmg * mul, faceAng());
    flare(def, def.id === 'scatter' || def.id === 'rail' ? 0.5 : 0.28);
    p.kx -= p.fx * 12; p.ky -= p.fy * 12;
    G.sfx(def.id === 'ember' ? 'burn' : def.id === 'acid' ? 'acid' : def.id === 'rail' ? 'rail' : def.id === 'tesla' ? 'zap' : def.id === 'bubble' ? 'pickup' : def.id === 'horn' ? 'block' : def.id === 'scatter' ? 'break' : def.id === 'disc' || def.id === 'hive' || def.id === 'rang' || def.id === 'honey' ? 'throw' : 'shoot', undefined, undefined, 0.95 + Math.random() * 0.1);
    if (def.id === 'rail') G.shake(3);
    return;
  }
  aimAt(def.reach + 34);
  P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
  P.comboT = def.rate + 0.42;
  p.start('light', (def.rate / (G.buffs.stim > 0 ? 1.2 : 1)) * quick());
  const lunge = P.combo === 2 ? 150 : 70;
  p.kx += p.fx * lunge; p.ky += p.fy * lunge;
  G.sfx('swing', undefined, undefined, 1 + P.combo * 0.08);
  slash(def, P.combo === 2 ? 1.12 : 1, P.combo % 2 === 1);
}
function slash(def: WeaponDef, scale: number, flip: boolean): void {
  const jab = def.id === 'spear' || def.id === 'fists', r = def.reach * scale;
  G.swoosh(G.player, r, def.arc, def.tint, { dir: jab ? 0 : flip ? -1 : 1, w: jab ? 24 : def.id === 'whip' ? 7 : Math.min(24, r * 0.36) * scale, dur: Math.min(0.24, 0.13 + def.rate * 0.2) });
}
function heavy(def: WeaponDef, mul: number, charge: number): void {
  const p = G.player, d = def.dmg * mul * def.heavyMul * (0.85 + charge * 0.55) * (G.wears('gavel') ? 1.2 : 1);
  aimAt(def.kind === 'melee' ? def.reach + 46 : 280);
  if (!spend(def.kind === 'melee' ? 8 : def.energy * 2.5 + 4)) { G.sfx('uiBad'); return; }
  p.start('heavy', def.kind === 'melee' ? 0.46 : 0.3);
  G.sfx('swingHeavy');
  const an = faceAng(), m = muzzle(26);
  const n0 = G.shots.length;
  switch (def.id) {
    case 'scatter': for (let i = 0; i < 14; i++) fire(def, d * 0.62, an); G.sfx('boom', undefined, undefined, 1.4); G.shake(6); p.kx -= p.fx * 240; p.ky -= p.fy * 240; break;
    case 'rang': fire(def, d, an - 0.5); fire(def, d, an); fire(def, d, an + 0.5); G.sfx('throw'); break;
    case 'bubble': fire(def, d, an, { boom: 44, r: 15, life: 1.3, pierce: 0, tint: '#ffffff' }); G.sfx('throw'); break;
    case 'argument': argue(def, d * 0.8, true); break;
    case 'horn': for (const o of [-0.3, 0, 0.3]) fire(def, d, an + o); G.sfx('perfect'); break;
    case 'tesla': for (const o of [-0.22, 0, 0.22]) fire(def, d, an + o); G.sfx('zap'); break;
    case 'xbow': P.burst = 3; P.burstT = 0; break;
    case 'honey': fire(def, d, an - 0.2); fire(def, d, an + 0.2); G.sfx('throw'); break;
    case 'katana': p.kx += p.fx * 420; p.ky += p.fy * 420; break;
    case 'spear': p.kx += p.fx * 240; p.ky += p.fy * 240; break;
    case 'fists': p.kx += p.fx * 180; p.ky += p.fy * 180; break;
    case 'nailer': P.burst = 3; P.burstT = 0; break;
    case 'ember': fire(def, d, an, { boom: 46, sprite: 9, life: 0.9, pierce: 0, vx: Math.cos(an) * 270, vy: Math.sin(an) * 270, r: 10 }); G.sfx('burn'); break;
    case 'acid': fire(def, d * 0.6, an, { boom: 40, life: 0.6, vx: Math.cos(an) * 240, vy: Math.sin(an) * 240, r: 10 }); G.sfx('throw'); break;
    case 'rail': fire(def, d, an, { pierce: 99, r: 9 }); G.sfx('rail'); G.shake(6); p.kx -= p.fx * 160; p.ky -= p.fy * 160; break;
    case 'disc': fire(def, d, an - 0.35); fire(def, d, an + 0.35); G.sfx('throw'); break;
    case 'hive': for (const o of [-0.6, 0, 0.6]) fire(def, def.dmg * mul * 1.15, an + o); G.sfx('throw'); break;
    case 'baton': p.kx += p.fx * 260; p.ky += p.fy * 260; P.fireT = 0.1; break;
    case 'saw': p.kx += p.fx * 330; p.ky += p.fy * 330; break;
    case 'blade': for (const s of [0, Math.PI]) G.swoosh(p, def.reach + 8, Math.PI, def.tint, { ang: an + s, dur: 0.28 }); break;
    default: break;
  }
  for (const s of G.shots.slice(n0)) s.heavy = true;
  if (def.kind === 'ranged') flare(def, 0.6);
  if (def.kind === 'melee') { p.actDur = 0.42; pendingHeavy = { def, d, x: m.x, y: m.y }; }
}
let pendingHeavy: { def: WeaponDef; d: number; x: number; y: number } | null = null;
function landHeavy(): void {
  const h = pendingHeavy, p = G.player;
  pendingHeavy = null;
  if (!h) return;
  const { def, d } = h, x = p.x + p.fx * 28, y = p.y + p.fy * 22;
  if (def.id === 'wrench' || def.id === 'hammer' || def.id === 'mooring' || def.id === 'yesterday') {
    const r = def.id === 'yesterday' ? 50 : def.id === 'hammer' ? 84 : def.id === 'mooring' ? 96 : 42;
    if (def.id === 'yesterday' && foesNear(x, y, r).length) again(x, y, r, d);
    blast(x, y, r, d, { push: 220, heavy: true });
    G.addFx({ sprite: 'fx_13', x, y, dur: 0.32, scale: r / 46, grow: 0.5, ground: true });
    G.sfx('hitHeavy'); G.shake(def.id === 'hammer' ? 8 : 5); G.hitstop = 0.06;
    hitProps(x, y, r);
  } else {
    slash(def, 1.35, false);
    melee(def, d, def.reach + 14, def.id === 'blade' ? TAU : def.arc + 0.5, { push: 230, stagger: 0.6, force: true, heavy: true });
    if (def.id === 'unfinished') wave(def, d);
    G.sfx('hitHeavy'); G.shake(4);
  }
}
/** What a blow is worth to a hammer that remembers it. */
const blows: { t: number; x: number; y: number; d: number }[] = [];
const landed = (x: number, y: number, d: number) => { blows.push({ t: G.time, x, y, d }); if (blows.length > 8) blows.shift(); };
/** The same blow, in the same place, a second later. You see it hang there first. */
function again(x: number, y: number, r: number, d: number): void {
  landed(x, y, d); ghost(x, y, 1, r);
  later(1, () => { blast(x, y, r, d, { push: 160, heavy: true }); G.addFx({ sprite: 'fx_13', x, y, dur: 0.36, scale: r / 44, grow: 0.6, ground: true, tint: '#8fc8ff' }); G.sfx('hitHeavy', x, y, 0.72); G.shake(4); hitProps(x, y, r); });
}
function ghost(x: number, y: number, dur: number, r: number): void {
  G.addFx({ sprite: 'fx_13', x, y, dur, scale: r / 34, grow: -0.45, ground: true, tint: '#8fc8ff' });
  later(Math.max(0, dur - 0.34), () => G.addFx({ sprite: 'weapons_32', x, y: y - 74, vy: 190, dur: 0.34, scale: 0.8, rot: 0.6, tint: '#8fc8ff' })); G.sfx('tick', x, y, 0.8);
}
/** Everywhere it has been shows up in the swing. */
const folds = () => Math.max(0, Number(G.save.story.sword ?? 1) - 1);
function wave(def: WeaponDef, d: number): void {
  const n = folds(), an = faceAng(), p = G.player; if (!n) return;
  const cut = (status: [Status, number], tint: string, back: boolean, off = 0) => { shoot({ ...muzzle(), ang: an + off, speed: 330, life: back ? 1.3 : 0.5, dmg: d * 0.45, team: 'player', sprite: 0, pierce: 99, r: 14, status, tint, ...(back ? { back: p } : {}) }); };
  if (n >= 4) { cut(['burn', 1], '#ff9a4a', false); cut(['chill', 1], '#a7e8ff', true, 0.12); } else cut(['chill', 1], def.tint, n >= 2);
}
function handOn(def: WeaponDef, dm: number, n: number): void {
  const p = G.player, near = foesNear(p.x, p.y, 130);
  if (n === 0) { blast(p.x, p.y, 78, dm, { push: 420 }); G.addFx({ sprite: 'fx_13', x: p.x, y: p.y, dur: 0.3, scale: 1.7, grow: 0.7, ground: true }); G.sfx('swingHeavy'); }
  if (n === 1) { blast(p.x, p.y, 96, dm * 1.3, { status: ['chill', 1], force: true, push: 40 }); for (const a of foesNear(p.x, p.y, 96)) a.start('stun', a.def?.boss ? 0.4 : 1.4); G.addFx({ sprite: 'fx_4', x: p.x, y: p.y - 10, dur: 0.5, scale: 2.3, grow: 0.6 }); G.sfx('freeze'); }
  if (n === 2) { for (const a of near) { const q = Math.atan2(p.y - a.y, p.x - a.x), k = a.def?.boss ? 50 : 360; a.kx += Math.cos(q) * k; a.ky += Math.sin(q) * k; } G.sfx('swing', undefined, undefined, 0.6); later(0.34, () => { blast(p.x, p.y, 88, dm * 1.7, { push: 340 }); G.addFx({ sprite: 'fx_2', x: p.x, y: p.y - 6, dur: 0.4, scale: 2.4, grow: 0.8, tint: '#8fdcff' }); G.sfx('boom', undefined, undefined, 1.2); }); }
  if (n === 3) { for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU, x = p.x + Math.cos(an) * 74, y = p.y + Math.sin(an) * 56; later(i * 0.025, () => { G.addFx({ sprite: 'fx_14', x, y: y - 10, dur: 0.36, scale: 0.9, rot: Math.PI / 2, tint: '#fff0c8' }); blast(x, y, 26, dm * 0.9, { push: 0 }); }); } for (const a of near) { hurt(a, dm * 0.8, { from: p }); a.pin = Math.max(a.pin, a.def?.boss ? 0.5 : 2.2); } G.sfx('break'); G.shake(5); }
}

function special(def: WeaponDef, mul: number): void {
  const p = G.player;
  if (G.cds.special > 0) return;
  if (!spend(def.special.cost)) { G.sfx('uiBad'); G.toast('Low energy', 56); return; }
  aimAt(260);
  G.cds.special = def.special.cd * (G.wears('whet') ? 0.75 : 1) * (S.fitted(G.save, 'fd_city') ? 2 / 3 : 1) * (S.ate(G.save, 'dine_skewer') ? 0.8 : 1);
  p.start('special', 0.4);
  const an = faceAng(), dm = def.dmg * mul;
  G.shake(4);
  const spin = (n: number, gap: number, r: number, k: number, each?: (a: Actor) => void) => { for (let i = 0; i < n; i++) later(i * gap, () => { for (const s of [0, Math.PI]) G.swoosh(p, r, Math.PI, def.tint, { ang: an + i * 2.1 + s, dur: 0.3 }); for (const a of foesNear(p.x, p.y, r)) { const q = Math.atan2(a.y - p.y, a.x - p.x); hurt(a, dm * k, { from: p, kx: Math.cos(q) * 200, ky: Math.sin(q) * 200, stagger: 0.4, status: def.status }); each?.(a); } G.sfx('swingHeavy'); G.shake(4); }); };
  switch (def.id) {
    case 'fists': for (let i = 0; i < 9; i++) later(i * 0.06, () => { slash(def, 0.8, i % 2 === 1); if (melee(def, dm * (0.55 + i * 0.05), def.reach + 16, 1.9, { push: 20, stagger: 0.2 })) G.sfx('hit', undefined, undefined, 1 + i * 0.06); }); break;
    case 'yesterday': { const l = blows.filter((b) => G.time - b.t < 5); blows.length = 0; if (!l.length) l.push({ t: 0, x: p.x + p.fx * 40, y: p.y + p.fy * 40, d: dm * 1.2 }); l.forEach((b, i) => { ghost(b.x, b.y, 0.4 + i * 0.13, 40); later(0.4 + i * 0.13, () => { blast(b.x, b.y, 44, b.d * 0.9, { push: 90 }); G.addFx({ sprite: 'fx_13', x: b.x, y: b.y, dur: 0.3, scale: 1, grow: 0.5, ground: true, tint: '#8fc8ff' }); G.sfx('hitHeavy', b.x, b.y, 0.7 + i * 0.04); G.shake(3); }); }); break; }
    case 'unfinished': { const n = folds(); if (n < 4) handOn(def, dm, n); else for (const [i, k] of [2, 1, 3, 0].entries()) later(i * 0.42, () => handOn(def, dm * 0.8, k)); break; }
    case 'argument': for (let i = 0; i < 8; i++) later(i * 0.13, () => { fire(def, dm * (0.7 + i * 0.14), faceAng() + (i % 2 ? 0.07 : -0.07), i % 2 ? { sprite: 8, tint: '#8fd0ff', r: 8 + i } : { r: 7 + i }); p.kx -= p.fx * (10 + i * 8); p.ky -= p.fy * (10 + i * 8); G.sfx('shoot', undefined, undefined, (i % 2 ? 0.75 : 1.15) + i * 0.02); G.shake(1 + i * 0.6); if (i === 7) G.float(p.x, p.y - 52, 'So there', '#ff9a6a'); }); break;
    case 'spear': shoot({ ...muzzle(), ang: an, speed: 620, life: 0.7, dmg: dm * 2.2, team: 'player', sprite: 8, pierce: 99, r: 11, tint: def.tint }); G.sfx('throw'); break;
    case 'rang': for (let i = 0; i < 6; i++) fire(def, dm * 1.1, an + (i / 6) * TAU); G.sfx('throw'); G.sfx('bark'); break;
    case 'scatter': for (let i = 0; i < 26; i++) shoot({ ...muzzle(4), ang: (i / 26) * TAU, speed: 340, life: 0.5, dmg: dm * 1.5, team: 'player', sprite: 14, pierce: 1, tint: def.tint }); G.sfx('boom'); break;
    case 'whip': for (const a of foesNear(p.x, p.y, 170)) { const q = Math.atan2(p.y - a.y, p.x - a.x), k = a.def?.boss ? 60 : 420; a.kx += Math.cos(q) * k; a.ky += Math.sin(q) * k; arc(p.x, p.y - 14, a.x, a.y - 12, '#9ee06a'); hurt(a, dm * 1.3, { from: p }); a.start('stun', a.def?.boss ? 0.3 : 1.4); } G.sfx('swingHeavy'); break;
    case 'katana': {
      const l = foesNear(p.x, p.y, 200).slice(0, 5); G.buffs.dash = 0.12 * Math.max(1, l.length);
      l.forEach((a, i) => later(i * 0.11, () => { if (a.dead) return; const q = G.map.nearestFree(a.x - 18, a.y + 6, 7); G.addFx({ sprite: 'fx_13', x: p.x, y: p.y - 8, dur: 0.3, scale: 0.6, grow: 0.4 }); p.x = q.x; p.y = q.y; p.face(a.x, a.y); G.addFx({ sprite: 'fx_0', x: a.x, y: a.y - 14, dur: 0.2, scale: 1.5, rot: Math.random() * TAU, tint: '#ffd0a0' }); hurt(a, dm * 2, { from: p, stagger: 0.5 }); afflict(a, ['burn', 1], true); G.sfx('swing', undefined, undefined, 1 + i * 0.1); }));
      if (!l.length) { G.buffs.dash = 0.18; dash = { x: p.fx * 560, y: p.fy * 560, hit: new Set(), dmg: dm * 1.6 }; } break;
    }
    case 'bubble': for (let i = 0; i < 16; i++) fire(def, dm * 1.4, (i / 16) * TAU, { life: 0.9 }); blast(p.x, p.y, 90, dm, { push: 320, status: ['chill', 1], force: true }); G.sfx('throw'); break;
    case 'horn': for (let i = 0; i < 3; i++) later(i * 0.28, () => { blast(p.x, p.y, 70 + i * 40, dm * 1.1, { push: 120 }); for (const a of foesNear(p.x, p.y, 70 + i * 40)) a.start('stun', a.def?.boss ? 0.3 : 0.9); G.addFx({ sprite: 'fx_14', x: p.x, y: p.y - 14, dur: 0.4, scale: 1.4 + i * 0.7, grow: 0.8 }); G.sfx('perfect', undefined, undefined, 0.8 + i * 0.15); }); break;
    case 'tesla': foesNear(p.x, p.y, 230).slice(0, 8).forEach((a, i) => later(i * 0.12, () => { if (a.dead) return; for (let k = 0; k < 4; k++) G.addFx({ sprite: 'fx_7', x: a.x + (Math.random() - 0.5) * 8, y: a.y - 14 - k * 32, dur: 0.2, scale: 1, rot: Math.PI / 2 }); hurt(a, dm * 2.2, { from: p, stagger: 0.4 }); afflict(a, ['shock', 1], true); G.sfx('zap', a.x, a.y, 0.8); G.shake(3); })); break;
    case 'scythe': spin(1, 0, 96, 1.7, () => { p.hp = Math.min(p.maxHp, p.hp + Math.round(dm * 0.28)); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 18, dur: 0.4, scale: 0.5 }); }); break;
    case 'parasol': G.buffs.cover = 5; G.sfx('shieldUp'); G.toast('Shots bounce off you for five seconds', 55); break;
    case 'paint': (['fire', 'frost', 'acid'] as const).forEach((k, j) => { for (let i = 0; i < 4; i++) G.zones.push({ x: p.x + p.fx * (34 + (j * 4 + i) * 20) - p.fy * Math.sin((j * 4 + i) * 0.8) * 16, y: p.y + p.fy * (34 + (j * 4 + i) * 20) + p.fx * Math.sin((j * 4 + i) * 0.8) * 16, r: 26, life: 5, max: 5, kind: k, team: 'player', dmg: dm * 0.55, tick: j * 0.1 }); }); G.sfx('acid'); break;
    case 'xbow': for (let i = 0; i < 11; i++) later(i * 0.05, () => { fire(def, dm * 0.7, faceAng() + (Math.random() - 0.5) * 0.3); G.sfx('shoot', undefined, undefined, 0.9 + i * 0.03); }); break;
    case 'honey': for (let i = 0; i < 7; i++) later(i * 0.12, () => { const a = Math.random() * TAU, r = Math.random() * 90, x = p.x + p.fx * 100 + Math.cos(a) * r, y = p.y + p.fy * 100 + Math.sin(a) * r; blast(x, y, 50, dm * 0.8, { status: ['chill', 1], force: true, push: 0 }); G.addFx({ sprite: 'fx_2', x, y: y - 8, dur: 0.35, scale: 1.2, grow: 0.3, tint: '#ffcf4a' }); G.sfx('boom', x, y, 1.3); }); break;
    case 'mooring': spin(3, 0.24, 104, 0.95); break;
    case 'wrench': for (let i = -3; i <= 3; i++) shoot({ ...muzzle(), ang: an + i * 0.16, speed: 330, life: 0.5, dmg: dm * 0.75, team: 'player', sprite: 14, tint: '#e8e8e8', pierce: 1 }); G.sfx('shoot'); break;
    case 'nailer': shoot({ ...muzzle(), ang: an, speed: 520, life: 0.8, dmg: dm * 3, team: 'player', sprite: 14, pierce: 0, root: true, r: 10, tint: def.tint }); G.sfx('rail'); break;
    case 'baton': {
      let from: { x: number; y: number } = p; const done = new Set<Actor>();
      for (let i = 0; i < 5; i++) {
        const n = foesNear(from.x, from.y, i ? 120 : 170).filter((a) => !done.has(a)).sort((a, b) => dist(a.x, a.y, from.x, from.y) - dist(b.x, b.y, from.x, from.y))[0];
        if (!n) break;
        done.add(n); arc(from.x, from.y - 16, n.x, n.y - 14, '#9feaff');
        hurt(n, dm * (1.7 - i * 0.18), { from: p }); afflict(n, ['shock', 1], true); from = n;
      }
      G.sfx('zap'); break;
    }
    case 'saw': blast(p.x, p.y, 96, dm * 1.5, { status: ['chill', 1], force: true, push: 60 }); G.addFx({ sprite: 'fx_4', x: p.x, y: p.y - 10, dur: 0.5, scale: 2.4, grow: 0.6 }); for (const a of foesNear(p.x, p.y, 96)) a.start('stun', a.def?.boss ? 0.5 : 1.8); G.sfx('freeze'); break;
    case 'ember': for (let i = 0; i < 6; i++) G.zones.push({ x: p.x + p.fx * (36 + i * 24), y: p.y + p.fy * (36 + i * 24), r: 22, life: 5 - i * 0.1, max: 5, kind: 'fire', team: 'player', dmg: dm * 1.3, tick: 0 }); G.sfx('burn'); break;
    case 'hammer': { const x = p.x + p.fx * 50, y = p.y + p.fy * 50; for (const a of foesNear(x, y, 150)) { const q = Math.atan2(y - a.y, x - a.x), k = a.def?.boss ? 40 : 330; a.kx += Math.cos(q) * k; a.ky += Math.sin(q) * k; } G.addFx({ sprite: 'fx_6', x, y, dur: 0.45, scale: 2.4, grow: -0.7 }); later(0.36, () => { blast(x, y, 74, dm * 2.4, { push: 60 }); G.addFx({ sprite: 'fx_3', x, y, dur: 0.4, scale: 1.6, grow: 0.6 }); G.sfx('boom'); G.shake(9); }); break; }
    case 'acid': for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, r = Math.random() * 74; G.zones.push({ x: p.x + p.fx * 90 + Math.cos(a) * r, y: p.y + p.fy * 90 + Math.sin(a) * r, r: 28, life: 5, max: 5, kind: 'acid', team: 'player', dmg: dm * 0.7, tick: 0 }); } G.sfx('acid'); break;
    case 'blade': G.buffs.dash = 0.22; dash = { x: p.fx * 620, y: p.fy * 620, hit: new Set(), dmg: dm * 1.9 }; G.sfx('dodge'); G.sfx('swing'); break;
    case 'rail': for (const a of G.hostiles()) { const t = (a.x - p.x) * p.fx + (a.y - p.y) * p.fy, o = Math.abs((a.x - p.x) * p.fy - (a.y - p.y) * p.fx); if (t > 0 && t < 460 && o < 16 + a.r) hurt(a, dm * 2.8, { from: p, kx: p.fx * 180, ky: p.fy * 180, stagger: 0.6 }); } beam(p.x + p.fx * 20, p.y - 14, an, 460, '#fff2a8'); G.sfx('rail'); G.shake(9); break;
    case 'disc': for (let i = 0; i < 3; i++) shoot({ x: p.x, y: p.y, ang: 0, speed: 0, life: 6, dmg: dm * 0.9, team: 'player', sprite: 3, pierce: 9999, orbit: (i / 3) * TAU, r: 12, tint: def.tint }); G.sfx('throw'); break;
    case 'hive': for (let i = 0; i < 8; i++) fire(def, dm, an + (i - 3.5) * 0.4); G.sfx('throw'); break;
    case 'cleaver': for (let i = -2; i <= 2; i++) shoot({ ...muzzle(), ang: an + i * 0.13, speed: 300, life: 1, dmg: dm * 0.95, team: 'player', sprite: 0, pierce: 99, r: 16, status: ['hush', 0.8], tint: '#ffffff' }); G.sfx('quiet'); G.sfx('swingHeavy'); break;
  }
}
let dash: { x: number; y: number; hit: Set<number>; dmg: number } | null = null;
const timers: { t: number; f: () => void; by?: Actor }[] = [];
export function later(t: number, f: () => void): void { timers.push({ t, f, by: doer.a }); }
export const clearTimers = () => { timers.length = 0; };
export function arc(x0: number, y0: number, x1: number, y1: number, color: string): void {
  const n = Math.ceil(dist(x0, y0, x1, y1) / 7);
  for (let i = 0; i <= n; i++) G.addFx({ x: x0 + ((x1 - x0) * i) / n + (Math.random() - 0.5) * 9, y: y0 + ((y1 - y0) * i) / n + (Math.random() - 0.5) * 9, dur: 0.16 + Math.random() * 0.1, size: 3, color });
}
export function beam(x: number, y: number, an: number, len: number, color: string): void { for (let i = 0; i < len; i += 5) G.addFx({ x: x + Math.cos(an) * i, y: y + Math.sin(an) * i, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, dur: 0.2 + Math.random() * 0.2, size: 5, color }); }

/** The relight story decides whether an anchor may be planted here. */
export const plantHook = { f: (): boolean => { G.toast('Use this outdoors, in a town that’s gone silent', 122); return false; } };
// ---- items ----------------------------------------------------------------------
export function useItem(id: string): boolean {
  const s = G.save, p = G.player;
  if (S.count(s, id) < 1) return false;
  const heal = (n: number) => { if (G.wears('gill')) n = Math.round(n * 1.33); p.hp = Math.min(p.maxHp, p.hp + n); G.float(p.x, p.y - 46, '+' + n, '#8df59a'); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 16, dur: 0.5, scale: 0.8, grow: 0.3 }); G.sfx('heal'); };
  switch (id) {
    case 'medgel': if (p.hp >= p.maxHp) { G.toast('Already at full health', 44); return false; } heal(45); break;
    case 'stew': G.buffs.stew = 10; heal(25); break;
    case 'stim': s.energy = S.maxEnergy(s); G.buffs.stim = 8; G.sfx('heal'); G.float(p.x, p.y - 46, 'Faster!', '#ffd75e'); break;
    case 'cell': G.buffs.cell = 8; s.energy = Math.min(S.maxEnergy(s), s.energy + 30); G.sfx('shieldUp'); break;
    case 'smoke': for (const a of G.hostiles()) { if (a.def?.boss) a.cd = 2; else { a.aggro = false; a.lostT = 6; a.act = 'idle'; } } for (let i = 0; i < 9; i++) G.addFx({ sprite: 'fx_13', x: p.x + (Math.random() - 0.5) * 80, y: p.y - 10 + (Math.random() - 0.5) * 50, dur: 1.2 + Math.random(), scale: 1, grow: 0.8 }); G.combatT = 0; G.sfx('acid'); break;
    case 'bang': shoot({ ...muzzle(), ang: faceAng(), speed: 230, life: 0.55, dmg: 46 + S.renown(s) * 7, team: 'player', sprite: -24, boom: 72, r: 8, by: 'heat' }); G.sfx('throw'); break;
    case 'lure': { const x = p.x + p.fx * 80, y = p.y + p.fy * 80; for (const a of G.hostiles()) if (!a.human && !a.def?.boss && dist(a.x, a.y, p.x, p.y) < 320) { a.guardX = x; a.guardY = y; a.lostT = 7; a.aggro = false; } G.addFx({ sprite: 'icons_25', x, y, dur: 7, scale: 0.8 }); G.sfx('throw'); break; }
    case 'fish': if (p.hp >= p.maxHp) { G.toast('Already at full health', 44); return false; } heal(20); break;
    case 'eel': s.energy = S.maxEnergy(s); G.sfx('zap'); G.float(p.x, p.y - 46, 'Charged!', '#9fd8ff'); break;
    case 'anchor': { const r = plantHook.f(); if (!r) return false; break; }
    case 'antitoxin': p.st = {}; heal(8); break;
    default: if (!DISH[id]) return false; S.eat(s, id as Meal); if (p.hp < p.maxHp) heal(20); else G.sfx('heal'); S.take(s, id, 1); G.toast(DISH[id]!.does, DISH[id]!.icon); return true;
  }
  // The Cork saves medicine. A kit is planted, and is given back only if the light goes out.
  if (id === 'anchor' || !(G.wears('cork') && Math.random() < 0.28)) S.take(s, id, 1); else G.float(p.x, p.y - 58, 'Saved one!', '#ffd75e');
  G.toast(`Used ${ITEMS[id]!.name}`, ITEMS[id]!.icon);
  return true;
}

/** In a fight, one thing at a time, whether it comes from the quick slot or out of the bag. */
export const itemReady = (): boolean => G.cds.item <= 0 || !G.inCombat();
export function tryUse(id: string): boolean { if (!itemReady() || !useItem(id)) return false; G.cds.item = 0.6; return true; }

// ---- the player, every frame -------------------------------------------------------
/** A press that comes a moment too soon, in the middle of a swing or a stagger, is kept until there is a hand free for it. */
type Early = 'light' | 'heavy' | 'special' | 'dodge' | 'item';
const EARLY: Early[] = ['light', 'heavy', 'special', 'dodge', 'item'], KEEP = 240, soon: { b: Early | ''; at: number } = { b: '', at: 0 };
const asked = (b: Early): boolean => { const was = soon.b === b && performance.now() - soon.at < KEEP; if (was || input.pressed(b)) { soon.b = ''; return true; } return false; };
const keepPress = (): void => { for (const b of EARLY) if (input.pressed(b)) { soon.b = b; soon.at = performance.now(); } };
/** Always the way the stick is pushed, and never into whoever you had just been hitting. */
function roll(mx: number, my: number): void {
  const p = G.player, m = Math.hypot(mx, my); if (m > 0.2) { p.fx = mx / m; p.fy = my / m; }
  P.shield = false; P.charge = 0; p.start('dodge', holds('lowgrav', p) ? 0.42 : 0.3); G.sfx('dodge');
  if (G.wears('static')) for (const a of foesNear(p.x, p.y, 74)) { arc(p.x, p.y - 14, a.x, a.y - 14, '#9feaff'); hurt(a, 6 + S.renown(G.save) * 2, { from: p }); afflict(a, ['shock', 1], true); }
  G.addFx({ sprite: 'fx_13', x: p.x, y: p.y, dur: 0.3, scale: 0.4, grow: 0.4, ground: true });
}
const rollCost = () => (G.wears('feather') ? 8 : 16) * (S.ate(G.save, 'dine_jelly') ? 0.5 : 1);
/** How long you walk before you’re running. Long enough to cross a room, or go up to somebody. */
export const STROLL = 0.9;
export function updatePlayer(dt: number, interact: () => boolean): void {
  const p = G.player, s = G.save, I = input, w = weapon(), live = dt * breath();
  for (const k of ['stim', 'cell', 'dash', 'cover', 'phase'] as const) G.buffs[k] = Math.max(0, G.buffs[k] - dt);
  if (G.buffs.stew > 0) { G.buffs.stew -= live; p.hp = Math.min(p.maxHp, p.hp + 3.5 * live); }
  G.cds.special = Math.max(0, G.cds.special - live * (s.up.cap2 ? 1.2 : 1));
  G.cds.item = Math.max(0, G.cds.item - dt); G.cds.tool = Math.max(0, G.cds.tool - dt);
  p.alpha = G.buffs.phase > 0 ? 0.45 + Math.sin(G.time * 14) * 0.12 : 1;
  if (S.ate(s, 'dine_soup') && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1.1 * live);
  if (G.wears('stone') && !G.inCombat() && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1.5 * live);
  tickMinute(dt); if (G.dead) return;
  P.comboT -= dt; P.fireT -= dt; P.stun -= dt;
  p.hurtT = Math.max(0, p.hurtT - dt);
  P.regenWait -= dt;
  if (P.regenWait <= 0 && !P.shield) s.energy = Math.min(S.maxEnergy(s), s.energy + (s.up.cap2 ? 30 : 21) * live * (S.ate(s, 'dine_fizz') ? 1.5 : 1) * (p.st.hush ? 0.4 : 1) * (G.inCombat() ? 1 : 1.6) * (pushed('noon', p) ? 1.7 : 1));
  for (let i = timers.length - 1; i >= 0; i--) { const q = timers[i]; if (!q) continue; q.t -= dt * (q.by ? pace(q.by) : world()); if (q.t <= 0) { timers.splice(i, 1); doer.a = q.by; q.f(); doer.a = undefined; } }

  let mx = I.move.x, my = I.move.y;
  const busy = p.act !== 'idle' && p.act !== 'shoot' && p.act !== 'charge';
  if (P.stun > 0 || p.st.shock) { mx = my = 0; P.shield = false; keepPress(); }
  else {
    // Held down, the same button puts the thing away altogether.
    if (P.swapT > 0) { if (!I.held('swap')) P.swapT = 0; else if ((P.swapT += dt) > 0.55) { P.swapT = 0; if (!P.stow) s.hand = P.from; stow(!P.stow); } }
    rift.f(dt, mx, my, !busy || p.act === 'light');
    if (!I.held('shield')) P.stale = false;
    if (!busy) {
      const wantShield = I.held('shield') && s.energy > 1 && !G.atPeace;
      if (wantShield && !P.shield) { P.shield = true; P.shieldT = P.stale ? 1 : 0; G.sfx('shieldUp'); }
      if (!wantShield) P.shield = false;
      if (P.shield) { P.shieldT += dt; if (G.buffs.cell <= 0) s.energy -= (s.up.field1 ? 5.5 : 8.5) * (G.wears('halo') ? 0.67 : 1) * nerve() * dt; P.regenWait = 0.4; }
      if (I.pressed('interact') && interact()) { /* handled */ }
      else if (I.pressed('swap')) { P.swapT = 0.001; P.from = s.hand; if (!P.stow) cycle(1); }
      else if (isTool(s.quick) && asked('item')) useTool(s.quick);
      else if (G.cds.item <= 0 && asked('item')) { if (s.quick) tryUse(s.quick); else G.toast('Choose a quick item in your bag first', 48); }
      else if (asked('dodge') && spend(rollCost())) roll(mx, my);
      else if (!P.shield && w && !G.atPeace) {
        if (w.def.kind === 'ranged' ? I.held('light') : asked('light') || (I.held('light') && P.comboT < 0.3)) light(w.def, w.mul);
        else if (I.held('heavy') || P.charge === 0 && asked('heavy')) { if (P.charge === 0) P.charge = 0.001; P.charge = Math.min(1, P.charge + dt / 0.75); p.act = 'charge'; if (P.charge >= 1 && Math.random() < 0.3) G.sparks(p.x, p.y - 20, 1, w.def.tint, 40, -20); }
        else if (P.charge > 0) { const c = P.charge; P.charge = 0; p.act = 'idle'; heavy(w.def, w.mul, c); }
        else if (asked('special')) special(w.def, w.mul);
      } else if (P.stow && ['light', 'heavy', 'special'].some((k) => I.pressed(k as 'light')) && !G.atPeace) stow(false);
      else if (!w && (I.pressed('light') || I.pressed('heavy')) && !G.atPeace) G.toast('Equip a weapon', 47);
    }
    // You can roll out of anything whose work is done. Not out of the middle of a big one.
    else if ((p.act === 'light' || p.act === 'heavy' && p.hitDone || p.act === 'special' && p.actT > 0.18) && I.pressed('dodge') && spend(rollCost())) roll(mx, my);
    else keepPress();
  }
  if (p.act === 'charge' && !I.held('heavy') && P.charge === 0) p.act = 'idle';
  // On a long walk with nothing about, there’s no need to hold anything down. Somebody asleep, or a dark stair, is another matter.
  P.going = G.set.run && (G.kind === 'world' && !G.prof?.rare || G.kind === 'citadel') && G.recallT < 0 && !G.inCombat() && p.act === 'idle' && !P.shield && Math.hypot(mx, my) > 0.85 ? P.going + dt : 0;
  P.sprint = (I.held('dodge') || P.going > STROLL) && p.act === 'idle' && Math.hypot(mx, my) > 0.5 && !P.shield && s.energy > 2 && !pushed('roots', p);
  if (P.sprint && G.inCombat()) { s.energy -= 9 * dt; P.regenWait = 0.3; }

  // Act timeline.
  if (p.act !== 'idle' && p.act !== 'charge') {
    p.actT += dt;
    if (p.act === 'light' && !p.hitDone && p.actT > 0.07 && w) { p.hitDone = true; melee(w.def, w.def.dmg * w.mul * (P.combo === 2 ? 1.5 : 1), w.def.reach + (P.combo === 2 ? 8 : 0), w.def.arc, { push: P.combo === 2 ? 240 : 110, stagger: P.combo === 2 ? 0.45 : 0 }); }
    if (p.act === 'heavy' && !p.hitDone && p.actT > 0.2) { p.hitDone = true; landHeavy(); }
    if (p.actT >= p.actDur) { p.act = 'idle'; p.actT = 0; }
  }
  if (P.burst > 0 && w?.def.kind !== 'ranged') P.burst = 0;               // swapped away in the middle of it
  if (P.burst > 0) { P.burstT -= dt; if (P.burstT <= 0 && w) { P.burst--; P.burstT = 0.07; fire(w.def, w.def.dmg * w.mul * 1.15, faceAng() + (P.burst - 1) * 0.05, { heavy: true }); G.sfx('shoot'); } }

  // Movement.
  let sp = 108 * (G.wears('boots') ? 1.12 : 1) * fleet(p) * (G.buffs.stim > 0 ? 1.2 : 1) * (S.ate(s, 'dine_tea') ? 1.1 : 1) * (p.st.chill ? 0.62 : 1) * (p.st.hush ? 0.85 : 1);
  if (P.sprint) sp *= 1.55;
  if (P.shield) sp *= G.wears('coward') && p.hp < p.maxHp * 0.5 ? 1.05 : 0.5;
  if (p.act === 'charge') sp *= 0.55;
  if (p.act === 'light' || p.act === 'heavy' || p.act === 'special') sp *= 0.25;
  if (p.act === 'shoot') sp *= 0.72;
  if (G.recallT >= 0) sp *= 0.7;                                          // you are holding it open
  let vx = mx * sp, vy = my * sp;
  if (p.act === 'dodge') { const k = 300 * (G.wears('feather') ? 1.25 : 1) * (pushed('roots', p) ? 0.62 : 1) * (1 - (p.actT / p.actDur) * 0.6); vx = p.fx * k; vy = p.fy * k; }
  const hold = grip(p); p.vx = damp(p.vx, vx, Math.min(16, hold), dt);
  p.vy = damp(p.vy, vy, Math.min(16, hold), dt);
  if (dash && G.buffs.dash > 0) {
    move(G.map, p, dash.x * dt, dash.y * dt);
    G.addFx({ sprite: 'fx_0', x: p.x, y: p.y - 14, dur: 0.2, scale: 0.8, rot: faceAng(), tint: '#66ffe3' });
    for (const a of foesNear(p.x, p.y, 26)) if (!dash.hit.has(a.id)) { dash.hit.add(a.id); hurt(a, dash.dmg, { from: p, stagger: 0.5 }); }
  } else { dash = null; const d = drift(p); move(G.map, p, (p.vx + p.kx + (d ? d.x : 0)) * dt, (p.vy + p.ky + (d ? d.y : 0)) * dt); }
  p.kx = damp(p.kx, 0, Math.min(9, hold * 1.2), dt); p.ky = damp(p.ky, 0, Math.min(9, hold * 1.2), dt);
  const m = Math.hypot(mx, my);
  p.moving = m > 0.12 && p.act !== 'dodge';
  if (p.moving) {
    p.moveT += dt * (sp * m) / 108;
    if (p.act === 'idle' && !P.shield) { p.fx = mx / m; p.fy = my / m; }
    P.step -= dt * (sp * m) / 108;
    if (P.step <= 0) { P.step = 0.29; G.sfx('step'); if (P.sprint) G.addFx({ sprite: 'fx_13', x: p.x, y: p.y + 1, dur: 0.3, scale: 0.25, grow: 0.3, ground: true }); }
  }
  statuses(p, live);
}
export function stow(on: boolean): void { P.stow = on; P.charge = 0; G.sfx('ui', undefined, undefined, on ? 0.7 : 1.1); G.float(G.player.x, G.player.y - 50, on ? 'Put away' : 'Ready', '#ffe9b8'); }
export function cycle(d: number): void {
  const s = G.save;
  for (let i = 1; i <= 3; i++) { const k = (s.hand + d * i + 3) % 3; if (s.hands[k]) { if (k !== s.hand) { s.hand = k; P.charge = 0; G.sfx('ui'); G.float(G.player.x, G.player.y - 50, WEAPONS[s.hands[k]!]!.name, '#ffe9b8'); } return; } }
}

export function statuses(a: Actor, dt: number): void {
  if (a.soak || a.jolt || a.steam || a.shoved) fade(a, dt);
  let dot = 0;
  for (const k of Object.keys(a.st) as Status[]) { a.st[k]! -= dt; if (a.st[k]! <= 0) delete a.st[k]; else if (k === 'burn') dot += 5; else if (k === 'poison') dot += 3.2; else if (k === 'hush' && a === G.player) dot += 1.2; }
  if (dot) {
    a.tick += dt;
    if (a.tick > 0.6) {
      a.tick = 0;
      const n = Math.max(1, Math.round(dot * 0.6 * (a === G.player ? S.dmgSelf(G.danger) : 1 + S.renown(G.save) * 0.12)));
      if (a === G.player) { a.hp = Math.max(1, a.hp - n); G.float(a.x, a.y - 44, String(n), '#d7a5ff'); a.flash = 0.06; } else hurt(a, n, {});
      G.sparks(a.x, a.y - 16, 3, a.st.burn ? '#ff9a4a' : a.st.poison ? '#a5e65a' : '#8a8aa8', 30, -40);
    }
  }
}

// ---- shots, zones, waves ---------------------------------------------------------------
export function updateShots(real: number): void {
  const p = G.player;
  for (const s of G.shots) {
    const dt = (G.ajar.length ? real * leak.shot(s, real) : real) * paceShot(s);
    s.t += dt; s.life -= dt;
    if (s.orbit !== undefined) { const a = s.orbit + s.t * 5; s.x = p.x + Math.cos(a) * 46; s.y = p.y + Math.sin(a) * 38; if (Math.floor(s.t * 2.5) !== Math.floor((s.t - dt) * 2.5)) s.hit.clear(); }
    else {
      if (s.home) { const t = foesNear(s.x, s.y, 210).sort((a, b) => dist(a.x, a.y, s.x, s.y) - dist(b.x, b.y, s.x, s.y))[0]; if (t) { const a = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy), n = a + clamp(angDiff(a, Math.atan2(t.y - s.y, t.x - s.x)), -6 * dt, 6 * dt); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; } }
      if (s.back && s.t > 0.42) { const a = Math.atan2(s.back.y - s.y, s.back.x - s.x); if (s.t - dt <= 0.42) s.hit.clear(); s.vx = Math.cos(a) * 380; s.vy = Math.sin(a) * 380; if (dist(s.x, s.y, s.back.x, s.back.y) < 16) s.life = 0; }
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    if (s.orbit === undefined && G.map.solidAt(s.x, s.y) === 1) { if (s.back) s.t = Math.max(s.t, 0.42); else { s.life = 0; G.sparks(s.x, s.y - s.z, 4, s.tint ?? '#ffd9a0', 60); } }
    if (s.team === 'player') {
      for (const a of G.actors) {
        if (a.dead || a.gone || a.team !== 'foe' || a.away > 0 || s.hit.has(a.id) || dist(a.x, a.y - 6, s.x, s.y) > a.r + s.r + 2) continue;
        s.hit.add(a.id);
        if (s.on) { s.life = 0; s.on(a); break; }
        if (s.boom) { s.life = 0; break; }
        const v = Math.hypot(s.vx, s.vy) || 1;
        hurt(a, s.dmg * (G.wears('spyglass') ? 1 + Math.min(0.25, s.t * 0.3) : 1), { from: s.from ?? p, kx: (s.vx / v) * 70, ky: (s.vy / v) * 70, status: s.status, by: s.by, heavy: s.heavy });
        if (s.root) a.start('stun', a.def?.boss ? 0.8 : 2.4);
        if (s.pierce-- <= 0) { s.life = 0; break; }
      }
    } else {
      const by = s.own && s.own.wild > 0 ? s.own : undefined;
      for (const a of marks(by)) {
        if (s.hit.has(a.id) || dist(a.x, a.y - 6, s.x, s.y) > a.r + s.r) continue;
        if (a === p && (p.act === 'dodge' && p.actT < 0.24 || G.buffs.dash > 0)) continue;
        s.hit.add(a.id);
        if (a === p && G.buffs.cover > 0) { s.team = 'player'; s.vx *= -1.2; s.vy *= -1.2; s.life = 1; s.hit.clear(); G.sfx('block'); break; }
        if (a === p && P.shield && !s.proof && P.shieldT < (G.save.up.field1 ? 0.26 : 0.18)) { s.team = 'player'; s.vx *= -1.4; s.vy *= -1.4; s.dmg *= 2.2; s.life = 1; s.hit.clear(); G.sfx('perfect'); G.save.energy = Math.min(S.maxEnergy(G.save), G.save.energy + 10); G.addFx({ sprite: 'fx_3', x: p.x, y: p.y - 18, dur: 0.25, scale: 0.6, grow: 1 }); break; }
        const v = Math.hypot(s.vx, s.vy) || 1;
        hurt(a, s.dmg, { kx: (s.vx / v) * 90, ky: (s.vy / v) * 90, status: s.status, from: a === p ? undefined : by, proof: s.proof });
        s.life = 0;
        break;
      }
    }
    if (s.life <= 0 && s.boom) {
      G.addFx({ sprite: s.sprite === 10 ? 'fx_5' : 'fx_2', x: s.x, y: s.y - 8, dur: 0.38, scale: s.boom / 34, grow: 0.35 });
      blast(s.x, s.y, s.boom, s.dmg, { status: s.status, team: s.team, from: s.team === 'player' ? p : undefined, by: s.by, heavy: s.heavy });
      if (s.sprite === 10) G.zones.push({ x: s.x, y: s.y, r: s.boom * 0.8, life: 4, max: 4, kind: 'acid', team: s.team, dmg: s.dmg * 0.3, tick: 0 });
      else hitProps(s.x, s.y, s.boom);
      G.sfx('boom', s.x, s.y); G.shake(5);
    }
  }
  G.shots = G.shots.filter((s) => s.life > 0);
  for (const z of G.zones) {
    const dt = real * paceAt(z); z.life -= dt; z.tick -= dt; if (!dt) continue;
    if (z.tick > 0) continue;
    z.tick = 0.5; if (z.on) { z.on(z); continue; }
    const st: [Status, number] = z.kind === 'fire' ? ['burn', 0.6] : z.kind === 'acid' ? ['poison', 0.6] : z.kind === 'frost' ? ['chill', 1] : ['hush', 0.8];
    if (z.team === 'player') blast(z.x, z.y, z.r, z.dmg, { status: st, push: 0, by: z.kind === 'fire' ? 'heat' : z.kind === 'acid' ? 'acid' : z.kind === 'frost' ? 'cold' : 'null' });
    else if (dist(p.x, p.y, z.x, z.y) < z.r + 2) hurtPlayer(z.dmg, { status: st });
  }
  G.zones = G.zones.filter((z) => z.life > 0);
  for (const w of G.waves) {
    const r0 = w.r;
    w.r += w.speed * real * paceAt(w);
    const d = dist(p.x, p.y, w.x, w.y);
    if (!w.hit && d >= r0 - 8 && d <= w.r + 8) { if (p.act === 'dodge' || G.buffs.dash > 0) w.hit = true; else { w.hit = true; const a = Math.atan2(p.y - w.y, p.x - w.x); hurtPlayer(w.dmg, { kx: Math.cos(a) * 160, ky: Math.sin(a) * 160, status: w.status }); } }
  }
  G.waves = G.waves.filter((w) => w.r < w.max);
  for (const t of G.teles) t.t += real * paceMark(t);
  G.teles = G.teles.filter((t) => t.t < t.dur);
}
