// What a thing in your bag is for, and where there is more of it. Read off the same tables the bench and the worlds use, so it can’t go out of date.
import { plural } from '../content/amounts.ts';
import { ENEMIES } from '../content/enemies.ts';
import { ITEMS, RECIPES } from '../content/items.ts';
import { CROP, DISHES } from '../content/kitchen.ts';
import { MAX_MK, UPGRADES, WEAPON_LIST, mkCost } from '../content/weapons.ts';
import { BIOMES, BIOME_INFO, type Biome } from '../world/profile.ts';
import { G } from './game.ts';
import { RARE } from './interact.ts';
import type { Save } from './state.ts';

/** Things lying about in any world at all. */
const COMMON = ['scrap', 'screws', 'copper', 'cloth', 'herb'];
/** Everything you could still make or improve with it, the most useful first: what you own, then what you can carry, then what you haven’t built. */
export function usesOf(s: Save, id: string): string[] {
  const own = WEAPON_LIST.flatMap((w) => { const q = s.weapons.find((x) => x.id === w.id); return q && q.mk < MAX_MK && mkCost(w.id, q.mk)[id] ? [`${w.name} Mark ${q.mk + 1}`] : []; });
  const kit = RECIPES.filter((r) => r.cost[id] && (!r.story || s.story[r.story])).map((r) => ITEMS[r.out]!.name);
  const ups = UPGRADES.filter((u) => u.cost[id] && !s.up[u.id] && (!u.story || s.story[u.story]) && (!u.needs || s.up[u.needs])).map((u) => u.name);
  const arms = WEAPON_LIST.filter((w) => !w.legend && w.cost[id] && !s.weapons.some((x) => x.id === w.id)).map((w) => w.name);
  const pot = DISHES.some((d) => d.of.includes(id)) ? ['cooking'] : [];
  return [...new Set([...own, ...kit, ...pot, ...ups, ...arms])];
}
/** The kinds of country it turns up in. Empty if it could be anywhere, or if it only comes off something that bites. */
export function landsOf(id: string): Biome[] { return CROP[id]?.from.length ? CROP[id]!.from : BIOMES.filter((b) => BIOME_INFO[b].res.includes(id) || RARE[b]!.includes(id)); }
/** Who drops it, out of the ones you have already met. */
const dropsOf = (s: Save, id: string) => Object.values(ENEMIES).filter((e) => !e.boss && s.codex.kills[e.id] && e.drops.some(([q, p]) => q === id && p >= 0.3)).map((e) => e.name);
/** The nearest place you have already been that has it, so you know which number to dial. */
export function knownFor(s: Save, id: string): { seed: number; name: string } | null {
  const l = landsOf(id); if (!l.length || COMMON.includes(id)) return null;
  for (const w of Object.values(s.worlds).filter((w) => w.visits > 0 && w.seed >= 0).sort((a, b) => b.lastDay - a.lastDay)) { const p = G.profile(w.seed); if (p.res.includes(id) || l.includes(p.biome)) return { seed: w.seed, name: p.name }; }
  return null;
}
const list = (l: string[], n: number) => { const a = l.slice(0, n), more = l.length - a.length; return more > 0 ? `${a.join(', ')} and ${more} more` : a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] ?? ''; };
export const useLine = (s: Save, id: string, n = 5) => list(usesOf(s, id), n);
export function findLine(s: Save, id: string): string {
  const l = landsOf(id).map((b) => BIOME_INFO[b].label.toLowerCase()), d = dropsOf(s, id).map(plural), k = knownFor(s, id), also = d.length ? ` Also dropped by ${list(d, 2)}.` : '';
  if (COMMON.includes(id)) return `Nearly every world.${also}`;
  if (id === 'geode') return 'Only on a route, in what other walkers couldn’t carry.';
  if (l.length) { const t = list(l, 4); return `${t[0]!.toUpperCase()}${t.slice(1)} worlds.${k ? ` You’ve been to one: ${k.name}, ${k.seed}.` : ''}${also}`; }
  return d.length ? `Dropped by ${list(d, 2)}.` : ENEMIES.shade!.drops.some(([q]) => q === id) ? 'Worlds the Quiet has been to.' : 'Shops, chests and guardians.';
}
