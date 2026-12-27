// What you make of a world: a name for it, a star, and a note to yourself. Shown on the dial, the map and in the journal.
import { audio } from '../engine/audio.ts';
import { entry, favour, annotate, rename, type Entry } from '../game/atlas.ts';
import { G } from '../game/game.ts';
import * as S from '../game/state.ts';
import { keep, offer, ready } from '../game/wedge.ts';
import { button, h, icon, sprite } from './core.ts';
import { ask } from './text.ts';

/** Your name for it, and under that the one on the signpost. */
export const heading = (e: Entry): HTMLElement => h('div', { class: 'wname' }, h('h4', {}, e.name, e.fav ? sprite('keep_60', 0.45) : null), h('p', { class: 'fine' }, [e.own ? e.real : '', String(e.seed)].filter(Boolean).join(' · ')));
export function tools(seed: number, after: () => void): HTMLElement {
  const s = G.save, e = entry(s, seed), done = () => { G.persist(); after(); };
  return h('div', { class: 'mine' }, h('div', { class: 'acts' },
    button([sprite('keep_60', 0.4), 'Favourite'], () => { favour(s, seed); done(); }, { cls: 'star-b' + (e.fav ? ' lit' : '') }),
    s.up.wedge && offer(seed).w ? button([icon(249, 0.4), ready().includes(seed) ? 'To hand' : 'Keep to hand'], () => { keep(seed, !ready().includes(seed)); done(); }, { cls: 'star-b' + (ready().includes(seed) ? ' lit' : '') }) : null,
    e.been ? button('Rename', () => void ask('Your name for it', e.own ? e.name : '', { max: S.NAME_MAX, hint: `Everybody else will go on calling it ${e.real}.`, clear: `Back to ${e.real}` }).then((v) => { if (v === undefined) return; rename(s, seed, v); audio.sfx('craft', 0.5); done(); })) : null,
    button(e.note ? 'Change note' : 'Add a note', () => void ask(`Note on ${e.been ? e.name : seed}`, e.note, { max: S.NOTE_MAX, long: true }).then((v) => { if (v === undefined) return; annotate(s, seed, v); audio.sfx('craft', 0.5); done(); }))),
  e.note ? h('p', { class: 'jot' }, e.note) : null);
}
