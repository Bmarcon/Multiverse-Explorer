// The two games that used to be the needle: something on the end of your line, and a voice under the static.
import { audio } from '../engine/audio.ts';
import { input } from '../engine/input.ts';
import { KEYS } from '../engine/keys.ts';
import { clamp } from '../engine/math.ts';
import { button, h, icon, push } from './core.ts';

const box = (cls: string, title: string, hint: string, ic: number, ...kids: HTMLElement[]) => h('div', { class: `veil needle ${cls}` }, h('section', { class: 'panel nbox', role: 'dialog', 'aria-label': title }, h('div', { class: 'nhead' }, icon(ic, 1.4), h('div', {}, h('h2', {}, title), h('p', { class: 'fine' }, hint))), ...kids));

export interface ReelArg { title: string; hint: string; icon: number; /** How hard it fights, 1 being an ordinary fish. */ pull: number; /** How wide your end of it is, from 0 to 1. */ size: number }
/** Hold to wind in, let go to give it line. Keep your float over the fish until it’s in. Says how well it went, 0 to 3. */
export function reel(a: ReelArg): Promise<number> {
  return new Promise((ok) => {
    let alive = true, held = false, x = 0.2, v = 0, fish = 0.4, goal = 0.6, turn = 0.6, got = 0.3, over = 0, all = 0, last = performance.now(), grace = 0.9;
    const mine = h('i', { class: 'nzone' }), it = h('i', { class: 'nfish' }), bar = h('div', { class: 'nbar' }, mine, it), fill = h('i', { style: 'width:30%' }), line = h('div', { class: 'meter nline' }, fill), grip = button('Hold to reel', () => {}, { cls: 'lit' });
    const el = box('reel', a.title, a.hint, a.icon, bar, line, h('div', { class: 'nfoot' }, h('p', { class: 'fine' }, 'Let go to give it line'), grip)); mine.style.width = a.size * 100 + '%';
    const on = (e: Event) => { held = true; e.preventDefault(); }, let_ = () => { held = false; }, kd = (e: KeyboardEvent) => { if (KEYS[e.code]?.some((b) => b === 'ok' || b === 'light')) { held = true; e.preventDefault(); e.stopPropagation(); } }, ku = () => { held = false; };
    el.addEventListener('pointerdown', on); window.addEventListener('pointerup', let_); window.addEventListener('pointercancel', let_); window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku);
    const finish = (n: number) => { if (!alive) return; alive = false; window.removeEventListener('pointerup', let_); window.removeEventListener('pointercancel', let_); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku); off(); ok(n); };
    const off = push({ el, back: () => finish(0), ok: () => {} });
    const tick = (now: number) => {
      if (!alive) return; const dt = Math.min(0.04, (now - last) / 1000); last = now; const pull = held || input.held('interact') || input.held('light');
      v = clamp(v + (pull ? 2.1 : -1.9) * dt, -0.9, 0.9); x += v * dt; if (x < 0 || x > 1 - a.size) { x = clamp(x, 0, 1 - a.size); v *= -0.25; }
      if ((turn -= dt) <= 0) { turn = 0.5 + Math.random() * 1.1 / a.pull; goal = clamp(fish + (Math.random() - 0.5) * 0.9 * a.pull, 0.04, 0.96); } fish += (goal - fish) * Math.min(1, dt * 1.9 * a.pull);
      const hit = fish > x - 0.01 && fish < x + a.size + 0.01; if (grace > 0) grace -= dt; else { all += dt; if (hit) over += dt; got = clamp(got + (hit ? 0.24 : -0.2 * a.pull) * dt, 0, 1); }
      mine.style.left = x * 100 + '%'; it.style.left = fish * 100 + '%'; fill.style.width = got * 100 + '%'; bar.classList.toggle('good', hit);
      if (got >= 1) { audio.sfx('perfect'); const k = over / Math.max(0.1, all); finish(k > 0.86 ? 3 : k > 0.66 ? 2 : 1); return; } if (got <= 0) { audio.sfx('uiBad'); finish(0); return; } requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** Two dials and a wave. Match yours to the one in the static. Says how near you got, 0 to 3. */
export function tune(a: { title: string; hint: string; icon: number }): Promise<number> {
  return new Promise((ok) => {
    const F = 3 + Math.floor(Math.random() * 9), P = Math.floor(Math.random() * 12); let f = 7, p = 6, alive = true, time = 32, last = performance.now(), n = 0; if (Math.abs(f - F) < 2) f = F > 6 ? 3 : 11;
    const c = h('canvas', { width: 300, height: 90, class: 'scope' }), g = c.getContext('2d')!, clock = h('b', {}, ''), near = (): number => { const dp = Math.min((p - P + 12) % 12, (P - p + 12) % 12), d = Math.abs(f - F) * 2 + dp; return d === 0 ? 3 : d <= 1 ? 2 : d <= 3 ? 1 : 0; };
    const dial = (t: string, set: (d: number) => void) => h('div', { class: 'knob' }, button('-', () => { set(-1); audio.sfx('dial', 0.5); }, { cls: 'mini' }), h('span', {}, t), button('+', () => { set(1); audio.sfx('dial', 0.5); }, { cls: 'mini' }));
    const el = box('tuner', a.title, a.hint, a.icon, c, h('div', { class: 'knobs' }, dial('Pitch', (d) => { f = clamp(f + d, 1, 14); }), dial('Time', (d) => { p = (p + d + 12) % 12; })), h('div', { class: 'nfoot' }, clock, button('That’s it', () => finish(near()), { cls: 'lit' })));
    const finish = (k: number) => { if (!alive) return; alive = false; audio.sfx(k ? 'perfect' : 'uiBad'); off(); ok(k); }, off = push({ el, back: () => finish(0) });
    const wave = (hz: number, ph: number, col: string, noise: number, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= 300; x += 3) { const y = 45 + Math.sin((x / 300) * hz * 3.1416 + (ph / 12) * 6.2832) * 26 + (noise ? (Math.sin(x * 12.9 + n * 7.3) + Math.sin(x * 4.1 + n * 3.7)) * noise : 0); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
    const tick = (now: number) => {
      if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; time -= dt; n += dt; const k = near();
      g.fillStyle = '#120d16'; g.fillRect(0, 0, 300, 90); g.fillStyle = '#241a2b'; for (let x = 0; x < 300; x += 30) g.fillRect(x, 0, 1, 90); g.fillRect(0, 45, 300, 1);
      wave(F, P, '#6a5a78', k === 3 ? 0 : 4 - k, 5); wave(f, p, k === 3 ? '#7de08a' : '#ffb45e', 0, 2); clock.textContent = `${Math.max(0, Math.ceil(time))}`; if (time <= 0) { finish(near()); return; } requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
