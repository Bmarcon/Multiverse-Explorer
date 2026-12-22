// The driving story, assembled. Each act lives in src/story; this file decides which one is speaking.
import { favourSpot } from './favours.ts';
import { G } from './game.ts';
import { CITADEL, GARAGE, story } from './places.ts';
import { STORY } from './talk.ts';
import { quietSeed, relightState } from './relight.ts';
import * as S from './state.ts';
import type { Person } from '../world/people.ts';
import { dressGarage, newGame, peopleGarage } from '../story/garage.ts';
import { HOLLOW, dressHollow, enterHollow, goalHollow, peopleHollow, tickHollow } from '../story/hollowmere.ts';
import { enterCitadelScene, goalCitadel, peopleCitadel } from '../story/citadel.ts';
import { CHOIR, CINDER, HALDEN, dressChoir, dressHalden, enterChoir, enterCinder, enterHalden, goalNames, peopleChoir, peopleCinder, roomChoir, roomCinder, roomHalden, tickNames } from '../story/names.ts';
import { ARCHIVE, benchScene, enterQuietHollow, enterZero, goalAfter, peopleArchive, quietIlse, roomZero, tickAfter } from '../story/after.ts';
import { exit, message, prop, st, type Spot } from '../story/lib.ts';
export { newGame };

const ilse = STORY.ilse!.before!;
STORY.ilse!.before = async (a) => (await quietIlse(a)) ?? ilse(a);

story.people = (seed, m): Person[] => (seed === GARAGE ? peopleGarage() : seed === CITADEL ? peopleCitadel() : seed === HOLLOW ? peopleHollow(m) : seed === CINDER ? peopleCinder(m) : seed === CHOIR ? peopleChoir(m) : seed === ARCHIVE ? peopleArchive(m) : []);
story.dress = (seed, m) => { if (seed === GARAGE) dressGarage(m); else if (seed === HOLLOW) dressHollow(m); else if (seed === CHOIR) dressChoir(m); else if (seed === HALDEN) dressHalden(m); };
story.room = (b, m) => { if (G.seed === CINDER) roomCinder(b, m); else if (G.seed === CHOIR) roomChoir(b, m); else if (G.seed === HALDEN) roomHalden(b, m); else if (G.seed === G.save.zero) roomZero(b, m); };
story.entered = async () => {
  const s = st(), A = G.save.act;
  if (G.kind === 'garage') { if (A === 3 && s.blood && !s.benchTalk) await benchScene(); else if (A >= 2 && s.nine) message('blank'); return; }
  if (G.kind === 'citadel') return enterCitadelScene();
  if (G.seed === HOLLOW) return s.call && !s.quietDone ? enterQuietHollow() : enterHollow();
  if (G.seed === CINDER) return enterCinder();
  if (G.seed === CHOIR) return enterChoir();
  if (G.seed === HALDEN) return enterHalden();
  if (G.seed === G.save.zero) return enterZero();
};
story.block = (seed) => {
  if (seed !== G.save.zero || G.save.up.null) return undefined;
  return S.knownDigits(G.save) === 5 ? 'The gun shows the number, and then it shows nothing. There is no floor there for a door to stand on. You will need the Null Stabilizer.' : 'The needle swings all the way round and falls off. Whatever is on this number, it is not a world. Not any more.';
};
story.mark = (p) => {
  const s = st(), A = G.save.act;
  switch (p.story) {
    case 'pip': return !s.pip;
    case 'ilse': return A === 1 && !!s.pip || !!s.call && !s.quietDone;
    case 'nine': return !s.nine;
    case 'ixi': return !s.ixi || A === 2 && !!s.digit2 && !!s.digit3 && !!s.digit4;
    case 'vance': return !s.digit2;
    case 'sable': return !s.sable;
    case 'oom': return !s.oom;
    case 'thessaly': return !s.thessaly;
    case 'juno': return A === 4 && !s.route;
    default: return false;
  }
};

/** Returns the per-frame story tick. */
export function initStory(): (dt: number) => void {
  return (dt) => { tickHollow(dt); tickNames(dt); tickAfter(dt); };
}

type Goal = { text: string; seed?: number; at?: () => Spot } | null;
function goal(): Goal {
  const s = st(), A = G.save.act;
  if (!s.gun) return s.wire ? { text: 'Finish the coil at the workbench', at: () => prop('bench') } : { text: 'Find some copper wire on the shelves', at: () => prop('locker') };
  if (A === 0) return { text: 'Dial seed 3 at the portal ring', seed: HOLLOW, at: () => prop('ring') };
  if (A === 1) return G.seed === HOLLOW ? goalHollow() : { text: 'Go back to Hollowmere, seed 3', seed: HOLLOW };
  if (A === 2) return (!s.nine || !s.ixi ? goalCitadel() : goalNames() ?? goalCitadel());
  const g = goalAfter();
  if (g) return g;
  if (s.relight) { const n = quietSeed(), k = G.save.lit.length; return G.seed === n && G.kind === 'world' ? { text: relightState() ? 'Stay by the anchor until somebody answers' : S.count(G.save, 'anchor') ? 'Plant the anchor kit in the middle of town' : 'Build an anchor kit at your bench', seed: n, at: () => G.map.centre } : { text: `A quiet world is ringing: ${n}. ${k ? `${k} answered so far.` : 'Take the anchor kit.'}`, seed: n }; }
  return A >= 6 ? { text: 'The dial still works. Go and see who is out there.' } : null;
}
export function objective(): { text: string; x?: number; y?: number; seed?: number } | null {
  const e = favourSpot();
  if (e) return { text: 'Go together', x: e.x, y: e.y };
  const g = goal();
  if (!g) return null;
  let at = g.at?.();
  // Away from where the goal is, the useful direction is the way out.
  if (!at && g.seed !== undefined && G.kind === 'garage') at = prop('ring');
  if (!at && G.kind === 'interior') at = exit();
  return { text: g.text, seed: g.seed, x: at?.x, y: at?.y };
}
