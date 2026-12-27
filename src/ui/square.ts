// The two things at the Citadel you stand and read: the noticeboard, and whatever is under glass.
import { audio } from '../engine/audio.ts';
import { G } from '../game/game.ts';
import { cards } from '../story/square/board.ts';
import { cases } from '../story/square/museum.ts';
import { button, h, panel, redraw, sprite } from './core.ts';

export function corkboard(): Promise<unknown> {
  return panel('Noticeboard', (box) => {
    const show = (): void => redraw(box, () => {
      box.replaceChildren(h('div', { class: 'scroll notices cork' }, ...cards().map((c, i) => h('div', { class: `note slip${c.big ? ' big' : ''} t${i % 3}`, ...(c.run && c.act ? {} : { 'data-f': 1, tabindex: 0 }) }, h('p', {}, c.t), c.note ? h('p', { class: 'fine' }, c.note) : null, c.run && c.act ? h('div', { class: 'acts' }, button(c.act, () => { c.run!(); show(); }, { cls: 'lit' })) : null))));
    });
    show();
  }, { cls: 'wide' });
}
const at: Record<string, string> = {};
/** One case, with the cards read out. The arrows go along the plinths, and an empty one can be looked at as long as you like. */
export function museum(id: string): Promise<unknown> {
  const all = cases(), c0 = Math.max(0, all.findIndex((c) => c.id === id));
  return panel('The Museum', (box) => {
    let tab = c0; const show = (): void => redraw(box, () => {
      const c = all[tab]!, got = new Set(G.save.museum ?? []), sel = c.pieces.find((p) => p.id === at[c.id]) ?? c.pieces.find((p) => got.has(p.id)) ?? c.pieces[0]!, has = got.has(sel.id);
      const cell = (p: (typeof c.pieces)[number]) => { const on = got.has(p.id); return h('button', { class: `cell keep plinth${on ? '' : ' bare'}${p === sel ? ' sel' : ''}`, 'data-f': 1, 'data-first': p === sel ? '1' : undefined, title: on ? p.name : 'An empty plinth', on: () => { at[c.id] = p.id; audio.sfx('ui', 0.6); show(); } }, on ? sprite(p.art, p.art.startsWith('cr_') ? 0.36 : p.art.startsWith('pr_') ? 0.55 : 0.9) : null); };
      box.replaceChildren(h('div', { class: 'cols bench' },
        h('div', { class: 'left list' }, h('h3', {}, c.name, h('small', {}, `${c.pieces.filter((p) => got.has(p.id)).length}/${c.pieces.length}`)), h('div', { class: 'grid three' }, ...c.pieces.map(cell))),
        h('div', { class: 'right' }, h('div', { class: 'detail pic' }, h('div', { class: 'big' }, has ? sprite(sel.art, sel.art.startsWith('cr_') ? 0.8 : sel.art.startsWith('pr_') ? 1.2 : 2) : sprite('pr_life_1', 1.2)), h('h4', {}, has ? sel.name : 'An empty plinth'), h('p', {}, has ? sel.card : sel.blank), has ? h('p', { class: 'fine' }, `Carried in by ${G.save.name}.`) : null))));
    });
    return { tabs: all.map((c) => ({ label: c.name, icon: { story: 31, arms: 56, odd: 62, great: 55, wanted: 52 }[c.id] ?? 1 })), onTab: (i) => { tab = i; show(); }, start: c0 };
  }, { cls: 'wide' });
}
