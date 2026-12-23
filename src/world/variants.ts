// Which version of a landmark stands here. Chosen on dice of its own, after the world has been made, and changes nothing about where anything is.
import { Rng, hash32 } from '../engine/rng.ts';
import { VARIANT, VERSIONS, lean } from '../content/variants.ts';
import type { GameMap } from './map.ts';
import type { PoiKind, WorldProfile } from './profile.ts';
import { themeOf } from './themes.ts';

export function versionOf(p: WorldProfile, i: number, kind: PoiKind): string | undefined {
  if (p.authored || p.secret || p.rare) return undefined;
  const l = VERSIONS[kind]; if (!l) return undefined;
  const r = new Rng(hash32(p.seed, 0x7a51 + i * 131)); return r.weighted([[undefined, 4] as const, ...l.map((q) => [q.id, lean(q, p)] as const)]);
}
/** What it is called when it turns up in a sentence. */
export const altName = (alt: string | undefined): string | undefined => (alt ? VARIANT[alt]?.name : undefined);
export function dressVersions(m: GameMap, p: WorldProfile): void {
  if (p.authored || p.secret || p.rare) return;
  for (const q of m.pois) {
    if (q.kind === 'ruins') { const s = m.byTag.get(q.tag), t = themeOf(p); if (s && t.door) s.sprite = t.door; continue; }
    const id = versionOf(p, q.i, q.kind), a = id && VARIANT[id]; if (!a) continue;
    // Camps, dens and grottoes never had a handle on them, so the thing itself is found by where it stands.
    const s = m.byTag.get(q.tag) ?? m.props.filter((x) => !x.gone && x.kind === 'landmark' && Math.hypot(x.x - q.x, x.y - q.y) < 60).sort((x, y) => Math.hypot(x.x - q.x, x.y - q.y) - Math.hypot(y.x - q.x, y.y - q.y))[0];
    if (!s) continue;
    s.sprite = 'lm_v_' + a.id; s.label = a.label; s.kind = 'use'; if (!s.tag) { s.tag = q.tag; m.byTag.set(q.tag, s); }
    if (a.light) s.light = { r: a.light[0], c: a.light[1], dy: a.light[2] }; else delete s.light;
    q.alt = a.id;
    // A numbered lock has no use for pylons, and neither has a door that’s already open.
    if (q.kind === 'vault') for (const k of [0, 1, 2]) { const y = m.byTag.get(`${q.tag}p${k}`); if (y) { y.gone = true; } }
    if (q.kind === 'circus') for (const k of ['f', 's']) { const y = m.byTag.get(q.tag + k); if (y) y.gone = true; }
  }
}
