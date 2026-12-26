// Holding the moment. The interface gets out of the way, the view can be nudged, and the device takes the picture.
import { input } from '../engine/input.ts';
import { padName } from '../engine/pads.ts';
import { clamp } from '../engine/math.ts';
import { G } from '../game/game.ts';
import { button, h, push } from './core.ts';

/** As far as you can lean, in the world's own pixels. */
const LEAN = 190;
export function photo(): Promise<void> {
  if (!G.map || G.busy || G.dead || G.lens) return Promise.resolve();
  return new Promise((ok) => {
    const at = { x: G.cam.x, y: G.cam.y, shake: G.cam.shake }, page = document.getElementById('game') as HTMLCanvasElement, say = h('p'), bar = h('div', { class: 'lensbar' }, say, button('Put it away', () => finish(), { cls: 'mini' })), el = h('div', { class: 'lens', role: 'dialog', 'aria-label': 'Photo mode' }, bar);
    let shown = 3.4, drag: { id: number; x: number; y: number; far: number } | null = null;
    const words = () => { say.textContent = input.source === 'touch' ? 'Drag to frame it, then take a screenshot.' : input.source === 'pad' ? `Stick to frame it, then take a screenshot. ${padName('dodge', input.make)} when you’re done.` : 'Arrows or drag to frame it, then take a screenshot. Esc when you’re done.'; };
    const show = (t = 3.4) => { words(); shown = t; bar.classList.remove('gone'); };
    const move = (dx: number, dy: number) => { G.cam.x = clamp(G.cam.x + dx, at.x - LEAN, at.x + LEAN); G.cam.y = clamp(G.cam.y + dy, at.y - LEAN, at.y + LEAN); G.clampCam(); };
    const finish = () => { if (!G.lens) return; G.lens = false; document.body.classList.remove('lensed'); off(); Object.assign(G.cam, at); G.clampCam(); ok(); };
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; });
    el.addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId) return; const k = page.width / (page.clientWidth || 1), dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); drag.x = e.clientX; drag.y = e.clientY; move(-dx * k, -dy * k); if (drag.far > 12) shown = Math.min(shown, 0.2); });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { if (drag?.id !== (e as PointerEvent).pointerId) return; const tap = drag.far < 8; drag = null; if (tap && n === 'pointerup') show(); });
    G.lens = true; document.body.classList.add('lensed'); G.cam.shake = 0; words();
    const off = push({ el, back: finish, ok: () => show(), tick: (dt) => {
      const x = Number(input.held('right')) - Number(input.held('left')), y = Number(input.held('down')) - Number(input.held('up'));
      if (x || y) { const k = 150 * dt / Math.hypot(x, y); move(x * k, y * k); shown = Math.min(shown, 0.2); }
      if (input.pressed('photo')) { finish(); return; }
      if (shown > 0 && (shown -= dt) <= 0) bar.classList.add('gone');
    } });
  });
}
