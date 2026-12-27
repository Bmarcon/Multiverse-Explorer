// What you bring to a fight, and what two things do to each other. Which blow suits which creature, what combines with what, what is bolted to your weapon, and the five tools.
import { dist, TAU } from '../engine/math.ts';
import { material, type Material } from '../content/enemies.ts';
import { COMBOS, MATCH, forceOf, match, type Combo, type Force } from '../content/forces.ts';
import { TOOLS, isTool, type Tool } from '../content/tools.ts';
import type { Status } from '../content/weapons.ts';
import type { Actor } from './actor.ts';
import { afflict, arc, assist, blast, foesNear, hurt, later, shoot, spend, type Hit } from './combat.ts';
import { G } from './game.ts';
import { pushed, rained } from './ground.ts';
import { nap, rule } from './rare/rules.ts';
import * as S from './state.ts';

export const madeFrom = (a: Actor): Material => (a.def ? material(a.def) : 'flesh');
const fit = (id: string): boolean => S.fitted(G.save, id);
const armed = (): Force => { const w = S.weaponOf(G.save); return w ? forceOf(w.id) : 'blunt'; };

/** Rain does it, and so does standing in something, and so does a bubble. */
export function wet(a: Actor): boolean {
  if (a.soak > 0) return true;
  if (G.kind === 'world') { if (rained(a)) return true; if (G.map.slick || G.map.slick2) return false; return [[0, 0], [22, 0], [-22, 0], [0, 18], [0, -18]].some(([x, y]) => G.map.wet(a.x + x!, a.y + y!) && !G.map.icedAt(a.x + x!, a.y + y!)); }
  return G.kind === 'under' && rule.tide > 0.5;
}
/** The first time two things do something together it goes in the notebook. After that it only says so. */
export function combo(id: Combo, x: number, y: number): void {
  const k = 'cb_' + id, c = COMBOS[id];
  if (!G.save.story[k]) { G.save.story[k] = 1; G.toast(`${c.name} · it’s in the notebook`, c.icon); G.fame(2); }
  G.float(x, y - 52, c.name, { shatter: '#a7e8ff', arc: '#fff08a', flare: '#ffb45e', steam: '#e8f4ff', crack: '#ffd9a0' }[id], true);
}
export const knownCombo = (id: Combo): boolean => !!G.save.story['cb_' + id];
const might = (): number => 1 + S.renown(G.save) * 0.12;

let nth = 0;
/** Everything that decides how hard one of your blows lands, before it does. */
export function weigh(a: Actor, dmg: number, h: Hit): number {
  const f = h.by ?? armed(), m = madeFrom(a), boss = !!a.def?.boss, k = match(f, m, boss), mine = !h.by;
  h.by = f; h.worth = MATCH[f][m]; h.own = mine;
  let d = dmg * k;
  if (mine) {
    if (fit('fd_glass') && ++nth % 5 === 0) { d *= 2; G.addFx({ sprite: 'fx_3', x: a.x, y: a.y - 16, dur: 0.22, scale: 0.6, grow: 0.8 }); }
    if (fit('fd_bone') && a.hp < a.maxHp * 0.35) d *= boss ? 1.18 : 1.4;
    if (fit('fd_verdant') && h.heavy && m === 'armour') d *= 4 / 3;
    if (fit('fd_reef') && h.heavy && !boss) { h.kx = (h.kx ?? 0) * 2; h.ky = (h.ky ?? 0) * 2; a.shoved = 0.4; }
  }
  if (h.from === G.player && nap.f(a)) { d *= 2; G.float(a.x, a.y - 56, 'Caught napping', '#c8ffb0'); }
  // Said once for each of them, so that you learn it and are then left alone.
  if (!a.told && a.def && (h.worth >= 1.2 || h.worth <= 0.85)) { a.told = true; G.float(a.x, a.y - 50 * a.scale - a.hover, h.worth > 1 ? 'Strong' : 'Glances off', h.worth > 1 ? '#b6ff9a' : '#a8a8bc'); }
  if (h.heavy && a.st.chill) {
    d *= boss ? 1.3 : 1.6; delete a.st.chill; a.shattered = true; later(0.05, () => { a.shattered = a.dead; }); combo('shatter', a.x, a.y);
    const r = mine && fit('fd_crystal') ? 116 : 66, x = a.x, y = a.y, n = d * 0.45;
    for (let i = 0; i < 14; i++) { const an = (i / 14) * TAU, v = r * 2.4; G.addFx({ x, y: y - 12, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.8, g: 90, dur: 0.32, size: 3, color: i % 2 ? '#dff6ff' : '#8fd8ff' }); }
    G.sfx('break', x, y, 1.3); later(0, () => { for (const q of foesNear(x, y, r)) if (q !== a) hurt(q, n, { from: G.player, by: 'cold', status: ['chill', 0.5] }); });
  }
  if (h.heavy && (a.st.shock || a.jolt > 0) && m === 'armour') { a.jolt = 0; a.expose = Math.max(a.expose, boss ? 2.2 : 4.5); combo('crack', a.x, a.y); G.sfx('break', a.x, a.y, 0.8); }
  return d;
}
/** What comes of it once it has landed. */
export function landed(a: Actor, h: Hit, n: number, crit: boolean): void {
  if (a.dead) return; const w = S.weaponOf(G.save), mine = !!h.own;
  if (S.ate(G.save, 'dine_stew') && Math.random() < 0.15) afflict(a, ['burn', 1], true);
  if (!w || !mine) return;
  if (w.id === 'bubble') a.soak = 6;
  if (!w.mods) return;
  for (const [id, st] of [['fd_frost', 'chill'], ['fd_ash', 'burn'], ['fd_drowned', 'shock']] as [string, Status][]) if (fit(id) && Math.random() < 0.25) afflict(a, [st, 1], true);
  if (fit('fd_bloom')) G.save.energy = Math.min(S.maxEnergy(G.save), G.save.energy + 1.6);
  if (crit && fit('fd_neon')) { const q = foesNear(a.x, a.y, 130).filter((b) => b !== a).sort((b, c) => dist(b.x, b.y, a.x, a.y) - dist(c.x, c.y, a.x, a.y))[0]; if (q) { arc(a.x, a.y - 14, q.x, q.y - 14, '#ff8ae0'); later(0, () => hurt(q, n * 0.6, { from: G.player, by: 'spark' })); } }
}
/** Something of theirs has just taken hold. See what was there already. */
let carrying = false;
export function mixed(a: Actor, st: Status): void {
  if (a.team !== 'foe' || !a.def) return; const boss = !!a.def.boss;
  if (st === 'shock') {
    a.jolt = 3;
    if (!carrying && wet(a)) {
      const pool = pushed('wet', a), l = foesNear(a.x, a.y, pool ? 150 : 120).filter((q) => q !== a && !q.st.shock).sort((b, c) => dist(b.x, b.y, a.x, a.y) - dist(c.x, c.y, a.x, a.y)).slice(0, pool ? 3 + Math.round(pool * 2) : 2); if (!l.length) return;
      combo('arc', a.x, a.y); carrying = true;
      try { for (const q of l) { arc(a.x, a.y - 12, q.x, q.y - 12, '#9feaff'); hurt(q, 9 * might(), { from: G.player, by: 'spark' }); afflict(q, ['shock', 1], true); } } finally { carrying = false; } G.sfx('zap', a.x, a.y);
    }
  }
  if (a.st.burn && a.st.poison && (st === 'burn' || st === 'poison')) {
    delete a.st.burn; delete a.st.poison; const x = a.x, y = a.y, n = 20 * might(); combo('flare', x, y);
    later(0.05, () => { blast(x, y, 62, n, { push: 170, by: 'heat' }); G.addFx({ sprite: 'fx_2', x, y: y - 10, dur: 0.4, scale: 1.7, grow: 0.5, tint: '#c8ff7a' }); G.sfx('boom', x, y, 1.2); G.shake(3); });
  } else if (a.st.burn && a.st.chill && (st === 'burn' || st === 'chill') && a.steam <= 0) {
    delete a.st.burn; delete a.st.chill; a.steam = boss ? 7 : 4; combo('steam', a.x, a.y);
    for (const q of foesNear(a.x, a.y, 70)) q.start('stun', q.def?.boss ? 0.5 : 1.3);
    for (let i = 0; i < 6; i++) G.addFx({ sprite: 'fx_13', x: a.x + (Math.random() - 0.5) * 60, y: a.y - 12 + (Math.random() - 0.5) * 34, vy: -16, dur: 0.8 + Math.random() * 0.6, scale: 0.8, grow: 0.7, tint: '#f0f8ff' }); G.sfx('acid', a.x, a.y, 1.5);
  }
}
/** Whatever wears off without being a status. A thing that has been shoved into somebody else is their problem too. */
export function fade(a: Actor, dt: number): void {
  a.soak = Math.max(0, a.soak - dt); a.jolt = Math.max(0, a.jolt - dt); a.steam = Math.max(0, a.steam - dt);
  if (a.shoved > 0) { a.shoved -= dt; const q = foesNear(a.x, a.y - 8, a.r).find((b) => b !== a); if (q) { a.shoved = 0; const n = 14 * might(); hurt(a, n, { from: G.player, by: 'blunt' }); hurt(q, n, { from: G.player, by: 'blunt', kx: a.kx * 0.6, ky: a.ky * 0.6, stagger: 0.5 }); G.sfx('hitHeavy', a.x, a.y); } }
}
/** Somebody has gone down. */
export function felled(a: Actor): void {
  if (fit('fd_autumn')) G.player.hp = Math.min(G.player.maxHp, G.player.hp + 3);
  if (fit('fd_fungal') && a.st.poison) G.zones.push({ x: a.x, y: a.y, r: 34, life: 4, max: 4, kind: 'acid', team: 'player', dmg: 5 * might(), tick: 0.2 });
}
export const plenty = (): number => (fit('fd_meadow') ? 1.25 : 1) * (S.ate(G.save, 'dine_cake') ? 1.2 : 1);

// ---- the five tools ----------------------------------------------------------------------------------------------------
export const hasTool = (t: Tool): boolean => !!G.save.up[t];
/** Off the quick button, in or out of a fight. Never used up, but it takes something out of you. */
export function useTool(id: string | null): boolean {
  if (!isTool(id) || !hasTool(id)) return false; const t = TOOLS[id], p = G.player, big = !!G.save.up[id + '2'], base = (16 + 5 * S.renown(G.save)) * (big ? 1.4 : 1);
  if (G.cds.tool > 0) return false;
  const hook = id === 'line' ? assist(big ? 300 : 200, 1.5) : null;
  if (id === 'line' && !hook) { G.sfx('uiBad'); G.float(p.x, p.y - 50, 'Nothing to hook', '#cfe8e0'); G.cds.tool = 0.5; return false; }
  if (!spend(t.cost)) { G.sfx('uiBad'); G.toast('Low energy', 56); return false; }
  G.cds.tool = t.cd; p.start('special', 0.3); const an = Math.atan2(p.fy, p.fx);
  if (hook) {
    p.face(hook.x, hook.y); arc(p.x, p.y - 16, hook.x, hook.y - 14, '#9ff0e0'); G.sfx('throw'); const q = Math.atan2(p.y - hook.y, p.x - hook.x), d = Math.max(0, dist(p.x, p.y, hook.x, hook.y) - hook.r - 26), light = !hook.def?.boss && hook.r <= 15 && hook.scale < 1.5;
    if (light) { hook.kx = Math.cos(q) * d * 9.2; hook.ky = Math.sin(q) * d * 9.2; hurt(hook, base * 0.6, { from: p, by: 'pierce' }); hook.start('stun', big ? 1.5 : 0.6); }
    else { p.kx = -Math.cos(q) * d * 9.2; p.ky = -Math.sin(q) * d * 9.2; G.buffs.dash = 0.25; hook.expose = Math.max(hook.expose, 1.2); }
  }
  if (id === 'coil') {
    const r = big ? 84 : 56, x = big ? p.x : p.x + p.fx * 46, y = big ? p.y : p.y + p.fy * 40; blast(x, y, r, base * 1.3, { status: ['burn', 1], force: true, push: 120, by: 'heat' });
    for (let i = 0; i < 14; i++) { const a = big ? (i / 14) * TAU : an + (Math.random() - 0.5) * 1.1, v = 120 + Math.random() * 130; G.addFx({ x: p.x, y: p.y - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dur: 0.35, size: 4, color: i % 2 ? '#ff9a4a' : '#ffd36b' }); } G.addFx({ sprite: 'fx_2', x, y: y - 10, dur: 0.36, scale: r / 38, grow: 0.4 }); G.sfx('burn'); G.shake(3);
  }
  if (id === 'fork') {
    const r = big ? 150 : 104; for (const a of foesNear(p.x, p.y, r)) { hurt(a, base, { from: p, by: 'sound', heavy: true, stagger: 0.6 }); if (madeFrom(a) === 'armour') a.expose = Math.max(a.expose, (big ? 6 : 3.5) * (a.def?.boss ? 0.5 : 1)); }
    for (let i = 0; i < 3; i++) later(i * 0.09, () => G.addFx({ sprite: 'fx_14', x: p.x, y: p.y - 14, dur: 0.4, scale: 1 + i * 0.7, grow: 1.1, tint: '#d8c0ff' })); G.sfx('perfect', undefined, undefined, 0.7); G.shake(3);
  }
  if (id === 'phase') {
    const n = big ? 2.4 : 1.5; G.buffs.dash = Math.max(G.buffs.dash, n); G.buffs.phase = n; G.sfx('quiet', undefined, undefined, 1.4);
    if (big) { const x = p.x, y = p.y; G.zones.push({ x, y, r: 46, life: 3, max: 3, kind: 'frost', team: 'player', dmg: 4 * might(), tick: 0 }); }
  }
  if (id === 'hailer') {
    const r = big ? 210 : 120; delete p.st.hush; G.gloom = 0; G.zones = G.zones.filter((z) => z.team === 'player' || z.kind !== 'hush' || dist(z.x, z.y, p.x, p.y) > r);
    for (const a of foesNear(p.x, p.y, r)) { const q = madeFrom(a) === 'quiet'; hurt(a, base * (q ? 1.2 : 0.5), { from: p, by: 'sound' }); a.start('stun', (q ? 1.8 : 0.5) * (a.def?.boss ? 0.35 : 1)); }
    if (big) for (const a of G.actors) if (a.ally && !a.dead) { if (a.downT > 0) { a.downT = 0.1; } a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.4); a.emote(47, 1.2); }
    for (let i = 0; i < 4; i++) later(i * 0.07, () => shoot({ x: p.x, y: p.y, ang: an + (i - 1.5) * 0.24, speed: 300, life: 0.4, dmg: 0, team: 'player', sprite: 12, pierce: 99, r: 1, hit: new Set(G.actors.map((a) => a.id)), tint: '#ffe9b8' })); G.sfx('block', undefined, undefined, 0.6); G.shake(4);
  }
  return true;
}
