// A few things are true of every ordinary number, and always were. Nobody tells you. Somebody did write them down.
import { Rng, hash32 } from '../engine/rng.ts';
import type { GameMap } from './map.ts';
import { isListed, odd, type WorldProfile } from './profile.ts';

export type Lore = 'mirror' | 'thirteen' | 'twins' | 'stairs' | 'rounds';
export const LORES: Lore[] = ['thirteen', 'twins', 'mirror', 'rounds', 'stairs'];
export const isTrue = (l: Lore, n: number): boolean => {
  const t = String(n), d = [...t].map(Number); if (n < 100) return false;
  return l === 'mirror' ? t === [...t].reverse().join('') : l === 'thirteen' ? d.reduce((a, b) => a + b, 0) === 13 : l === 'twins' ? t.slice(-1) === t.slice(-2, -1) && !t.endsWith('0') : l === 'stairs' ? d.every((x, i) => !i || x > d[i - 1]!) : t.endsWith('00');
};
export const loreOf = (p: WorldProfile): Lore[] => (p.authored || p.secret || p.rare || isListed(p.seed) || odd(p.seed) ? [] : LORES.filter((l) => isTrue(l, p.seed)));
/** The next number along that reads the same both ways. */
export function nextMirror(n: number): number { for (let k = n + 1; k < n + 200000; k++) if (isTrue('mirror', k) && !isListed(k) && !odd(k)) return k; return 10001; }
const LOOKS: Record<Lore, [string, string, number]> = { mirror: ['lm_v_lonedoor', 'Door on the latch', 0.8], thirteen: ['pr_deep_1', 'Turned earth', 0.55], twins: ['lm_v_library', 'The pedlar', 0.8], stairs: ['lm_v_blank', 'Stone at the top of the stairs', 0.8], rounds: ['pr_common_2', 'Something left behind', 1] };
/** Puts them near the way in, where the note said. */
export function layNumbers(m: GameMap, p: WorldProfile): void {
  for (const l of loreOf(p)) {
    const r = new Rng(hash32(p.seed, 0x10e0 + LORES.indexOf(l))), far = l === 'stairs' ? 300 : 130;
    for (let t = 0; t < 160; t++) {
      const a = r.range(0, 6.283), d = far + t * 1.4, x = m.spawn.x + Math.cos(a) * d, y = m.spawn.y + Math.sin(a) * d * 0.8; if (m.blocked(x, y, 16) || m.wet(x, y) || m.props.some((q) => !q.gone && Math.abs(q.x - x) < q.bw / 2 + 44 && Math.abs(q.y - y) < 48) || m.buildings.some((b) => Math.hypot(b.doorX - x, b.doorY - y) < 80)) continue;
      const [sprite, label, scale] = LOOKS[l]; m.add({ sprite, x, y, bw: 0, bh: 0, scale, kind: 'use', tag: 'num:' + l, label, ...(l === 'thirteen' ? {} : { light: { r: 70, c: '#ffe9b8', dy: -20 } }) }); break;
    }
  }
}
