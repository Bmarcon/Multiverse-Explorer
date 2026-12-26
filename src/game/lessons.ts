// What each button does, shown the first time there is a use for it. One at a time, in as few words as will do, and gone for good once you have done it.
import { ITEMS } from '../content/items.ts';
import { isTool } from '../content/tools.ts';
import { WEAPONS } from '../content/weapons.ts';
import { input, type Btn } from '../engine/input.ts';
import { dist } from '../engine/math.ts';
import type { Actor } from './actor.ts';
import { playerState } from './combat.ts';
import { G } from './game.ts';
import * as S from './state.ts';

export interface Lesson {
  id: string; btn: Btn; text: () => string;
  /** There is a use for it now. */
  when: () => boolean;
  /** They have just done it, whether or not anybody asked them to. */
  done: () => boolean;
  /** Worth slowing everybody else down for, once. */
  slow?: true;
}
const known = (id: string): boolean => !!G.save.story['h_l_' + id], learn = (id: string): void => { G.save.story['h_l_' + id] = 1; };
const foes = (r: number, f: (a: Actor) => boolean = () => true): boolean => G.actors.some((a) => a.team === 'foe' && a.aggro && !a.dead && !a.gone && !(a.away > 0) && f(a) && dist(a.x, a.y, G.player.x, G.player.y) < r + a.r);
const winding = (a: Actor): boolean => a.act === 'wind' && a.actDur - a.actT > 0.12;
const weapon = () => (playerState.stow ? null : S.weaponOf(G.save));
const healing = (): boolean => !!G.save.quick && !isTool(G.save.quick) && /health/.test(ITEMS[G.save.quick]!.desc) && S.count(G.save, G.save.quick) > 0;
const other = () => { const s = G.save, id = [1, 2].map((i) => s.hands[(s.hand + i) % 3]).find(Boolean); return id ? WEAPONS[id]! : null; };
/** The first thing a special does, in a line. */
const trick = (t: string): string => { const q = t.split('. ')[0]!.replace(/\.$/, ''); return `Your special: ${q[0]!.toLowerCase()}${q.slice(1)}`; };
let walked = 0, about = 0, hand = -1;

/** In the order they matter. The first that has a use now is the one that is shown. */
export const LESSONS: Lesson[] = [
  { id: 'item', btn: 'item', text: () => `Use your ${ITEMS[G.save.quick!]?.name.toLowerCase() ?? 'medgel'}`, when: () => healing() && G.player.hp < G.player.maxHp * 0.55 && !(G.cds.item > 0), done: () => G.cds.item > 0 },
  { id: 'light', btn: 'light', text: () => 'Attack. Keep going for three in a row', when: () => !!weapon() && foes(150), done: () => G.player.act === 'light' },
  { id: 'dodge', btn: 'dodge', text: () => 'Roll out of the red marks', when: () => known('light') && foes(110, winding), done: () => G.player.act === 'dodge', slow: true },
  { id: 'heavy', btn: 'heavy', text: () => 'Hold, then let go, for a heavy blow', when: () => !!weapon() && known('light') && G.save.kills > 0 && foes(130), done: () => G.player.act === 'heavy' },
  { id: 'shield', btn: 'shield', text: () => 'Hold for your forcefield. Time it right and the blow’s thrown back', when: () => known('dodge') && G.save.kills > 1 && foes(120, winding), done: () => playerState.shield, slow: true },
  { id: 'special', btn: 'special', text: () => trick(WEAPONS[weapon()!.id]!.special.desc), when: () => !!weapon() && known('heavy') && G.save.kills > 3 && !(G.cds.special > 0) && G.save.energy >= WEAPONS[weapon()!.id]!.special.cost && foes(130), done: () => G.cds.special > 0 },
  { id: 'swap', btn: 'swap', text: () => `Change to your ${other()!.name.toLowerCase()}`, when: () => !!other() && !G.inCombat(), done: () => hand >= 0 && G.save.hand !== hand },
  // Nobody has to be told how to run on a long walk if it happens by itself. Getting away from something is different.
  { id: 'run', btn: 'dodge', text: () => (G.set.run ? 'Hold it while you move, to run away' : 'Hold it while you move, to run'), when: () => (G.set.run ? known('dodge') && foes(220) && G.player.hp < G.player.maxHp * 0.4 : walked > 5 && !G.inCombat()), done: () => playerState.sprint && (!G.set.run || G.inCombat()) },
  { id: 'map', btn: 'map', text: () => 'Look at the map', when: () => G.kind === 'world' && about > 45 && !G.inCombat(), done: () => input.pressed('map') },
  { id: 'menu', btn: 'menu', text: () => 'Look in your bag', when: () => G.save.bag.filter(Boolean).length > 3 && about > 12 && !G.inCombat(), done: () => input.pressed('menu') },
];
/** Longer than this with nothing done about it, and it is not going to be. */
const PATIENCE = 22, GAP = 2.4;
let now: Lesson | null = null, words = '', shown = 0, idle = 0, ok = 0, rest = 1.5;
export interface LessonView { id: string; btn: Btn; text: string; ok: boolean }
/** What the screen should be showing. */
export const lesson = (): LessonView | null => (now && !G.busy && !G.dead ? { id: now.id, btn: now.btn, text: words, ok: ok > 0 } : null);
export function resetLessons(): void { now = null; shown = idle = ok = 0; rest = 1.5; walked = about = 0; hand = -1; }

/** Somebody who has been at this a while knows the plain things. The shield, the slow blow and the special they may never have been told about. */
function old(): void { const s = G.save; if (s.kills < 12 || known('light')) return; for (const l of LESSONS) if (!['shield', 'heavy', 'special'].includes(l.id)) learn(l.id); }
export function teach(dt: number): void {
  if (G.busy || G.dead || !G.player) return;
  old(); const p = G.player, s = G.save;
  walked = p.moving && G.kind === 'world' && !G.inCombat() ? walked + dt : 0; about = G.kind === 'world' ? about + dt : 0;
  for (const l of LESSONS) if (!known(l.id) && l.done()) { learn(l.id); if (now === l) { ok = 0.9; G.sfx('tick', undefined, undefined, 1.5); } }
  hand = s.hand;
  if (ok > 0) { if ((ok -= dt) <= 0) { now = null; rest = GAP; } return; }
  if (now) {
    shown += dt; idle = now.when() ? 0 : idle + dt;
    // The moment has gone by. It will come round again, but not for ever.
    if (shown > PATIENCE) { learn(now.id); now = null; rest = GAP; } else if (idle > 1.6 && !(now.id === 'run' && shown < 6)) { now = null; rest = 0.6; }
    return;
  }
  if ((rest -= dt) > 0 || !G.set.hints) return;
  const l = LESSONS.find((q) => !known(q.id) && q.when()); if (!l) return;
  now = l; words = l.text(); shown = idle = 0; if (l.slow) { G.slow = Math.max(G.slow, 1.1); G.sfx('pulse', undefined, undefined, 1.6); }
}
export function initLessons(): void { G.hooks.tick.push(teach); G.hooks.end.push(resetLessons); }
