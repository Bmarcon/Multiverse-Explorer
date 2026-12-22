// Writing things down: with a keyboard, with the phone's own, or one letter at a time with a thumbstick.
import { audio } from '../engine/audio.ts';
import { input } from '../engine/input.ts';
import { button, h, panel, setSpeller } from './core.ts';

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl’', 'zxcvbnm,.?'];
/** Letters to pick from. `picks` are whole answers, for when spelling it out would take all evening. */
export function spell(title: string, value: string, max: number, picks: string[] = []): Promise<string | undefined> {
  let v = value.slice(0, max), up = !v, off = () => {};
  return panel<string>(title, (box, close) => {
    const out = h('p', { class: 'typed', 'aria-live': 'polite' }), left = h('small');
    const keys = [...ROWS.join('')].map((c) => h('button', { 'data-f': 1, 'data-first': c === 'q' ? '1' : undefined, on: () => put(c) }, c));
    const paint = () => { out.textContent = `${v}_`; left.textContent = `${v.length}/${max}`; keys.forEach((k, i) => { const c = [...ROWS.join('')][i]!; k.textContent = up ? c.toUpperCase() : c; }); shift.classList.toggle('lit', up); };
    const put = (c: string) => { if (v.length >= max) { audio.sfx('uiBad'); return; } v += up ? c.toUpperCase() : c; if (c !== ' ' || !/[.?!] $/.test(v)) up = false; else up = true; audio.sfx('talk', 0.7); paint(); };
    const del = () => { v = v.slice(0, -1); up = !v; audio.sfx('uiBack', 0.6); paint(); };
    const shift = button('Shift', () => { up = !up; paint(); });
    // Somebody may reach for a real keyboard half way through.
    const key = (e: KeyboardEvent) => { if (!box.isConnected || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key.length === 1) { up = false; put(e.key); } else if (e.key === 'Backspace') del(); else if (e.key === 'Enter') close(v.trim()); else return; e.preventDefault(); e.stopImmediatePropagation(); };
    window.addEventListener('keydown', key, true); off = () => window.removeEventListener('keydown', key, true);
    box.replaceChildren(h('div', { class: 'typing' }, out, left), picks.length ? h('div', { class: 'acts picks' }, ...picks.map((p) => button(p, () => close(p), { cls: 'mini' }))) : '', h('div', { class: 'letters' }, ...keys), h('div', { class: 'acts' }, shift, button('Space', () => put(' '), { cls: 'space' }), button('Delete', del), button('Done', () => close(v.trim()), { cls: 'lit' })));
    paint(); return { onClose: () => off() };
  }, { cls: 'speller' });
}
/** Asks for a few words. Nothing back means they thought better of it; an empty answer means take it away. */
export function ask(title: string, value: string, o: { max: number; long?: boolean; hint?: string; clear?: string }): Promise<string | undefined> {
  if (input.source === 'pad') return spell(title, value, o.max);
  return panel<string>(title, (box, close) => {
    const f = h(o.long ? 'textarea' : 'input', { maxLength: o.max, 'data-f': 1, 'data-first': '1', 'aria-label': title, enterkeyhint: 'done', autocomplete: 'off', ...(o.long ? { rows: 4 } : { type: 'text' }) }) as HTMLInputElement, left = h('small', { class: 'fine' }), count = () => { left.textContent = `${f.value.length}/${o.max}`; }, done = () => close(f.value.trim());
    f.value = value; count(); f.addEventListener('input', count);
    f.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); done(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); audio.sfx('uiBack'); close(); } });
    box.replaceChildren(...(o.hint ? [h('p', { class: 'fine' }, o.hint)] : []), f, h('div', { class: 'acts' }, button('Save', done, { cls: 'lit' }), value ? button(o.clear ?? 'Rub it out', () => close('')) : null, left));
    // Straight away, while the tap still counts as one, or a phone will not bring its keyboard up.
    queueMicrotask(() => { f.focus(); f.setSelectionRange(f.value.length, f.value.length); });
  }, { cls: 'slim asking' });
}
/** Any box to type in can be filled from a controller. */
setSpeller((f) => { const picks = (f.dataset.picks ?? '').split('|').filter(Boolean); void spell(f.getAttribute('aria-label') ?? 'Write something', f.value, f.maxLength > 0 ? f.maxLength : 60, picks).then((v) => { if (v === undefined || !f.isConnected) return; f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); }); });
