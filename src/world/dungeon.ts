// The Underway: rooms and bridges below the ruins. Pure, like the worlds above: seed + stairway + depth = same floor plan.
import { Rng, hash32 } from '../engine/rng.ts';
import { APEX, BROOD } from '../content/enemies.ts';
import { BIOME_INFO, type WorldProfile } from './profile.ts';
import { themeOf } from './themes.ts';
import { FlowField, GameMap, TILE, T_GROUND, T_LIQUID, T_PATH, type Prop } from './map.ts';

export type RoomKind = 'start' | 'fight' | 'lever' | 'braziers' | 'treasure' | 'rest' | 'lore' | 'trap' | 'boss';
export interface DRoom { i: number; kind: RoomKind; cx: number; cy: number; hw: number; hh: number; links: number[] }
export interface Dungeon { map: GameMap; rooms: DRoom[]; boss: string; levers: number; order: number[]; depth: number }

const GX = 17, GY = 14;
const BOSSES = ['clockwork', 'mirror', 'ossuary', 'onilord', 'mascot', 'choirmother', 'rimeback', 'slagking', 'colossus', 'honeyqueen', 'anchorcrab', 'wyrm'];
export const deepDanger = (p: WorldProfile, depth: number) => p.danger + (depth - 1) * 1.5;
export const bossOf = (p: WorldProfile, poi: number, depth: number) => { const r = new Rng(hash32(p.seed, hash32(poi + 11, 0x0b05))); const t = themeOf(p), first = r.pick(t.bosses.length ? t.bosses : ['clockwork', 'mirror', APEX[p.biome]!]); return depth === 1 ? first : BOSSES[(BOSSES.indexOf(first) + 12 + depth * 5) % BOSSES.length]!; };
/** The chest in any set of furniture. */
export const isHoard = (sprite: string): boolean => /^pr_(deep|ice|fire|water|roots|works|crypt|loft)_14$/.test(sprite);

/** Draws floor plans until one of them is sound: every room open, and only one way to the last one. */
export function dungeon(p: WorldProfile, poi: number, depth: number): Dungeon {
  for (let k = 0; ; k++) { const d = plan(p, poi, depth, k); if (k > 24 || sound(d)) return d; }
}
function sound(d: Dungeon): boolean {
  const m = d.map, f = new FlowField(m), at = (r: DRoom) => { const q = m.nearestFree(r.cx * TILE, r.cy * TILE + 40, 7); return f.reach(q.x, q.y) < 65535; }, gate = m.byTag.get('gate0')!;
  f.compute(m.spawn.x, m.spawn.y, 5000);
  if (!d.rooms.every((r) => at(r) === (r.kind !== 'boss'))) return false;
  m.removeProp(gate); f.compute(m.spawn.x, m.spawn.y, 5000);
  const ok = d.rooms.every(at);
  gate.gone = false; m.block(gate);
  return ok;
}
function plan(p: WorldProfile, poi: number, depth: number, salt: number): Dungeon {
  const root = new Rng(hash32(p.seed, hash32(poi + 1, depth * 977 + 5 + salt * 7919))), r = root.fork('plan');
  const cols = depth > 3 ? 5 : 4, rowsN = depth > 5 ? 4 : 3, m = new GameMap('under', cols * GX + 6, rowsN * GY + 8, themeOf(p).id), T = themeOf(p);
  m.profile = p; m.dark = T.dark;
  m.terr.fill(T_LIQUID);
  // Rooms sit on a loose grid. A random spanning tree joins them, and a loop or two keeps it from being a list.
  const at = (c: number, w: number) => w * cols + c, rooms: DRoom[] = [];
  for (let y = 0; y < rowsN; y++) for (let x = 0; x < cols; x++) rooms.push({ i: at(x, y), kind: 'fight', cx: Math.round(3 + (x + 0.5) * GX + r.range(-1.5, 1.5)), cy: Math.round(4 + (y + 0.5) * GY + r.range(-1, 1)), hw: r.range(4.6, 6.2), hh: r.range(3.6, 4.8), links: [] });
  const near = (i: number) => { const x = i % cols, y = Math.floor(i / cols), o: number[] = []; if (x) o.push(i - 1); if (x < cols - 1) o.push(i + 1); if (y) o.push(i - cols); if (y < rowsN - 1) o.push(i + cols); return o; };
  const start = at(r.int(0, cols - 1), rowsN - 1), seen = new Set([start]), edges: [number, number][] = [];
  while (seen.size < rooms.length) { const from = r.pick([...seen]), to = near(from).filter((q) => !seen.has(q)); if (!to.length) continue; const t = r.pick(to); seen.add(t); edges.push([from, t]); }
  const link = (a: number, b: number) => { rooms[a]!.links.push(b); rooms[b]!.links.push(a); };
  edges.forEach(([a, b]) => link(a, b));
  const depthOf = (): number[] => { const d = rooms.map(() => 99), q = [start]; d[start] = 0; while (q.length) { const i = q.shift()!; for (const j of rooms[i]!.links) if (d[j] === 99) { d[j] = d[i]! + 1; q.push(j); } } return d; };
  const d0 = depthOf(), leaves = rooms.filter((q) => q.links.length === 1 && q.i !== start).sort((a, b) => d0[b.i]! - d0[a.i]!);
  // The way forward is behind the last door of the longest branch.
  const last = leaves[0]!;
  last.kind = 'boss'; last.hw = 7; last.hh = 5.4;
  rooms[start]!.kind = 'start';
  const extra = r.shuffle(rooms.flatMap((q) => near(q.i).filter((j) => j > q.i && !q.links.includes(j) && q.i !== last.i && j !== last.i).map((j) => [q.i, j] as [number, number]))).slice(0, 2 + (depth > 2 ? 1 : 0));
  extra.forEach(([a, b]) => { link(a, b); edges.push([a, b]); });
  const free = r.shuffle(rooms.filter((q) => q.kind === 'fight' && q.i !== last.links[0])), levers = Math.min(3, 1 + Math.ceil(depth / 2));
  const give = (k: RoomKind) => { const q = free.pop(); if (q) q.kind = k; };
  for (let i = 0; i < levers; i++) give('lever');
  for (const k of ['treasure', 'rest', 'braziers', 'lore', 'trap'] as const) if (free.length > 2) give(k);
  if (depth > 3 && free.length > 2) give('treasure');

  const blob = (cx: number, cy: number, hw: number, hh: number, v: number, sq: boolean) => { for (let y = Math.floor(cy - hh - 1); y <= cy + hh + 1; y++) for (let x = Math.floor(cx - hw - 1); x <= cx + hw + 1; x++) { const u = Math.abs(x - cx) / hw, w = Math.abs(y - cy) / hh; if (sq ? u <= 1 && w <= 1 && u + w < 1.72 : u * u + w * w <= 1) m.setC(x, y, v); } };
  for (const q of rooms) blob(q.cx, q.cy, q.hw, q.hh, T_GROUND, q.kind !== 'rest' && r.chance(0.7));
  for (const [a, b] of edges) {
    const A = rooms[a]!, B = rooms[b]!, across = Math.abs(A.i - B.i) === 1, mid = across ? Math.round((A.cx + B.cx) / 2) : Math.round((A.cy + B.cy) / 2);
    const lay = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / (n || 1)), y = Math.round(y0 + ((y1 - y0) * k) / (n || 1)); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.c(x + i, y + j) === T_LIQUID) m.setC(x + i, y + j, T_GROUND); } };
    if (across) { lay(A.cx, A.cy, mid, A.cy); lay(mid, A.cy, mid, B.cy); lay(mid, B.cy, B.cx, B.cy); } else { lay(A.cx, A.cy, A.cx, mid); lay(A.cx, mid, B.cx, mid); lay(B.cx, mid, B.cx, B.cy); }
  }
  // Inlaid floors mark the rooms that matter.
  for (const q of rooms) if (['start', 'boss', 'treasure', 'braziers', 'lever'].includes(q.kind)) blob(q.cx, q.cy, q.kind === 'boss' ? 3.4 : 1.9, q.kind === 'boss' ? 2.5 : 1.5, T_PATH, true);

  let gi = 0;
  const fr = root.fork('fill'), taken: { x: number; y: number }[] = [], K = (q: DRoom) => ({ x: q.cx * TILE, y: q.cy * TILE });
  const add = (n: number, x: number, y: number, bw: number, bh: number, o: Partial<Prop> = {}) => { taken.push({ x, y }); return m.add({ sprite: `pr_${T.id}_${n}`, x, y, bw, bh, kind: 'deco', ...o }); };
  const group = (enemy: string, n: number, x: number, y: number, rad: number, o: { tag?: string; elite?: boolean } = {}) => m.groups.push({ i: gi++, enemy, n, x, y, r: rad, ...o });
  const wild = BIOME_INFO[p.biome].wild, own = T.wild.length ? T.wild : ['gearling'], pool = [...wild, ...wild, own[0]!, own[1] ?? own[0]!, ...(p.hush || p.drawn || depth > 2 ? ['shade', 'shadeling'] : ['shadeling']), ...(depth > 3 ? ['hushhound'] : [])];
  const boss = bossOf(p, poi, depth), order = fr.shuffle([0, 1, 2]);
  const pack = (q: DRoom, n: number, elite = false) => { const c = K(q); group(fr.pick(pool), n, c.x + fr.range(-40, 40), c.y + fr.range(-20, 20), 70, { elite }); };
  let lv = 0;
  for (const q of rooms) {
    const { x, y } = K(q), W = q.hw * TILE, H = q.hh * TILE;
    switch (q.kind) {
      case 'start':
        m.spawn = { x, y: y + 20 };
        m.add({ sprite: 'pr_extra_14', x, y: y - 26, bw: 44, bh: 16, kind: 'use', tag: 'up', label: depth > 1 ? 'Climb out' : 'Go up', light: { r: 120, c: '#fff0cc', dy: -30 } });
        break;
      case 'lever':
        add(13, x, y, 40, 18, { kind: 'use', tag: `lever${lv++}`, label: 'Press the stone', light: { r: 70, c: T.glow, dy: -20 } });
        pack(q, 3, depth > 1); break;
      case 'braziers': {
        // Three braziers and a stone that says which order. Get it wrong and the dark answers.
        for (let i = 0; i < 3; i++) add(12, x + (i - 1) * 74, y + (i === 1 ? -34 : 4), 26, 14, { kind: 'use', tag: `brazier${i}`, label: 'Light brazier', sprite: `pr_${T.id}_12`, data: { brazier: i }, light: undefined });
        add(14, x, y + 66, 44, 18, { kind: 'landmark', tag: 'sealed', label: undefined }); break;
      }
      case 'treasure':
        add(14, x, y, 44, 18, { kind: 'chest', tag: `hoard${q.i}`, label: 'Open', n: 2, light: { r: 80, c: '#ffd36b', dy: -18 } });
        for (const s of [-1, 1]) add(4, x + s * 70, y - 26, 34, 14); pack(q, 2, true); break;
      case 'rest':
        m.add({ sprite: 'lm_fireside', x, y: y - 8, bw: 74, bh: 30, kind: 'use', tag: 'rest', label: 'Rest here', light: { r: 170, c: T.lamp, dy: -24, flicker: true } });
        add(5, x - 82, y - 30, 24, 10, { light: { r: 60, c: T.glow, dy: -14 } }); break;
      case 'lore':
        add(7, x, y - 14, 30, 16, { kind: 'use', tag: `lore${q.i}`, label: 'Read the plinth', light: { r: 90, c: T.glow, dy: -34 } });
        for (const s of [-1, 1]) add(3, x + s * 84, y + 10, 52, 22); break;
      case 'boss':
        for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) add(i * j > 0 ? 2 : 0, x + i * (W - 44), y + j * (H - 50) + 10, 24, 14, { light: { r: 90, c: T.glow, dy: -40 } });
        group(boss, 1, x, y, 4, { tag: 'deepboss' }); break;
      case 'trap': for (let i = 0; i < 4; i++) m.vents.push({ x: x + fr.range(-W * 0.6, W * 0.6), y: y + fr.range(-H * 0.5, H * 0.5), t: i * 0.7 }); add(9, x, y, 34, 16, { kind: 'node', res: 'rift', n: 2, label: 'Harvest', tag: `ore${q.i}`, light: { r: 70, c: T.glow, dy: -18 } }); break;
      default: pack(q, 2 + Math.min(2, Math.floor(depth / 2)) + (fr.chance(0.4) ? 1 : 0), fr.chance(0.12 * depth)); if (fr.chance(0.4)) pack(q, 2);
    }
    // Rubble and lights, kept off the middle so there is room to fight.
    for (let i = 0, t = 0; i < 6 && t < 40; t++) {
      const a = fr.range(0, 6.28), X = x + Math.cos(a) * W * fr.range(0.62, 0.86), Y = y + Math.sin(a) * H * fr.range(0.62, 0.84);
      if (m.terrainAt(X, Y) !== T_GROUND || taken.some((o) => Math.hypot(o.x - X, o.y - Y) < 54) || Math.abs(X - x) < 50 || Math.abs(Y - y) < 44) continue;
      const n = fr.weighted([[0, 3], [1, 3], [4, 3], [5, 4], [6, 1], [8, 3], [10, 2], [12, 3], [2, 1], [11, 1]] as const);
      add(n, X, Y, n === 5 || n === 8 ? 0 : 28, n === 5 || n === 8 ? 0 : 14, n === 12 ? { light: { r: 120, c: T.lamp, dy: -34, flicker: true } } : n === 5 ? { light: { r: 56, c: T.glow, dy: -14 } } : {});
      i++;
    }
  }
  // The gate stands across the only corridor to the last room.
  const A = rooms[last.links[0]!]!, across = Math.abs(A.i - last.i) === 1, mx = across ? Math.round((A.cx + last.cx) / 2) : last.cx, my = across ? last.cy : Math.round((A.cy + last.cy) / 2);
  const gx = across ? mx + Math.sign(last.cx - mx) * 1.5 : last.cx, gy = across ? last.cy : my + Math.sign(last.cy - my) * 1.5;
  // A corridor may jog right beside the door, so measure how wide it really is before hanging the gate.
  const wall = (k: number) => { for (let q = -1; q <= 1; q++) if ((across ? m.c(Math.round(gx) + q, k) : m.c(k, Math.round(gy) + q)) !== T_LIQUID) return false; return true; };
  let lo = Math.round(across ? gy : gx), hi = lo;
  while (!wall(lo - 1) && lo > (across ? gy : gx) - 6) lo--;
  while (!wall(hi + 1) && hi < (across ? gy : gx) + 6) hi++;
  const cx = across ? gx * TILE : ((lo + hi) / 2) * TILE, cy = across ? ((lo + hi) / 2) * TILE : gy * TILE, span = (hi - lo + 1.4) * TILE, step = across ? 34 : 50, side = Math.max(1, Math.round((span / step - 1) / 2));
  for (let j = -side; j <= side; j++) m.add({ sprite: j ? `pr_${T.id}_11` : `pr_${T.id}_15`, x: cx + (across ? 0 : j * step), y: cy + 14 + (across ? j * step : 0), bw: 0, bh: 0, kind: j ? 'deco' : 'use', tag: j ? `gate${j + side + 10}` : 'gate1', ...(j ? {} : { label: 'Sealed gate', light: { r: 90, c: T.glow, dy: -30 } }) });
  // The pieces above are what you see. This is what actually stops you, wall to wall.
  m.add({ sprite: 'none', x: cx, y: cy + (across ? span / 2 : 16), bw: across ? 44 : span, bh: across ? span : 36, kind: 'deco', tag: 'gate0' });
  // The foundry breathes in time. These are laid after everything else, on dice of their own.
  if (T.id === 'fire') { const v = root.fork('beat'); m.vents.length = 0; for (const q of rooms) if (!['start', 'rest', 'braziers'].includes(q.kind)) for (let i = 0; i < (q.kind === 'boss' ? 6 : 4); i++) m.vents.push({ x: q.cx * TILE + v.range(-0.7, 0.7) * q.hw * TILE, y: q.cy * TILE + v.range(-0.6, 0.6) * q.hh * TILE, t: 0 }); }
  m.centre = K(last);
  m.rebuildSolid();
  const s = m.nearestFree(m.spawn.x, m.spawn.y, 9);
  m.spawn = s;
  return { map: m, rooms, boss, levers, order, depth };
}
export { BROOD };
