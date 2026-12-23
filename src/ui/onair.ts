// The radio, written down. It sits over the room and never takes the controls away.
import { air } from '../game/onair.ts';
import { h, icon, portrait } from './core.ts';

let box: HTMLElement | null = null, key = '';
export function drawAir(): void {
  const k = air.on ? air.lanes.map((l) => (l ? `${l.id}${l.old ? '-' : ''}` : '')).join() : 'off'; if (k === key && box?.isConnected) return; key = k;
  if (!box?.isConnected) { box = h('div', { id: 'onair', 'aria-live': 'off' }, ...air.lanes.map(() => h('div', { class: 'lane' }))); document.getElementById('hud')!.append(box); }
  document.body.classList.toggle('onair', air.on);
  air.lanes.forEach((l, i) => {
    const el = box!.children[i] as HTMLElement; if (!air.on || !l) { el.classList.remove('on', 'old'); return; }
    if (el.dataset.id !== String(l.id)) {
      el.dataset.id = String(l.id); const f = l.portrait ? portrait(l.portrait) : h('div', { class: 'portrait who' }, icon(48, 0.6)); f.hidden = !l.name; if (l.hue) { const g = f.querySelector('img'); if (g) g.style.filter = `hue-rotate(${l.hue * 0.5}deg)`; }
      el.replaceChildren(f, h('p', {}, l.name ? h('b', {}, l.name, l.town ? h('small', {}, l.town) : '') : '', h('span', {}, l.t)));
    }
    el.classList.add('on'); el.classList.toggle('old', l.old);
  });
}
