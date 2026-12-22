// Where one save stops and the next begins.
import { clearTimers, playerState, resetCombat } from './combat.ts';
import { G } from './game.ts';
import type * as S from './state.ts';

/** Forgets everything that was only happening, so that none of it reaches the next save. What must be paid back is already written in the file. */
export function endSession(): void {
  for (const f of G.hooks.end) f();
  clearTimers();
  if (G.player) resetCombat(); else { G.recallT = -1; G.buffs = { stim: 0, cell: 0, stew: 0, dash: 0, cover: 0 }; }
  Object.assign(playerState, { shieldT: 9, dodgeHeld: false, step: 0, burstT: 0 });
  Object.assign(G, { waits: [], busy: 0, dead: false, talking: null, liveScene: false, ringOpen: false, hitstop: 0, slow: 0, combatT: 0, gloom: 0, autosaveT: 0, recallTo: -1, portal: null, meter: null, boss: null, target: null, deep: null, inside: null, outside: null, spawnedOut: null, shots: [], zones: [], teles: [], waves: [], fx: [], pickups: [], texts: [], actors: [], people: [], unsaved: false });
  G.cds.special = G.cds.item = 0; G.spawned.clear(); G.cam.focus = null; G.cam.shake = 0;
  G.forget();
}
/** Repairs that need the world itself to be looked at, done once a save has been read. */
export function mend(_s: S.Save): void { /* filled in with the crew repair */ }
