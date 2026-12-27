// The survey desk: somebody wants to know about a place, and only you can go and look.
import { dist } from '../engine/math.ts';
import { DESK, HEARSAY, IDLE, LAST, SCRIPT, THANKS, WHO } from '../content/surveys.ts';
import { FINDS } from '../content/finds.ts';
import type { SealKind } from '../world/sealed.ts';
import type { PoiKind } from '../world/profile.ts';
import type { Actor } from './actor.ts';
import { G } from './game.ts';
import { CITADEL } from './places.ts';
import { giveRelic, pickRelic } from './relics.ts';
import * as S from './state.ts';
import { OPEN_MAX, LOG_MAX, answers, fits, made, nearest, owned, scripted, sealIn, sentence, sweep, type Survey, type Surveys } from './surveybook.ts';
import { STORY, word, type Topic } from './talk.ts';
import { NOWHERE, more, type Task } from './track.ts';

export const book = (s = G.save): Surveys => (s.survey ??= { done: 0, n: 0, open: [], log: [] });
/** Every country the Exchange still wants something from, and you haven’t got one of. */
export const wanted = (s = G.save) => FINDS.filter((f) => !s.story['ex_' + f.biome] && !S.countAll(s, f.id)).map((f) => f.biome);
const been = (n: number): boolean => !!G.save.worlds[n]?.visits;
/** Puts whatever’s next on the desk. The first seven come one at a time. */
function fillDesk(): Survey[] {
  const b = book(), s = G.save, had = b.open.length;
  if (b.done < SCRIPT.length) { if (!b.open.length) b.open.push(scripted(b.done, s.born | 0, been)); } else while (b.open.length < OPEN_MAX) b.open.push(made(s.born | 0, b.n++, { tools: owned(s.up), finds: wanted(s), been, taken: b.open }));
  return b.open.slice(had);
}
const ready = (q: Survey): boolean => q.seed !== undefined;
function settled(q: Survey): void { q.seed = G.seed; G.sfx('quest'); G.toast('That’s the one · tell the survey desk', 255); S.log(G.save, `Found it. ${sentence(q.of)}. ${G.prof!.name}, ${G.seed}.`); }
/** Something shut has been opened. Somebody may have been waiting for that. */
export function found(seed: number, kind: SealKind): void { for (const q of G.save.survey?.open ?? []) if (!ready(q) && q.goal === 'open' && sealIn(q) === kind && answers(seed, q.of)) settled(q); }
const spotOf = (q: Survey): PoiKind | undefined => q.of.find((c) => c.startsWith('poi:'))?.slice(4) as PoiKind | undefined;
let wait = 0;
function tick(dt: number): void {
  if ((wait -= dt) > 0) return; wait = 0.5; if (G.kind !== 'world' || G.busy) return;
  for (const q of G.save.survey?.open ?? []) if (!ready(q) && q.goal === 'stand') { const k = spotOf(q), p = G.map.pois.find((o) => o.kind === k && dist(o.x, o.y, G.player.x, G.player.y) < 150); if (p && answers(G.seed, q.of)) settled(q); }
}

// ---- the dial --------------------------------------------------------------------------------------------------------------
export interface Fit { q: Survey; text: string; yes: boolean[]; all: boolean }
/** How a number measures up to everything you’ve been asked for. */
export const fitting = (n: number): Fit[] => (G.save.survey?.open ?? []).filter((q) => !ready(q)).map((q) => { const p = G.profile(n), yes = q.of.map((c) => fits(p, c)); return { q, text: sentence(q.of), yes, all: answers(n, q.of) }; });
export const wideEar = (): boolean => S.exStage(G.save) >= 4;
export const listen = (q: Survey, typed: string) => sweep(q.of, typed, wideEar());
/** A telescope, told what to look for. */
export function spy(): { q: Survey; n: number } | null { for (const q of G.save.survey?.open ?? []) if (!ready(q)) { const n = nearest(q.of, G.seed); if (n !== null) return { q, n }; } return null; }

// ---- Linnet ------------------------------------------------------------------------------------------------------------------
type Say = (t: string, emote?: number) => Promise<void>;
async function report(q: Survey, say: Say): Promise<void> {
  const b = book(), s = G.save, d = Math.max(1, G.profile(q.seed!).danger), step = q.step !== undefined ? SCRIPT[q.step] : undefined;
  for (const t of step ? step.done : [THANKS[(b.done * 5 + q.w) % THANKS.length]!]) await say(t);
  b.open = b.open.filter((x) => x !== q); b.done++; b.log.push(q.seed!); if (b.log.length > LOG_MAX) b.log.shift(); if (b.at === q.id) delete b.at;
  if (step?.plan) { s.story[step.plan] = 1; G.toast(`Drawings · ${step.planName}. Build it at the bench.`, 31); G.sfx('level'); }
  G.gain('credits', step ? 60 + q.step! * 25 : 110 + d * 22); if (!step) { G.award('rift', 1); if (d > 4) G.award('alloy', 2); } G.fame(step ? 6 : 8); G.sfx('upgrade');
  if (!step && (b.done - SCRIPT.length) % 4 === 0) { const r = pickRelic(0x5e7, b.done); if (r) { await say('They sent you something, as well. It isn’t on the form. I’ve looked the other way.'); await giveRelic(r); } }
}
async function brief(q: Survey, say: Say): Promise<void> {
  const step = q.step !== undefined ? SCRIPT[q.step] : undefined; if (step) for (const t of step.ask) await say(t); else await say(`${WHO[q.who ?? 0]} “${sentence(q.of)}.” ${q.goal === 'open' ? 'And they want to know what’s inside.' : 'Go and stand there for me.'}`);
}
const hintFor = (q: Survey, n: number): string => `There’s one that begins ${String(q.w).slice(0, n)}. I don’t know the rest. The edge of the page has been chewed.`;
/** The same conversation, across the desk or down the wire. */
export function deskTopics(say: Say): Topic[] {
  const b = book(), out: Topic[] = [];
  // The drawer’s empty, and it still won’t shut.
  if (b.done >= SCRIPT.length && !G.save.story[LAST.plan]) out.push({ t: LAST.t, tag: 'quest', run: async () => { for (const t of LAST.say) await say(t); G.save.story[LAST.plan] = 1; G.toast(`Drawings · ${LAST.planName}. Build it at the bench.`, 31); G.sfx('level'); } });
  for (const q of b.open.filter(ready)) out.push({ t: `I found it · ${q.seed}`, tag: 'quest', run: () => report(q, say) });
  const room = b.done < SCRIPT.length ? !b.open.length : b.open.length < OPEN_MAX;
  if (room) out.push({ t: b.done ? 'What’s come in?' : 'What is it you do?', tag: 'quest', run: async () => { if (!b.done && !G.save.story.desk) { G.save.story.desk = 1; await say('I’ve got every place there is, on one table. What I haven’t got is what any of them are like.'); await say('People write in. They know what a place is like and not where it is. Your end’s the other way about. I think we could do business.'); } for (const q of fillDesk()) await brief(q, say); G.toast('In your journal, and on the dial', 255); } });
  for (const q of b.open.filter((x) => !ready(x))) out.push({ t: `Remind me · ${sentence(q.of).slice(0, 44)}${sentence(q.of).length > 44 ? '…' : ''}`, tag: 'ask', run: async () => {
    await brief(q, say); const c = await G.ui.choose([{ t: 'Where would you start?', tag: 'ask' }, ...(q.step === undefined ? [{ t: 'Give this one back', tag: 'bye' }] : []), { t: 'I’ll find it', tag: 'bye' }]);
    if (c === 0) { const long = S.exStage(G.save) >= 3; q.told = 1; await say(hintFor(q, long ? 3 : 2)); if (!G.save.story.sweep) { G.save.story.sweep = 1; await say('Put the first few in and ask the dial to listen. It’ll tell you how many down that way fit. It’s only hiss, but it’s honest hiss.'); } }
    if (c === 1 && q.step === undefined) { b.open = b.open.filter((x) => x !== q); await say('Back in the tray. Somebody’ll want it.'); }
  } });
  return out;
}
STORY.linnet = {
  safe: true, plain: true,
  greet: () => { const b = book(); return !G.save.story.desk ? 'Mind the corner. That’s most of the northern numbers and it isn’t weighted down.' : b.open.some(ready) ? 'You’ve got the look. Go on, sit. Tell me.' : IDLE[(S.day(G.save) + b.done) % IDLE.length]!; },
  topics: (a) => { const say: Say = (t, e) => G.ui.say({ name: DESK.name, portrait: a.person!.portrait, pitch: a.person!.pitch, actor: a }, t, { emote: e }); return [...deskTopics(say), ...(G.save.story.desk ? [{ t: 'Do you ever go yourself?', tag: 'ask', run: async () => { await say(['I went once. It was lovely. There was a great deal of it, and all of it was over there.', 'I’ve wings. People point that out. I’ve also got a stapler.', 'You go. I’ll know. That’s a kind of going.'][Math.min(2, Math.floor(book().done / 3))]!); } }] : [])]; },
};
/** Anybody who’s warmed to you might have a cousin who’s been. */
function hearsay(a: Actor, say: Say): Topic[] {
  const q = (G.save.survey?.open ?? []).find((x) => !ready(x)), d = G.d; if (!q || !d || G.kind !== 'world' && G.kind !== 'interior' || !a.person || a.person.story || a.person.job === 'child' || (a.mem?.rel ?? 0) < 12 || a.from && a.from.seed !== G.seed) return [];
  const k = 'hs:' + q.id; if (d.flags[k]) return [];
  return [{ t: 'Heard of anywhere like this?', tag: 'ask', run: async () => { await G.ui.say(null, sentence(q.of) + '.'); d.flags[k] = 1; await say(HEARSAY[(G.seed + a.person!.name.length) % HEARSAY.length]!.replaceAll('{n}', String(q.w).slice(0, 3)).replace(/^“|”$/g, '')); q.told = 1; } }];
}
export function initSurveys(): void {
  G.hooks.tick.push(tick); const was = word.topics; word.topics = (a, say) => [...hearsay(a, say), ...was(a, say)];
  more.push((): Task[] => (G.save.survey?.open ?? []).map((q) => {
    const at = !ready(q) && G.kind === 'world' && answers(G.seed, q.of), k = spotOf(q), sk = sealIn(q);
    return { id: 'sv:' + q.id, title: q.step !== undefined ? 'Survey desk' : 'A letter to the desk', goal: ready(q) ? 'Tell Linnet Rule what you found' : sentence(q.of), note: ready(q) ? 'The Citadel' : at ? 'It’s here somewhere' : q.told ? `Begins ${String(q.w).slice(0, S.exStage(G.save) >= 3 ? 3 : 2)}` : 'Somewhere', ready: ready(q), seed: ready(q) ? CITADEL : at ? G.seed : NOWHERE, icon: ready(q) ? 54 : 255, at: () => (ready(q) ? G.map.byTag.get('desk') : q.goal === 'open' ? G.map.sites.find((x) => x.kind === sk && G.d?.flags['pin:' + x.tag]) : G.map.pois.find((o) => o.kind === k && G.d?.found.includes(o.tag))) };
  }));
}
