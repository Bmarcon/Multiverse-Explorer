// One number a day that everybody gets. Nothing is fetched: it’s only the date, put through the same dice as everything else.
import { Rng, hash32 } from '../engine/rng.ts';
import { ordinary } from './surveybook.ts';
import { profile } from '../world/profile.ts';
import { sealsOf } from '../world/sealed.ts';
import { G } from './game.ts';
import * as S from './state.ts';

export const today = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const kept = new Map<string, number>();
/** Somewhere with a law of its own, somebody to talk to and something shut, whoever you are and whatever you’ve got. */
export function dailyOf(day = today()): number {
  const had = kept.get(day); if (had !== undefined) return had; let k = 0x811c9dc5; for (const c of day) k = Math.imul(k ^ c.charCodeAt(0), 0x01000193);
  const r = new Rng(hash32(k, 0xda11)); let n = r.int(10000, 99999); for (let t = 0; t < 4000; t++) { const p = profile(n); if (ordinary(n) && p.law && p.people > 2 && p.danger < 8 && p.pois.length > 3 && sealsOf(p).length) break; n = r.int(10000, 99999); }
  kept.set(day, n); return n;
}
export function initDaily(): void {
  G.hooks.enter.push(() => { const s = G.save, t = today(); if (G.kind !== 'world' || G.resumed || s.story.daily === t || G.seed !== dailyOf(t)) return; s.story.daily = t; s.story.dailies = Number(s.story.dailies ?? 0) + 1; G.gain('credits', 60 + Math.min(10, Number(s.story.dailies)) * 5); G.fame(3); G.toast('Today’s number. Somebody else is here, too, somewhere', 242); S.log(s, `Today’s number, with everybody else. ${G.prof!.name}, ${G.seed}.`); });
}
