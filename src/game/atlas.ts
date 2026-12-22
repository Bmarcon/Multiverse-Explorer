// Every number you know, what you call it, and how to find it again.
import { BIOME_INFO, LAWS, MAX_SEED } from '../world/profile.ts';
import { G } from './game.ts';
import { called } from './home.ts';
import * as S from './state.ts';

export interface Entry { seed: number; name: string; real: string; own: boolean; been: boolean; fav: boolean; note: string; mark: string; terrain: string; law: string; day: number }
const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, '\'');
/** What you know about one number. Terrain and law are only there if you have stood in it, or the scanner could tell you. */
export function entry(s: S.Save, seed: number): Entry {
  const w = s.worlds[seed], p = G.profile(seed), been = !!w?.visits, sure = been || S.scanLevel(s) >= 1, own = !!w?.name && w.name !== p.name;
  return { seed, name: called(seed), real: p.name, own, been, fav: !!w?.fav, note: w?.note ?? '', mark: s.marks[seed] ?? '', day: w?.lastDay ?? 0,
    terrain: sure ? [p.biome, p.second].filter((b) => !!b).map((b) => BIOME_INFO[b!].label).join(', ') : '', law: p.law && sure ? (been ? LAWS[p.law].label : LAWS[p.law].scan) : '' };
}
/** Favourites, then wherever you were last. Numbers you have only been told about come after. */
export function atlas(s = G.save): Entry[] {
  const at = new Map(s.dialled.map((n, i) => [n, i] as const)), all = new Set([...s.dialled, ...Object.keys(s.marks).map(Number), ...Object.values(s.worlds).filter((w) => w.visits > 0 || w.note || w.fav || w.name).map((w) => w.seed)]);
  return [...all].filter((n) => Number.isInteger(n) && n >= 0 && n <= MAX_SEED).map((n) => entry(s, n)).sort((a, b) => Number(b.fav) - Number(a.fav) || Number(b.been) - Number(a.been) || b.day - a.day || (at.get(b.seed) ?? -1) - (at.get(a.seed) ?? -1));
}
/** Every word has to be somewhere: in the number, either name, the terrain, the law or your own note. */
export function search(l: Entry[], q: string): Entry[] {
  const words = plain(q).split(/[\s,·]+/).filter(Boolean); if (!words.length) return l;
  const hit = (e: Entry): [string, string] => [String(e.seed), plain([e.name, e.real, e.terrain, e.law, e.note, e.mark, e.fav ? 'favourite' : ''].join(' \n '))];
  return l.filter((e) => { const [n, t] = hit(e); return words.every((w) => (/^\d+$/.test(w) ? n.startsWith(w) || n.includes(w) && w.length > 1 || t.includes(w) : t.includes(w))); });
}
const tidy = (t: string, max: number) => t.replace(/\s+/g, ' ').trim().slice(0, max).trim();
/** An empty name, or the one it already had, takes yours off again. */
export function rename(s: S.Save, seed: number, t: string): void { const d = S.delta(s, seed), v = tidy(t, S.NAME_MAX); if (v && v !== G.profile(seed).name) d.name = v; else delete d.name; drop(s, seed); }
export function annotate(s: S.Save, seed: number, t: string): void { const d = S.delta(s, seed), v = tidy(t, S.NOTE_MAX); if (v) d.note = v; else delete d.note; drop(s, seed); }
export function favour(s: S.Save, seed: number): boolean { const d = S.delta(s, seed); if (d.fav) delete d.fav; else d.fav = 1; const on = !!d.fav; drop(s, seed); return on; }
/** A number you have never been to keeps no more room than your note about it. */
function drop(s: S.Save, seed: number): void { const w = s.worlds[seed]; if (w && !w.visits && !w.note && !w.name && !w.fav && !w.deeds?.length && !Object.keys(w.people).length && !Object.keys(w.flags).length && G.seed !== seed) delete s.worlds[seed]; }
