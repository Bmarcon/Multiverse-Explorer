// What each kind of underground does to you while you’re in it. One rule apiece, said once on the way down, and fair to whoever listens.
import { TAU, dist, angDiff } from '../engine/math.ts';
import { themeOf, type Theme } from '../world/themes.ts';
import type { Actor } from './actor.ts';
import { move } from './actor.ts';
import { afflict, blast, hurt, later, playerState } from './combat.ts';
import { makeFoe } from './foes.ts';
import { G } from './game.ts';
import { nap, rule } from './rare/rules.ts';

export const themeHere = (): Theme | '' => (G.kind === 'under' && G.prof && G.deep && !G.deep.poi.startsWith('seal') ? themeOf(G.prof).id : '');
export function underBanner(floor: number): void { const t = themeOf(G.prof!); G.ui.banner(floor === 1 ? t.name : `${t.name} · floor ${floor}`, t.line); }
const TIDE = { out: 22, in: 13, turn: 3 };
let clock = 0, warned = -1, push = { x: 0, y: 0, t: 0, next: 7, warn: 0 }, told = 0;
/** Fires, lit braziers, and the way you came in. */
const warmth = (): boolean => { const p = G.player; return G.map.props.some((q) => !q.gone && q.light && (q.light.flicker || q.tag === 'up') && dist(q.x, q.y, p.x, p.y) < 92); };
const calm = (a: Actor): boolean => a.team === 'foe' && !a.dead && !a.gone && !a.def?.boss && !a.aggro;
/** Pressing a stone switches the lamps off for a while, which is the reason to want one. */
export function dimLamps(): void { for (const b of rule.beams) b.hot = -14; }
export const tideIn = (): boolean => rule.tide > 0.5;

function start(): void {
  clock = 0; warned = -1; push = { x: 0, y: 0, t: 0, next: 7, warn: 0 }; const t = themeHere(); if (!t) return; const T = themeOf(G.prof!);
  if (t === 'roots') rule.sight = 0.16;
  if (t === 'works') { let i = 0; for (const q of G.map.groups) if (q.tag !== 'deepboss' && i < 7 && !rule.beams.some((b) => dist(b.x, b.y, q.x, q.y) < 200)) { const at = G.map.nearestFree(q.x, q.y - 60, 8); rule.beams.push({ x: at.x, y: at.y, ang: (i * 2.4) % TAU, len: 150, w: 0.62, on: true, hot: 0 }); G.map.add({ sprite: 'pr_works_12', x: at.x, y: at.y, bw: 18, bh: 10, kind: 'light', light: { r: 60, c: '#ffe28c', dy: -30 } }); i++; } G.map.rebuildSolid(); }
  if (T.rule && !G.save.story['ru_' + t]) { G.save.story['ru_' + t] = 1; later(1.8, () => { if (themeHere() === t) G.toast(T.rule, 60); }); } else if (T.rule && told !== G.seed) G.toast(T.rule, 60); told = G.seed;
}
function tick(dt: number): void {
  const t = themeHere(); if (!t || G.busy || G.dead) return; const p = G.player; clock += dt;
  if (t === 'ice') {
    const near = warmth(), was = rule.cold; rule.cold = Math.max(0, Math.min(1, rule.cold + dt * (near || p.st.burn ? -0.5 : G.inCombat() ? 1 / 70 : 1 / 46)));
    G.meter = rule.cold > 0.02 ? { label: 'Cold', v: rule.cold, bad: rule.cold > 0.7 } : null;
    if (rule.cold > 0.7 && was <= 0.7) G.toast('Your fingers have gone. Find a fire.', 44);
    if (rule.cold >= 1) { if (Math.floor(clock / 1.5) !== warned) { warned = Math.floor(clock / 1.5); afflict(p, ['chill', 1], true); if (p.hp > p.maxHp * 0.2) hurt(p, 5, { pure: true }); } }
  } else if (t === 'fire') {
    // Everything on the floor goes off on the same beat, theirs as well as yours.
    const v = G.map.vents[0]; if (v) { const b = Math.floor(v.t / 0.8); if (b !== warned) { warned = b; if (b < 3) G.sfx('tick', undefined, undefined, 0.7 + b * 0.16); if (b === 3) for (const q of G.map.vents) if (dist(q.x, q.y, p.x, p.y) < 420) blast(q.x, q.y, 34, 16 + G.danger * 3, { by: 'heat', status: ['burn', 0.6], push: 60 }); } }
  } else if (t === 'water') {
    const all = TIDE.out + TIDE.in + TIDE.turn * 2, k = clock % all, to = k < TIDE.out ? 0 : k < TIDE.out + TIDE.turn ? (k - TIDE.out) / TIDE.turn : k < TIDE.out + TIDE.turn + TIDE.in ? 1 : 1 - (k - TIDE.out - TIDE.turn - TIDE.in) / TIDE.turn, was = rule.tide; rule.tide = to;
    if (was === 0 && to > 0) { G.sfx('acid', undefined, undefined, 0.5); G.toast('Tide’s coming in', 41); } if (was === 1 && to < 1) G.toast('Tide’s going out', 41);
    if (to > 0.5 && !p.act.startsWith('dodge')) { p.vx *= 1 - Math.min(0.9, dt * 3.4); p.vy *= 1 - Math.min(0.9, dt * 3.4); delete p.st.burn; }
  } else if (t === 'roots') {
    const loud = playerState.sprint ? 170 : ['light', 'heavy', 'special', 'shoot'].includes(p.act) ? 190 : 0;
    for (const a of G.actors) if (calm(a)) {
      if (Math.random() < dt * 0.5) G.float(a.x + 8, a.y - 28 * a.scale, 'z', '#c8e8b0');
      if (loud && dist(a.x, a.y, p.x, p.y) < loud) { a.aggro = true; a.emote(47, 0.9); a.cd = Math.max(a.cd, 0.7); }
    }
  } else if (t === 'works') {
    for (const b of rule.beams) {
      if (b.hot < 0) { b.hot = Math.min(0, b.hot + dt); b.on = b.hot === 0; continue; } b.on = true; b.ang = (b.ang + dt * 0.62) % TAU;
      if (b.hot > 0) { b.hot -= dt; if (b.hot <= 0) b.hot = 0; continue; }
      const d = dist(b.x, b.y, p.x, p.y); if (d < 16 || d > b.len - 8 || Math.abs(angDiff(b.ang, Math.atan2(p.y - (b.y - 30), p.x - b.x))) > b.w / 2 || p.act === 'dodge' || G.buffs.dash > 0) continue;
      b.hot = 9; G.sfx('alert'); G.toast('They’ve seen you', 47); const l = G.actors.filter((a) => a.team === 'foe' && !a.dead && !a.gone).length;
      for (const a of G.actors) if (calm(a) && dist(a.x, a.y, p.x, p.y) < 320) a.aggro = true;
      if (l < 9) for (let i = 0; i < 2; i++) { const an = Math.random() * TAU, q = G.map.nearestFree(p.x + Math.cos(an) * 130, p.y + Math.sin(an) * 90, 9), f = makeFoe(i ? 'drone' : 'gearling', q.x, q.y, { tag: 'staff' }); f.aggro = true; f.cd = 1.4; G.addFx({ sprite: 'fx_6', x: q.x, y: q.y - 14, dur: 0.5, scale: 1, grow: 0.5 }); }
    }
  } else if (t === 'loft') {
    const g = push; g.next -= dt;
    if (g.next <= 1.2 && g.warn === 0) { const a = Math.floor(Math.random() * 8) * (TAU / 8); g.x = Math.cos(a); g.y = Math.sin(a); g.warn = 1; G.sfx('swing', undefined, undefined, 0.4); }
    if (g.warn && g.next > 0 || g.t > 0) for (let i = 0; i < (g.t > 0 ? 3 : 1); i++) { const q = { x: G.cam.x + Math.random() * G.view.w, y: G.cam.y + Math.random() * G.view.h }; G.addFx({ x: q.x, y: q.y, vx: g.x * 340, vy: g.y * 340, dur: 0.5, size: 2, color: '#ffffff' }); }
    if (g.next <= 0) { g.t = 1.5; g.next = 7.5 + Math.random() * 3; g.warn = 0; G.sfx('swingHeavy', undefined, undefined, 0.5); }
    if (g.t > 0) {
      g.t -= dt; const held = playerState.shield || G.map.props.some((q) => !q.gone && q.bw > 12 && dist(q.x, q.y, p.x, p.y) < 40), k = Math.min(1, g.t * 2);
      if (!held && G.buffs.dash <= 0) move(G.map, p, g.x * 150 * k * dt, g.y * 150 * k * dt);
      for (const a of G.actors) if (a.team === 'foe' && !a.dead && a.act !== 'strike') move(G.map, a, g.x * (a.def?.boss ? 40 : 170) * k * dt, g.y * (a.def?.boss ? 40 : 170) * k * dt);
    }
  }
}
/** Down in the crypt, once isn’t always enough. */
function again(a: Actor): void {
  if (themeHere() !== 'crypt' || !a.def || a.def.boss || a.tag === 'again' || a.def.hush) return;
  if (a.st.burn || a.shattered) { if (a.st.burn) G.float(a.x, a.y - 40, 'Stays down', '#ffb45e'); return; }
  const def = { ...a.def, drops: [], credits: 0, fame: 0 }, { x, y, elite } = a, key = G.deep;
  later(1.5, () => { if (G.deep !== key) return; G.sparks(x, y - 6, 8, '#c79bff', 40, -60); });
  later(2.4, () => { if (G.deep !== key || G.dead) return; const f = makeFoe(def, x, y, { tag: 'again', elite }); f.hp = Math.round(f.maxHp * 0.45); f.aggro = true; f.cd = 0.9; f.pale = true; f.group = a.group; G.addFx({ sprite: 'fx_6', x, y: y - 14, dur: 0.6, scale: 1, grow: 0.5, tint: '#c79bff' }); G.sfx('hollow', x, y, 0.6); });
}
/** Whatever you catch asleep doesn’t enjoy it. */
nap.f = (a) => themeHere() === 'roots' && calm(a);
export const leverUnder = (): boolean => themeHere() === 'water' && tideIn();
export function initUnder(): void { G.hooks.under.push(start); G.hooks.tick.push(tick); G.hooks.kill.push(again); }
