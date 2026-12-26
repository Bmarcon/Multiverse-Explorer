// Everywhere in this place that you know the way to. The map lists them, and picking one points you at it until you get there.
import { TOOLS } from '../content/tools.ts';
import { JOBS, POI_NAME } from '../content/voices.ts';
import { OPENS, SEAL } from '../world/sealed.ts';
import type { Person } from '../world/people.ts';
import type { GameMap } from '../world/map.ts';
import { altName } from '../world/variants.ts';
import { G } from './game.ts';
import { canOffer, local, questOf } from './quests.ts';
import * as S from './state.ts';
import { bound, headFor, whereIs } from './track.ts';

type Pt = { x: number; y: number };
export interface Spot { key: string; name: string; /** After “To”. */ to: string; note: string; x: number; y: number; near: number; kind: 'town' | 'mark' | 'seal' | 'who' | 'thing'; done?: boolean; can?: boolean; face?: string; hue?: number; at: () => Pt | undefined }

/** One stride. */
const PACE = 20, WIND = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
export function away(from: Pt, to: Pt): string {
  const dx = to.x - from.x, dy = to.y - from.y, n = Math.round(Math.hypot(dx, dy) / PACE); if (n < 4) return 'Right here';
  return `${n < 30 ? n : Math.round(n / 5) * 5} paces ${WIND[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]!}`;
}
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
/** The ground the map is of: outside, if you’re in somebody’s kitchen. */
export const chartOf = (): GameMap => G.outside?.map ?? G.map;
/** Where you are on it. */
export const feet = (): Pt => (G.inside ? G.inside.back : G.player);

/** What they might want with you, or you with them. */
function business(p: Person): string {
  const a = G.actors.find((q) => q.person?.id === p.id), o = S.origin(G.save, G.seed, p.id), q = questOf(o);
  if (q?.state === 'ready') return 'Waiting to hear from you'; if (a && local(a) && canOffer(p) && S.mem(G.d!, p.id).rel > -10) return 'Has a job for you';
  return p.title ?? (p.trades ? `${JOBS[p.job]?.label ?? 'Trader'}, buys and sells` : JOBS[p.job]?.label ?? '');
}
/** What the things in the garage are for, said once, plainly. */
const ABOUT: Record<string, string> = {
  bench: 'Build and improve things', ring: 'Every number is another world', locker: 'Things you’re keeping', case: 'Choose three weapons to carry', sofa: 'Sleep, and save', machine: 'Messages', door: 'Out to the yard', photos: 'People you’ve met', kettle: 'Something hot', window: 'Have a look out',
  bounty: 'Paid work, if you can fight', home: 'Back to the garage, or on to another world', lights: 'Every town you’ve woken', cards: 'Notes people have pinned up', 'hall:wait': 'Somewhere to sit, and the auction', 'hall:museum': 'What you’ve found, on show',
};
const CALLED: Record<string, string> = { home: 'The ring', lights: 'The observatory' };
/** Goes home, goes to bed, goes shopping: ask where they are when you want to know. */
const who = (p: Person, from: Pt): Spot | null => {
  const at = () => whereIs({ seed: S.origin(G.save, G.seed, p.id).seed, id: S.origin(G.save, G.seed, p.id).id })?.(), q = at(); if (!q) return null;
  return { key: 'who:' + p.id, name: p.name, to: p.name, note: `${business(p)} · ${away(from, q).toLowerCase()}`, x: q.x, y: q.y, near: 60, kind: 'who', face: p.sprite, hue: p.hue, at };
};

export function spots(): Spot[] {
  const m = chartOf(), d = G.d, from = feet(), out: Spot[] = [], far = (q: Pt) => (q.x - from.x) ** 2 + (q.y - from.y) ** 2;
  if (G.kind === 'under' || !d) return out;
  const here = (p: Person) => { const o = S.origin(G.save, G.seed, p.id), k = G.save.worlds[o.seed]?.people[o.id] ?? d.people[p.id]; return !k?.dead && !k?.away && (!k?.moved || G.kind === 'citadel'); };
  if (G.prof) {
    if (m.buildings.length) out.push({ key: 'town', name: 'Middle of town', to: 'the middle of town', note: away(from, m.centre), ...m.centre, near: 110, kind: 'town', at: () => m.centre });
    for (const q of m.pois) if (d.found.includes(q.tag)) { const n = altName(q.alt) ?? POI_NAME[q.kind]!; out.push({ key: q.tag, name: cap(n), to: /^(a|the) /i.test(n) ? n : `the ${n}`, note: away(from, q), x: q.x, y: q.y, near: 96, kind: 'mark', done: !!d.opened[q.tag], at: () => q }); }
    for (const q of m.sites) if (d.flags['pin:' + q.tag]) { const n = SEAL[q.kind].name, can = !!G.save.up[OPENS[q.kind]], done = !!d.opened[`u${q.tag}:1:findbox`] || !!d.opened[q.tag + 'c']; out.push({ key: 's' + q.tag, name: cap(n), to: `the ${n.toLowerCase()}`, note: done ? 'Opened' : can ? `Your ${TOOLS[OPENS[q.kind]].name.toLowerCase()} will do it` : 'You can’t open that yet', x: q.x, y: q.y, near: 96, kind: 'seal', done, can, at: () => q }); }
    for (const p of G.people) if (here(p) && d.people[p.id]?.met) { const s = who(p, from); if (s) out.push(s); }
  } else {
    for (const q of m.props) if (q.tag && q.label && !q.gone && !/^(bell:|exit$|search:|case:)/.test(q.tag)) { const n = CALLED[q.tag] ?? q.label; out.push({ key: q.tag, name: n, to: /^the /i.test(n) ? n[0]!.toLowerCase() + n.slice(1) : `the ${n[0]!.toLowerCase()}${n.slice(1)}`, note: ABOUT[q.tag] ?? away(from, q), x: q.x, y: q.y, near: 70, kind: 'thing', at: () => q }); }
    for (const p of G.people) if (here(p) && (p.title || d.people[p.id]?.met)) { const s = who(p, from); if (s) out.push(s); }
  }
  // Nearest first, with anywhere you’ve finished with at the bottom.
  const rank = (s: Spot) => (s.kind === 'town' ? 0 : s.done ? 2 : 1); return out.sort((a, b) => rank(a) - rank(b) || far(a) - far(b));
}
/** Asks to be pointed at one of them, or, if it’s the one already, to stop. */
export function choose(s: Spot): boolean { const on = bound()?.key === s.key; headFor(on ? null : { key: s.key, to: s.to, at: s.at, near: s.near, person: s.kind === 'who' }); return !on; }
