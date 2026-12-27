// On-screen controls. The stick appears under the thumb, buttons sit in a controller-style arc.
import { input, STICK_R, type Btn } from '../engine/input.ts';
import { rect, spriteUrl } from '../engine/gfx.ts';
import { ITEMS } from '../content/items.ts';
import { TOOLS, isTool } from '../content/tools.ts';
import { WEAPONS } from '../content/weapons.ts';
import { view as aidView } from '../game/aid.ts';
import { G } from '../game/game.ts';
import * as S from '../game/state.ts';
import { h } from './core.ts';

const DEF: [Btn, number, number, number, string][] = [
  // id, offset from the corner in units, radius, label
  ['light', 62, 66, 37, 'Hit'], ['heavy', 146, 48, 28, 'Heavy'], ['special', 128, 122, 28, 'Special'], ['dodge', 50, 152, 28, 'Roll'], ['shield', 216, 54, 29, 'Shield'], ['item', 200, 124, 22, 'Item'], ['swap', 116, 186, 20, 'Swap'], ['aid', 178, 184, 23, 'Ask'], ['interact', 48, 222, 27, 'Use'], ['rift', 252, 112, 24, 'Rift'],
];
const els = new Map<Btn, HTMLElement>();
let base: HTMLElement, nub: HTMLElement;
export function buildTouch(): void {
  const box = document.getElementById('touch')!;
  base = h('div', { class: 'stick' }); nub = h('div', { class: 'nub' });
  box.replaceChildren(base, nub);
  for (const [id, , , , label] of DEF) { const e = h('div', { class: 'tb ' + id }, h('img', { class: 'px', alt: '' }), h('span', {}, label)); els.set(id, e); box.append(e); }
  layoutTouch();
}
const inset = (s: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(s)) || 0;
export function layoutTouch(): void {
  const W = window.innerWidth, H = window.innerHeight, short = Math.min(W, H), left = G.set.left, k = Math.max(0.78, Math.min(1.28, short / 390)) * Math.min(1, (W * 0.62) / 250) * G.set.buttons;
  const r = inset('--safe-r'), l = inset('--safe-l'), b = inset('--safe-b');
  input.leftHanded = left;
  input.buttons = DEF.map(([id, x, y, rad]) => ({ id, x: left ? l + x * k + 6 : W - r - x * k - 6, y: H - b - y * k - 4, r: rad * k }));
  // How far in from the side the thumb’s buttons come, for whatever else has to fit on the screen with them. The portal gun’s only there now and then.
  document.body.classList.toggle('lefty', left); document.documentElement.style.setProperty('--thumbs', Math.ceil(Math.max(...DEF.filter(([id]) => id !== 'rift').map(([, x, , rad]) => (x + rad) * k)) + 6) + 'px');
  for (const q of input.buttons) { const e = els.get(q.id); if (e) { e.style.cssText = `left:${q.x - q.r}px;top:${q.y - q.r}px;width:${q.r * 2}px;height:${q.r * 2}px`; } }
}
let key = '';
export function updateTouch(): void {
  const on = input.source === 'touch', live = on && input.gameplay;
  document.body.classList.toggle('touching', on);
  const box = document.getElementById('touch')!;
  box.classList.toggle('on', live);
  if (!live) return;
  const s = input.stick;
  base.classList.toggle('on', s.active); nub.classList.toggle('on', s.active);
  if (s.active) { base.style.transform = `translate(${s.ox}px,${s.oy}px)`; nub.style.transform = `translate(${s.ox + s.x * STICK_R}px,${s.oy + s.y * STICK_R}px)`; }
  for (const [id, e] of els) e.classList.toggle('dn', input.held(id));
  const sv = G.save, w = S.weaponOf(sv), next = sv.hands.filter(Boolean).length > 1 ? sv.hands[[1, 2].map((i) => (sv.hand + i) % 3).find((i) => sv.hands[i])!] : null, t = G.target, garage = G.atPeace, v = aidView();
  if (v) els.get('aid')!.style.setProperty('--k', `${Math.round((1 - v.left) * 100)}%`);
  const verb = t?.actor ? 'Talk' : t?.building ? 'Enter' : 'Use', left = sv.quick && !isTool(sv.quick) ? S.count(sv, sv.quick) : 0;
  const k = [w?.id, sv.quick, left, verb, next, !!t, t?.actor ? 'a' : 'p', garage, G.cds.special > 0, G.cds.rift > 0, !!sv.up.blink, !!sv.up.trap, v?.id, !!v?.left].join();
  if (k === key) return;
  key = k;
  const set = (id: Btn, src: string, show = true) => { const e = els.get(id)!; e.classList.toggle('none', !show); const i = e.querySelector('img')!; if (src) i.src = src; };
  set('light', w ? spriteUrl(`weapons_${WEAPONS[w.id]!.icon}`) : spriteUrl('icons_54'), !garage);
  set('heavy', spriteUrl('fx_1'), !garage && !!w); set('special', spriteUrl('fx_7'), !garage && !!w); set('dodge', '');
  set('shield', spriteUrl('icons_55'), !garage); set('item', sv.quick ? spriteUrl(`icons_${isTool(sv.quick) ? TOOLS[sv.quick].icon : ITEMS[sv.quick]!.icon}`) : '', !!sv.quick);
  set('swap', next ? spriteUrl(`weapons_${WEAPONS[next]!.icon}`) : w ? spriteUrl(`weapons_${WEAPONS[w.id]!.icon}`) : '', (!!next || !!w && G.prof?.rare === 'mirror') && !garage); set('interact', spriteUrl(t?.actor ? 'icons_49' : t?.building ? 'icons_37' : 'icons_47'), !!t);
  set('rift', spriteUrl('icons_136'), !garage && !!sv.up.blink); els.get('rift')!.classList.toggle('cool', !!sv.up.trap && G.cds.rift > 0);
  els.get('special')!.classList.toggle('cool', G.cds.special > 0);
  set('aid', v ? spriteUrl(rect('po_' + v.portrait) ? 'po_' + v.portrait : 'po_scholar', undefined, v.hue) : '', !!v);
  if (v) { const e = els.get('aid')!; e.querySelector('span')!.textContent = v.who === 'dog' ? 'Follow' : v.name; e.classList.toggle('wait', v.left > 0); }
  els.get('interact')!.querySelector('span')!.textContent = verb; els.get('item')!.querySelector('span')!.textContent = left ? `× ${left}` : sv.quick && !isTool(sv.quick) ? 'None' : 'Tool';
  // Buttons that are hidden must not be pressable either.
  layoutTouch(); input.buttons = input.buttons.filter((b) => !els.get(b.id)!.classList.contains('none'));
}
export const refreshTouch = () => { key = ''; };
