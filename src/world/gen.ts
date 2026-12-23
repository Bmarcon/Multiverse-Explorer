// Seed to world. Pure: same seed, same map, on any device. Player changes are applied afterwards.
import { Rng, fbm, hash32, noise2 } from '../engine/rng.ts';
import { APEX, PASSIVE } from '../content/enemies.ts';
import { BIOME_INFO, type Biome, type PoiKind, type WorldProfile } from './profile.ts';
import { GameMap, TILE, T_GROUND, T_LIQUID, T_PATH, type Prop } from './map.ts';

type Pt = { x: number; y: number };
const d2 = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Prop roles share one order across every biome's sprite sheet. */
export const ROLE = { rock: 0, rocks: 1, bush: 2, reeds: 3, tuft: 4, flower: 5, log: 6, stump: 7, herb: 8, crystal: 9, scrap: 10, fence: 11, lamp: 12, barrels: 13, bench: 14, signature: 15 } as const;
export const pr = (b: Biome, role: keyof typeof ROLE) => `pr_${b}_${ROLE[role]}`;
const CRYSTAL_OF: Record<Biome, string> = { frost: 'frost', ash: 'ember', verdant: 'resin', fungal: 'gel', glass: 'lens', drowned: 'chitin', meadow: 'resin', crystal: 'rift', city: 'circuit', neon: 'battery', reef: 'lens', autumn: 'ember', sky: 'rift', bloom: 'resin', bone: 'ember' };
const LAMP: Record<Biome, string> = { frost: '#ffc36b', ash: '#ff6a4a', verdant: '#ffcf75', fungal: '#c69bff', glass: '#ffc36b', drowned: '#ffcf75', meadow: '#ffc36b', crystal: '#66ffe3', city: '#dfe9d0', neon: '#7df3ff', reef: '#ffc9a0', autumn: '#ffb45e', sky: '#ffe3a0', bloom: '#ffd36b', bone: '#ff8a5c' };
export const INTERIOR_OF: Record<Biome, string> = { frost: 'timber', ash: 'warehouse', verdant: 'timber', fungal: 'fungal', glass: 'stone', drowned: 'timber', meadow: 'timber', crystal: 'tech', city: 'ruin', neon: 'neon', reef: 'reef', autumn: 'autumn', sky: 'sky', bloom: 'bloom', bone: 'bone' };

function landform(m: GameMap, p: WorldProfile, r: Rng): void {
  const s = r.seed, W = m.w, H = m.h, cx = W / 2, cy = H / 2;
  const phase = r.range(0, 6), amp = r.range(7, 13), vertical = r.chance(0.5);
  const isles: { x: number; y: number; r: number }[] = [];
  if (p.landform === 'archipelago') {
    const q = W / 96, rings = W > 110 ? 9 : 6;
    isles.push({ x: cx, y: cy, r: 21 });
    for (let i = 0; i < rings; i++) {
      const a = (i / rings) * Math.PI * 2 + r.range(-0.25, 0.25);
      isles.push({ x: cx + Math.cos(a) * r.range(27, 34) * q, y: cy + Math.sin(a) * r.range(27, 34) * q, r: r.range(9, 14) * Math.sqrt(q) });
    }
  }
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const n = fbm(s, x / 13, y / 13) - 0.5, edge = Math.min(x, y, W - x, H - y);
    let land = true;
    const rad = Math.hypot(x - cx, y - cy);
    if (p.landform === 'island') land = rad + n * 24 < W * 0.43;
    else if (p.landform === 'archipelago') land = isles.some((i) => Math.hypot(x - i.x, y - i.y) + n * 11 < i.r);
    else if (p.landform === 'ring') land = rad > 13 + n * 8 ? edge + n * 14 > 4 : rad + n * 3 < 7;
    else if (p.landform === 'river') {
      const t = vertical ? y : x, o = (vertical ? x - cx : y - cy) - Math.sin(t / 14 + phase) * amp - (vertical ? 15 : 14);
      land = Math.abs(o) > 3.2 + n * 3;
    } else if (p.landform === 'spiral') {
      const a = Math.atan2(y - cy, x - cx), arm = ((rad / 9.5 - a / (Math.PI * 2) + phase) % 1 + 1) % 1;
      land = rad < 11 + n * 6 || (arm > 0.24 + n * 0.3 && edge + n * 12 > 4);
    } else if (p.landform === 'delta') {
      const t = vertical ? y : x, u = vertical ? x : y, span = vertical ? W : H;
      land = true;
      for (let k = 0; k < 3; k++) { const mid = span * (0.2 + k * 0.3) + Math.sin(t / 12 + phase + k * 2) * 6; if (Math.abs(u - mid) < 1.9 + n * 2.4 && Math.abs(u - (vertical ? cx : cy)) > 11) land = false; }
    } else if (p.landform === 'lakes') {
      land = fbm(s + 21, x / 17, y / 17) < 0.57;
    } else if (p.landform === 'causeway') {
      const q = 24, u = ((x + phase * 4) % q + q) % q - q / 2, v = ((y + amp) % q + q) % q - q / 2;
      land = Math.hypot(u, v) + n * 9 < 9.6 || rad < 15;
    } else if (p.landform === 'valley') land = fbm(s + 9, x / 11, y / 11) < 0.67;
    else land = fbm(s + 5, x / 9, y / 9) < 0.71;
    if (edge < 2) land = !['island', 'archipelago', 'causeway', 'spiral'].includes(p.landform);
    m.setC(x, y, land ? T_GROUND : T_LIQUID);
  }
}

/** Trail between two corner points. Crossing water lays ground first, so a trail is always walkable. */
/** Countries whose things have writing on them. Mirrored, it would read backwards. */
const LETTERED = new Set<Biome>(['neon', 'city']);
export function carve(m: GameMap, a: Pt, b: Pt, r: Rng, wide = 1, gaps = 0): void {
  let x = a.x, y = a.y, n = 0;
  const wob = r.range(0, 10);
  while (Math.hypot(b.x - x, b.y - y) > 1.2 && n++ < 400) {
    const an = Math.atan2(b.y - y, b.x - x) + Math.sin(n / 5 + wob) * 0.55 * Math.min(1, Math.hypot(b.x - x, b.y - y) / 10);
    x += Math.cos(an);
    y += Math.sin(an);
    const X = Math.round(x), Y = Math.round(y);
    for (let j = -2; j <= wide + 1; j++) for (let i = -2; i <= wide + 1; i++) if (m.c(X + i, Y + j) === T_LIQUID) m.setC(X + i, Y + j, T_GROUND);
    if (gaps && noise2(r.seed, n / 6, 3) < gaps) continue;
    for (let j = 0; j <= wide; j++) for (let i = 0; i <= wide; i++) m.setC(X + i, Y + j, T_PATH);
  }
}
export function disc(m: GameMap, c: Pt, rad: number, v: number, seed = 0): void {
  for (let y = Math.floor(c.y - rad - 1); y <= c.y + rad + 1; y++) for (let x = Math.floor(c.x - rad - 1); x <= c.x + rad + 1; x++)
    if (Math.hypot(x - c.x, y - c.y) + (seed ? noise2(seed, x / 3, y / 3) * 1.6 : 0) <= rad) m.setC(x, y, v);
}
/** No tile may touch three terrains: the art only joins two. */
export function legalise(m: GameMap): void {
  for (let pass = 0; pass < 3; pass++) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const cs = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] as const;
    let l = false, q = false;
    for (const [i, j] of cs) { const t = m.c(i, j); l ||= t === T_LIQUID; q ||= t === T_PATH; }
    if (l && q) for (const [i, j] of cs) if (m.c(i, j) === T_LIQUID) m.setC(i, j, T_GROUND);
  }
}

class Placer {
  private g = new Map<number, Pt[]>();
  private k = (x: number, y: number) => Math.floor(x / 96) * 4096 + Math.floor(y / 96);
  put(x: number, y: number): void { const k = this.k(x, y); (this.g.get(k) ?? this.g.set(k, []).get(k)!).push({ x, y }); }
  free(x: number, y: number, d: number): boolean {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of this.g.get(this.k(x + i * 96, y + j * 96)) ?? []) if (Math.hypot(q.x - x, q.y - y) < d) return false;
    return true;
  }
}

export interface HouseSpec { role: string; sprite?: string; interior?: string }
function houses(p: WorldProfile): HouseSpec[] {
  const n = p.state === 'lonely' ? 5 : p.state === 'hermit' ? 1 : p.state === 'outpost' ? 3 : p.state === 'thriving' ? 7 : 5;
  const out: HouseSpec[] = [];
  for (let i = 0; i < n; i++) out.push({ role: i === 0 && n > 1 ? 'hall' : 'home', sprite: `bd_${p.arch}_${i === 0 ? 2 : i % 2}` });
  if (p.authored === 'hollowmere') return [{ role: 'clinic', sprite: 'bd_frost_0', interior: 'clinic' }, { role: 'hall', sprite: 'bd_frost_2' }, { role: 'home', sprite: 'bd_frost_1' }, { role: 'home', sprite: 'bd_frost_1' }, { role: 'home', sprite: 'bd_frost_1' }];
  if (p.authored === 'cinderkey') return [{ role: 'base', sprite: 'bd_ash_0', interior: 'warehouse' }, { role: 'home', sprite: 'bd_ash_2' }, { role: 'home', sprite: 'bd_ash_1' }, { role: 'store', sprite: 'bd_ash_0', interior: 'warehouse' }, { role: 'home', sprite: 'bd_ash_2' }];
  if (p.authored === 'mosschoir') return [{ role: 'temple', sprite: 'bd_fungal_2' }, { role: 'home', sprite: 'bd_fungal_0' }, { role: 'home', sprite: 'bd_fungal_1' }, { role: 'home', sprite: 'bd_fungal_0' }, { role: 'home', sprite: 'bd_fungal_1' }];
  if (p.authored === 'halden') return [{ role: 'home', sprite: 'bd_city_1' }, { role: 'home', sprite: 'bd_city_0' }, { role: 'home', sprite: 'bd_city_1' }, { role: 'home', sprite: 'bd_city_0' }, { role: 'home', sprite: 'bd_city_1' }];
  if (p.authored === 'archive') return [{ role: 'archive', sprite: 'bd_glass_0', interior: 'stone' }, { role: 'home', sprite: 'bd_glass_1' }];
  if (p.authored === 'zero' || p.bare) return [];
  return out;
}

export function generate(p: WorldProfile): GameMap {
  const root = new Rng(hash32(p.seed, 0x57a7e)), r = root.fork('layout');
  const SIZE = p.size, m = new GameMap('world', SIZE, SIZE, p.authored === 'zero' ? 'zero' : p.biome);
  m.profile = p;
  const SLICK = (q: Biome) => q === 'frost' || q === 'glass';
  m.slick = SLICK(p.biome);
  if (p.second) {
    const sr = root.fork('seam');
    m.tiles2 = p.second; m.slick2 = SLICK(p.second);
    m.seam = { a: sr.range(0, 6.28), off: sr.range(-0.7, 0.7), patchy: sr.chance(0.35), s: sr.int(1, 60000) };
  }
  const home = p.biome, pl = new Placer(), at = (x: number, y: number): Biome => (m.other(x, y) ? p.second! : home);
  landform(m, p, root.fork('land'));

  // Settlement: near the middle, on whatever side of the water has room.
  const c: Pt = p.landform === 'river' ? { x: SIZE / 2 - 7, y: SIZE / 2 - 6 } : p.landform === 'ring' ? { x: SIZE / 2, y: SIZE / 2 - 25 } : { x: SIZE / 2 + r.int(-5, 5), y: SIZE / 2 + r.int(-5, 5) };
  const hs = houses(p);
  disc(m, c, hs.length ? 15 : 7, T_GROUND, root.seed);
  disc(m, c, p.state === 'hermit' ? 2 : 3.6, T_PATH, root.seed + 3);
  m.centre = { x: c.x * TILE, y: c.y * TILE };

  // Spawn: at the edge of land, looking in.
  let sp: Pt = { x: c.x, y: c.y + 26 };
  for (let i = 0; i < 60; i++) {
    const a = r.range(0.15, 0.85) * Math.PI, q = { x: Math.round(c.x + Math.cos(a) * 27), y: Math.round(c.y + Math.sin(a) * 25) };
    if (q.x > 9 && q.y > 9 && q.x < SIZE - 9 && q.y < SIZE - 9 && m.c(q.x, q.y) === T_GROUND) { sp = q; break; }
  }
  sp.x = Math.max(9, Math.min(SIZE - 9, sp.x));
  sp.y = Math.max(9, Math.min(SIZE - 9, sp.y));
  disc(m, sp, 3.4, T_GROUND);
  carve(m, sp, c, r.fork('trail0'), 1);
  m.spawn = { x: sp.x * TILE + 16, y: sp.y * TILE + 16 };

  // Points of interest, far from each other and from town.
  const spots: Pt[] = [];
  p.pois.forEach((kind, i) => {
    const rr = r.fork('poi' + i);
    // A statue belongs in the middle of the people who paid for it.
    if (kind === 'statue') { m.pois.push({ i, kind, x: c.x * TILE + 6, y: c.y * TILE - 86, r: 150, tag: `poi${i}` }); return; }
    let best: Pt | null = null, bs = -1;
    for (let t = 0; t < 70; t++) {
      const q = { x: rr.int(10, SIZE - 10), y: rr.int(12, SIZE - 9) };
      if (d2(q, c) < 24 || d2(q, sp) < 13) continue;
      const land = m.c(q.x, q.y) !== T_LIQUID ? 10 : 0, sc = Math.min(30, ...spots.map((s) => d2(s, q)), 30) + land;
      if (sc > bs) { bs = sc; best = q; }
    }
    if (!best) best = { x: 14 + i * 10, y: 14 };
    spots.push(best);
    disc(m, best, kind === 'den' || kind === 'vault' || kind === 'garage' ? 6.4 : 5, T_GROUND, root.seed + i);
    carve(m, best, d2(best, sp) < d2(best, c) ? sp : c, rr, 1, kind === 'coldcamp' || kind === 'grave' ? 0.75 : 0.5);
    m.pois.push({ i, kind, x: best.x * TILE, y: best.y * TILE, r: 150, tag: `poi${i}` });
  });
  legalise(m);

  // Buildings on a loose ring, doors south, each with its own path.
  const taken: { x: number; y: number }[] = [];
  hs.forEach((h, i) => {
    const rr = r.fork('house' + i);
    let pos: Pt | null = null;
    for (let t = 0; t < 160 && !pos; t++) {
      const a = (i / hs.length) * Math.PI * 2 - Math.PI / 2 + rr.range(-0.5, 0.5) * (1 + t / 80), d = rr.range(8, 11.5) + t / 26;
      const q = { x: c.x + Math.cos(a) * d * 1.2, y: c.y + Math.sin(a) * d - (Math.sin(a) > 0 ? -2.4 : 0) };
      if (taken.some((o) => Math.abs(o.x - q.x) < 8.4 && Math.abs(o.y - q.y) < 7.4)) continue;
      if (Math.abs(q.x - c.x) < 5 && q.y > c.y - 3 && q.y < c.y + 8.5) continue;
      if (q.x < 8 || q.y < 9 || q.x > SIZE - 8 || q.y > SIZE - 5) continue;
      pos = q;
    }
    if (!pos) return;
    taken.push(pos);
    const X = Math.round(pos.x) * TILE, Y = Math.round(pos.y) * TILE;
    disc(m, { x: X / TILE, y: Y / TILE - 1 }, 5, T_GROUND);
    const prop = m.add({ sprite: h.sprite!, x: X, y: Y, bw: 176, bh: 74, kind: 'building', building: m.buildings.length, tag: 'house' + i, light: p.state === 'lonely' ? undefined : { r: 110, c: '#ffbd66', dy: -34 } });
    for (let k = -90; k <= 90; k += 30) pl.put(X + k, Y - 30);
    m.buildings.push({ i: m.buildings.length, sprite: h.sprite!, x: X, y: Y, w: 176, doorX: X, doorY: Y + 14, role: h.role, interior: h.interior ?? INTERIOR_OF[p.arch], prop: prop.id });
    carve(m, { x: X / TILE, y: Y / TILE + 1 }, c, rr, 0);
  });
  legalise(m);

  const open = (x: number, y: number, pad: number) => {
    for (const [i, j] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]] as const) if (m.terrainAt(x + i, y + j) !== T_GROUND) return false;
    return true;
  };
  const put = (role: keyof typeof ROLE, x: number, y: number, o: Partial<Prop> = {}): Prop => {
    pl.put(x, y);
    const box: Partial<Record<keyof typeof ROLE, [number, number, Prop['kind']]>> = { rock: [40, 22, 'rock'], rocks: [30, 14, 'rock'], bush: [28, 14, 'deco'], log: [44, 14, 'rock'], stump: [26, 16, 'rock'], herb: [0, 0, 'node'], crystal: [26, 14, 'node'], scrap: [36, 18, 'node'], fence: [54, 10, 'fence'], lamp: [10, 8, 'light'], barrels: [38, 18, 'deco'], bench: [44, 14, 'deco'], signature: [40, 20, 'deco'] };
    const [bw, bh, kind] = box[role] ?? [0, 0, 'deco'], b = at(x, y), wild = ROLE[role] < 9;
    return m.add({ wild, sprite: pr(b, role), x, y, bw, bh, kind, flip: r.chance(0.5) && role !== 'fence' && !LETTERED.has(b), ...(role === 'lamp' ? { light: { r: 92, c: LAMP[b], dy: -44, flicker: true } } : {}), ...o });
  };

  // Village dressing.
  const vr = r.fork('dress');
  if (hs.length > 1 || p.state === 'hermit') {
    put('signature', m.centre.x - 74, m.centre.y - 34, { tag: 'signature' });
    if (p.state !== 'lonely') m.add({ sprite: 'lm_notice', x: m.centre.x + 86, y: m.centre.y - 40, bw: 46, bh: 12, kind: 'use', tag: 'board', label: 'Notice board', light: { r: 50, c: '#ffc36b', dy: -40 } });
    for (const h of m.buildings) {
      for (const s of [-1, 1]) {
        if (vr.chance(0.6)) put(vr.pick(['barrels', 'bench', 'bush', 'stump'] as const), h.x + s * vr.range(104, 116), h.y - vr.range(0, 14));
        if (vr.chance(0.55)) for (let k = 0; k < 3; k++) if (open(h.x + s * (120 + k * 58), h.y - 60, 20) && pl.free(h.x + s * (120 + k * 58), h.y - 60, 40)) put('fence', h.x + s * (120 + k * 58), h.y - 60);
      }
      const lx = h.x + (vr.chance(0.5) ? 62 : -62), ly = h.y + 34;
      if (pl.free(lx, ly, 30)) put('lamp', lx, ly, p.state === 'lonely' && vr.chance(0.6) ? { light: undefined } : {});
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, x = m.centre.x + Math.cos(a) * 168, y = m.centre.y + Math.sin(a) * 140;
      if (open(x, y, 12) && pl.free(x, y, 60)) put(i % 2 ? 'lamp' : 'bench', x, y);
    }
  }

  // Points of interest get their furniture and their trouble.
  const wildAt = (x: number, y: number) => BIOME_INFO[at(x, y)].wild;
  let gi = 0;
  // Two old numbers were drawn as if the Quiet had been there. The map stays as it was. Ordinary animals live in it.
  const hush = !!(p.hush || p.drawn), tame = (e: string) => (p.drawn ? BIOME_INFO[p.biome].wild[e.length % BIOME_INFO[p.biome].wild.length]! : e);
  const group = (enemy: string, n: number, x: number, y: number, rad: number, o: { tag?: string; elite?: boolean } = {}) => m.groups.push({ i: gi++, enemy, n, x, y, r: rad, ...o });
  const lm = (sprite: string, x: number, y: number, bw: number, bh: number, o: Partial<Prop> = {}) => { pl.put(x, y); pl.put(x - 40, y - 20); pl.put(x + 40, y - 20); return m.add({ sprite, x, y, bw, bh, kind: 'landmark', ...o }); };
  const chest = (x: number, y: number, tag: string, tier: number, o: Partial<Prop> = {}) => { pl.put(x, y); return m.add({ sprite: tier > 1 ? 'pr_common_2' : 'pr_common_0', x, y, bw: 34, bh: 16, kind: 'chest', tag, label: 'Open', n: tier, ...o }); };
  for (const q of m.pois) {
    const rr = r.fork('fill' + q.i), { x, y } = q, t = q.tag;
    const foe = hush && rr.chance(0.5) ? tame(rr.pick(['shade', 'shadeling', 'hushhound'])) : rr.pick(wildAt(q.x, q.y)), b = at(q.x, q.y);
    switch (q.kind as PoiKind) {
      case 'crash': lm('lm_crash', x, y, 118, 44, { tag: t, label: 'Search the wreck', kind: 'use', light: { r: 80, c: '#66ffe3', dy: -40, flicker: true } }); chest(x + 84, y + 30, t + 'c', 1); group(foe, 2, x, y + 60, 70); break;
      case 'grotto':
        lm('lm_grotto', x, y - 10, 96, 38, { tag: t, light: { r: 130, c: '#4fe8d0', dy: -40 } });
        for (let i = 0; i < 5; i++) { const a = rr.range(0, 6.28), d = rr.range(56, 100); put('crystal', x + Math.cos(a) * d, y + 30 + Math.sin(a) * d * 0.7, { res: i < 1 ? 'rift' : CRYSTAL_OF[b], n: 2, label: 'Harvest', tag: `${t}n${i}`, light: { r: 40, c: '#4fe8d0', dy: -16 } }); }
        group(foe, 3, x, y + 50, 90); break;
      case 'camp':
        lm('lm_tent', x - 60, y - 26, 96, 34, { tag: t }); lm('lm_tent', x + 72, y - 14, 96, 34, { flip: true });
        m.add({ sprite: 'pr_common_4', x, y: y + 22, bw: 24, bh: 12, kind: 'light', light: { r: 120, c: '#ff9a4a', dy: -10, flicker: true } });
        chest(x + 6, y - 60, t + 'c', 2); group(p.state === 'cartel' ? 'gunner' : 'raider', 3 + (p.danger > 5 ? 1 : 0), x, y + 40, 80, { tag: 'camp' }); if (p.danger > 4) group(p.state === 'cartel' ? 'bruiser' : 'raider', 1, x, y, 40, { tag: 'camp', elite: true }); break;
      case 'den': lm('lm_den', x, y - 20, 140, 56, { tag: t }); group(p.authored === 'archive' ? 'wyrm' : p.authored === 'mosschoir' ? 'colossus' : APEX[b]!, 1, x, y + 60, 10, { tag: 'apex' }); chest(x - 86, y + 16, t + 'c', 2); break;
      case 'shrine': lm('lm_shrine', x, y, 60, 26, { tag: t, kind: 'use', label: 'Touch the shrine', light: { r: 90, c: '#66ffe3', dy: -44 } }); break;
      case 'vault':
        lm('lm_vault', x, y - 20, 126, 44, { tag: t, kind: 'use', label: 'Vault door' });
        for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28 + rr.range(0, 1), d = rr.range(120, 170), P = m.nearestFree(x + Math.cos(a) * d, y + 40 + Math.sin(a) * d * 0.8); lm('lm_pylon0', P.x, P.y, 28, 14, { tag: `${t}p${i}`, kind: 'use', label: 'Wake the pylon' }); }
        group(rr.chance(0.5) ? 'drone' : foe, 3, x, y + 90, 120); break;
      case 'monolith': lm('lm_monolith', x, y, 48, 24, { tag: t, kind: 'use', label: 'Read the stone', light: { r: 90, c: '#66ffe3', dy: -70 } }); break;
      case 'mast': lm('lm_mast', x, y, 40, 22, { tag: t, kind: 'use', label: 'Radio mast', light: { r: 50, c: '#ff5a4a', dy: -150, flicker: true } }); group('drone', 2, x, y + 40, 80); break;
      case 'relay': lm('lm_relay', x, y, 96, 46, { tag: t, kind: 'use', label: 'Relay tower' }); group(p.authored === 'halden' ? 'warden' : 'drone', p.authored === 'halden' ? 1 : 3, x, y + 90, 20, { tag: 'relay' }); break;
      case 'coldcamp': lm('lm_coldcamp', x, y, 60, 18, { tag: t, kind: 'use', label: 'Look at the camp' }); break;
      case 'grave': lm('lm_grave', x, y, 56, 16, { tag: t, kind: 'use', label: 'Read the stone' }); break;
      case 'caravan': lm('lm_caravan', x, y, 130, 44, { tag: t, kind: 'use', label: 'Trade', light: { r: 90, c: '#ffc36b', dy: -50 } }); break;
      case 'well': put('signature', x, y, { tag: t, kind: 'use', label: 'Drop a coin' }); break;
      // --- stranger sights
      case 'ruins': lm('lm_ruins', x, y, 92, 40, { tag: t, kind: 'use', label: 'Old stairway', light: { r: 110, c: '#4fe8d0', dy: -20 } }); for (let i = 0; i < 3; i++) { const a = 0.6 + i * 0.95, X = x + Math.cos(a) * 128, Y = y + Math.sin(a) * 100; pl.put(X, Y); m.add({ sprite: `pr_deep_${[0, 1, 6][i]}`, x: X, y: Y, bw: 34, bh: 16, kind: 'rock' }); } group(rr.pick(['shadeling', foe]), 3, x, y + 90, 90); break;
      case 'arena': lm('lm_arena', x, y - 40, 104, 46, { tag: t, kind: 'use', label: 'The ring', light: { r: 100, c: '#ffc36b', dy: -40 } }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, X = x + Math.cos(a) * 150, Y = y + 60 + Math.sin(a) * 110; if (Math.abs(X - x) > 70 || Y > y) { pl.put(X, Y); if (i % 2) put('lamp', X, Y); } } break;
      case 'balloon': lm('lm_balloon', x, y, 44, 22, { tag: t, kind: 'use', label: 'Balloon', light: { r: 70, c: '#ffb45e', dy: -50 } }); break;
      case 'statue': lm('lm_statue', x, y, 48, 24, { tag: t, kind: 'use', label: 'Statue' }); for (const s of [-1, 1]) put('flower', x + s * 40, y + 10); break;
      case 'skull': lm('lm_skull', x, y, 108, 46, { tag: t, kind: 'use', label: 'Giant skull', light: { r: 80, c: '#ffcf75', dy: -50 } }); break;
      case 'wreck': lm('lm_wreck', x, y, 100, 40, { tag: t, kind: 'use', label: 'Shipwreck' }); chest(x + 90, y + 26, t + 'c', 1); group(foe, 2, x, y + 70, 70); break;
      case 'train': lm('lm_train', x, y, 112, 40, { tag: t, kind: 'use', label: 'Railway carriage', light: { r: 120, c: '#ffd28a', dy: -40 } }); break;
      case 'circus': lm('lm_circus', x, y, 100, 44, { tag: t, kind: 'use', label: 'The tent', light: { r: 120, c: '#ffc36b', dy: -50 } }); m.add({ sprite: 'pr_extra_6', x: x - 96, y: y + 34, bw: 30, bh: 16, kind: 'use', tag: t + 'f', label: 'Fortune machine', light: { r: 60, c: '#c69bff', dy: -30 } }); m.add({ sprite: 'pr_extra_7', x: x + 96, y: y + 30, bw: 30, bh: 16, kind: 'use', tag: t + 's', label: 'Strength tester' }); pl.put(x - 96, y + 34); pl.put(x + 96, y + 30); break;
      case 'observatory': lm('lm_observatory', x, y, 84, 40, { tag: t, kind: 'use', label: 'Telescope', light: { r: 80, c: '#9fd0ff', dy: -60 } }); break;
      case 'clock': lm('lm_clock', x, y, 60, 32, { tag: t, kind: 'use', label: 'Clock tower', light: { r: 90, c: '#ffe0a0', dy: -80 } }); break;
      case 'treehouse': lm('lm_treehouse', x, y, 74, 34, { tag: t, kind: 'use', label: 'Small round door', light: { r: 90, c: '#ffcf75', dy: -30 } }); break;
      case 'dish': lm('lm_dish', x, y, 70, 34, { tag: t, kind: 'use', label: 'Fallen dish', light: { r: 50, c: '#ff5a4a', dy: -60, flicker: true } }); break;
      case 'arch': lm('lm_arch', x, y, 0, 0, { tag: t, kind: 'use', label: 'Crystal arch', light: { r: 150, c: '#66ffe3', dy: -50 } }); for (const s of [-1, 1]) m.add({ sprite: '', x: x + s * 38, y, bw: 20, bh: 16, kind: 'landmark' }); break;
      case 'fireside': lm('lm_fireside', x, y, 74, 30, { tag: t, kind: 'use', label: 'Sit by the fire', light: { r: 160, c: '#ff9a4a', dy: -24, flicker: true } }); break;
      case 'market': lm('lm_market', x, y, 112, 40, { tag: t, kind: 'use', label: 'Travelling market', light: { r: 110, c: '#ffc36b', dy: -44 } }); break;
      case 'hand': lm('lm_hand', x, y, 74, 34, { tag: t, kind: 'use', label: 'Stone hand', light: { r: 80, c: '#c8ff9a', dy: -60 } }); break;
      case 'garage': {
        const G = m.add({ sprite: 'bd_city_2', x, y: y - 10, bw: 176, bh: 74, kind: 'building', building: m.buildings.length, tag: t });
        for (let k = -90; k <= 90; k += 30) pl.put(x + k, y - 40);
        m.buildings.push({ i: m.buildings.length, sprite: 'bd_city_2', x, y: y - 10, w: 176, doorX: x, doorY: y + 4, role: 'garage', interior: 'garage0', prop: G.id });
        break;
      }
    }
    for (let i = 0; i < 4; i++) { const a = rr.range(0, 6.28), X = x + Math.cos(a) * rr.range(110, 150), Y = y + Math.sin(a) * rr.range(100, 140); if (open(X, Y, 14) && pl.free(X, Y, 44)) put(rr.pick(['rock', 'rocks', 'stump', 'log'] as const), X, Y); }
  }

  // Resources scale with richness.
  const nr = r.fork('nodes'), area = (SIZE / 96) ** 2, want = Math.round(30 * p.richness * area * (p.law === 'garden' || p.law === 'bounty' ? 1.5 : 1));
  for (let i = 0, t = 0; i < want && t < 1500 * area; t++) {
    const x = nr.range(4, SIZE - 4) * TILE, y = nr.range(4, SIZE - 4) * TILE;
    if (!open(x, y, 14) || !pl.free(x, y, 70) || Math.hypot(x - m.centre.x, y - m.centre.y) < 260) continue;
    const b = at(x, y), k = nr.weighted<'herb' | 'crystal' | 'scrap'>([['herb', p.law === 'garden' ? 14 : p.res.includes('herb') ? 5 : 3], ['crystal', p.res.includes('rift') ? 4 : 3], ['scrap', b === 'city' || b === 'ash' || b === 'neon' ? 5 : 3]]);
    const res = k === 'herb' ? 'herb' : k === 'crystal' ? (p.res.includes('rift') && nr.chance(0.35) ? 'rift' : CRYSTAL_OF[b]) : nr.pick(['scrap', 'screws', 'copper', 'scrap']);
    put(k, x, y, { res, n: k === 'scrap' && res === 'screws' ? 5 : nr.int(1, 3), label: k === 'herb' ? 'Pick' : k === 'crystal' ? 'Harvest' : 'Salvage', tag: 'n' + i, ...(k === 'crystal' ? { light: { r: 34, c: LAMP[b], dy: -14 } } : {}) });
    i++;
  }

  // Wild cover: thick forest, thin meadow, and tight borders so the edge of the map feels natural.
  const fr = r.fork('wild'), dens = { valley: 0.5, plain: 0.6, island: 0.56, river: 0.55, ring: 0.55, archipelago: 0.52, spiral: 0.55, delta: 0.52, lakes: 0.55, causeway: 0.56 }[p.landform] - (p.law === 'garden' ? 0.07 : 0);
  const treeSprite = (x: number, y: number) => `tr_${at(x, y)}_${fr.weighted([[0, 5], [1, 4], [2, 2]] as const)}`;
  for (let gy = 1; gy < SIZE / 2; gy++) for (let gx = 1; gx < SIZE / 2; gx++) {
    const x = (gx * 2 + fr.range(-0.8, 0.8)) * TILE, y = (gy * 2 + fr.range(-0.8, 0.8)) * TILE;
    const edge = Math.min(x, y, m.pw - x, m.ph - y) / TILE, dc = Math.hypot(x - m.centre.x, y - m.centre.y) / TILE;
    if (!open(x, y, 18) || !pl.free(x, y, 46)) continue;
    const near = m.pois.some((q) => Math.hypot(q.x - x, q.y - y) < 150) || Math.hypot(m.spawn.x - x, m.spawn.y - y) < 100;
    const f = fbm(root.seed + 77, x / 420, y / 420), hides = Math.abs(x - m.spawn.x) < 90 && y > m.spawn.y - 20 && y < m.spawn.y + 170;
    if (hides) continue;
    if (edge < 5 || (f > dens && dc > 15 && !near && fr.chance(0.86))) {
      pl.put(x, y);
      { const sprite = treeSprite(x, y), turn = fr.chance(0.5); m.add({ wild: true, sprite, x, y, bw: 26, bh: 14, kind: 'tree', flip: turn && !sprite.includes('neon'), scale: 1 }); }
    } else if (fr.chance(0.42)) {
      const role = fr.weighted<keyof typeof ROLE>([['tuft', 9], ['flower', 6], ['bush', 4], ['rocks', 3], ['reeds', 3], ['rock', dc > 14 ? 2 : 0], ['log', 1], ['stump', 1]]);
      if (dc < 7 && role !== 'tuft' && role !== 'flower') continue;
      put(role, x, y);
    }
  }
  // Shore reeds.
  for (let i = 0; i < 130; i++) {
    const x = fr.range(3, SIZE - 3) * TILE, y = fr.range(3, SIZE - 3) * TILE;
    if (m.terrainAt(x, y) === T_GROUND && m.terrainAt(x + 40, y) + m.terrainAt(x - 40, y) + m.terrainAt(x, y + 40) === T_LIQUID && pl.free(x, y, 34)) put('reeds', x, y);
  }

  // Wildlife packs away from town, and harmless animals anywhere.
  const er = r.fork('foes'), packs = Math.round((p.state === 'lonely' ? 9 : 7 + p.danger / 3) * area);
  for (let i = 0, t = 0; i < packs && t < 600; t++) {
    const x = er.range(8, SIZE - 8) * TILE, y = er.range(8, SIZE - 8) * TILE;
    if (!open(x, y, 20) || Math.hypot(x - m.centre.x, y - m.centre.y) < 640 || Math.hypot(x - m.spawn.x, y - m.spawn.y) < 420) continue;
    if (m.groups.some((g) => Math.hypot(g.x - x, g.y - y) < 330)) continue;
    const kind = hush && er.chance(0.5) ? tame(er.pick(['shade', 'shadeling', 'hushhound'])) : er.pick(wildAt(x, y));
    group(kind, er.int(2, p.danger > 5 ? 4 : 3), x, y, 90, { elite: p.danger > 3 && er.chance(0.12) });
    i++;
  }
  for (let i = 0; i < 12 * area; i++) {
    const x = er.range(8, SIZE - 8) * TILE, y = er.range(8, SIZE - 8) * TILE;
    if (open(x, y, 10) && !hush) m.passive.push({ sprite: er.pick(PASSIVE[at(x, y)]!), x, y });
  }
  m.rebuildSolid();
  // Nothing important may start inside something else.
  const s0 = m.nearestFree(m.spawn.x, m.spawn.y, 9);
  m.spawn = s0;
  for (const bd of m.buildings) { const q = m.nearestFree(bd.doorX, bd.doorY + 6, 7); bd.doorX = q.x; bd.doorY = q.y; }
  return m;
}
