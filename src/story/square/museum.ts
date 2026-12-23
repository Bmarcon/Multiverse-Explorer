// The museum: what there is to show, what Pell has already put out, and the plinths he ordered first.
import { CASES, PELL, type Piece } from '../../content/square.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import { by, log, st, tell } from '../lib.ts';

/** Whether you have done what a card is about. */
export const EARNED: Record<string, (s: S.Save, id: string) => boolean> = {
  m: (s, id) => !!s.myst?.[id]?.done,
  l: (s, id) => s.relics.includes(id) || s.weapons.some((w) => w.id === id),
  p: (s, id) => s.codex.rare.includes(id) && Object.values(s.worlds).some((w) => w.visits > 0 && !!w.flags[{ midnight: 'dawn', mirror: 'mirror', sleeping: 'woke' }[id] ?? ''] || id === 'sleeping' && !!w.flags.sat),
  g: (s, id) => (s.codex.bosses[id] ?? 0) > 0,
};
const ALL = (): Piece[] => CASES.flatMap((c) => c.pieces);
export const earned = (s: S.Save, id: string): boolean => !!EARNED[id.slice(0, id.indexOf('.'))]?.(s, id.slice(id.indexOf('.') + 1));
export const out = (s: S.Save): string[] => { const l = s.museum ?? []; return ALL().filter((p) => l.includes(p.id)).map((p) => p.id); };
/** Things you have done that he has not been told about. */
export const fresh = (s: S.Save): Piece[] => ALL().filter((p) => p.name && !s.museum?.includes(p.id) && earned(s, p.id));
/** Plinths he has ordered. Nobody is told about a case that has nothing to go in it yet. */
export const cases = (): typeof CASES => CASES.filter((c) => c.pieces.length);
export const total = (): number => ALL().length;
export const half = (s: S.Save): boolean => out(s).length * 2 >= total();
export function unveil(s: S.Save): Piece[] { const l = fresh(s); if (l.length) s.museum = [...(s.museum ?? []), ...l.map((p) => p.id)].slice(0, S.MUSEUM_MAX); return l; }

STORY.pell = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a); if (s.pell) return undefined; s.pell = 1; a.mem!.met = true;
    for (const t of PELL.first) await say(t); return 'menu';
  },
  greet: () => PELL.greet[S.day(G.save) % PELL.greet.length],
  topics: (a): Topic[] => {
    const s = G.save, say = by(a), l = fresh(s), out0: Topic[] = [];
    out0.push({ t: l.length ? 'I’ve brought you something' : 'Anything you’re short of?', tag: l.length ? 'quest' : 'ask', run: async () => {
      if (!l.length) { await say(out(s).length === total() ? PELL.greet[1]! : PELL.none); return; }
      const was = half(s), n = Number(st().pellN ?? 0); st().pellN = n + 1; await say(PELL.some[n % PELL.some.length]!); unveil(s); G.ui.endTalk(); G.sfx('level');
      for (const p of l.slice(0, 3)) await tell(`He writes a card for it. “${p.name}. ${p.card}”`);
      if (l.length > 3) await tell(`He writes ${l.length - 3} more, and gets ink on his cuff.`);
      log(l.length === 1 ? `There’s a card in the museum that says “${l[0]!.name}”. My name’s on it, in small letters, after “carried in by”.` : `Pell’s put out ${l.length} new cards at the museum. They all say who carried it in.`);
      dressed.f();
      if (out(s).length === total()) for (const t of PELL.all) await say(t); else if (!was && half(s)) await say(PELL.half);
    } });
    out0.push({ t: 'Why a museum?', tag: 'talk', run: async () => { for (const t of PELL.why) await say(t); } });
    if (out(s).length < total()) out0.push({ t: 'There’s a lot of empty plinths', tag: 'talk', run: async () => { await say(PELL.empty); } });
    return out0;
  },
};
/** Puts new things in their cases while you are standing there. */
export const dressed = { f: (): void => {} };
