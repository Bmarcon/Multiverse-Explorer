// Where one save stops and the next begins.
import { clearTimers, playerState, resetCombat } from './combat.ts';
import { backfill, milestones } from './deeds.ts';
import { G } from './game.ts';
import { mendQuests } from './quests.ts';
import { roster } from './places.ts';
import * as S from './state.ts';
import { RARES, rareOf, secretOf } from '../world/profile.ts';

/** Forgets everything that was only happening, so that none of it reaches the next save. What must be paid back is already written in the file. */
export function endSession(): void {
  for (const f of G.hooks.end) f();
  clearTimers();
  if (G.player) resetCombat(); else { G.recallT = -1; G.door = null; G.buffs = { stim: 0, cell: 0, stew: 0, dash: 0, cover: 0, phase: 0 }; }
  Object.assign(playerState, { shieldT: 9, step: 0, burstT: 0 });
  Object.assign(G, { waits: [], busy: 0, dead: false, talking: null, liveScene: false, ringOpen: false, hitstop: 0, slow: 0, minute: 0, combatT: 0, gloom: 0, autosaveT: 0, recallTo: -1, portal: null, look: null, meter: null, boss: null, target: null, deep: null, inside: null, outside: null, spawnedOut: null, shots: [], zones: [], teles: [], waves: [], fx: [], pickups: [], texts: [], actors: [], people: [], unsaved: false });
  G.cds.special = G.cds.item = G.cds.aid = G.cds.rift = G.cds.tool = 0; G.spawned.clear(); G.cam.focus = null; G.cam.shake = 0;
  G.forget();
}
type Face = { id: string; name: string; sprite: string; species: string; traits: readonly string[]; job: string; pitch: number; story?: string };
const same = (a: Face, b: Face) => a.id === b.id && a.name === b.name && a.sprite === b.sprite && a.species === b.species && a.job === b.job && Math.abs(a.pitch - b.pitch) < 1e-6 && [...a.traits].join() === [...b.traits].join();
/** Two memories of one person become one. A death or a promise in either is a death or a promise. */
function fold(h: S.PersonMem, o: S.PersonMem): void {
  h.rel = o.grudge || o.rel < 0 ? Math.min(h.rel, o.rel) : Math.max(h.rel, o.rel); h.fear = Math.max(h.fear, o.fear);
  for (const k of ['met', 'dead', 'anchor', 'grudge', 'locked', 'silenced', 'tip', 'stole', 'truth', 'asked'] as const) if (o[k]) h[k] = true;
  for (const k of ['talkDay', 'giftDay'] as const) if (o[k] !== undefined) h[k] = Math.max(h[k] ?? 0, o[k]!);
  h.card ??= o.card;
}
/** Repairs that need the world itself to be looked at, done once a save has been read. */
export function mend(s: S.Save): void {
  // From before some numbers were strange. Anywhere you have been, been sent or been told about stays exactly as you knew it.
  const told = [...Object.values(s.myst ?? {}), ...Object.values(s.hunts ?? {})].flatMap((r) => [...(r.seed === undefined ? [] : [r.seed]), ...(r.been ?? [])]), way = s.route ? [s.route.a, s.route.b, ...s.route.on, ...s.route.pack] : [];
  const knew = () => [...new Set([...Object.keys(s.worlds), ...Object.keys(s.marks), ...s.dialled, ...(s.ready ?? []), ...(s.cards ?? []), ...told, ...way, ...s.quests.flatMap((q) => [q.seed, q.toSeed ?? q.seed]), ...s.crew.flatMap((c) => (c.favour ? [c.favour] : []))].map(Number))];
  // Every time there’s a new sort of strange, it’s asked again about just that sort. The ones you’ve already got to know stay as strange as they were.
  const had = s.plain === undefined ? 0 : Number(s.story.kinds ?? 3);
  if (had < RARES.length) s.plain = [...new Set([...(s.plain ?? []), ...knew().filter((n) => { const k = rareOf(n); return !!k && RARES.indexOf(k) >= had; })])];
  s.story.kinds = RARES.length;
  // The same again, for the numbers people tell each other.
  if (!s.codex.secret) { s.plain = [...new Set([...knew().filter((n) => secretOf(n)), ...(s.plain ?? [])])]; s.codex.secret = []; }
  // Citadel neighbours and visitors used to be remembered as if they were somebody new.
  const there = s.worlds[-2]?.people ?? {};
  const home = (id: string) => { const o = S.origin(s, -2, id); if (o.seed === -2 || !there[id]) return; fold(S.mem(S.delta(s, o.seed), o.id), there[id]!); delete there[id]; };
  if (!s.story.crewfix) { oneEach(s); s.story.crewfix = 1; }
  for (const id of Object.keys(there)) home(id);
  for (const w of Object.values(s.worlds)) for (const m of Object.values(w.people)) if (m.moved) m.away = false;
  mendQuests(s);
  // Saves from before places kept a record of you: work out what they would have written down.
  for (const w of Object.values(s.worlds)) backfill(s, w);
  milestones(s);
}
/** A companion could once be asked to join again on every world they visited, and each time another of them moved in. */
function oneEach(s: S.Save): void {
  const lives = (f: Face, seed: number) => roster(seed).find((p) => p.id === f.id && same(f, p as Face)), real = (c: S.Companion) => c.seed >= 0 && !!lives(c, c.seed);
  // Somebody else's number was borrowed: forget what was written there under the wrong name, and let whoever really lives there come home.
  const clear = (seed: number, id: string, name: string, to: S.PersonMem) => {
    const m = s.worlds[seed]?.people[id]; if (!m) return;
    const card = m.card ? (JSON.parse(m.card) as { n: string }).n : '';
    m.away = false;
    if (card !== name || roster(seed).find((p) => p.id === id)?.name === name) return;
    if (m.anchor) to.anchor = true; to.rel = Math.max(to.rel, m.rel);
    delete m.card; delete m.anchor; delete m.met; delete m.talkDay; delete m.giftDay; if (!m.quest && !m.tip && !m.sided) m.rel = 0;
  };
  const source = (f: Face, not: number): number | undefined => {
    const c = s.crew.find((q) => q.seed !== not && same(q, f) && real(q)); if (c) return c.seed;
    const l = Object.values(s.worlds).filter((w) => w.seed >= 0 && w.seed !== not && w.people[f.id] && lives(f, w.seed)); return l.length === 1 ? l[0]!.seed : undefined;
  };
  for (const c of [...s.crew]) {
    if (!s.crew.includes(c)) continue;
    let g: S.Companion | undefined, at: number | undefined;
    if (c.story || real(c)) continue;                                        // named friends were never asked twice
    at = source(c, c.seed); if (at === undefined) continue; g = s.crew.find((q) => q !== c && q.seed === at && same(q, c));
    const was = `${c.seed}:${c.id}`, now = `${at}:${c.id}`, m = S.mem(S.delta(s, at), c.id);
    clear(c.seed, c.id, c.name, m);
    if (g) {
      // The favour that was finished counts. Failing that, the one that was promised first.
      if (!g.gift && (c.gift || !g.favour && c.favour)) { if (g.favour && g.favour !== c.favour && s.marks[g.favour]?.includes(c.name)) delete s.marks[g.favour]; g.favour = c.favour; g.gift = c.gift; g.told = c.told; g.named = c.named; }
      else if (c.favour && c.favour !== g.favour && s.marks[c.favour]?.includes(c.name)) delete s.marks[c.favour];
      g.trips = Math.max(g.trips ?? 0, c.trips ?? 0); s.crew = s.crew.filter((q) => q !== c);
    } else if (m.dead) s.crew = s.crew.filter((q) => q !== c);
    else { c.seed = at; m.away = true; delete m.moved; }
    if (s.active === was) s.active = now;
    const heard = s.story['fire:' + was]; if (typeof heard === 'string') { s.story['fire:' + now] ??= heard; delete s.story['fire:' + was]; }
  }
  // The same mistake, once it had been settled at the Citadel.
  for (const w of Object.values(s.worlds)) for (const [id, m] of Object.entries(w.people)) {
    if (!m.moved || w.seed < 0) continue;
    const f = JSON.parse(m.moved) as Face, face = { ...f, id }; if (!Array.isArray(f.traits) || lives(face, w.seed)) continue;
    const at = source(face, w.seed); if (at === undefined) continue;
    const h = S.mem(S.delta(s, at), id), copy = `m${w.seed}_${id}`, o = s.worlds[-2]?.people[copy];
    if (o) { fold(h, o); delete s.worlds[-2]!.people[copy]; }
    if (!h.moved && !S.crewAt(s, { seed: at, id })) { h.moved = JSON.stringify({ ...f, id: `m${at}_${id}` }); h.away = false; }
    delete m.moved; clear(w.seed, id, f.name, h);
  }
  if (!s.crew.some((c) => `${c.seed}:${c.id}` === s.active)) s.active = null;
}
