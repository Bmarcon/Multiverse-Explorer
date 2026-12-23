// Walking up to things, and letting time go by, for the tests that need a world to be moving.
import assert from 'node:assert/strict';
import { G, clicks, finish, stand, tick } from './play.ts';
import { updatePlayer, updateShots } from '../../src/game/combat.ts';
import { updateFoes } from '../../src/game/foes.ts';
import { findTarget, useProp } from '../../src/game/interact.ts';

/** Walks up to something and uses it, the way the action button does. */
export async function use(label: string, ...picks: string[]): Promise<void> {
  const q = G.map.props.find((p) => p.label === label && !p.gone); assert.ok(q, `no “${label}” here, only ${G.map.props.filter((p) => p.label && p.tag?.startsWith('echo')).map((p) => p.label).join(', ')}`);
  stand({ x: q.x, y: q.y + 14 }); findTarget(); clicks.splice(0, 20, ...picks); await finish(Promise.resolve(useProp(q)));
}
/** Lets whatever has started finish: waits, walks and all. */
export async function settle(): Promise<void> { for (let i = 0; i < 120; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); for (const a of G.actors) if (a.script) { const s = a.script; a.script = undefined; a.x = s.x; a.y = s.y; s.done(); } if (!G.busy && i > 6) break; } }
/** One frame of the whole thing. */
export function frame(dt = 1 / 30): void { if (!G.busy && !G.dead) updatePlayer(dt, () => false); updateFoes(dt); updateShots(dt); for (const w of [...G.waits]) { w.t -= dt; if (w.t <= 0) { G.waits.splice(G.waits.indexOf(w), 1); w.ok(); } } tick(dt); G.time += dt; G.combatT = Math.max(0, G.combatT - dt); G.actors = G.actors.filter((a) => !a.gone); }
export const frames = (secs: number, each?: () => void): void => { for (let t = 0; t < secs; t += 1 / 30) { each?.(); frame(); } };
