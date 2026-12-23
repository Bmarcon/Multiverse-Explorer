// Places in ordinary worlds that you can’t walk into. Laid on top of a finished world with dice of their own, so the world underneath is the one it always was.
import { Rng, hash32 } from '../engine/rng.ts';
import type { Tool } from '../content/tools.ts';
import { GROWN } from '../content/kitchen.ts';
import { FlowField, TILE, T_GROUND, T_LIQUID, type GameMap, type Prop } from './map.ts';
import { isListed, odd, type Biome, type WorldProfile } from './profile.ts';

export type SealKind = 'gap' | 'ice' | 'crystal' | 'wall' | 'veil';
export const OPENS: Record<SealKind, Tool> = { gap: 'line', ice: 'coil', crystal: 'fork', wall: 'phase', veil: 'hailer' };
export const SEAL: Record<SealKind, { name: string; scan: string; icon: number; shut?: string; open?: string; light: string }> = {
  gap: { name: 'Islet', scan: 'an islet with no bridge', icon: 192, light: '#9ff0e0' },
  ice: { name: 'Frozen cave', scan: 'a cave frozen shut', icon: 193, shut: 'lm_v_seal_ice', open: 'lm_v_open_ice', light: '#a7e8ff' },
  crystal: { name: 'Choked cave', scan: 'a cave choked with crystal', icon: 195, shut: 'lm_v_seal_crystal', open: 'lm_v_open_crystal', light: '#c79bff' },
  wall: { name: 'Blind wall', scan: 'a wall with a room behind it', icon: 194, shut: 'lm_v_seal_phase', open: 'lm_v_open_phase', light: '#4fe8d0' },
  veil: { name: 'Veiled arch', scan: 'an arch full of silence', icon: 196, shut: 'lm_v_seal_veil', open: 'lm_v_open_veil', light: '#8a8aa8' },
};
/** Water that is ice underfoot. A gap you can slide across isn’t one. */
const SLICK: Biome[] = ['frost', 'glass'];
const LEAN: Partial<Record<Biome, Partial<Record<SealKind, number>>>> = {
  frost: { ice: 9 }, crystal: { crystal: 8 }, glass: { crystal: 4, wall: 3 }, city: { wall: 6 }, neon: { wall: 6 }, drowned: { gap: 6 }, reef: { gap: 5, crystal: 2 }, sky: { gap: 7, ice: 2 }, bone: { veil: 4 }, autumn: { veil: 3, gap: 2 }, ash: { wall: 3, crystal: 2 }, verdant: { gap: 3 }, fungal: { veil: 2, wall: 2 }, meadow: { gap: 3, ice: 1 }, bloom: { gap: 3, crystal: 1 },
};
/** What is shut in this world. Settled by the number alone, so that a survey can ask for it before anybody has been. */
export function sealsOf(p: WorldProfile): SealKind[] {
  if (p.authored || p.secret || p.rare || isListed(p.seed) || odd(p.seed)) return [];
  const r = new Rng(hash32(p.seed, 0x5ea1)); if (!r.chance(0.74)) return [];
  const w: Record<SealKind, number> = { gap: 2, ice: 1, crystal: 1, wall: 2, veil: p.hush ? 9 : 1, }, lean = LEAN[p.biome] ?? {};
  for (const k of Object.keys(lean) as SealKind[]) w[k] += lean[k]!;
  if (SLICK.includes(p.biome) || p.second && SLICK.includes(p.second)) w.gap = 0;
  const out: SealKind[] = [], n = r.chance(0.3) ? 2 : 1;
  for (let i = 0; i < n; i++) { const k = r.weighted((Object.entries(w) as [SealKind, number][]).filter(([q, v]) => v > 0 && !out.includes(q))); out.push(k); }
  return out;
}

export interface Site { i: number; kind: SealKind; x: number; y: number; tag: string; far?: { x: number; y: number } }
const SOFT = { has: (q: Prop): boolean => !q.tag && ['deco', 'tree', 'rock', 'log'].includes(q.kind) };
/** Puts them in. Everything here only ever adds after what was already there, or takes away something that grows. */
export function laySeals(m: GameMap, p: WorldProfile): Site[] {
  const kinds = sealsOf(p), sites: Site[] = []; if (!kinds.length) return sites;
  const f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000);
  kinds.forEach((kind, i) => {
    const r = new Rng(hash32(p.seed, 0x51d0 + i)), gap = kind === 'gap', ring = gap ? 6.8 : 3.4, c = find(m, f, r, ring, sites);
    if (!c) return;
    const X = c.x * TILE, Y = c.y * TILE;
    for (const q of m.props) if (!q.gone && SOFT.has(q) && Math.hypot(q.x - X, (q.y - Y) * 1.1) < ring * TILE + 6) q.gone = true;
    m.passive = m.passive.filter((q) => Math.hypot(q.x - X, q.y - Y) > ring * TILE);
    for (let y = Math.floor(c.y - ring); y <= c.y + ring; y++) for (let x = Math.floor(c.x - ring); x <= c.x + ring; x++) if (Math.hypot(x - c.x, y - c.y) <= ring && m.c(x, y) === T_LIQUID) m.setC(x, y, T_GROUND);
    const tag = `seal${i}`;
    if (gap) {
      for (let y = Math.floor(c.y - 6); y <= c.y + 6; y++) for (let x = Math.floor(c.x - 6); x <= c.x + 6; x++) { const d = Math.hypot(x - c.x, y - c.y); if (d <= 5.1 && d > 1.9) m.setC(x, y, T_LIQUID); }
      const a = Math.atan2(m.spawn.y - Y, m.spawn.x - X), q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2), dx = Math.round(Math.cos(q)), dy = Math.round(Math.sin(q));
      const far = { x: X + dx * TILE * 1.1, y: Y + dy * TILE * 1.1 + (dy ? 0 : 8) }, near = { x: X + dx * TILE * 6.2, y: Y + dy * TILE * 6.2 + (dy ? 0 : 8) };
      m.add({ sprite: 'lm_v_post', x: near.x, y: near.y, bw: 26, bh: 10, scale: 0.55, kind: 'use', tag, label: 'Mooring post', light: { r: 60, c: SEAL.gap.light, dy: -20 } });
      m.add({ sprite: 'lm_v_post', x: far.x, y: far.y, bw: 0, bh: 0, scale: 0.4, kind: 'use', tag: tag + 'b', label: 'Swing back' });
      m.add({ sprite: 'lm_v_islet', x: X - dx * 14, y: Y - dy * 14 + (dy > 0 ? 0 : 6), bw: 36, bh: 14, scale: 0.7, kind: 'use', tag: tag + 'c', label: 'Open it', light: { r: 110, c: '#ffd36b', dy: -26 } });
      sites.push({ i, kind, x: near.x, y: near.y, tag, far });
    } else {
      m.add({ sprite: SEAL[kind].shut!, x: X, y: Y + 14, bw: 78, bh: 30, kind: 'use', tag, label: SEAL[kind].name, light: { r: 120, c: SEAL[kind].light, dy: -34 } });
      sites.push({ i, kind, x: X, y: Y + 14, tag });
    }
  });
  if (sites.length) m.rebuildSolid();
  m.sites = sites;
  return sites;
}
/** Somewhere with nothing standing on it that anybody would miss. Asks for less each time it can’t find one. */
function find(m: GameMap, f: FlowField, r: Rng, ring: number, had: Site[]): { x: number; y: number } | null {
  const hard = m.props.filter((q) => !q.gone && !SOFT.has(q) && q.kind !== 'light');
  for (const ask of [0, 1, 2]) for (let n = 0; n < 420; n++) {
    const x = r.int(9, m.w - 10), y = r.int(9, m.h - 10), X = x * TILE, Y = y * TILE;
    if (Math.hypot(X - m.spawn.x, Y - m.spawn.y) < (ask < 2 ? 15 : 9) * TILE || had.some((s) => Math.hypot(s.x - X, s.y - Y) < 13 * TILE)) continue;
    if (hard.some((q) => Math.abs(q.x - X) < ring * TILE + q.bw / 2 + 14 && Math.abs(q.y - q.bh / 2 - Y) < ring * TILE + q.bh / 2 + (q.y > Y ? 60 : 14))) continue;
    if (m.buildings.some((b) => Math.abs(b.x - X) < b.w / 2 + ring * TILE + 40 && Y > b.y - 260 && Y < b.y + 170)) continue;
    let wet = 0, bad = false;
    for (let j = Math.floor(y - ring); j <= y + ring && !bad; j++) for (let i = Math.floor(x - ring); i <= x + ring; i++) { if (Math.hypot(i - x, j - y) > ring) continue; const t = m.c(i, j); if (t === T_LIQUID) wet++; else if (t !== T_GROUND) { bad = true; break; } }
    if (bad || wet > [0, 16, 60][ask]!) continue;
    // It has to be somewhere you can get to, all the way round.
    if ([0, 1, 2, 3].some((k) => { const a = (k * Math.PI) / 2, q = m.nearestFree(X + Math.cos(a) * (ring - 0.4) * TILE, Y + Math.sin(a) * (ring - 0.4) * TILE, 9); return f.reach(q.x, q.y) >= 65535; }) && ask < 2) continue;
    if (f.reach(...at(m, X, Y, ring)) >= 65535) continue;
    return { x, y };
  }
  return null;
}
const at = (m: GameMap, X: number, Y: number, ring: number): [number, number] => { const q = m.nearestFree(X, Y + (ring - 0.4) * TILE, 9); return [q.x, q.y]; };

/** A patch or two of something worth cooking. Picked like anything else, and back in three days like anything else. */
export function layForage(m: GameMap, p: WorldProfile): Prop[] {
  if (p.authored || p.secret || p.rare) return [];
  const r = new Rng(hash32(p.seed, 0xf00d)), mine = GROWN.filter((g) => g.from.includes(p.biome)), out: Prop[] = []; if (!mine.length) return out;
  for (let k = 0, t = 0; k < (p.law === 'garden' ? 5 : 3) && t < 200; t++) {
    const x = r.int(5, m.w - 6) * TILE, y = r.int(5, m.h - 6) * TILE; if (m.c(x / TILE, y / TILE) !== T_GROUND || m.blocked(x, y, 14) || Math.hypot(x - m.spawn.x, y - m.spawn.y) < 200 || m.props.some((q) => !q.gone && Math.hypot(q.x - x, q.y - y) < 40)) continue;
    const g = r.pick(mine); out.push(m.add({ sprite: `icons_${g.icon}`, x, y, bw: 0, bh: 0, kind: 'node', res: g.id, n: r.int(2, 3), label: `Pick ${g.name.toLowerCase()}`, light: { r: 34, c: '#d8ffb0', dy: -6 } })); k++;
  }
  return out;
}
