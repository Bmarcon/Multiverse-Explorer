// Names on Ott's board. One at a time, for as long as it takes, and there's always somebody to go back to afterwards.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { guarded, manners } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { CITADEL, story } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { word, type Topic } from '../../game/talk.ts';
import { NOWHERE, more, type Task } from '../../game/track.ts';
import { ITEMS } from '../../content/items.ts';
import { tell } from '../lib.ts';
import { lay, onWay, own } from '../mysteries/lib.ts';
import { EARNED } from '../square/museum.ts';
import { pinned, type Card } from '../square/board.ts';
import { end, fighting, step } from './foes.ts';
export { begin, shine } from './foes.ts';
export { folk } from './lib.ts';
import { HUNT, find, folk, knows, rec, saw, type Hunt, type Rec, type Said, type Say } from './lib.ts';
import { eleven, marrow, quill, sabine } from './one.ts';
import { forget, gale, lamp, marshal, vane } from './two.ts';

/** The Vanes put their own card up, on the other board. */
export const HUNTS: Hunt[] = [quill, marrow, gale, lamp, sabine, eleven, marshal, vane];
for (const h of HUNTS) HUNT[h.id] = h;
const OTTS = HUNTS.filter((h) => h !== vane);
/** Days between one name coming down and the next going up. */
export const GAP = 2;
const going = (s = G.save): [Hunt, Rec][] => Object.entries(s.hunts ?? {}).flatMap(([k, r]): [Hunt, Rec][] => (HUNT[k] && !r.done ? [[HUNT[k]!, r]] : []));
/** The name that is up now and has not been taken. It stays the same one until you do something about it. */
export function offered(s = G.save): Hunt | undefined {
  if (s.act < 2 || !s.story.nine || going(s).some(([h]) => h !== vane)) return undefined; const kept = HUNT[String(s.story.hunt ?? '')]; if (kept && !rec(kept.id, s)) return kept;
  const last = Math.max(-9, ...OTTS.flatMap((h) => (rec(h.id, s)?.done ? [rec(h.id, s)!.day] : []))); if (S.day(s) - last < GAP) return undefined;
  const l = [OTTS[0]!, ...new Rng(hash32(s.born | 0, 0x4a17)).shuffle(OTTS.slice(1))], h = l.find((q) => !rec(q.id, s) && q.fits(s)); if (h) s.story.hunt = h.id; return h;
}
/** Every number in it is found now, so whoever it is, they are there and they are alive. */
export function take(h: Hunt, s = G.save): Rec | undefined {
  if (rec(h.id, s) || Object.keys(s.hunts ?? {}).length >= S.HUNTS_MAX) return undefined; const r: Rec = { at: 1, day: S.day(s), found: [], d: {} }; h.plan(r, s); (s.hunts ??= {})[h.id] = r; if (s.story.hunt === h.id) delete s.story.hunt;
  s.track = `h:${h.id}`; G.sfx('quest'); G.toast(`${h.title} · in your journal`, h.art); S.log(s, `Took a name off the board: ${h.who}.`); G.persist(); return r;
}
export const worth = (h: Hunt, r?: Rec): number => Math.round(h.pay * (r?.done ? h.share?.[r.done] ?? 1 : 1));
export const owing = (s = G.save): [Hunt, Rec][] => Object.entries(s.hunts ?? {}).flatMap(([k, r]): [Hunt, Rec][] => (HUNT[k]?.report && r.done && !r.d.paid ? [[HUNT[k]!, r]] : []));
async function report(h: Hunt, r: Rec, say: Say): Promise<void> {
  r.d.paid = 1; for (const t of h.report?.[r.done!] ?? []) await say(t); G.gain('credits', worth(h, r)); if (!h.share?.[r.done!]) { G.award('rift', 2); G.toast(`${worth(h, r)} credits · ${ITEMS.rift!.name} × 2`, 53); } else G.toast(`${worth(h, r)} credits`, 53); G.persist();
}

// ---- the page in the journal, and what the top of the screen says -------------------------------------------------------------------
export interface Page { id: string; title: string; lines: string[]; end?: string }
export function casebook(s = G.save): Page[] {
  return Object.entries(s.hunts ?? {}).flatMap(([id, r]): Page[] => { const h = HUNT[id]; if (!h) return []; const lines = r.found.flatMap((k) => { const q = h.notes[k]; return q ? [typeof q === 'string' ? q : q(r)] : []; }); return [{ id, title: h.title, lines: lines.length ? lines : [`Looking for ${h.who}.`], ...(r.done ? { end: h.ends[r.done] ?? '' } : {}) }]; }).sort((a, b) => (a.end ? 1 : 0) - (b.end ? 1 : 0) || s.hunts![b.id]!.day - s.hunts![a.id]!.day);
}
const NAME = (seed: number) => (seed === CITADEL ? 'The Citadel' : `${G.profile(seed).name} · ${seed}`);
const tasks = (): Task[] => [
  ...going().map(([h, r]): Task => { const at = h.at(r); return { id: `h:${h.id}`, title: h.title, goal: h.goal(r), note: at === undefined ? 'Nobody knows where. It’s in your journal.' : NAME(at), ready: false, seed: at ?? NOWHERE, icon: h.art, at: () => { const q = h.spot?.(r); return q ?? G.map.byTag.get('hunt:spot'); } }; }),
  ...owing().map(([h]): Task => ({ id: `h:${h.id}`, title: h.title, goal: 'Tell Ott how it went', note: NAME(CITADEL), ready: true, seed: CITADEL, icon: h.art, at: () => G.person('ott') })),
];

// ---- where you are -------------------------------------------------------------------------------------------------------------------
let busy = false;
/** Nobody is left to ask, but somebody wrote it all down first. */
function statements(h: Hunt, r: Rec, l: Said[]): void {
  lay('pr_myst_24', onWay(0.35), { label: 'Statements, in an envelope', bw: 28, bh: 10 }, async () => { await tell('Somebody went round and wrote it all down, before.'); for (const q of l) { for (const t of q.t) await tell(`“${t}”`); find(r, q.k); if (q.lie) { await tell(`That one’s been crossed out. Underneath: “Came back. Says: ${q.lie.t[q.lie.t.length - 1]}”`); find(r, q.lie.k); } } });
}
function arrive(): void {
  end(false); busy = false; forget(); if (G.kind !== 'world' || !G.prof) return; const h0 = G.seed; if (G.d?.flags.quiet) return;
  for (const h of HUNTS) { const r = rec(h.id); if (!r) continue; const n0 = G.map.props.length; h.lay?.(r, h0); if (!r.done && h.said && h.town?.(r) === h0 && !folk().length) statements(h, r, h.said(r)); if (!r.done && !h.spot) mark(G.map.props.slice(n0)); }
}
/** What the arrow points at, if there is one obvious thing: the first of whatever was put down. */
const mark = (l: { x: number; y: number; label?: string }[]): void => { const q = l.find((p) => p.label), a = G.actors.find((p) => p.tag === 'myst' && p.person && !p.gone); const at = a ?? q; if (at && !G.map.byTag.has('hunt:spot')) G.map.byTag.set('hunt:spot', at as never); };
function tick(dt: number): void {
  if (G.kind !== 'world' || G.dead) { if (fighting()) end(); return; } if (G.busy || busy) return;
  const a = step(dt); for (const [h, r] of going()) h.tick?.(r, dt);
  if (a) { const q = going().find(([h]) => h.held && a.def && (h.id === a.def.id || h.id === 'lamp' && a.def.id === 'bigmoth')); a.mode = 'script'; end(false); if (!q) { a.gone = true; return; } busy = true; void q[0].held!(q[1], a).finally(() => { busy = false; }); }
}
let spoke = 0;
function topics(a: Actor, say: Say): Topic[] {
  const out: Topic[] = []; if (!a.person || a.ally || a.tag === 'crew') return out;
  if (G.kind === 'citadel' && a.person.id === 'ott') { for (const [h, r] of owing()) out.push({ t: `About ${h.who}`, tag: 'quest', run: () => report(h, r, say) }); const h = offered(); if (h) out.push({ t: 'Whose is the new poster?', tag: 'quest', run: async () => { await say(NEW[h.id] ?? 'Read it yourself.'); await G.ui.open('board', { bounty: true }); } }); }
  for (const [h, r] of going()) {
    if (h.ask) out.push(...h.ask(r, a, say)); if (!h.said || h.town?.(r) !== G.seed || G.kind !== 'world' && G.kind !== 'interior' || a.person.story || a.from?.seed !== G.seed || a.person.job === 'child') continue;
    const l = h.said(r), mine = saw(a, l.length).map((i) => l[i]!), caught = mine.find((q) => q.lie && knows(r, q.k) && knows(r, q.lie.by) && !knows(r, q.lie.k));
    if (caught) out.push({ t: caught.lie!.ask, tag: 'quest', run: async () => { for (const t of caught.lie!.t) await say(t); find(r, caught.lie!.k); } });
    out.push({ t: `Ask about ${h.about}`, tag: 'quest', run: async () => {
      if (mine.length) { for (const q of mine) { if (q.lie && knows(r, q.lie.k)) { await say('I’ve told you. I’ve told you the real one.'); continue; } for (const t of q.t) await say(t); find(r, q.k); } return; }
      await say(h.none![spoke++ % h.none!.length]!); const next = l.findIndex((q) => !knows(r, q.k)), P = folk(), who = next >= 0 ? P[next % P.length] : undefined; if (who && who.id !== a.person!.id) await say(`Ask ${who.name}.`);
    } });
  }
  if (G.kind === 'world' && a.from?.seed === G.seed && !a.person.story) for (const h of HUNTS) { const r = rec(h.id); if (r?.done && r.d.a === G.seed) { const l = h.after[r.done]?.say ?? []; if (l.length) out.push({ t: `Any more of ${h.about ?? h.who}?`, tag: 'talk', run: async () => { await say(l[(S.day(G.save) + spoke++) % l.length]!); } }); } }
  return out;
}
/** What Ott says about each of them, going up. */
export const NEW: Record<string, string> = {
  quill: 'Con man. I’d go myself, only he sold me a boathouse in March.', marrow: 'That one’s not a person. Don’t go in a straight line.', gale: 'I’ve read it four times. Somebody’s nicked a weather.', lamp: 'Lamplighters. They’ve had a whip-round. They’re frightened, and they won’t say so.',
  sabine: 'Customs want her. There’s three people left in Customs, and they want her very much.', eleven: 'I don’t like that one. It says “do not talk to it”. I’ve never known that be good advice.', teague: 'There isn’t one. It’s facing the wall. Leave it facing the wall.',
};

export function initHunts(): void {
  more.push(tasks); G.hooks.enter.push(arrive); G.hooks.tick.push(tick);
  G.hooks.end.push(() => { end(false); busy = false; spoke = 0; forget(); });
  EARNED.w = (s, id) => !!s.hunts?.[id]?.done;
  const was = word.topics; word.topics = (a, say) => [...topics(a, say), ...was(a, say)];
  const keep = guarded.f; guarded.f = (p) => G.kind === 'world' && going().some(([h, r]) => h.town?.(r) === G.seed) && folk().slice(0, 3).some((q) => q.id === p.id) && !p.from || keep(p);
  const seen = manners.notice; manners.notice = (a) => { if (G.kind !== 'world' || !a.person || a.person.story || a.from?.seed !== G.seed || Math.random() > 0.25) return seen(a); const l = HUNTS.flatMap((h) => { const r = rec(h.id); return r?.done && r.d.a === G.seed ? h.after[r.done]?.say ?? [] : []; }).filter((t) => t.length < 60); return l.length ? l[Math.floor(Math.random() * l.length)] : seen(a); };
  // Two of them at a time, turn and turn about. They've got lives.
  const people = story.people; story.people = (seed, m) => { const l = people(seed, m); if (seed !== CITADEL) return l; const c = HUNTS.flatMap((h) => { const r = rec(h.id); return r?.done && h.people ? h.people(r).map(own) : []; }); if (!c.length) return l; const d = S.day(G.save); return [...l, ...[0, 1].slice(0, Math.min(2, c.length)).map((i) => { const p = c[(d + i) % c.length]!, q = m.nearestFree(...PITCH[i]!, 10); return { ...p, x: q.x, y: q.y }; })]; };
  pinned.push((s): Card[] => {
    const out: Card[] = [], r = rec('vane', s); if (!r && vane.fits(s)) out.push({ id: 'vane', t: vane.poster, note: 'Two cards on the one pin. Neither of them’s seen the other.', big: true, act: 'Take them both down', run: () => { take(vane, s); } });
    const h = offered(s); if (h) out.push({ id: 'poster', t: 'There’s a new name on Mr Kroll’s board. It isn’t one of the usual three.' });
    const l = HUNTS.flatMap((q) => { const k = rec(q.id, s); return k?.done && q.after[k.done] ? [q.after[k.done]!.card] : []; }); if (l.length) { const i = S.day(s) % l.length; out.push({ id: `a${i}`, t: l[i]! }); }
    return out;
  });
}
const T = 32, PITCH: [number, number][] = [[24.4 * T, 27.2 * T], [36 * T, 27.4 * T]];
