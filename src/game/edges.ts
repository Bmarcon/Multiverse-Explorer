// Things worth knowing about that are off the side of the screen.
import { G } from './game.ts';

export interface Edge { id: string; x: number; y: number; icon: number; t: number; far?: boolean; bad?: boolean; quiet?: boolean }
export const edges: Edge[] = [];
/** Asking twice about the same thing moves the mark. It does not make another. */
export function point(id: string, x: number, y: number, icon: number, t: number, o: { far?: boolean; bad?: boolean; quiet?: boolean } = {}): void {
  const q = edges.find((e) => e.id === id); if (q) Object.assign(q, { x, y, icon, t }, o); else edges.push({ id, x, y, icon, t, ...o });
  // The one you are following is never the one that makes way.
  if (edges.length > 5) edges.splice(edges[0]!.id === 'track' ? 1 : 0, 1);
}
export const unpoint = (id: string): void => { const i = edges.findIndex((e) => e.id === id); if (i >= 0) edges.splice(i, 1); };
let map: unknown = null;
export function initEdges(): void {
  G.hooks.tick.push((dt) => {
    // A place on one map means nothing on another.
    if (map !== G.map) { map = G.map; edges.length = 0; }
    for (let i = edges.length - 1; i >= 0; i--) if ((edges[i]!.t -= dt) <= 0) edges.splice(i, 1);
  });
  G.hooks.end.push(() => { edges.length = 0; map = null; });
}
