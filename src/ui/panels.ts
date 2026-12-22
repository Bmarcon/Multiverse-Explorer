// Bag, bench, dial, shops, boards, storage, map, journal and options.
import { audio } from '../engine/audio.ts';
import { input } from '../engine/input.ts';
import { platform, quitApp, setHaptics, toggleFullscreen } from '../engine/storage.ts';
import { GIFTS, ITEMS, RECIPES, type Cost } from '../content/items.ts';
import { ENEMIES, APEX } from '../content/enemies.ts';
import { POI_NAME } from '../content/voices.ts';
import { UPGRADES, WEAPONS, WEAPON_LIST, MAX_MK, mkCost, mkMul } from '../content/weapons.ts';
import { BIOME_INFO, LAWS, DIVERGENCES, MAX_SEED, type WorldProfile } from '../world/profile.ts';
import { TILE, T_LIQUID, T_PATH } from '../world/map.ts';
import { useItem } from '../game/combat.ts';
import { G } from '../game/game.ts';
import { bounties, complete, tracked } from '../game/quests.ts';
import * as S from '../game/state.ts';
import type { StockLine } from '../game/talk.ts';
import { button, h, icon, objectiveOf, panel, portrait, setOpener, sprite } from './core.ts';
import { layoutTouch, refreshTouch } from './touch.ts';

const costRow = (c: Cost) => h('div', { class: 'cost' }, ...Object.entries(c).map(([id, n]) => { const have = S.countAll(G.save, id); return h('span', { class: have >= n ? 'ok' : 'no', title: ITEMS[id]!.name }, icon(ITEMS[id]!.icon, 0.6), h('em', {}, `${have}/${n}`), h('small', {}, ITEMS[id]!.name)); }));
const itemBtn = (x: S.Slot | null, on: () => void, sel = false, cls = '') => h('button', { class: `cell ${cls} ${sel ? 'sel' : ''} ${x ? ITEMS[x.id]!.kind : 'empty'}`, 'data-f': 1, title: x ? ITEMS[x.id]!.name : 'Empty', on: () => { audio.sfx('ui'); on(); } }, x ? icon(ITEMS[x.id]!.icon, 1) : null, x && x.n > 1 ? h('b', {}, String(x.n)) : null);
const weaponStats = (id: string, mk: number) => { const w = WEAPONS[id]!; return h('dl', { class: 'stats' }, h('dt', {}, 'Damage'), h('dd', {}, String(Math.round(w.dmg * mkMul(mk)))), h('dt', {}, 'Speed'), h('dd', {}, w.rate < 0.2 ? 'Very fast' : w.rate < 0.3 ? 'Fast' : w.rate < 0.5 ? 'Steady' : 'Slow'), h('dt', {}, 'Heavy'), h('dd', {}, w.heavy), h('dt', {}, 'Special'), h('dd', {}, `${w.special.name}. ${w.special.desc}`)); };
const pips = (mk: number) => h('span', { class: 'pips' }, ...Array.from({ length: MAX_MK }, (_, i) => h('i', { class: i < mk ? 'on' : '' })));
const empty = (t: string) => h('p', { class: 'empty' }, t);
/** Rebuilds a pane but keeps the player's place in it. */
function redraw(box: HTMLElement, f: () => void): void { const i = [...box.querySelectorAll('[data-f]')].indexOf(document.activeElement as Element), y = [...box.querySelectorAll<HTMLElement>('.list,.scroll')].map((e) => e.scrollTop); f(); [...box.querySelectorAll<HTMLElement>('.list,.scroll')].forEach((e, k) => (e.scrollTop = y[k] ?? 0)); if (i >= 0 && input.source !== 'touch') (([...box.querySelectorAll<HTMLElement>('[data-f]')][i] ?? box.querySelector('[data-f]')) as HTMLElement | null)?.focus(); }

// ---- bag -------------------------------------------------------------------------------------------------
function bagPane(box: HTMLElement): void {
  let sel = G.save.bag.findIndex(Boolean);
  const show = () => redraw(box, () => {
    const s = G.save, x = s.bag[sel] ?? null, d = x && ITEMS[x.id]!, r = S.renown(s), lo = S.FAME_AT[r - 1]!, hi = S.FAME_AT[r] ?? lo + 1;
    box.replaceChildren(h('div', { class: 'cols' },
      h('div', { class: 'left' }, h('h3', {}, 'Bag', h('small', {}, `${s.bag.filter(Boolean).length} of 10 slots`)), h('div', { class: 'grid five' }, ...s.bag.map((q, i) => itemBtn(q, () => { sel = i; show(); }, i === sel, q && q.id === s.quick ? 'quick' : ''))),
        h('h3', {}, 'At hand', h('small', {}, 'Change these at the weapon case')), h('div', { class: 'hands3' }, ...s.hands.map((id, i) => h('button', { class: 'cell wide ' + (i === s.hand ? 'sel' : ''), 'data-f': 1, disabled: !id, on: () => { s.hand = i; audio.sfx('ui'); show(); } }, id ? sprite(`weapons_${WEAPONS[id]!.icon}`, 0.7) : null, h('small', {}, id ? WEAPONS[id]!.name : 'Empty'))))),
      h('div', { class: 'right' }, x && d ? h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(d.icon, 2)), h('h4', {}, d.name), h('p', {}, d.desc), h('div', { class: 'acts' }, d.kind === 'use' ? button('Use', () => { if (useItem(x.id)) show(); }) : null, d.kind === 'use' ? button(s.quick === x.id ? 'Quick slot' : 'Set quick', () => { s.quick = x.id; show(); }, { off: s.quick === x.id }) : null, d.kind !== 'key' && G.kind !== 'garage' ? button('Drop', () => { const n = x.n; s.bag[sel] = null; G.drop(x.id, n, G.player.x, G.player.y + 26); if (s.quick === x.id && !S.count(s, x.id)) s.quick = null; show(); }) : null)) : empty('Pick something up and it goes here.'),
        h('div', { class: 'you' }, portrait(s.look), h('div', {}, h('h4', {}, s.name), h('p', {}, `Renown ${r}: ${S.RENOWN_NAME[r - 1]}`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, ((s.fame - lo) / (hi - lo)) * 100)}%` })), h('p', { class: 'fine' }, `Health ${Math.ceil(G.player.hp)}/${S.maxHp(s)}   Energy ${S.maxEnergy(s)}`), h('p', { class: 'fine' }, s.heat >= 3 ? 'People have talked. Hunters know your face.' : s.heat ? 'Somebody has been talking about you.' : 'Nobody is looking for you.')))))); });
  show();
}
// ---- people ------------------------------------------------------------------------------------------------
interface Card { n: string; p: string; d: number; j: string; t: string[]; h?: number }
function peoplePane(box: HTMLElement): void {
  const s = G.save, l: { c: Card; m: S.PersonMem; w: number }[] = [];
  for (const w of Object.values(s.worlds)) for (const m of Object.values(w.people)) if (m.card) l.push({ c: JSON.parse(m.card) as Card, m, w: w.seed });
  l.sort((a, b) => (b.w === G.seed ? 1 : 0) - (a.w === G.seed ? 1 : 0) || b.m.rel - a.m.rel);
  box.replaceChildren(l.length ? h('div', { class: 'list people' }, ...l.map(({ c, m, w }) => h('div', { class: 'person' + (m.dead ? ' dead' : ''), 'data-f': 1, tabindex: 0 }, portrait(c.p, 'sm'), h('div', {}, h('h4', {}, c.n, h('span', { class: 'tier ' + S.tier(m) }, m.dead ? 'Dead' : S.TIER_LABEL[S.tier(m)])), h('p', {}, `${c.j}. ${c.t.join(', ')}. Danger ${c.d}.`), h('p', { class: 'fine' }, w >= 0 ? `${G.profile(w).name}, seed ${w}` : w === -2 ? 'The Citadel' : 'Home', m.sided ? `. You ${m.sided === 'with' ? 'took their side' : m.sided === 'against' ? 'sided against them' : 'found a better answer'}.` : '', m.silenced ? ' Keeping quiet for you.' : '', m.grudge ? ' Holds a grudge.' : '')), h('div', { class: 'rel' }, h('i', { style: `left:${50 + m.rel / 2}%` }))))) : empty('Nobody yet. Go and meet someone.'));
}
// ---- map ----------------------------------------------------------------------------------------------------
const MAPCOL: Record<string, [string, string, string]> = { frost: ['#e8f1f8', '#8fc3e0', '#b89a7c'], ash: ['#4c4148', '#d9622e', '#7d6a62'], verdant: ['#5d8b46', '#3d7f9e', '#b08d5e'], fungal: ['#5a4a72', '#8a4fb0', '#b99cc4'], glass: ['#d9b172', '#7fc7c0', '#f0dcb0'], drowned: ['#7d8f7a', '#33647f', '#b9ac88'], meadow: ['#a9a34e', '#4e8fb3', '#c9a56c'], crystal: ['#9a9fb8', '#5a5f9c', '#d6d8e6'], city: ['#6d7468', '#3f5563', '#a7a59a'], zero: ['#6f755f', '#454e58', '#948a78'] };
function mapPane(box: HTMLElement): void {
  if (G.kind === 'garage' || G.kind === 'citadel') { box.replaceChildren(empty(G.kind === 'garage' ? 'You know where everything is in here. More or less.' : 'The Citadel: parts to the west, arms and curios to the east, the laboratory north, the ring south.')); return; }
  const map = G.outside?.map ?? G.map, d = G.d!, P = G.inside ? G.inside.back : G.player, c = h('canvas', { class: 'map', width: map.w * 4, height: map.h * 4 }), x = c.getContext('2d')!, col = MAPCOL[map.tiles] ?? MAPCOL.meadow!, sc = S.SEEN_W / map.w;
  for (let j = 0; j < map.h; j++) for (let i = 0; i < map.w; i++) { if (!S.isSeen(d, Math.floor(i * sc), Math.floor(j * sc))) continue; const t = map.c(i, j); x.fillStyle = col[t === T_LIQUID ? 1 : t === T_PATH ? 2 : 0]; x.fillRect(i * 4, j * 4, 4, 4); }
  const at = (px: number, py: number) => [(px / TILE) * 4, (py / TILE) * 4] as const;
  for (const p of map.props) if (!p.gone && p.kind === 'tree') { const [a, b] = at(p.x, p.y); if (S.isSeen(d, Math.floor((p.x / TILE) * sc), Math.floor((p.y / TILE) * sc))) { x.fillStyle = 'rgba(20,30,20,.35)'; x.fillRect(a - 2, b - 4, 4, 4); } }
  const mark = (px: number, py: number, f: string, r = 4) => { const [a, b] = at(px, py); x.fillStyle = '#1a1420'; x.fillRect(a - r - 1, b - r - 1, r * 2 + 2, r * 2 + 2); x.fillStyle = f; x.fillRect(a - r, b - r, r * 2, r * 2); };
  for (const b of map.buildings) if (S.isSeen(d, Math.floor((b.x / TILE) * sc), Math.floor((b.y / TILE) * sc))) mark(b.x, b.y - 30, '#ffb45e', 6);
  const pins: HTMLElement[] = [], pin = (px: number, py: number, t: string, cls = '') => pins.push(h('div', { class: 'pin ' + cls, style: `left:${(px / map.pw) * 100}%;top:${(py / map.ph) * 100}%` }, h('i'), h('span', {}, t)));
  for (const q of map.pois) if (d.found.includes(q.tag)) pin(q.x, q.y, POI_NAME[q.kind]!, d.opened[q.tag] ? 'done' : '');
  const o = objectiveOf(); if (o?.x !== undefined && !G.inside) pin(o.x, o.y!, '', 'obj');
  pin(P.x, P.y, '', 'me');
  box.replaceChildren(h('div', { class: 'mapwrap' }, h('div', { class: 'mapbox' }, c, ...pins)), h('p', { class: 'fine' }, `${G.prof!.name}. ${BIOME_INFO[G.prof!.biome].label}. Landmarks found: ${d.found.length} of ${map.pois.length}.`));
}
// ---- journal ---------------------------------------------------------------------------------------------------
function journalPane(box: HTMLElement): void {
  const s = G.save, o = objectiveOf(), q = tracked();
  box.replaceChildren(h('div', { class: 'scroll journal' }, h('h3', {}, 'The man in grey'), h('p', { class: 'obj' }, o?.text ?? 'Nothing left to chase. Go and see how everyone is.'),
    h('div', { class: 'digits' }, ...s.digits.map((d) => h('b', { class: d === null ? 'no' : '' }, d === null ? '?' : String(d)))), h('p', { class: 'fine' }, s.digits.some((d) => d !== null) ? 'His home seed, as far as people have told you.' : 'His home seed is five digits long. Somebody knows them.'),
    ...(q.length ? [h('h3', {}, 'People waiting on you'), ...q.map((x) => h('div', { class: 'task' + (x.state === 'ready' ? ' ready' : '') }, h('h4', {}, x.title, h('small', {}, x.state === 'ready' ? (x.kind === 'bounty' ? 'Collect at the bounty board' : `Return to ${x.whoName}`) : x.need > 1 ? `${x.have}/${x.need}` : '')), h('p', {}, `${x.goal}. ${x.kind === 'bounty' ? '' : `(${G.profile(x.seed).name}, seed ${x.seed})`}`)))] : []),
    ...(s.evidence.length ? [h('h3', {}, 'Evidence'), h('ul', {}, ...s.evidence.map((e) => h('li', {}, e)))] : []), h('h3', {}, 'Notes'), ...[...s.journal].reverse().map((n) => h('p', { class: 'note' }, h('b', {}, `Day ${n.day + 1}`), n.text)), s.journal.length ? null : empty('Blank pages.')));
  (box.querySelector('.scroll') as HTMLElement).tabIndex = 0; (box.querySelector('.scroll') as HTMLElement).dataset.f = '1';
}
// ---- crew ----------------------------------------------------------------------------------------------------------
export const crewKey = (c: S.Companion) => `${c.seed}:${c.id}`;
let onCrew: () => void = () => {};
export const setCrewChange = (f: () => void) => { onCrew = f; };
function crewPane(box: HTMLElement): void {
  const show = () => redraw(box, () => {
    const s = G.save;
    box.replaceChildren(s.crew.length ? h('div', { class: 'list people' }, ...s.crew.map((c) => { const on = s.active === crewKey(c), m = S.mem(S.delta(s, c.seed), c.id); return h('div', { class: 'person' + (on ? ' on' : '') }, portrait(c.portrait, 'sm'), h('div', {}, h('h4', {}, c.name, h('span', { class: 'tier ' + S.tier(m) }, S.TIER_LABEL[S.tier(m)])), h('p', {}, `${c.job[0]!.toUpperCase() + c.job.slice(1)} from ${G.profile(c.seed).name}. Danger ${c.danger}.`), h('div', { class: 'acts' }, button(on ? 'Wait at the garage' : 'Travel with me', () => { s.active = on ? null : crewKey(c); onCrew(); show(); }, { off: G.kind === 'interior' }), c.story ? null : button('Send home', () => { s.crew = s.crew.filter((q) => q !== c); if (on) s.active = null; m.away = false; onCrew(); show(); }), c.story || G.kind === 'interior' ? null : button('Settle at the Citadel', () => { m.moved = JSON.stringify({ id: `m${c.seed}_${c.id}`, name: c.name, species: c.species, sprite: c.sprite, portrait: c.portrait, job: c.job, traits: c.traits, danger: c.danger, home: 0, x: 960, y: 800, ties: [], likes: ['tea'], pitch: c.pitch, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: true, canJoin: false, hue: c.hue }); s.crew = s.crew.filter((q) => q !== c); if (on) s.active = null; G.toast(`${c.name} will find a room at the Citadel`, 44); onCrew(); show(); })))); })) : empty('Nobody travels with you yet. People who trust you, and can look after themselves, might.'), s.dog ? h('div', { class: 'person dogrow' }, portrait('crumb', 'sm'), h('div', {}, h('h4', {}, 'Crumb'), h('p', {}, 'Points at things worth finding.'), h('div', { class: 'acts' }, button(s.story.walkies ? 'Stay home, girl' : 'Walkies', () => { s.story.walkies = !s.story.walkies; onCrew(); show(); })))) : '');
  });
  show();
}
// ---- options ---------------------------------------------------------------------------------------------------------
export function optionsPane(box: HTMLElement, close?: () => void): void {
  const s = G.set, save = () => { G.saveSettings(); audio.setVolumes(s.music, s.sfx); setHaptics(s.haptics); layoutTouch(); refreshTouch(); };
  const show = () => redraw(box, () => {
    const step = (label: string, val: string, dn: () => void, up: () => void) => h('div', { class: 'opt-row' }, h('span', {}, label), h('div', {}, button('-', () => { dn(); save(); show(); }, { cls: 'mini' }), h('b', {}, val), button('+', () => { up(); save(); show(); }, { cls: 'mini' })));
    const flag = (label: string, on: boolean, f: () => void) => h('div', { class: 'opt-row' }, h('span', {}, label), button(on ? 'On' : 'Off', () => { f(); save(); show(); }, { cls: 'mini wide' + (on ? ' lit' : '') }));
    const c = (v: number, a: number, b: number) => Math.round(Math.max(a, Math.min(b, v)) * 100) / 100, D = ['story', 'normal', 'hard'] as const;
    const cyc = (d: number) => { s.difficulty = D[(D.indexOf(s.difficulty) + d + 3) % 3]!; };
    box.replaceChildren(h('div', { class: 'scroll opts-list' },
      step('Music', Math.round(s.music * 100) + '%', () => (s.music = c(s.music - 0.1, 0, 1)), () => (s.music = c(s.music + 0.1, 0, 1))), step('Sounds', Math.round(s.sfx * 100) + '%', () => (s.sfx = c(s.sfx - 0.1, 0, 1)), () => (s.sfx = c(s.sfx + 0.1, 0, 1))),
      step('Difficulty', { story: 'Story', normal: 'Normal', hard: 'Hard' }[s.difficulty], () => cyc(-1), () => cyc(1)), step('Text speed', { 0.6: 'Slow', 1: 'Normal', 1.8: 'Fast', 6: 'Instant' }[String(s.textSpeed)] ?? 'Normal', () => { const T = [0.6, 1, 1.8, 6]; s.textSpeed = T[Math.max(0, T.indexOf(s.textSpeed) - 1)]!; }, () => { const T = [0.6, 1, 1.8, 6]; s.textSpeed = T[Math.min(3, T.indexOf(s.textSpeed) + 1)]!; }),
      step('Screen shake', Math.round(s.shake * 100) + '%', () => (s.shake = c(s.shake - 0.25, 0, 1.5)), () => (s.shake = c(s.shake + 0.25, 0, 1.5))), step('Button size', Math.round(s.buttons * 100) + '%', () => (s.buttons = c(s.buttons - 0.1, 0.7, 1.4)), () => (s.buttons = c(s.buttons + 0.1, 0.7, 1.4))),
      flag('Left-handed buttons', s.left, () => (s.left = !s.left)), flag('Vibration', s.haptics, () => (s.haptics = !s.haptics)), flag('Hints', s.hints, () => (s.hints = !s.hints)),
      platform() !== 'android' ? h('div', { class: 'opt-row' }, h('span', {}, 'Full screen'), button('Toggle', toggleFullscreen, { cls: 'mini wide' })) : null,
      h('details', { class: 'keys' }, h('summary', { 'data-f': 1 }, 'Controls'), h('table', {}, ...[['', 'Keyboard and mouse', 'Controller'], ['Move', 'WASD or arrows', 'Left stick'], ['Light attack', 'J or left click', 'X'], ['Heavy (hold)', 'K or right click', 'Y'], ['Special', 'Q or L', 'RB'], ['Roll, hold to run', 'Space', 'B'], ['Forcefield (hold)', 'Shift', 'LT'], ['Quick item', 'F', 'RT'], ['Swap weapon', 'X', 'LB'], ['Talk, use', 'E', 'A'], ['Go home', 'R', 'Left stick click'], ['Menu / map', 'Tab / M', 'Right stick click / Back']].map((r, i) => h('tr', {}, ...r.map((t) => h(i ? 'td' : 'th', {}, t)))))),
      close && G.save ? h('div', { class: 'acts end' }, button('Save now', () => G.persist(false)), button('Save and quit to title', () => { G.persist(); close(); toTitle(); }), platform() !== 'web' ? button('Save and close the game', () => { G.persist(); quitApp(); }) : null) : null));
  });
  show();
}
let toTitle: () => void = () => {};
export const setToTitle = (f: () => void) => { toTitle = f; };

const MENU = [{ label: 'Bag', icon: 1 }, { label: 'Journal', icon: 31 }, { label: 'Map', icon: 43 }, { label: 'People', icon: 44 }, { label: 'Company', icon: 63 }, { label: 'Options', icon: 0 }];
const menu = (start = 0) => panel('Notebook', (b, close) => ({ tabs: MENU, start, onTab: (i) => [bagPane, journalPane, mapPane, peoplePane, crewPane, (x: HTMLElement) => optionsPane(x, close)][i]!(b) }), { cls: 'wide' });

// ---- bench -----------------------------------------------------------------------------------------------------------------
function bench(): Promise<unknown> {
  let sel = 0;
  return panel('Workbench', (box) => {
    const two = (list: { key: string; row: HTMLElement; detail: () => HTMLElement }[], redo: () => void) => {
      if (sel >= list.length) sel = 0;
      box.replaceChildren(h('div', { class: 'cols bench' }, h('div', { class: 'list left' }, ...list.map((l, i) => { l.row.classList.toggle('sel', i === sel); l.row.dataset.f = '1'; if (i === sel) l.row.dataset.first = '1'; l.row.addEventListener('click', () => { sel = i; audio.sfx('ui', 0.6); redraw(box, redo); }); return l.row; })), h('div', { class: 'right' }, list[sel]?.detail() ?? empty('Nothing here.'))));
    };
    const row = (art: HTMLElement, name: string, note: string, cls = '') => h('button', { class: 'rowb ' + cls }, art, h('span', {}, name), h('small', {}, note));
    const done = (err: string | null, ok: string) => { if (err) { G.toast(err, 47); audio.sfx('uiBad'); } else { G.toast(ok, 53); audio.sfx('craft'); G.player.maxHp = S.maxHp(G.save); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 25); } };
    const weapons = (): void => two(WEAPON_LIST.map((w) => {
      const own = G.save.weapons.find((x) => x.id === w.id), locked = S.benchTier(G.save) < w.bench;
      return { key: w.id, row: row(sprite(`weapons_${w.icon}`, 0.5), w.name, own ? `Mark ${own.mk}` : locked ? 'Better bench' : S.canPay(G.save, w.cost) ? 'Ready to build' : '', own ? 'own' : locked ? 'lock' : S.canPay(G.save, w.cost) ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, sprite(`weapons_${w.icon}`, 1.4)), h('h4', {}, w.name, own ? pips(own.mk) : null), h('p', {}, w.desc), weaponStats(w.id, own?.mk ?? 1), own ? (own.mk < MAX_MK ? costRow(mkCost(w.id, own.mk)) : h('p', { class: 'fine' }, 'As good as it gets.')) : costRow(w.cost), h('div', { class: 'acts' }, own ? button(own.mk < MAX_MK ? `Upgrade to Mark ${own.mk + 1}` : 'Finished', () => { done(S.upgradeWeapon(G.save, w.id), `${w.name} improved`); redraw(box, weapons); }, { off: own.mk >= MAX_MK ? true : own.mk >= 2 + S.benchTier(G.save) ? 'Needs a better bench' : !S.canPay(G.save, mkCost(w.id, own.mk)) }) : button('Build', () => { done(S.craftWeapon(G.save, w.id), `Built: ${w.name}`); redraw(box, weapons); }, { off: locked ? 'Needs a better bench' : !S.canPay(G.save, w.cost) }))) };
    }), weapons);
    const kit = (): void => two(RECIPES.map((r) => { const it = ITEMS[r.out]!, locked = S.benchTier(G.save) < r.bench, can = S.canPay(G.save, r.cost); return { key: r.out, row: row(icon(it.icon, 0.8), `${it.name} x${r.n}`, `Have ${S.countAll(G.save, r.out)}`, locked ? 'lock' : can ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(it.icon, 2)), h('h4', {}, it.name), h('p', {}, it.desc), costRow(r.cost), h('div', { class: 'acts' }, ...[1, 5].map((k) => button(k === 1 ? `Make ${r.n}` : `Make ${r.n * k}`, () => { let n = 0; for (let i = 0; i < k; i++) if (S.canPay(G.save, r.cost)) { S.pay(G.save, r.cost); const left = S.give(G.save, r.out, r.n); if (left) S.stash(G.save, r.out, left); n += r.n; } done(n ? null : 'Missing parts.', `${it.name} x${n}`); redraw(box, kit); }, { off: locked ? 'Needs a better bench' : !Object.entries(r.cost).every(([id, n]) => S.countAll(G.save, id) >= n * k) })))) }; }), kit);
    const ups = (g: 'gun' | 'suit' | 'garage') => { const f = (): void => two(UPGRADES.filter((u) => u.group === g && (!u.story || G.save.story[u.story])).map((u) => { const own = !!G.save.up[u.id], need = u.needs && !G.save.up[u.needs], locked = S.benchTier(G.save) < u.bench, can = !own && !need && !locked && S.canPay(G.save, u.cost) && G.save.credits >= u.credits; return { key: u.id, row: row(icon(u.icon, 0.8), u.name, own ? 'Installed' : need ? 'Later' : locked ? 'Better bench' : can ? 'Ready' : '', own ? 'own' : need || locked ? 'lock' : can ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(u.icon, 2)), h('h4', {}, u.name), h('p', {}, u.desc), own ? h('p', { class: 'fine' }, 'Installed.') : costRow(u.cost), !own && u.credits ? h('p', { class: 'credits ' + (G.save.credits >= u.credits ? 'ok' : 'no') }, icon(36, 0.6), `${u.credits} Rift Credits`) : null, own ? null : h('div', { class: 'acts' }, button('Install', () => { done(S.buyUpgrade(G.save, u.id), u.name); redraw(box, f); }, { off: need ? 'Something else first' : locked ? 'Needs a better bench' : !can }))) }; }), f); return f; };
    const T = [weapons, kit, ups('gun'), ups('suit'), ups('garage')];
    return { tabs: [{ label: 'Weapons', icon: 46 }, { label: 'Kit', icon: 20 }, { label: 'Portal gun', icon: 62 }, { label: 'Suit', icon: 55 }, { label: 'Garage', icon: 0 }], onTab: (i) => { sel = 0; T[i]!(); } };
  }, { cls: 'wide' });
}

// ---- dial and scanner ---------------------------------------------------------------------------------------------------------
export function scanLines(p: WorldProfile, lv: number, known: boolean): [string, string][] {
  const L: [string, string][] = [], info = BIOME_INFO[p.biome];
  if (known) L.push(['Name', p.name]);
  if (lv >= 1 || known) L.push(['Terrain', `${info.label}, ${{ island: 'one island', valley: 'broken valley', river: 'river country', ring: 'ring lake', archipelago: 'islands', plain: 'open plain', spiral: 'spiral water', delta: 'river delta', lakes: 'lake country', causeway: 'stepping islands' }[p.landform]}${p.second ? `, stitched to ${BIOME_INFO[p.second].label.toLowerCase()}` : ''}`], ['Sky', { clear: 'clear', snow: 'snow', ashfall: 'ashfall', rain: 'rain', spores: 'spores', dust: 'dust', fog: 'fog', motes: 'light motes', petals: 'falling petals', leaves: 'falling leaves', bubbles: 'rising bubbles', neonrain: 'lit rain', embers: 'embers' }[p.weather]]);
  if (p.law && (lv >= 1 || known)) L.push(['Local law', known ? LAWS[p.law].label : LAWS[p.law].scan]);
  if (lv >= 2 || known) L.push(['People', p.people ? `about ${p.people}, ${p.species.map(([s]) => s).join(' and ')}` : 'none answering'], ['Settlement', { thriving: 'thriving', village: 'village', outpost: 'outpost', cartel: 'held by a cartel', feud: 'divided', hermit: 'one household', lonely: 'empty' }[p.state]]);
  if (lv >= 3) L.push(['Danger', `${p.danger} of 10`], ['Hunting there', [...info.wild.map((e) => ENEMIES[e]!.name), ...(p.pois.includes('den') ? [ENEMIES[APEX[p.biome]!]!.name] : [])].join(', ') + (p.hush ? ', and something quiet' : '')]);
  if (lv >= 4) L.push(['Richness', p.richness > 1.5 ? 'very rich' : p.richness > 1.1 ? 'good' : p.richness > 0.8 ? 'fair' : 'thin'], ['Look for', [...new Set(p.res)].map((r) => ITEMS[r]!.name.toLowerCase()).join(', ') + (p.pois.includes('vault') ? ', a vault' : '') + (p.pois.includes('monolith') ? ', a black stone' : '')]);
  if (lv >= 5) L.push(['What changed', DIVERGENCES[p.divergence]!.short], ['You there', { unborn: 'never born', loved: 'well loved', wanted: 'wanted', buried: 'buried', ordinary: 'an ordinary life' }[p.echo]]);
  return L;
}
function dialPanel(): Promise<number | 'citadel' | undefined> {
  let v = '';
  return panel<number | 'citadel'>('Dial a world', (box, close) => {
    const s = G.save, lv = S.scanLevel(s), o = objectiveOf() as { seed?: number } | null;
    const disp = h('div', { class: 'disp' }), read = h('div', { class: 'read' }), go = button('Open the door', () => { if (v) close(Number(v)); }, { cls: 'go' });
    const upd = () => {
      disp.textContent = v.padStart(1, '_'); go.disabled = !v; read.replaceChildren();
      if (!v) { read.append(h('p', {}, 'Any number is a world. The same number is always the same world.')); return; }
      const n = Number(v), p = G.profile(n), w = s.worlds[n], L = scanLines(p, lv, !!w?.visits);
      read.append(...(L.length ? [h('dl', {}, ...L.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))] : [h('p', {}, 'No scanner fitted. You will find out when you get there.')]));
      if (w?.visits) read.append(h('p', { class: 'fine' }, `You have been there ${w.visits} time${w.visits > 1 ? 's' : ''}. They remember.`));
      if (s.marks[n]) read.append(h('p', { class: 'fine' }, s.marks[n]!));
      if (n === s.zero && !s.up.null) { read.append(h('p', { class: 'warn' }, 'The needle goes to zero and stays there. The gun cannot hold a door open on that.')); go.disabled = true; }
    };
    const key = (k: string) => { audio.sfx('dial', 0.7, 0.9 + Number(k || 5) * 0.03); if (k === '<') v = v.slice(0, -1); else if (v.length < 9) v = String(Math.min(MAX_SEED, Number(v + k))); upd(); };
    const pad = h('div', { class: 'pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', '?'].map((k) => h('button', { 'data-f': 1, 'aria-label': k === '<' ? 'Delete' : k === '?' ? 'Random' : k, on: () => { if (k === '?') { v = String(1000 + Math.floor(Math.random() * 98999)); audio.sfx('dial'); upd(); } else key(k); } }, k === '<' ? 'DEL' : k === '?' ? 'ANY' : k)));
    const ent = (n: number, t: string, cls = '') => h('button', { class: 'rowb ' + cls, 'data-f': 1, on: () => { v = String(n); audio.sfx('dial'); upd(); } }, h('b', {}, String(n)), h('span', {}, t));
    const marks = Object.entries(s.marks).filter(([n]) => !s.worlds[Number(n)]?.visits), seen = [...s.dialled].reverse();
    const obj = o?.seed !== undefined ? [ent(o.seed, s.worlds[o.seed]?.visits ? G.profile(o.seed).name : 'Where the trail leads', 'own')] : [];
    box.replaceChildren(h('div', { class: 'cols dial' }, h('div', { class: 'left' }, disp, pad, go), h('div', { class: 'mid' }, read), h('div', { class: 'right list' }, s.story.citadel ? button('The Citadel', () => close('citadel'), { icon: 62, cls: 'cit' }) : null, ...obj, marks.length ? h('h3', {}, 'Numbers people gave you') : null, ...marks.map(([n, t]) => ent(Number(n), t, 'can')), seen.length ? h('h3', {}, 'Been there') : null, ...seen.map((n) => ent(n, G.profile(n).name)))));
    const onKey = (e: KeyboardEvent) => { if (!box.isConnected) { window.removeEventListener('keydown', onKey); return; } if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') { e.stopPropagation(); key('<'); } };
    window.addEventListener('keydown', onKey, true);
    if (o?.seed !== undefined && !s.worlds[o.seed]?.visits) v = String(o.seed);
    upd();
  }, { cls: 'wide teal' });
}

// ---- shop ------------------------------------------------------------------------------------------------------------------------
interface ShopArg { stock: StockLine[]; factor: number; who: string; buys?: boolean; portrait?: string; seed: number; id: string; line?: string }
function shop(a: ShopArg): Promise<unknown> {
  return panel(a.who, (box) => {
    const s = G.save, key = `shop:${a.id}:${S.day(s)}`, d = S.delta(s, a.seed), sold = () => (d.flags[key] ? (JSON.parse(d.flags[key] as string) as Record<string, number>) : {});
    for (const k of Object.keys(d.flags)) if (k.startsWith(`shop:${a.id}:`) && k !== key) delete d.flags[k];
    const show = (tab: number): void => redraw(box, () => {
      const gone = sold(), purse = h('p', { class: 'credits' }, icon(36, 0.6), `${s.credits} Rift Credits`);
      if (tab === 0) {
        box.replaceChildren(purse, a.line ? h('p', { class: 'fine' }, a.line) : '', h('div', { class: 'list goods' }, ...a.stock.map((l) => { const w = l.weapon, it = w ? null : ITEMS[l.id]!, n = l.n - (gone[l.id] ?? 0), price = Math.max(1, Math.round(l.price * a.factor)), own = w && s.weapons.some((x) => x.id === l.id); return h('div', { class: 'good' }, w ? sprite(`weapons_${WEAPONS[l.id]!.icon}`, 0.5) : icon(it!.icon, 1), h('div', {}, h('h4', {}, w ? WEAPONS[l.id]!.name : it!.name, h('small', {}, w ? '' : `${n} left. You have ${S.countAll(s, l.id)}`)), h('p', {}, w ? WEAPONS[l.id]!.desc : it!.desc)), h('div', { class: 'acts' }, ...(w ? [1] : n >= 5 ? [1, 5] : [1]).map((k) => button([icon(36, 0.5), String(price * k), k > 1 ? h('em', {}, `x${k}`) : null], () => { if (s.credits < price * k) return; if (w) { S.addWeapon(s, l.id); } else S.give(s, l.id, k); s.credits -= price * k; gone[l.id] = (gone[l.id] ?? 0) + k; d.flags[key] = JSON.stringify(gone); audio.sfx('coin'); show(0); }, { off: own ? 'Owned' : n < k ? 'Sold out' : s.credits < price * k || (!w && !fits(l.id, k)) })))); })));
      } else {
        const mine = s.bag.map((x, i) => ({ x, i })).filter((q) => q.x && ITEMS[q.x.id]!.price > 0);
        box.replaceChildren(purse, h('div', { class: 'list goods' }, ...mine.map(({ x }) => { const it = ITEMS[x!.id]!, p = Math.max(1, Math.floor((it.price * 0.5) / Math.max(0.85, a.factor))); return h('div', { class: 'good' }, icon(it.icon, 1), h('div', {}, h('h4', {}, it.name, h('small', {}, `x${x!.n}`)), h('p', {}, it.desc)), h('div', { class: 'acts' }, ...[1, x!.n].filter((k, i, l) => l.indexOf(k) === i).map((k) => button([icon(36, 0.5), String(p * k), h('em', {}, k === 1 ? 'one' : 'all')], () => { S.take(s, it.id, k); s.credits += p * k; audio.sfx('coin'); show(1); })))); }), mine.length ? null : empty('Nothing here they would pay for.')));
      }
    });
    return { tabs: [{ label: 'Buy', icon: 36 }, ...(a.buys ? [{ label: 'Sell', icon: 1 }] : [])], onTab: show };
  });
}
const fits = (id: string, n: number) => { let room = 0; for (const x of G.save.bag) room += !x ? ITEMS[id]!.stack : x.id === id ? ITEMS[id]!.stack - x.n : 0; return room >= n; };

function gift(a: { who: string }): Promise<unknown> {
  return panel<string>(`Something for ${a.who}`, (box, close) => { const l = G.save.bag.filter((x): x is S.Slot => !!x && ITEMS[x.id]!.kind !== 'key'); l.sort((x, y) => (GIFTS.includes(y.id) ? 1 : 0) - (GIFTS.includes(x.id) ? 1 : 0)); box.replaceChildren(h('p', { class: 'fine' }, 'One gift a day. People remember what they like.'), l.length ? h('div', { class: 'list' }, ...l.map((x) => h('button', { class: 'rowb', 'data-f': 1, on: () => close(x.id) }, icon(ITEMS[x.id]!.icon, 0.8), h('span', {}, ITEMS[x.id]!.name), h('small', {}, ITEMS[x.id]!.kind === 'gift' ? 'Gift' : 'Useful')))) : empty('Your bag is empty.')); }, { cls: 'slim' });
}
function board(a: { bounty: boolean }): Promise<unknown> {
  return panel(a.bounty ? 'Bounty board' : 'Notice board', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save;
      if (!a.bounty) {
        const ask = G.people.filter((p) => p.quest && !S.mem(G.d!, p.id).quest && !S.mem(G.d!, p.id).dead), dis = G.people.filter((p) => p.dispute?.side === 'a' && !G.d!.disputes[p.dispute.id]);
        box.replaceChildren(h('div', { class: 'scroll notices' }, h('p', { class: 'note' }, `${G.prof!.name}. ${{ thriving: 'All welcome. Wipe your feet.', village: 'Please do not feed the well.', outpost: 'Water is for drinking.', cartel: 'Smile. You are being counted.', feud: 'Meeting tonight. Again.', hermit: 'Go away. (Unless you have tea.)', lonely: 'Back soon.' }[G.prof!.state]}`), ...ask.map((p) => h('p', { class: 'note' }, h('b', {}, 'Help wanted'), `Ask for ${p.name}.`)), ...dis.map((p) => h('p', { class: 'note' }, h('b', {}, 'Disagreement'), `${p.name} and ${G.people.find((q) => q.id === p.dispute!.other)?.name ?? 'someone'} would like a third opinion.`)), G.save.heat >= 2 ? h('p', { class: 'note' }, h('b', {}, 'Reward'), 'A sketch of somebody in a white coat. The hair is right.') : null, G.prof!.authored || G.prof!.danger < 4 ? null : h('p', { class: 'note' }, h('b', {}, 'Warning'), `Danger here is about ${G.prof!.danger}. Do not walk the edges alone.`)));
        return;
      }
      box.replaceChildren(h('p', { class: 'fine' }, 'Three jobs a day. Each number is real. Collect here when it is done.'), h('div', { class: 'list' }, ...bounties().map((b) => { const mine = s.quests.find((q) => q.id === b.id), st = mine?.state; return h('div', { class: 'good' }, icon(52, 1), h('div', {}, h('h4', {}, b.title), h('p', {}, `${b.goal}. ${b.text}`), h('p', { class: 'fine' }, `Pays ${b.reward.credits} credits and ${b.reward.items.map((i) => `${i.n} ${ITEMS[i.id]!.name.toLowerCase()}`).join(', ')}`)), h('div', { class: 'acts' }, st === 'ready' ? button('Collect', () => { complete(mine!); show(); }, { cls: 'lit' }) : button(st === 'active' ? `${mine!.have}/${mine!.need}` : st === 'done' ? 'Paid' : 'Take it', () => { s.quests.push({ ...b, reward: { ...b.reward } }); s.marks[b.toSeed!] ??= `Bounty: ${b.title}`; audio.sfx('quest'); show(); }, { off: !!st }))); })));
      for (const q of s.quests) if (q.kind === 'bounty' && q.state === 'ready' && !bounties().some((b) => b.id === q.id)) box.append(h('div', { class: 'good' }, icon(52, 1), h('div', {}, h('h4', {}, q.title), h('p', {}, 'An older job, finished.')), h('div', { class: 'acts' }, button('Collect', () => { complete(q); show(); }, { cls: 'lit' }))));
    });
    show();
  });
}
// ---- storage and the weapon case ---------------------------------------------------------------------------------------------------
function locker(): Promise<unknown> {
  return panel('Shelves', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save, size = S.lockerSize(s);
      box.replaceChildren(h('h3', {}, 'Bag', h('small', {}, 'Tap to store')), h('div', { class: 'grid ten' }, ...s.bag.map((x, i) => itemBtn(x, () => { if (!x) return; const left = S.stash(s, x.id, x.n); s.bag[i] = left ? { id: x.id, n: left } : null; if (s.quick === x.id && !S.count(s, x.id)) s.quick = s.bag.find((q) => q && ITEMS[q.id]!.kind === 'use')?.id ?? null; show(); }))),
        h('div', { class: 'acts' }, button('Store all materials', () => { s.bag.forEach((x, i) => { if (x && ITEMS[x.id]!.kind === 'mat') { const l = S.stash(s, x.id, x.n); s.bag[i] = l ? { id: x.id, n: l } : null; } }); show(); })),
        h('h3', {}, 'Shelves', h('small', {}, `${s.locker.length} of ${size}. The bench can reach these.`)), h('div', { class: 'grid ten' }, ...Array.from({ length: size }, (_, i) => s.locker[i] ?? null).map((x, i) => itemBtn(x, () => { if (!x) return; const k = Math.min(x.n, ITEMS[x.id]!.stack), left = S.give(s, x.id, k); x.n -= k - left; if (!x.n) s.locker.splice(i, 1); if (left) G.toast('Your bag is full', 47); show(); }))));
    });
    show();
  }, { cls: 'wide' });
}
function weaponCase(): Promise<unknown> {
  let sel = G.save.weapons[0]?.id ?? '';
  return panel('Weapon case', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save, w = s.weapons.find((x) => x.id === sel);
      box.replaceChildren(s.weapons.length ? h('div', { class: 'cols' }, h('div', { class: 'left' }, h('h3', {}, 'Case', h('small', {}, `${s.weapons.length} of ${S.CASE}`)), h('div', { class: 'grid four' }, ...Array.from({ length: S.CASE }, (_, i) => s.weapons[i]).map((x) => h('button', { class: 'cell wpn ' + (x?.id === sel ? 'sel ' : '') + (x && s.hands.includes(x.id) ? 'quick' : ''), 'data-f': 1, disabled: !x, title: x ? WEAPONS[x.id]!.name : '', on: () => { sel = x!.id; show(); } }, x ? sprite(`weapons_${WEAPONS[x.id]!.icon}`, 0.6) : null)))),
        h('div', { class: 'right' }, w ? h('div', { class: 'detail' }, h('h4', {}, WEAPONS[w.id]!.name, pips(w.mk)), h('p', {}, WEAPONS[w.id]!.desc), weaponStats(w.id, w.mk), h('h3', {}, 'Carry it in'), h('div', { class: 'hands3' }, ...[0, 1, 2].map((i) => h('button', { class: 'cell wide ' + (s.hands[i] === w.id ? 'sel' : ''), 'data-f': 1, on: () => { const k = s.hands.indexOf(w.id); if (k === i) { if (s.hands.filter(Boolean).length > 1) s.hands[i] = null; } else { if (k >= 0) s.hands[k] = s.hands[i] ?? null; s.hands[i] = w.id; } if (!s.hands[s.hand]) s.hand = Math.max(0, s.hands.findIndex(Boolean)); audio.sfx('ui'); show(); } }, s.hands[i] ? sprite(`weapons_${WEAPONS[s.hands[i]!]!.icon}`, 0.6) : null, h('small', {}, s.hands[i] ? WEAPONS[s.hands[i]!]!.name : `Slot ${i + 1}`))))) : null)) : empty('Empty. The bench can fix that.'));
    });
    show();
  }, { cls: 'wide' });
}

setOpener(async (p, a) => {
  switch (p) {
    case 'menu': return menu((a as number) ?? 0);
    case 'bench': return bench();
    case 'dial': return (await dialPanel()) ?? null;
    case 'shop': return shop(a as ShopArg);
    case 'gift': return (await gift(a as { who: string })) ?? null;
    case 'board': return board(a as { bounty: boolean });
    case 'locker': return locker();
    case 'case': return weaponCase();
    default: return null;
  }
});
