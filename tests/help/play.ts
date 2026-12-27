// The real game modules with nobody at the screen: menus are answered from a list, and waits finish at once.
import { G } from '../../src/game/game.ts';
import * as S from '../../src/game/state.ts';
import * as P from '../../src/game/places.ts';
import * as Q from '../../src/game/quests.ts';
import { onKill } from '../../src/game/quests.ts';
import { recordClear } from '../../src/game/foes.ts';
import { talkTo, STORY } from '../../src/game/talk.ts';
import { initStory } from '../../src/game/story.ts';
import { initRelight } from '../../src/game/relight.ts';
import { initFavours } from '../../src/game/favours.ts';
import { initEchoes } from '../../src/game/echoes.ts';
import { initAmbient } from '../../src/game/ambient.ts';
import { initHome } from '../../src/game/home.ts';
import { initAid } from '../../src/game/aid.ts';
import { initCompany } from '../../src/game/company.ts';
import { initEdges } from '../../src/game/edges.ts';
import { initTrack } from '../../src/game/track.ts';
import '../../src/story/echoes.ts';
import { initSword } from '../../src/story/sword.ts';
import { initRare } from '../../src/game/rare/index.ts';
import { initGun } from '../../src/game/gun.ts';
import { initWedge } from '../../src/game/wedge.ts';
import { initRoutes } from '../../src/game/route.ts';
import { initPocket } from '../../src/game/pocket.ts';
import { initLodgers } from '../../src/game/lodgers.ts';
import { initMysteries } from '../../src/story/mysteries/index.ts';
import { initLines } from '../../src/game/lines.ts';
import { initSquare } from '../../src/story/square/index.ts';
import { initSecrets } from '../../src/story/secret/index.ts';
import { initEvening } from '../../src/story/evening.ts';
import { initHunts } from '../../src/story/hunts/index.ts';
import { initLives } from '../../src/story/lives/index.ts';
import type { Actor } from '../../src/game/actor.ts';

import { initSealed } from '../../src/game/sealed.ts';
import { initSurveys } from '../../src/game/surveys.ts';
import { initUnder } from '../../src/game/under.ts';
import { initVariants } from '../../src/game/variants.ts';
import { initYard } from '../../src/game/yard.ts';
import { initDaily } from '../../src/game/daily.ts';
import { initIdeas } from '../../src/game/ideas.ts';
export { G, S, P, Q, STORY, talkTo };
export const heard: string[] = [], toasts: string[] = [];
export let menu: string[] = [];
/** What to pick from each menu, in order. A menu with nothing left to pick takes the last option. */
export const clicks: string[] = [];
G.sfx = () => {};
G.ui = {
  toast: (t) => { toasts.push(t); }, banner: () => {}, endTalk: () => {}, hud: () => {}, modal: () => false, picture: async () => {}, fade: async () => {}, open: async () => null,
  say: async (_a, t) => { heard.push(t); },
  choose: async (o) => { menu = o.map((x) => x.t); const want = clicks.shift(); if (want === undefined) return o.length - 1; const i = o.findIndex((x) => x.t.includes(want) && !x.off); if (i < 0) throw new Error(`no choice "${want}" in ${JSON.stringify(o.map((x) => x.t + (x.off ? ' [off]' : '')))}`); return i; },
};
export const storyTick = initStory();
initRelight(); initFavours(); initEchoes(); initAmbient(); initHome(); initEdges(); initTrack(); initAid(); initCompany(); initGun(); initWedge(); initMysteries(); initLines(); initLives(); initSquare(); initHunts(); initSecrets(); initEvening(); initSword(); initRare(); initSealed(); initSurveys(); initUnder(); initVariants(); initYard(); initDaily(); initIdeas(); initRoutes(); initPocket(); initLodgers();
G.hooks.kill.push(recordClear, onKill);
export const disk = new Map<string, string>();
export let full = false;
export const fillDisk = (on: boolean) => { full = on; };
(globalThis as { localStorage?: unknown }).localStorage = undefined;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceededError'); disk.set(k, String(v)); }, removeItem: (k: string) => { disk.delete(k); } } });

export function start(seed: number, slot = 0, born = 123456789): S.Save {
  G.forget(); G.save = S.newSave(slot, 'Test', 'hero', born); Object.assign(G.save.story, { gun: 1, dead: 1 }); G.save.act = 2;
  G.busy = 0; G.dead = false; G.waits = []; clicks.length = heard.length = toasts.length = 0; menu = [];
  if (seed === P.GARAGE) P.enterGarage(); else if (seed === P.CITADEL) P.enterCitadel(); else P.enterWorld(seed);
  return G.save;
}
export const stand = (q: { x: number; y: number }) => { G.player.x = q.x; G.player.y = q.y; };
export const talk = async (a: Actor, ...picks: string[]) => { clicks.splice(0, 9, ...picks); await finish(talkTo(a)); };
/** Runs a scene to its end, letting every wait finish. */
export async function finish<T>(f: Promise<T>): Promise<T> {
  let done = false; const g = f.finally(() => { done = true; }); g.catch(() => {});
  for (let i = 0; i < 400 && !done; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); for (const q of [G.player, ...G.actors]) if (q?.script) { const c = q.script; q.x = c.x; q.y = c.y; q.script = undefined; c.done(); } }
  if (!done) throw new Error('the scene never finished');
  return g;
}
export const tick = (dt = 0.016) => { for (const f of G.hooks.tick) f(dt); };
export const fullBag = (s: S.Save) => { s.bag = s.bag.map(() => ({ id: 'scrap', n: 30 })); };
export const fullShelves = (s: S.Save) => { s.locker = Array.from({ length: S.lockerSize(s) }, () => ({ id: 'scrap', n: 120 })); };
/** What Continue does: the save goes through text and back, and the session starts clean. */
export async function reload(): Promise<S.Save> { const { endSession, mend } = await import('../../src/game/session.ts'); const t = S.encode(G.save), w = G.save.where; endSession(); G.save = S.decode(t)!; mend(G.save); if (w.kind === 'world') P.enterWorld(w.seed, undefined, true); else if (w.kind === 'citadel') P.enterCitadel(); else P.enterGarage(); return G.save; }
