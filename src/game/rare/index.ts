// The numbers where the needle will not settle. Each kind lives in a file of its own, and this is all the rest of the game knows about them.
import { Rng, hash32 } from '../../engine/rng.ts';
import { findRare, type Rare } from '../../world/profile.ts';
import { later } from '../combat.ts';
import { G } from '../game.ts';
import * as S from '../state.ts';
import { log } from '../../story/lib.ts';
import type { RareDef } from './lib.ts';
import { midnight } from './midnight.ts';
import { mirror } from './mirror.ts';
import { sleeping } from './sleeping.ts';
import { still } from './still.ts';
import { backwards, hello } from './backwards.ts';
import { flooded, seaside } from './flooded.ts';
import { endless } from './endless.ts';
import { plainRules, rule, strangeHello, strangeSong } from './rules.ts';

/** Each is a file, a word in `Rare`, and a line here. New ones go on the end. */
export const RARE: Record<Rare, RareDef> = { midnight, mirror, sleeping, still, backwards, flooded, endless };
export const RARE_LIST = Object.values(RARE);
const here = (): RareDef | undefined => (G.kind === 'world' || G.kind === 'interior') && G.prof?.rare ? RARE[G.prof.rare] : undefined;

function arrive(): void {
  plainRules(); const r = here(); if (!r || G.kind !== 'world') return;
  const first = G.d!.visits === 1 && !G.resumed; r.lay(); r.tick(0);
  if (S.note(G.save, 'rare', r.id)) log(`${G.seed}. ${r.log}`);
  if (!first) return;
  later(0.9, () => { G.sfx(r.sound, undefined, undefined, r.pitch ?? 1); G.shake(3); G.ui.banner(r.name, r.sub); });
  later(4.2, () => { const a = G.actors.find((q) => q.ally && q.person && !q.hidden); if (a && !G.busy) a.say(r.aside[a.person!.id] ?? r.aside['*']!, 4); });
}
/** A relic that behaves like Midnight’s own light, wherever it is dark enough to need one. */
function lantern(): void {
  if (!G.wears('lantern') || G.prof?.rare === 'midnight' && G.kind === 'world') return;
  const black = G.kind === 'under' || G.kind === 'world' && G.night; if (!black) return;
  const p = G.player; rule.lamp = 118; rule.lights = p.act === 'idle' && G.combatT < 3.5 ? [{ x: p.x, y: p.y, r: 72 }] : [];
}
/** Ladle hears about one of each, sooner or later, for this save alone. */
export function hearsay(s: S.Save): { kind: Rare; seed: number; t: string } | undefined {
  const been = Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length, told = RARE_LIST.filter((r) => s.story['heard:' + r.id]).length;
  if (s.act < 2 || been < 14 + told * 7) return undefined;
  const r = new Rng(hash32(s.zero, 0x4a55)).shuffle([...RARE_LIST]).find((q) => !s.codex.rare.includes(q.id) && !s.story['heard:' + q.id]); if (!r) return undefined;
  const seed = findRare(new Rng(hash32(hash32(s.zero, s.born | 0), RARE_LIST.indexOf(r) + 0x90)), r.id, (p) => p.danger <= 6 && p.seed !== s.zero && !s.plain?.includes(p.seed), 1000, 99999);
  return { kind: r.id, seed, t: r.hearsay.replace('{s}', String(seed)) };
}
export function initRare(): void {
  G.hooks.enter.push(arrive); G.hooks.road.push(arrive);
  G.hooks.end.push(() => { plainRules(); for (const r of RARE_LIST) r.end?.(); });
  G.hooks.tick.push((dt) => { const big = rule.big; plainRules(); rule.big = big; const r = here(); if (r) { if (G.kind === 'interior') r.indoors?.(); else r.tick(dt); } lantern(); });
  strangeHello.f = (a) => (rule.back && G.prof?.rare === 'backwards' && !a.person?.story && !a.ally ? hello(a) : G.prof?.rare === 'flooded' && !a.person?.story && !a.ally ? seaside(a) : undefined);
  strangeSong.f = () => { const r = here(); return r && G.kind === 'world' && !r.over() ? r.song : undefined; };
}
export { rareOf } from '../../world/profile.ts';
export { moments } from './still.ts';
export { grown } from './backwards.ts';
export { shore } from './flooded.ts';
export { roadway } from './endless.ts';
