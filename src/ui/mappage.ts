// The map page: the place you’re in as seen from above, everything in it you know about, and a way to be pointed at any of it.
import { audio } from '../engine/audio.ts';
import { TOOLS } from '../content/tools.ts';
import { G } from '../game/game.ts';
import * as S from '../game/state.ts';
import { entry } from '../game/atlas.ts';
import { choose, chartOf, feet, spots, type Spot } from '../game/spots.ts';
import { bound, headFor } from '../game/track.ts';
import { T_LIQUID, T_PATH, TILE } from '../world/map.ts';
import { BIOME_INFO } from '../world/profile.ts';
import { OPENS } from '../world/sealed.ts';
import { themeOf } from '../world/themes.ts';
import { chart } from './chart.ts';
import { button, h, icon, objectiveOf, portrait, redraw } from './core.ts';
import { mapColours } from './minimap.ts';
import { photo } from './photo.ts';
import { heading, tools } from './worlds.ts';
import { postcard } from './workshop.ts';

/** Shuts the notebook and gets it out of the picture. */
const camera = (close: () => void) => button([icon(125, 0.6), 'Photo mode'], () => { close(); void photo(); });
/** Below ground you only know the rooms you have stood in. */
function under(box: HTMLElement, close: () => void): void {
  const m = G.map, room = G.deep!.poi.startsWith('seal'), col = mapColours(m), c = h('canvas', { class: 'map', width: m.w * 4, height: m.h * 4 }), x = c.getContext('2d')!, seen = G.deep!.seen;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (seen.has(Math.floor(i / 6) * 100 + Math.floor(j / 6)) && m.c(i, j) !== T_LIQUID) { x.fillStyle = col[m.c(i, j) === T_PATH ? 2 : 0]!; x.fillRect(i * 4, j * 4, 4, 4); }
  for (const p of m.props) if (!p.gone && p.label && seen.has(Math.floor(p.x / TILE / 6) * 100 + Math.floor(p.y / TILE / 6))) { x.fillStyle = p.tag === 'up' || p.tag === 'down' ? '#4fe8d0' : '#ffb45e'; x.fillRect((p.x / TILE) * 4 - 4, (p.y / TILE) * 4 - 4, 8, 8); }
  box.replaceChildren(h('div', { class: 'mapwrap' }, h('div', { class: 'mapbox' }, c, h('div', { class: 'pin me', style: `left:${(G.player.x / m.pw) * 100}%;top:${(G.player.y / m.ph) * 100}%` }, h('i'), h('span', {}, '')))), h('p', { class: 'fine' }, room ? 'One room. Somebody meant to keep it.' : `${themeOf(G.prof!).name} · floor ${G.deep!.depth}. Teal marks the stairs. ${themeOf(G.prof!).rule}`), h('div', { class: 'acts' }, camera(close)));
}
const NAME: Record<string, string> = { yard: 'The yard', wait: 'The Long Wait', museum: 'The Museum' };
/** Keeps the names off each other: under the dot if there’s room, over it if not, and only the dot if it’s that crowded. */
function tidy(frame: HTMLElement): void {
  const B = frame.getBoundingClientRect(), kept: DOMRect[] = [];
  for (const p of frame.querySelectorAll<HTMLElement>('.pin')) {
    const s = p.querySelector('span'); if (!s?.textContent) continue;
    for (const c of ['', 'up', 'right', 'left', 'hush']) {
      p.classList.remove('up', 'right', 'left', 'hush'); if (c) p.classList.add(c); if (c === 'hush') break;
      const r = s.getBoundingClientRect(); if (r.left > B.left && r.right < B.right && r.top > B.top && r.bottom < B.bottom && !kept.some((k) => r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom && r.bottom > k.top)) { kept.push(r); break; }
    }
  }
}
let watch: ResizeObserver | null = null;
export function mapPane(box: HTMLElement, close: () => void): void {
  if (G.kind === 'under') return under(box, close);
  const m = chartOf(), d = G.d!, P = feet(), world = !!G.prof, known = world && !m.loop ? { n: S.SEEN_W, f: (i: number, j: number) => S.isSeen(d, i, j) } : null;
  const list = spots(), go = (s: Spot): void => { audio.sfx('ui'); if (choose(s)) close(); else mapPane(box, close); }, on = bound()?.key;
  const dot = (x: number, y: number, t: string, cls: string, s?: Spot) => h(s ? 'button' : 'div', { class: 'pin ' + cls, style: `left:${(x / m.pw) * 100}%;top:${(y / m.ph) * 100}%`, tabindex: -1, 'aria-label': t, on: s ? () => go(s) : undefined }, h('i'), h('span', {}, t));
  // A name on the map is short, so for people it’s the one everybody calls them by.
  const o = objectiveOf(), first = (s: Spot) => (s.key === on ? 0 : s.kind === 'who' && world ? 2 : 1), short = (s: Spot) => (s.kind === 'town' ? '' : s.kind === 'who' && !/^(Old|Nan|Papery|Mrs?|Sister|The) /.test(s.name) ? s.name.replace(/^(Registrar|Madam|Doctor|Captain) /, '').replace(/ .*$/, '') : s.name);
  const pins = [...list].sort((a, b) => first(a) - first(b)).filter((s) => s.kind !== 'town' || s.key === on).map((s) => dot(s.x, s.y, short(s), [s.kind, s.done ? 'done' : '', s.can ? 'can' : '', s.key === on ? 'way' : ''].join(' '), s));
  const canvas = h('div', { class: 'land' }), frame = h('div', { class: 'mapbox fit' }, canvas, ...pins, o?.x !== undefined && !G.inside && !on ? dot(o.x, o.y!, '', 'obj') : null, dot(P.x, P.y, '', 'me')), wrap = h('div', { class: 'mapwrap' }, frame);
  const row = (s: Spot) => h('button', { class: 'rowb spot' + (s.key === on ? ' sel' : '') + (s.done ? ' lock' : ''), 'data-f': 1, on: () => go(s) }, s.face ? portrait(s.face, '', s.hue) : s.kind === 'seal' ? icon(TOOLS[OPENS[m.sites.find((q) => 's' + q.tag === s.key)!.kind]].icon, 0.6) : h('i', { class: `spotdot ${s.kind}${s.done ? ' done' : ''}` }), h('span', {}, s.name, h('small', {}, s.key === on ? 'Pointing you there. Choose it again to stop.' : s.note)));
  const some = (t: string, l: Spot[]) => (l.length ? [h('h3', {}, t), ...l.map(row)] : []), places = list.filter((s) => s.kind !== 'who'), people = list.filter((s) => s.kind === 'who');
  const side = h('div', { class: 'mapside' }), tell = (): void => redraw(side, () => side.replaceChildren(
    ...(world ? [heading(entry(G.save, G.seed)), h('p', { class: 'fine' }, `${BIOME_INFO[G.prof!.biome].label} · Landmarks ${d.found.length}/${m.pois.length}`), tools(G.seed, tell)] : [h('div', { class: 'wname' }, h('h4', {}, NAME[G.map.hall ?? ''] ?? (G.kind === 'garage' ? 'The garage' : 'The Citadel')))]),
    h('p', { class: 'fine' }, m.loop ? 'It keeps drawing the same café.' : list.length ? 'Choose a place or a person to be pointed there.' : 'Walk about. What you find goes on here.'),
    ...some('Places', places), ...some('People', people),
    h('div', { class: 'acts end' }, world ? button([icon(242, 0.6), 'Make a postcard'], () => void postcard(G.seed)) : null, on ? button('Stop pointing', () => { headFor(null); mapPane(box, close); }) : null, camera(close))));
  tell(); box.replaceChildren(h('div', { class: 'mapcols' }, wrap, side));
  // Drawn to the size it’s shown at, and drawn again if that changes: a phone can be unfolded with the map open.
  let was = '';
  const fit = (): void => {
    if (!wrap.isConnected) return; frame.style.display = 'none'; const W = wrap.clientWidth - 14, H = (wrap.clientHeight > 90 ? wrap.clientHeight : innerHeight * 0.48) - 14; frame.style.display = ''; const s = Math.min(W / m.pw, H / m.ph); if (!(s > 0)) return;
    const w = Math.floor(m.pw * s), t = Math.floor(m.ph * s); if (was === `${w}x${t}`) return; was = `${w}x${t}`; frame.style.width = `${w}px`; frame.style.height = `${t}px`;
    const r = Math.min(3, Math.max(1, devicePixelRatio || 1)); canvas.replaceChildren(chart(m, w * r, known, Math.max(2, Math.round(r * 1.4)))); tidy(frame);
  };
  fit(); watch?.disconnect(); watch = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; watch?.observe(wrap);
}
