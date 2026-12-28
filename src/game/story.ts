// The driving story, assembled. Each act lives in src/story; this file decides which one is speaking.
import { favourSpot } from './favours.ts';
import { G } from './game.ts';
import { CITADEL, GARAGE, story } from './places.ts';
import { STORY } from './talk.ts';
import { quietSeed, relightState } from './relight.ts';
import { aim, bound, guide } from './track.ts';
import * as S from './state.ts';
import type { Person } from '../world/people.ts';
import { dressGarage, newGame, peopleGarage } from '../story/garage.ts';
import { HOLLOW, dressHollow, enterHollow, goalHollow, peopleHollow, tickHollow } from '../story/hollowmere.ts';
import { enterCitadelScene, goalCitadel, peopleCitadel } from '../story/citadel.ts';
import { CHOIR, CINDER, HALDEN, dressChoir, dressHalden, enterChoir, enterCinder, enterHalden, goalNames, peopleChoir, peopleCinder, roomChoir, roomCinder, roomHalden, tickNames } from '../story/names.ts';
import { ARCHIVE, benchScene, enterQuietHollow, enterZero, goalAfter, peopleArchive, quietIlse, roomArchive, roomZero, tickAfter } from '../story/after.ts';
import { furnish } from './echoes.ts';
import { dressHome, homeTune, sounds } from './home.ts';
import { furnishHome, neighbours } from '../story/mysteries/index.ts';
import { exit, message, prop, st, type Spot } from '../story/lib.ts';
import { goal as onRoute } from './route.ts';
export { newGame };

const ilse = STORY.ilse!.before!;
STORY.ilse!.before = async (a) => (await quietIlse(a)) ?? ilse(a);

story.people = (seed, m): Person[] => (seed === GARAGE ? peopleGarage() : seed === CITADEL ? [...peopleCitadel(), ...neighbours()] : seed === HOLLOW ? peopleHollow(m) : seed === CINDER ? peopleCinder(m) : seed === CHOIR ? peopleChoir(m) : seed === ARCHIVE ? peopleArchive(m) : []);
story.dress = (seed, m) => { if (seed === GARAGE) { dressGarage(m); dressHome(m); furnishHome(m); } else if (seed === HOLLOW) dressHollow(m); else if (seed === CHOIR) dressChoir(m); else if (seed === HALDEN) dressHalden(m); };
story.settle = () => { homeTune(); sounds(); };
story.room = (b, m) => { if (G.seed === CINDER) roomCinder(b, m); else if (G.seed === CHOIR) roomChoir(b, m); else if (G.seed === HALDEN) roomHalden(b, m); else if (G.seed === ARCHIVE) roomArchive(b, m); else if (G.seed === G.save.zero) roomZero(b, m); furnish(b.role); };
story.entered = async () => {
  const s = st(), A = G.save.act;
  if (G.kind === 'garage') { if (A === 3 && s.blood && !s.benchTalk) await benchScene(); else if (A >= 2 && s.nine && !s.ending) message('blank'); return; }
  if (G.kind === 'citadel') return enterCitadelScene();
  if (G.seed === HOLLOW) return s.call && !s.quietDone ? enterQuietHollow() : enterHollow();
  if (G.seed === CINDER) return enterCinder();
  if (G.seed === CHOIR) return enterChoir();
  if (G.seed === HALDEN) return enterHalden();
  if (G.seed === G.save.zero) return enterZero();
};
story.block = (seed) => {
  if (seed !== G.save.zero || G.save.up.null) return undefined;
  return S.knownDigits(G.save) === 5 ? 'Fit a Null Stabilizer. There’s no solid ground there to open onto.' : 'The needle hits the stop. There’s nothing for the ring to catch on.';
};
story.mark = (p) => {
  const s = st(), A = G.save.act;
  switch (p.story) {
    case 'pip': return !s.pip;
    case 'ilse': return A === 1 && !!s.pip || !!s.call && !s.quietDone;
    case 'nine': return !s.nine;
    case 'ixi': return !s.ixi || !s.vial && S.count(G.save, 'vial') > 0 || A === 2 && !!s.nine && !!s.vial && !!s.digit2 && !!s.digit3 && !!s.digit4;
    case 'vance': return !s.digit2;
    case 'sable': return !s.sable;
    case 'oom': return !s.oom;
    case 'thessaly': return !s.thessaly;
    case 'juno': return A === 4 && !!s.quietDone && !s.route;
    default: return false;
  }
};

/** Returns the per-frame story tick. */
export function initStory(): (dt: number) => void {
  guide.f = objective;
  return (dt) => { tickHollow(dt); tickNames(dt); tickAfter(dt); };
}

type Goal = { text: string; seed?: number; at?: () => Spot } | null;
function goal(): Goal {
  const s = st(), A = G.save.act;
  if (!s.gun) return s.wire ? { text: 'Wind the coil at the workbench', at: () => prop('bench') } : { text: 'Find copper wire on the shelves', at: () => prop('locker') };
  if (A === 0) return { text: 'Dial world 3 at the ring', seed: HOLLOW, at: () => prop('ring') };
  if (A === 1) return G.seed === HOLLOW ? goalHollow() : { text: 'Return to Hollowmere · 3', seed: HOLLOW };
  if (A === 2) return (!s.nine || !s.vial ? goalCitadel() : goalNames() ?? goalCitadel());
  const g = goalAfter();
  if (g) return g;
  if (s.relight) {
    const n = quietSeed(); if (!n) return { text: 'No line is ringing. Pick a number.' };
    const k = G.save.lit.length, bag = S.count(G.save, 'anchor');
    if (G.seed === n && G.kind === 'world') return { text: relightState() ? 'Stay close and defend the light' : bag ? 'Use an Anchor Kit in the town centre' : 'Get an Anchor Kit from home', seed: n, at: () => G.map.centre };
    if (!bag && !S.countAll(G.save, 'anchor')) return S.owed(G.save, 'anchor') ? { text: 'Make room for your free Anchor Kit at the garage.' } : { text: 'Build an Anchor Kit at the bench', at: () => (G.kind === 'garage' ? prop('bench') : undefined) };
    return { text: `World ${n} is ringing · ${k} answered`, seed: n };
  }
  return A >= 6 ? { text: 'The dial’s live. Pick a number.' } : null;
}
export interface Objective { text: string; x?: number; y?: number; seed?: number; icon?: number; person?: boolean; mine?: boolean }
/** What you are following: something of your own if you picked one, and otherwise the story. */
export function objective(): Objective | null {
  const w = bound(); if (w) { const at = w.at!(); return { text: w.text, x: at?.x, y: at?.y, icon: w.icon, person: w.person, mine: true }; }
  const r = onRoute(); if (r) return r;
  const e = favourSpot();
  if (e) return { text: `Go together to ${e.spot}`, x: e.x, y: e.y, icon: 44, mine: true };
  const t = aim(); if (t) { const at = t.at?.(); return { text: t.text, seed: t.seed, x: at?.x, y: at?.y, icon: t.icon, person: t.person, mine: true }; }
  return plot();
}
export function plot(): Objective | null {
  const g = goal();
  if (!g) return null;
  let at = g.at?.();
  // Away from where the goal is, the useful direction is the way out.
  if (!at && g.seed !== undefined && G.kind === 'garage') at = prop('ring');
  if (!at && G.kind === 'interior') at = exit();
  return { text: g.text, seed: g.seed, x: at?.x, y: at?.y };
}
