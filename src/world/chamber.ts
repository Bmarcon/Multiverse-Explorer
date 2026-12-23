// One room, behind one door that somebody meant to keep shut. Pure, and the same for everybody, like the world it’s in.
import { Rng, hash32 } from '../engine/rng.ts';
import type { Inside } from '../content/chambers.ts';
import { GROWN } from '../content/kitchen.ts';
import { BIOME_INFO, type WorldProfile } from './profile.ts';
import { GameMap, TILE, T_GROUND, T_LIQUID, T_PATH } from './map.ts';
import type { SealKind } from './sealed.ts';
import { THEMES, themeOf, type Theme } from './themes.ts';

export interface Chamber { map: GameMap; inside: Inside; theme: Theme; pick: number }
export function insideOf(p: WorldProfile, i: number, kind: SealKind): { inside: Inside; pick: number } {
  const r = new Rng(hash32(p.seed, 0xc4a0 + i)); return { inside: r.weighted<Inside>([['keeper', 3 + p.danger * 0.25], ['lodger', 3], ['study', p.hush || kind === 'veil' ? 5 : 3], ['hoard', 2], ['garden', p.law === 'garden' ? 6 : 2]]), pick: r.int(0, 1e6) };
}
export function chamber(p: WorldProfile, i: number, kind: SealKind): Chamber {
  const { inside, pick } = insideOf(p, i, kind), own = themeOf(p).id, theme: Theme = kind === 'ice' ? 'ice' : kind === 'veil' ? 'crypt' : inside === 'garden' ? 'roots' : kind === 'wall' && ['meadow', 'crystal'].includes(p.biome) ? 'works' : own, T = THEMES[theme];
  const r = new Rng(hash32(p.seed, 0xc4b0 + i * 7)), wide = inside === 'hoard' || inside === 'keeper', W = wide ? 30 : 26, m = new GameMap('under', W, 24, theme), cx = W / 2, cy = 9;
  m.profile = p; m.dark = inside === 'garden' || inside === 'lodger' ? 0.3 : 0.5; m.terr.fill(T_LIQUID);
  const blob = (x0: number, y0: number, hw: number, hh: number, v: number, sq: boolean) => { for (let y = Math.floor(y0 - hh - 1); y <= y0 + hh + 1; y++) for (let x = Math.floor(x0 - hw - 1); x <= x0 + hw + 1; x++) { const u = Math.abs(x - x0) / hw, w = Math.abs(y - y0) / hh; if (sq ? u <= 1 && w <= 1 && u + w < 1.7 : u * u + w * w <= 1) m.setC(x, y, v); } };
  const hw = wide ? 10 : 7.6, hh = wide ? 6 : 5.4, sq = inside !== 'garden' && r.chance(0.6);
  blob(cx, cy, hw, hh, T_GROUND, sq); blob(cx, 19, 3.4, 2.4, T_GROUND, false); for (let y = Math.floor(cy); y <= 19; y++) for (let x = -1; x <= 2; x++) m.setC(Math.floor(cx) + x, y, T_GROUND);
  if (inside === 'keeper' || inside === 'study') blob(cx, cy, 3, 2.2, T_PATH, true);
  const X = cx * TILE, Y = cy * TILE, put = (n: number, x: number, y: number, bw: number, bh: number, o = {}) => m.add({ sprite: `pr_${theme}_${n}`, x, y, bw, bh, kind: 'deco', ...o });
  m.spawn = { x: X + 8, y: 19 * TILE + 6 }; m.centre = { x: X, y: Y };
  m.add({ sprite: 'pr_extra_14', x: X, y: 20.6 * TILE, bw: 44, bh: 14, kind: 'use', tag: 'up', label: 'Go back out', light: { r: 120, c: '#fff0cc', dy: -30 } });
  put(14, inside === 'study' ? X + 92 : inside === 'lodger' ? X + 104 : X, inside === 'study' || inside === 'lodger' ? Y - 40 : Y - 70, 44, 18, { kind: 'use', tag: 'findbox', label: 'Open it', light: { r: 120, c: '#ffd36b', dy: -20 } });
  if (inside === 'keeper') { const wild = BIOME_INFO[p.biome].wild; m.groups.push({ i: 0, enemy: r.pick(wild), n: 1, x: X, y: Y - 10, r: 4, elite: true, tag: 'keeper' }); if (p.danger > 3) m.groups.push({ i: 1, enemy: r.pick(wild), n: 2, x: X, y: Y + 40, r: 90, tag: 'keeper' }); }
  if (inside === 'lodger') { m.add({ sprite: 'lm_fireside', x: X - 60, y: Y - 34, bw: 74, bh: 30, kind: 'landmark', scale: 0.8, light: { r: 170, c: '#ff9a4a', dy: -24, flicker: true } }); m.add({ sprite: 'pr_crystal_14', x: X + 24, y: Y + 66, bw: 34, bh: 12, kind: 'deco' }); }
  if (inside === 'study') { m.add({ sprite: 'lm_v_desk', x: X - 30, y: Y - 18, bw: 70, bh: 28, kind: 'use', tag: 'chalk', label: 'Read the wall', light: { r: 130, c: '#ffe9a8', dy: -30 } }); }
  if (inside === 'hoard') for (let k = 0; k < 3; k++) put(4, X + (k - 1) * 150, Y + 34, 34, 14, { kind: 'chest', tag: `small${k}`, label: 'Open', n: 1, sprite: 'pr_common_0' });
  if (inside === 'garden') { const l = GROWN.filter((g) => g.days); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28 + 0.3, g = l[(k + pick) % l.length]!; m.add({ sprite: `icons_${g.icon}`, x: X + Math.cos(a) * 128, y: Y + 14 + Math.sin(a) * 86, bw: 0, bh: 0, kind: 'node', res: g.id, n: 3, tag: `crop${k}`, label: `Pick ${g.name.toLowerCase()}`, light: { r: 40, c: '#d8ffb0', dy: -6 } }); } m.add({ sprite: 'lm_v_spring', x: X, y: Y + 34, bw: 84, bh: 34, kind: 'use', tag: 'soak', label: 'Get in', scale: 0.8, light: { r: 120, c: '#7ff0ff', dy: -12 } }); }
  for (let k = 0, t = 0; k < (wide ? 12 : 9) && t < 90; t++) {
    const a = r.range(0, 6.28), x = X + Math.cos(a) * hw * TILE * r.range(0.72, 0.93), y = Y + Math.sin(a) * hh * TILE * r.range(0.7, 0.93), n = r.weighted([[0, 3], [1, 3], [2, 2], [5, 4], [6, 2], [8, 2], [10, 3], [12, 3], [3, 1]] as const), own2 = r.chance(0.3), flat = n === 5 || n === 8;
    if (m.terrainAt(x, y) !== T_GROUND || Math.abs(x - X) < 70 && y > Y || m.props.some((q) => Math.hypot(q.x - x, q.y - y) < 50)) continue; k++;
    if (own2) m.add({ sprite: `pr_${p.biome}_${r.int(2, 6)}`, x, y, bw: 0, bh: 0, kind: 'deco' }); else put(n, x, y, flat ? 0 : 26, flat ? 0 : 12, n === 12 ? { light: { r: 120, c: T.lamp, dy: -34, flicker: true } } : n === 5 ? { light: { r: 56, c: T.glow, dy: -14 } } : {});
  }
  m.rebuildSolid(); m.spawn = m.nearestFree(m.spawn.x, m.spawn.y, 9);
  return { map: m, inside, theme, pick };
}
