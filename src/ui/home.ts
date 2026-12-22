// The things in the garage you can stop and look at: photographs, keepsakes, the jukebox, the fish and the cabinet.
import { audio } from '../engine/audio.ts';
import { draw } from '../engine/gfx.ts';
import { TAU } from '../engine/math.ts';
import { ITEMS } from '../content/items.ts';
import { BIOME_INFO } from '../world/profile.ts';
import { G } from '../game/game.ts';
import { album, called, display, homeTune, keeps, room, showable, shown, tankLine } from '../game/home.ts';
import * as S from '../game/state.ts';
import { button, h, icon, panel, portrait, redraw, sprite } from './core.ts';

const none = (t: string) => h('p', { class: 'empty' }, t);
/** Everyone, once. The dead have a flower and nothing else about them is different. */
export function photos(): Promise<unknown> {
  const all = album(G.save); let sel = all[0]?.key;
  return panel('Photographs', (box) => {
    const show = (): void => redraw(box, () => {
      const p = all.find((q) => q.key === sel);
      box.replaceChildren(h('div', { class: 'cols bench' },
        h('div', { class: 'left shots' }, ...all.map((q) => h('button', { class: 'shot' + (q.key === sel ? ' sel' : ''), 'data-f': 1, 'data-first': q.key === sel ? '1' : undefined, title: q.name, on: () => { sel = q.key; audio.sfx('ui', 0.6); show(); } }, portrait(q.portrait), q.dead ? sprite('keep_40', 0.5) : null))),
        h('div', { class: 'right' }, p ? h('div', { class: 'detail' }, h('div', { class: 'polaroid' }, portrait(p.portrait), h('p', {}, p.line), p.dead ? sprite('keep_40', 0.8) : null), h('h4', {}, p.name), h('p', { class: 'fine' }, `${p.job} · ${p.where}`)) : none('Nobody yet.'))));
    });
    show();
  }, { cls: 'wide' });
}
let kept = '';
/** The second page of the shelves. None of it can be sold. */
export function keepsakes(box: HTMLElement): void {
  const show = (): void => redraw(box, () => {
    const all = keeps(G.save), p = all.find((q) => q.id === kept) ?? all[0];
    box.replaceChildren(h('div', { class: 'cols bench' },
      h('div', { class: 'left list' }, h('div', { class: 'grid five' }, ...all.map((q) => h('button', { class: 'cell keep' + (q === p ? ' sel' : ''), 'data-f': 1, title: q.name, on: () => { kept = q.id; audio.sfx('ui', 0.6); show(); } }, sprite(`keep_${q.art}`, 0.8))))),
      h('div', { class: 'right' }, p ? h('div', { class: 'detail' }, h('div', { class: 'big' }, sprite(`keep_${p.art}`, 2)), h('h4', {}, p.name), h('p', {}, p.note)) : none('Nothing yet.'))));
  });
  show();
}
export function cabinet(): Promise<unknown> {
  let sel = G.save.show?.[0] ?? showable(G.save)[0] ?? '';
  return panel('Display cabinet', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save, inn = (s.show ?? []).filter((k) => shown(s, k)), all = showable(s), p = shown(s, sel), on = inn.includes(sel);
      const cell = (k: string | undefined, cls = '') => { const q = k && shown(s, k); return h('button', { class: `cell keep ${cls} ${k && k === sel ? 'sel' : ''}`, 'data-f': 1, disabled: !q, title: q ? q.name : 'Empty', on: () => { sel = k!; audio.sfx('ui', 0.6); show(); } }, q ? sprite(q.sprite, 0.9) : null); };
      box.replaceChildren(all.length ? h('div', { class: 'cols bench' },
        h('div', { class: 'left list' }, h('h3', {}, 'Behind the glass', h('small', {}, `${inn.length}/${S.SHOW_MAX}`)), h('div', { class: 'grid three' }, ...Array.from({ length: S.SHOW_MAX }, (_, i) => cell(inn[i]))), h('h3', {}, 'Everything you could show'), h('div', { class: 'grid five' }, ...all.map((k) => cell(k, inn.includes(k) ? 'quick' : '')))),
        h('div', { class: 'right' }, p ? h('div', { class: 'detail' }, h('div', { class: 'big' }, sprite(p.sprite, 2)), h('h4', {}, p.name), h('p', {}, p.note), h('div', { class: 'acts' }, button(on ? 'Take it out' : 'Put it in', () => { audio.sfx(display(s, sel) ? 'pickup' : 'uiBad'); show(); }, { cls: 'lit', off: !on && inn.length >= S.SHOW_MAX ? 'The cabinet’s full' : false }))) : null))
        : none('Nine empty places. Relics go in here, and anything you’ve been given to remember somewhere by.'));
    });
    show();
  }, { cls: 'wide' });
}
export function jukebox(): Promise<unknown> {
  return panel('Jukebox', (box) => {
    const s = G.save, all = Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).sort((a, b) => (b.fav ?? 0) - (a.fav ?? 0) || b.lastDay - a.lastDay).slice(0, 200);
    let sel = Number(s.story.juke ?? -1) >= 0 && s.worlds[Number(s.story.juke)] ? Number(s.story.juke) : -1;
    const play = (n: number) => { sel = n; if (n < 0) delete s.story.juke; else s.story.juke = n; homeTune(); show(); };
    const row = (n: number, name: string, note: string, art: HTMLElement) => h('button', { class: 'rowb' + (n === sel ? ' sel' : ''), 'data-f': 1, 'data-first': n === sel ? '1' : undefined, on: () => play(n) }, art, h('span', {}, name), h('small', {}, note));
    const show = (): void => redraw(box, () => {
      const w = sel >= 0 ? s.worlds[sel] : undefined, p = w && G.profile(sel);
      box.replaceChildren(h('div', { class: 'cols bench' },
        h('div', { class: 'left list' }, row(-1, 'The garage', 'As it was', sprite('keep_36', 0.6)), ...all.map((q) => row(q.seed, called(q.seed), String(q.seed), q.fav ? sprite('keep_60', 0.6) : icon(29, 0.8)))),
        h('div', { class: 'right' }, h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(29, 2)), h('h4', {}, p ? called(sel) : 'The garage'), h('p', { class: 'fine' }, p ? `${BIOME_INFO[p.biome].label} · ${sel}` : 'The one that was playing when it all started'), p ? h('p', {}, w!.visits === 1 ? 'You’ve heard it once.' : `You’ve heard it ${w!.visits} times.`) : null, p ? h('div', { class: 'acts' }, button(w!.fav ? 'Take it off the favourites' : 'Keep it near the front', () => { if (w!.fav) delete w!.fav; else w!.fav = 1; audio.sfx('ui'); show(); })) : null))));
    });
    show();
  }, { cls: 'wide' });
}
/** Your nose against the glass. */
export function tank(): Promise<unknown> {
  const c = h('canvas', { width: 220, height: 104 }), x = c.getContext('2d')!, f = G.save.codex.fish, W = 220, H = 104;
  const all = room.fish.filter((k) => k !== 'boot').flatMap((k) => Array.from({ length: Math.min(3, f[k]!) }, () => k)).slice(0, 14).map((k, i) => ({ k, x: 20 + ((i * 53) % 180), y: 22 + ((i * 29) % 56), v: 7 + ((i * 5) % 9), d: i % 2 ? 1 : -1 }));
  let on = true, last = 0, t = 0; const food: { x: number; y: number }[] = [];
  const step = (now: number) => {
    if (!on) return; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fd0e4'); g.addColorStop(0.3, '#3f97bd'); g.addColorStop(1, '#1d5f86'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 5; i++) { const q = 24 + i * 44 + Math.sin(t * 0.4 + i) * 9; x.beginPath(); x.moveTo(q, 0); x.lineTo(q + 15, 0); x.lineTo(q - 9, H); x.lineTo(q - 30, H); x.fill(); }
    x.fillStyle = '#c9b98e'; x.fillRect(0, H - 12, W, 12); x.fillStyle = '#a8966b'; for (let i = 0; i < 46; i++) x.fillRect((i * 37) % W, H - 11 + ((i * 5) % 10), 2, 1);
    for (const [sx, s, q] of [[22, 'pr_reef_3', 0.8], [66, 'pr_reef_4', 0.8], [150, 'pr_reef_3', 0.9], [198, 'pr_reef_2', 0.7]] as const) draw(x, s, sx + Math.sin(t * 0.9 + sx) * 1.4, H - 5, { scale: q });
    if (f.boot) { draw(x, 'icons_119', 112, H - 16, { scale: 0.9 }); x.fillStyle = '#fff'; if (Math.sin(t * 0.7) > 0) { x.fillRect(104, H - 26, 2, 2); x.fillRect(109, H - 26, 2, 2); } }
    for (const b of food) { b.y += dt * 9; x.fillStyle = '#ffc97a'; x.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
    all.forEach((q, i) => {
      const b = food[0] && food[i % food.length]; let vy = Math.sin(t * 0.9 + i * 1.3) * 5, v = q.v;
      if (b) { q.d = b.x > q.x ? 1 : -1; vy = Math.sign(b.y - q.y) * 24; v = 34; if (Math.hypot(b.x - q.x, b.y - q.y) < 7) food.splice(food.indexOf(b), 1); }
      q.x += q.d * v * dt; q.y = Math.max(14, Math.min(H - 20, q.y + vy * dt)); if (q.x < 12) q.d = 1; if (q.x > W - 12) q.d = -1;
      draw(x, `icons_${ITEMS[q.k]!.icon}`, q.x, q.y, { scale: 0.75, flip: q.d < 0, alpha: q.k === 'ghostfish' ? 0.5 : undefined, rot: Math.sin(t * 6 + i) * 0.05 });
    });
    for (let i = food.length - 1; i >= 0; i--) if (food[i]!.y > H - 13) food.splice(i, 1);
    x.strokeStyle = 'rgba(235,250,255,.7)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(18 + i * 24 + Math.sin(t + i) * 2, H - ((t * (9 + (i % 4) * 3) + i * 31) % (H + 6)), 1 + (i % 2), 0, TAU); x.stroke(); }
    requestAnimationFrame(step);
  };
  return panel('Aquarium', (box) => {
    const got = room.fish.map((k) => `${ITEMS[k]!.name} × ${f[k]}`);
    box.replaceChildren(h('div', { class: 'tankbox' }, c), h('p', {}, tankLine()), h('p', { class: 'fine' }, got.join(' · ')), h('div', { class: 'acts' }, button('Feed them', () => { if (food.length < 24) for (let i = 0; i < 8; i++) food.push({ x: 30 + Math.random() * 160, y: 4 + Math.random() * 8 }); room.feed = 3; audio.sfx('dodge', 0.4, 2); }, { cls: 'lit' })));
    requestAnimationFrame((n) => { last = n; step(n); });
    return { onClose: () => { on = false; } };
  });
}
