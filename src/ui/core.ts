// DOM layer: dialogue, HUD, notices, and one focus system for keyboard, controller, mouse and touch.
import { audio } from '../engine/audio.ts';
import { image, spriteUrl, rect, wornUrl } from '../engine/gfx.ts';
import type { Worn } from '../content/wardrobe.ts';
import { input, type Btn } from '../engine/input.ts';
import { keyName } from '../engine/keys.ts';
import { padName } from '../engine/pads.ts';
import { angDiff } from '../engine/math.ts';
import { ITEMS } from '../content/items.ts';
import { WEAPONS } from '../content/weapons.ts';
import { view as aidView } from '../game/aid.ts';
import { G, type Choice, type Speaker, type Ui } from '../game/game.ts';
import { lesson } from '../game/lessons.ts';
import { bgUrl } from '../game/render.ts';
import * as S from '../game/state.ts';
import { TOOLS, isTool } from '../content/tools.ts';
import { drawMini, hasMini } from './minimap.ts';
import { Turns } from './turns.ts';

type Kid = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; on?: (e: Event) => void };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, p: Props = {}, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v as string; else if (k === 'on') e.addEventListener('click', v as EventListener); else if (k === 'style') e.setAttribute('style', v as string); else if (k in e && k !== 'list') (e as unknown as Record<string, unknown>)[k] = v; else e.setAttribute(k, String(v));
  }
  for (const c of kids.flat()) if (c) e.append(c);
  return e;
}
/** The hero’s face in their own colours, whoever is playing. */
export const selfie = (w: Worn, cls = '') => h('div', { class: 'portrait ' + cls }, h('img', { class: 'px', src: wornUrl('po', w), alt: '', draggable: false }));
/** Pixel sprite as an <img>, sized in whole multiples so it stays crisp. */
export function sprite(name: string, k = 1, cls = ''): HTMLElement {
  const r = rect(name), i = h('img', { class: 'px ' + cls, src: spriteUrl(name), alt: '', draggable: false });
  if (r) { i.style.width = `calc(${r[3] * k} * var(--u))`; i.style.height = `calc(${r[4] * k} * var(--u))`; }
  return i;
}
export const icon = (n: number, k = 1, cls = '') => sprite(`icons_${n}`, k, 'ico ' + cls);
/** Somebody’s face, in the colours they’re wearing. */
export const portrait = (id: string, cls = '', hue = 0) => h('div', { class: 'portrait ' + cls }, h('img', { class: 'px', src: spriteUrl(rect('po_' + id) ? 'po_' + id : 'po_scholar', undefined, hue), alt: '', draggable: false }));
export const button = (label: Kid | Kid[], on: () => void, o: { cls?: string; off?: string | boolean; icon?: number } = {}) => h('button', { class: 'btn ' + (o.cls ?? ''), 'data-f': 1, disabled: !!o.off, title: typeof o.off === 'string' ? o.off : undefined, on: () => { audio.sfx('ui'); on(); } }, o.icon !== undefined ? icon(o.icon, 0.6) : null, ...(Array.isArray(label) ? label : [label]), typeof o.off === 'string' && o.off ? h('small', {}, o.off) : null);

const root = () => document.getElementById('ui')!;
const TAG_ICON: Record<string, number> = { quest: 53, ask: 48, gift: 34, coin: 36, fear: 52, fight: 46, join: 54, side: 60, bye: 49, talk: 51, heart: 44, portal: 62, dog: 63 };

// ---- stack of open windows and focus ---------------------------------------------------------------------
interface Modal { el: HTMLElement; back?: () => void; ok?: () => void; tab?: (d: number) => void; tick?: (dt: number) => void }
let speller: (f: HTMLInputElement) => void = () => {};
export const setSpeller = (f: typeof speller) => { speller = f; };
const stack: Modal[] = [];
export function push(m: Modal): () => void {
  stack.push(m); root().append(m.el); input.releaseAll(); input.gameplay = false;
  requestAnimationFrame(() => { if (input.source !== 'touch') focusFirst(m.el); });
  let open = true;
  return () => { if (!open) return; open = false; const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1); m.el.remove(); input.consume('light', 'heavy', 'interact', 'ok', 'back', 'pause', 'dodge', 'menu', 'map', 'aid'); };
}
const foci = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-f]')].filter((e) => !(e as HTMLButtonElement).disabled && e.offsetParent !== null && (e.tagName === 'SUMMARY' || !e.closest('details:not([open])')));
export function focusFirst(el: HTMLElement): void { const l = foci(el), t = l.find((e) => e.dataset.first) ?? l[0]; t?.focus({ preventScroll: false }); }
function moveFocus(el: HTMLElement, dx: number, dy: number): void {
  const l = foci(el), cur = document.activeElement as HTMLElement;
  if (!l.includes(cur)) { l[0]?.focus(); return; }
  const a = cur.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2;
  let best: HTMLElement | null = null, bs = Infinity;
  for (const e of l) {
    if (e === cur) continue;
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - cx, y = b.top + b.height / 2 - cy, along = x * dx + y * dy, off = dx ? Math.max(0, Math.abs(y) - (a.height + b.height) / 2 + 4) : Math.max(0, Math.abs(x) - (a.width + b.width) / 2 + 4);
    if (along < 4) continue;
    // Something that starts before this one ends is above it or below it, not beside it.
    const gap = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom, sc = along + off * 3 + (dx ? Math.abs(y) : Math.abs(x)) * 0.3 + (gap < -6 ? 400 : 0);
    if (sc < bs) { bs = sc; best = e; }
  }
  // Past the last button there may still be something to read.
  const page = dy ? cur.closest<HTMLElement>('.scroll,.list,.right,.mid,.body') : null, room = page ? (dy > 0 ? page.scrollHeight - page.clientHeight - page.scrollTop : page.scrollTop) : 0;
  if (page && room > 2 && (!best || !page.contains(best))) { page.scrollBy({ top: dy * Math.min(room, 90) }); return; }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); audio.sfx('ui', 0.4); }
}
let rep = 0, repBtn: Btn | null = null;
export function updateModals(dt: number): void {
  const m = stack[stack.length - 1];
  input.gameplay = !m && !G.busy;
  if (!m) return;
  if (m.tick) m.tick(dt);
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
  if (m.tick) { if (input.pressed('ok')) m.ok?.(); else if (input.pressed('back') || input.pressed('pause')) { audio.sfx('uiBack'); m.back?.(); } return; }
  for (const [b, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]] as const) {
    if (typing && input.source === 'keyboard') break;
    if (input.pressed(b)) { moveFocus(m.el, dx, dy); repBtn = b; rep = 0.36; }
    else if (input.held(b) && repBtn === b) { rep -= dt; if (rep <= 0) { rep = 0.1; moveFocus(m.el, dx, dy); } }
  }
  if (typing && input.source === 'pad' && input.pressed('ok') && m.el.contains(document.activeElement)) speller(document.activeElement as HTMLInputElement);
  else if (input.pressed('ok') && !typing) { if (m.ok) m.ok(); else { const f = document.activeElement as HTMLElement; if (m.el.contains(f) && f.dataset.f) f.click(); else focusFirst(m.el); } }
  else if (input.pressed('back') || input.pressed('pause') || (input.pressed('menu') && !m.ok)) { if (m.back) { audio.sfx('uiBack'); m.back(); } }
  if (m.tab) { if (input.pressed('tabL')) m.tab(-1); if (input.pressed('tabR')) m.tab(1); }
}
export const modal = () => stack.length > 0;
/** The system Back button: close the top window. False when there is nothing left to close. */
export function backOut(): boolean { const m = stack[stack.length - 1]; if (!m?.back) return false; audio.sfx('uiBack'); m.back(); return true; }

/** A window with a title bar and a way out. Resolves when closed. */
export function panel<T = void>(title: string, build: (body: HTMLElement, close: (v?: T) => void) => { tabs?: { label: string; icon: number }[]; onTab?: (i: number) => void; start?: number; onClose?: () => void } | void, o: { cls?: string; noBack?: boolean } = {}): Promise<T | undefined> {
  return new Promise((ok) => {
    let off = () => {}; if (!stack.length) hush();
    let spec: ReturnType<typeof build>;
    const close = (v?: T) => { off(); (spec as { onClose?: () => void } | undefined)?.onClose?.(); ok(v); }, body = h('div', { class: 'body' }), head = h('header', {}, h('h2', {}, title)), el = h('section', { class: 'panel ' + (o.cls ?? ''), role: 'dialog', 'aria-label': title }, head, body), wrap = h('div', { class: 'veil' }, el);
    spec = build(body, close);
    let tab: Modal['tab'];
    if (spec?.tabs) {
      el.classList.add('tabbed');
      const bar = h('nav', { class: 'tabs' }); let cur = spec.start ?? 0;
      const show = (i: number) => { cur = (i + spec.tabs!.length) % spec.tabs!.length; [...bar.children].forEach((b, k) => b.classList.toggle('on', k === cur)); body.replaceChildren(); body.scrollTop = 0; spec.onTab!(cur); };
      spec.tabs.forEach((t, i) => bar.append(h('button', { class: 'tab', title: t.label, on: () => { audio.sfx('ui'); show(i); } }, icon(t.icon, 0.7), h('span', {}, t.label))));
      head.after(bar); show(cur);
      tab = (d) => { show(cur + d); if (input.source !== 'touch') focusFirst(body); };
    }
    if (!o.noBack) head.append(h('button', { class: 'close', 'aria-label': 'Close', on: () => { audio.sfx('uiBack'); close(); } }, h('i')));
    off = push({ el: wrap, back: o.noBack ? undefined : () => close(), tab });
    audio.sfx('open', 0.5);
  });
}

// ---- dialogue ----------------------------------------------------------------------------------------------------
let talkEl: HTMLElement | null = null, talkOff: (() => void) | null = null, typer = 0;
let advance: (() => void) | null = null;
const turns = new Turns(), talkModal: Modal = { el: h('div'), ok: () => advance?.() };
function talkBox(): HTMLElement {
  if (talkEl) return talkEl;
  talkEl = h('div', { class: 'talk' }, h('div', { class: 'opts' }), h('div', { class: 'say', on: () => advance?.() }, h('div', { class: 'face' }), h('div', { class: 'words' }, h('div', { class: 'who' }), h('p'), h('i', { class: 'more' }))));
  talkModal.el = talkEl;
  talkOff = push(talkModal);
  return talkEl;
}
function face(who: Speaker | null): void {
  const b = talkBox(), f = b.querySelector<HTMLElement>('.face')!, n = b.querySelector<HTMLElement>('.who')!;
  b.classList.toggle('narr', !who);
  if (!who) { f.replaceChildren(); n.replaceChildren(); return; }
  const a = who.actor, k = who.portrait + who.name;
  if (f.dataset.k !== k) { f.dataset.k = k; f.replaceChildren(portrait(who.portrait, '', who.hue ?? a?.hue)); }
  n.replaceChildren(h('b', {}, who.name));
  if (a?.person && a.mem && !a.ally) n.append(h('span', { class: 'tier ' + S.tier(a.mem) }, S.TIER_LABEL[S.tier(a.mem)]), h('span', { class: 'dng', title: 'Danger' }, icon(52, 0.5), String(a.person.danger)));
}
/** The faces that go with the little sign over somebody’s head: a heart, a broken one, crossness, a start, a worry. Not everybody has them all. The same number with a minus in front changes the face and leaves out the sign. */
const MOODS: Record<number, string[]> = { 44: ['_glad', '_smile'], 45: ['_sad'], 46: ['_angry'], 47: ['_shock', '_scared'], 50: ['_worry', '_scared', '_sad'] };
const mooded = (id: string, emote?: number): string => id + (MOODS[Math.abs(emote ?? 0)]?.find((m) => rect('po_' + id + m)) ?? '');
function say(who: Speaker | null, t: string, o: { emote?: number } = {}): Promise<void> {
  return turns.take((ok) => {
    const b = talkBox(), p = b.querySelector('p')!;
    face(who && { ...who, portrait: mooded(who.portrait, o.emote) });
    b.classList.remove('choosing'); b.querySelector('.opts')!.replaceChildren();
    b.querySelector('.emo')?.remove();
    if ((o.emote ?? 0) > 0 && who) { b.querySelector('.face')!.append(icon(o.emote!, 1, 'emo')); who.actor?.emote(o.emote!, 2); }
    let i = 0, done = false; const full = [...t], sp = 34 * G.set.textSpeed;
    b.classList.remove('ready'); p.textContent = '';
    let last = performance.now(), acc = 0;
    clearInterval(typer);
    const finish = () => { done = true; p.textContent = t; b.classList.add('ready'); clearInterval(typer); };
    typer = window.setInterval(() => {
      const now = performance.now(); acc += ((now - last) / 1000) * sp; last = now;
      const n = Math.min(full.length, Math.floor(acc)); if (n === i) return;
      if (who && Math.floor(n / 3) !== Math.floor(i / 3) && /\w/.test(full[n - 1] ?? '')) audio.voice(who.pitch);
      i = n; p.textContent = full.slice(0, i).join('');
      if (/[.?!]/.test(full[i - 1] ?? '') && i < full.length) acc -= sp * 0.12;
      if (i >= full.length) finish();
    }, 26);
    const born = performance.now();
    advance = () => { if (performance.now() - born < 90) return; if (!done) { finish(); return; } advance = null; audio.sfx('ui', 0.4); ok(); };
  });
}
function choose(list: Choice[], prompt?: string): Promise<number> {
  return turns.take((ok) => {
    const b = talkBox(), box = b.querySelector<HTMLElement>('.opts')!;
    clearInterval(typer);
    if (prompt) { face(null); b.querySelector('p')!.textContent = prompt; }
    b.classList.add('choosing'); b.classList.remove('ready');
    advance = null;
    const fin = (i: number) => { audio.sfx('ui'); talkModal.ok = () => advance?.(); talkModal.back = undefined; box.replaceChildren(); b.classList.remove('choosing'); ok(i); };
    box.replaceChildren(...list.map((c, i) => h('button', { class: 'opt t-' + (c.tag ?? 'bye'), 'data-f': 1, 'data-first': i === 0 ? 1 : undefined, disabled: !!c.off, on: () => fin(i) }, icon(TAG_ICON[c.tag ?? 'bye'] ?? 49, 0.6), h('span', {}, c.t), c.off ? h('small', {}, c.off) : null))); box.scrollTop = 0;
    const fits = () => { box.classList.toggle('long', box.scrollHeight > box.clientHeight + 4); box.classList.toggle('end', box.scrollTop + box.clientHeight > box.scrollHeight - 8); }; fits(); box.onscroll = fits;
    const born = performance.now();
    talkModal.ok = () => { if (performance.now() - born < 160) return; const f = document.activeElement as HTMLElement; if (box.contains(f)) f.click(); else focusFirst(box); };
    const last = list[list.length - 1];
    talkModal.back = last?.tag === 'bye' ? () => fin(list.length - 1) : undefined;
    if (input.source !== 'touch') requestAnimationFrame(() => focusFirst(box));
  });
}
function endTalk(): void { turns.drop(); clearInterval(typer); advance = null; talkOff?.(); talkOff = null; talkEl = null; talkModal.ok = () => advance?.(); talkModal.back = undefined; }

// ---- notices -------------------------------------------------------------------------------------------------------
const recent = new Map<string, number>(), notes = new WeakMap<Element, [string, number?]>();
/** Notices wait while a picture fills the screen, and come up when it’s gone. */
let waiting: [string, number?][] | null = null;
function toast(t: string, ic?: number): void {
  if (waiting && document.querySelector('#ui .picture')) { if (waiting.length < 4 && !waiting.some((q) => q[0] === t)) waiting.push([t, ic]); return; }
  const now = performance.now(); if ((recent.get(t) ?? 0) > now - 1400) return;
  recent.set(t, now); if (recent.size > 40) recent.clear();
  const box = document.getElementById('toasts')!, e = h('div', { class: 'toast' }, ic !== undefined ? icon(ic, 0.6) : null, h('span', {}, t));
  notes.set(e, [t, ic]); box.append(e); while (box.children.length > 4) box.firstChild!.remove();
  // Long enough to be read once by somebody who was looking at something else.
  const ms = readTime(t); setTimeout(() => e.classList.add('out'), ms); setTimeout(() => e.remove(), ms + 400);
}
export const readTime = (t: string): number => Math.min(6200, 1700 + t.length * 48);
/** What was being said about the world outside goes when a menu opens, so that it isn’t lying on the buttons. */
function hush(): void { for (const e of [...document.getElementById('toasts')!.children]) { e.classList.add('out'); setTimeout(() => e.remove(), 300); } }
let bannerT = 0;
function banner(t: string, sub?: string): void {
  const b = document.getElementById('banner')!;
  b.replaceChildren(h('b', {}, t), sub ? h('span', {}, sub) : ''); b.className = ''; void b.offsetWidth; b.className = 'show';
  clearTimeout(bannerT); bannerT = window.setTimeout(() => (b.className = ''), 3200);
}
async function picture(id: string, lines: string[]): Promise<void> {
  endTalk(); const mine = !waiting; waiting ??= [];
  for (const e of [...document.getElementById('toasts')!.children]) { if (!e.classList.contains('out')) { waiting.push(notes.get(e)!); recent.delete(e.textContent!); } e.remove(); }
  const female = G.save?.look === 'herof' && ['c_night', 'c_build', 'c_stay', 'c_home'].includes(id);
  let src = bgUrl(id); if (female) { try { await image(bgUrl(id + '_f')); src = bgUrl(id + '_f'); } catch { /* use the other */ } }
  // The picture fills the screen. What little of it a very wide or very tall screen would lose is shown, blurred, behind it.
  const p = h('p'), el = h('div', { class: 'picture', on: () => go() }, h('div', { class: 'frame' }, h('img', { class: 'px', src, alt: '' })), h('div', { class: 'cap' }, p, h('i', { class: 'more' })));
  let go = () => {};
  const off = push({ el, ok: () => go() });
  audio.sfx('ui', 0.2);
  for (const t of lines) await new Promise<void>((ok) => {
    let n = 0, done = false; el.classList.remove('ready'); p.textContent = '';
    const iv = window.setInterval(() => { n += 1.1 * G.set.textSpeed; p.textContent = t.slice(0, Math.floor(n)); if (n >= t.length) { done = true; clearInterval(iv); el.classList.add('ready'); } }, 26), born = performance.now();
    go = () => { if (performance.now() - born < 160) return; if (!done) { done = true; clearInterval(iv); p.textContent = t; el.classList.add('ready'); } else ok(); };
  });
  el.classList.add('out'); await new Promise((r) => setTimeout(r, 260)); off();
  if (mine) { const l = waiting ?? []; waiting = null; for (const q of l) toast(...q); }
}
function fade(on: boolean, color = '#0b0710'): Promise<void> { const f = document.getElementById('fade')!; if (on) f.style.background = color; f.className = on ? 'on' : ''; return new Promise((ok) => setTimeout(ok, 360)); }

// ---- HUD --------------------------------------------------------------------------------------------------------------
let hudEl: Record<string, HTMLElement> = {}, hudKey: Record<string, string> = {};
export let objectiveOf: () => { text: string; x?: number; y?: number } | null = () => null;
export const setObjective = (f: typeof objectiveOf) => { objectiveOf = f; };
export function buildHud(): void {
  const q = (id: string, ...k: Kid[]) => (hudEl[id] = h('div', { id }, ...k));
  document.getElementById('hud')!.replaceChildren(
    h('div', { class: 'vitals' }, q('mug'), h('div', { class: 'bars' }, h('div', { class: 'bar hp' }, q('hpGhost'), q('hpFill'), q('hpText')), h('div', { class: 'bar en' }, q('enFill'))), h('div', { class: 'row' }, q('hands'), q('quick'), q('coins')), q('buffs'), q('mini', h('canvas', { width: 58, height: 58 }))),
    h('div', { class: 'goal' }, q('arrow', h('i')), q('goal')),
    q('boss', h('b'), h('div', { class: 'bar' }, h('i'))),
    q('aid'), q('lesson'), q('place'), q('sys', h('button', { class: 'sq', 'data-b': 'map', 'aria-label': 'Map', on: () => input.tap('map') }, icon(43, 0.8)), h('button', { class: 'sq', 'data-b': 'menu', 'aria-label': 'Menu', on: () => input.tap('menu') }, icon(1, 0.8)), h('button', { class: 'sq gun', 'aria-label': 'Portal gun', on: () => input.tap('recall') }, icon(62, 0.8))));
}
/** What to press, as it’s written on whatever is in your hands. */
const GLASS: Partial<Record<Btn, string>> = { light: 'Hit', heavy: 'Heavy', dodge: 'Roll', shield: 'Shield', special: 'Special', item: 'Item', swap: 'Swap', map: 'Map', menu: 'Bag' };
export function cap(b: Btn): string {
  const own = input.source === 'keyboard', key = own ? keyName(b) : input.source === 'pad' ? padName(b, input.make) : GLASS[b] ?? '', side = !own ? '' : b === 'light' ? 'left' : b === 'heavy' ? 'right' : '';
  // Until they’ve used one or the other there’s no telling which hand is where.
  return !side ? key : input.mouse.used ? `${side[0]!.toUpperCase()}${side.slice(1)} click` : input.typed ? key : `${key} or ${side} click`;
}
const once = (k: string, v: string, f: () => void) => { if (hudKey[k] !== v) { hudKey[k] = v; f(); } };
let ghost = 1;
export function updateHud(dt: number): void {
  const s = G.save, p = G.player, E = hudEl; if (!s || !p || !E.hpFill) return;
  const hide = G.busy > 0 || modal() || G.dead;
  once('hide', String(hide), () => document.body.classList.toggle('talking', hide));
  const hp = Math.max(0, p.hp / p.maxHp), en = Math.max(0, s.energy / S.maxEnergy(s));
  ghost = ghost > hp ? Math.max(hp, ghost - dt * 0.5) : hp;
  E.hpFill.style.transform = `scaleX(${hp})`; E.hpGhost!.style.transform = `scaleX(${ghost})`; E.enFill!.style.transform = `scaleX(${en})`;
  once('hp', `${Math.ceil(p.hp)}/${p.maxHp}`, () => { E.hpText!.textContent = hudKey.hp!; });
  const mood = hp < 0.3 ? '_sad' : G.inCombat() ? '_angry' : '';
  once('mug', s.look + mood, () => E.mug!.replaceChildren(h('img', { class: 'px', alt: '', src: spriteUrl(rect('po_' + s.look + mood) ? 'po_' + s.look + mood : 'po_' + s.look) }))); once('low', String(hp < 0.3), () => E.mug!.classList.toggle('low', hp < 0.3));
  once('coins', String(s.credits), () => E.coins!.replaceChildren(icon(36, 0.6), String(s.credits)));
  // What’s in the gun, on the button for it. Only while you’re walking a route.
  once('charge', s.route ? String(s.route.ch) : '', () => { for (const e of document.querySelectorAll<HTMLElement>('.sq.gun')) if (hudKey.charge) e.dataset.n = hudKey.charge; else delete e.dataset.n; });
  once('hands', s.hands.join() + s.hand + (G.cds.special > 0 ? Math.ceil(G.cds.special * 4) : 0), () => E.hands!.replaceChildren(...s.hands.map((id, i) => h('div', { class: 'slot' + (i === s.hand ? ' on' : '') }, id ? sprite(`weapons_${WEAPONS[id]!.icon}`, 0.42) : null, i === s.hand && G.cds.special > 0 && id ? h('i', { style: `height:${(G.cds.special / WEAPONS[id]!.special.cd) * 100}%` }) : null))));
  const tool = isTool(s.quick) ? TOOLS[s.quick] : null, rest = tool ? Math.ceil(G.cds.tool) : 0; once('quick', s.quick + ':' + (tool ? rest : s.quick ? S.count(s, s.quick) : 0), () => tool ? E.quick!.replaceChildren(icon(tool.icon, 0.8), h('b', {}, rest ? String(rest) : '')) : E.quick!.replaceChildren(...(s.quick ? [icon(ITEMS[s.quick]!.icon, 0.8), h('b', {}, String(S.count(s, s.quick)))] : [])));
  once('place', `${G.kind}${G.map.hall ?? ''}${G.seed}${S.day(s)}:${Math.floor(G.hour)}${Math.floor((G.hour % 1) * 6)}${s.heat >= 3}${G.unsaved}`, () => { const hr = Math.floor(G.hour), mn = G.prof?.rare === 'still' && hr === 15 && G.d && !G.d.flags.ran ? 56 : Math.floor((G.hour % 1) * 6) * 10; E.place!.replaceChildren(h('b', {}, G.kind === 'garage' ? 'Garage' : G.map.hall === 'yard' ? 'The Yard' : G.kind === 'citadel' ? 'The Citadel' : G.prof?.name ?? ''), h('span', {}, G.seed >= 0 ? `World ${G.seed}` : `Day ${S.day(s) + 1}`), h('span', {}, h('i', { class: 'sky' + (G.night ? ' night' : '') }), `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`), ...(s.heat >= 3 ? [h('span', { class: 'hunted' }, 'Hunted')] : []), ...(G.unsaved ? [h('span', { class: 'warn' }, 'Not saved')] : [])); });
  once('buffs', (['stim', 'cell', 'stew'] as const).map((k) => Math.ceil(G.buffs[k])).join() + Object.keys(p.st).join() + (s.meal && s.meal.until > s.clock ? s.meal.id : ''), () => E.buffs!.replaceChildren(...(s.meal && s.meal.until > s.clock ? [h('div', { class: 'meal' }, icon(ITEMS[s.meal.id]!.icon, 0.6))] : []), ...([['stim', 21], ['cell', 22], ['stew', 27]] as const).filter(([k]) => G.buffs[k] > 0).map(([k, i]) => h('div', {}, icon(i, 0.6), String(Math.ceil(G.buffs[k])))), ...Object.keys(p.st).map((k) => h('div', { class: 'bad' }, icon({ burn: 57, chill: 58, shock: 56, poison: 59, hush: 49 }[k]!, 0.6)))));
  const o = objectiveOf();
  once('goal', o?.text ?? '', () => { E.goal!.textContent = o?.text ?? ''; E.goal!.parentElement!.classList.toggle('none', !o); });
  const far = o?.x !== undefined ? Math.hypot(o.x - p.x, o.y! - p.y) : 0;
  once('arrow', far > 60 ? 'y' : 'n', () => (E.arrow!.style.display = far > 60 ? '' : 'none'));
  if (far > 60) { const a = Math.atan2(o!.y! - p.y, o!.x! - p.x); arrow += angDiff(arrow, a) * Math.min(1, dt * 10); (E.arrow!.firstChild as HTMLElement).style.transform = `rotate(${arrow}rad)`; }
  const mini = hasMini(); once('mini', String(mini), () => E.mini!.classList.toggle('none', !mini));
  if (mini && !hide) drawMini(E.mini!.firstChild as HTMLCanvasElement, dt, o);
  const v = hide ? null : aidView();
  once('aid', v ? v.id : '', () => { E.aid!.classList.toggle('on', !!v); if (v) { const f = portrait(v.portrait, '', v.hue); E.aid!.replaceChildren(h('i'), f, h('b'), h('span', {}, v.name)); hudKey.aidk = ''; } });
  if (v) { once('aidk', input.source + keyName('aid'), () => { const b = E.aid!.querySelector('b')!; b.className = input.source === 'pad' ? 'pad' : ''; b.textContent = input.source === 'pad' ? '' : keyName('aid'); }); once('aidr', String(Math.ceil(v.left * 40)), () => { E.aid!.style.setProperty('--k', `${Math.round((1 - v.left) * 100)}%`); E.aid!.classList.toggle('wait', v.left > 0); }); }
  const L = hide ? null : lesson();
  once('lesson', L ? [L.id, L.ok, L.text, cap(L.btn)].join() : '', () => {
    document.body.classList.toggle('teaching', !!L); E.lesson!.className = L ? 'on' + (L.ok ? ' ok' : '') : ''; if (L) E.lesson!.replaceChildren(h('b', {}, cap(L.btn)), h('span', {}, L.text));
    // With buttons on the glass, the button itself says so as well.
    for (const e of document.querySelectorAll('.teach')) e.classList.remove('teach'); if (L && !L.ok && input.source === 'touch') document.querySelector(`#touch .tb.${L.btn}, #sys [data-b="${L.btn}"]`)?.classList.add('teach');
  });
  const b = G.boss, m = G.meter;
  once('bossn', m ? m.label + (m.bad ? '!' : '') : b?.bossName ?? '', () => { E.boss!.classList.toggle('on', !!(b || m)); E.boss!.classList.toggle('lit', !!m && !m.bad); E.boss!.querySelector('b')!.textContent = m?.label ?? b?.bossName ?? ''; });
  if (m || b) (E.boss!.querySelector('i') as HTMLElement).style.transform = `scaleX(${m ? Math.min(1, m.v) : Math.max(0, b!.hp / b!.maxHp)})`;
}
let arrow = 0;
export const resetHud = () => { hudKey = {}; ghost = 1; };

let opener: (p: string, arg?: unknown) => Promise<unknown> = async () => null;
export const setOpener = (f: typeof opener) => { opener = f; };
export const ui: Ui = { say, choose, toast, banner, picture, fade, endTalk, open: (p, a) => opener(p, a), hud: resetHud, modal };
/** Rebuilds a pane but keeps the player's place in it. */
export function redraw(box: HTMLElement, f: () => void): void { const i = [...box.querySelectorAll('[data-f]')].indexOf(document.activeElement as Element), y = [...box.querySelectorAll<HTMLElement>('.list,.scroll')].map((e) => e.scrollTop); f(); [...box.querySelectorAll<HTMLElement>('.list,.scroll')].forEach((e, k) => (e.scrollTop = y[k] ?? 0)); if (i >= 0 && input.source !== 'touch') (([...box.querySelectorAll<HTMLElement>('[data-f]')][i] ?? box.querySelector('[data-f]')) as HTMLElement | null)?.focus(); }
