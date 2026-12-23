// Putting two weapons side by side, and putting a bag in order.
import { ITEMS } from '../content/items.ts';
import { WEAPONS, mkMul } from '../content/weapons.ts';
import * as S from './state.ts';

export interface Figure { name: string; value: number; show: string; /** Lower is better. */ low?: boolean }
const paces = (px: number) => Math.round(px / 1.6) / 10;
/** The things about a weapon that have a number. */
export function figures(id: string, mk: number): Figure[] {
  const w = WEAPONS[id]!, n = w.shot?.count ?? 1, dmg = Math.round(w.dmg * mkMul(mk)), far = paces(w.shot ? w.shot.speed * w.shot.life : w.reach), sec = Math.round((dmg * n) / w.rate);
  return [
    { name: 'Damage', value: dmg * n, show: n > 1 ? `${dmg} × ${n}` : String(dmg) },
    { name: 'Each second', value: sec, show: String(sec) },
    { name: 'Reach', value: far, show: `${far} paces` },
    { name: 'Energy', value: w.energy, show: w.energy ? `${w.energy} a shot` : 'None', low: true },
  ];
}
/** What is in your hand, unless it is the thing you are looking at. */
export function held(s: S.Save, not?: string): S.Save['weapons'][number] | undefined { const id = s.hands[s.hand]; return id && id !== not ? s.weapons.find((w) => w.id === id) : undefined; }
/** How far each figure is from what you are holding. A plus is always written as a plus, whatever colour it is. */
export function versus(s: S.Save, id: string, mk: number): { than: string; by: { name: string; diff: number; good: boolean }[] } | undefined {
  const q = held(s, id); if (!q) return undefined; const a = figures(id, mk), b = figures(q.id, q.mk);
  return { than: WEAPONS[q.id]!.name, by: a.map((f, i) => { const diff = Math.round((f.value - b[i]!.value) * 10) / 10; return { name: f.name, diff, good: f.low ? diff < 0 : diff > 0 }; }) };
}
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : 'same');

const KIND = ['use', 'mat', 'gift', 'key'], AT = new Map(Object.keys(ITEMS).map((id, i) => [id, i]));
const rank = (x: S.Slot) => KIND.indexOf(ITEMS[x.id]!.kind) * 1000 + AT.get(x.id)!;
/** Like with like, and part stacks put together. Nothing is gained or lost by it. */
function heap(l: (S.Slot | null)[], max: (id: string) => number): S.Slot[] {
  const n = new Map<string, number>(); for (const x of l) if (x) n.set(x.id, (n.get(x.id) ?? 0) + x.n);
  return [...n].flatMap(([id, k]) => { const m = max(id), out: S.Slot[] = []; for (; k > 0; k -= m) out.push({ id, n: Math.min(m, k) }); return out; }).sort((a, b) => rank(a) - rank(b) || b.n - a.n);
}
/** The quick item stays in the slot your thumb expects it in. */
export function sortBag(s: S.Save): void {
  const at = s.quick ? s.bag.findIndex((x) => x?.id === s.quick) : -1, l = heap(s.bag, (id) => ITEMS[id]!.stack), k = at < 0 ? -1 : l.findIndex((x) => x.id === s.quick), pin = k < 0 ? null : l.splice(k, 1)[0]!;
  s.bag = s.bag.map((_, i) => (i === at && pin ? pin : l.shift() ?? null));
}
export function sortShelves(s: S.Save): void { s.locker = heap(s.locker, (id) => ITEMS[id]!.stack * 4); }
