// Bag, bench, dial, shops, boards, storage, map, journal and options.
import { audio } from '../engine/audio.ts';
import { input } from '../engine/input.ts';
import { platform, quitApp, setHaptics, toggleFullscreen } from '../engine/storage.ts';
import { GIFTS, ITEMS, RECIPES, type Cost } from '../content/items.ts';
import { ENEMIES, APEX } from '../content/enemies.ts';
import { POI_NAME } from '../content/voices.ts';
import { UPGRADES, WEAPONS, WEAPON_LIST, MAX_MK, mkCost, mkMul } from '../content/weapons.ts';
import { BIOMES, BIOME_INFO, LAWS, DIVERGENCES, MAX_SEED, type WorldProfile } from '../world/profile.ts';
import { page } from '../content/bestiary.ts';
import { DECK } from '../game/foes.ts';
import { figures, signed, sortBag, sortShelves, versus } from '../game/gear.ts';
import { findLine, useLine } from '../game/stuff.ts';
import { TILE, T_LIQUID, T_PATH } from '../world/map.ts';
import { ORIGINS } from '../content/legends.ts';
import { GIVEN, RELIC, RELICS, WORN } from '../content/relics.ts';
import { giveRelic, pickRelic, wear } from '../game/relics.ts';
import { itemReady, tryUse } from '../game/combat.ts';
import { G } from '../game/game.ts';
import { bounties, huntable, quarry, swapBounty, takeBounty, complete, tracked } from '../game/quests.ts';
import * as S from '../game/state.ts';
import { RARE, RARE_LIST } from '../game/rare/index.ts';
import type { StockLine } from '../game/talk.ts';
import { favourOf, favourReady } from '../game/favours.ts';
import { lastDoor, zeroNote } from '../game/interact.ts';
import { evidenceText } from '../content/evidence.ts';
import { button, h, icon, objectiveOf, panel, portrait, push, redraw, setOpener, sprite } from './core.ts';
import { corkboard, museum } from './square.ts';
import { cabinet, jukebox, keepsakes, lights, photos, tank } from './home.ts';
import { called, keeps } from '../game/home.ts';
import { atlas, entry, search, type Entry } from '../game/atlas.ts';
import { follow, following, tasks } from '../game/track.ts';
import { plot } from '../game/story.ts';
import { soFar } from '../story/sofar.ts';
import { pages } from '../story/mysteries/index.ts';
import { casebook, offered, owing, take, worth } from '../story/hunts/index.ts';
import { HUNT } from '../story/hunts/lib.ts';
import { photo } from './photo.ts';
import { heading, tools } from './worlds.ts';
import { mapColours } from './minimap.ts';
import { layoutTouch, refreshTouch } from './touch.ts';
import { reel, tune, type ReelArg } from './games.ts';
import { album, exchange, fittings, forceLine, postcard, stove } from './workshop.ts';
import { material } from '../content/enemies.ts';
import { FINDS } from '../content/finds.ts';
import { COMBOS, COMBO_LIST, FORCES, MADE_NAME, MATCH, forceOf, type Force } from '../content/forces.ts';
import { LORE } from '../content/surveys.ts';
import { TOOLS, TOOL_LIST, type Tool } from '../content/tools.ts';
import { VARIANTS } from '../content/variants.ts';
import { dailyOf, today } from '../game/daily.ts';
import { shut } from '../game/sealed.ts';
import { sayClause } from '../game/surveybook.ts';
import { fitting, listen, wideEar } from '../game/surveys.ts';
import { LORES } from '../world/numbers.ts';
import { OPENS, SEAL, sealsOf } from '../world/sealed.ts';
import { themeOf } from '../world/themes.ts';
import { altName } from '../world/variants.ts';
import { crewKey, sendHome, settle, tied } from '../game/crew.ts';

const costRow = (c: Cost) => h('div', { class: 'cost' }, ...Object.entries(c).map(([id, n]) => { const have = S.countAll(G.save, id); return h('span', { class: have >= n ? 'ok' : 'no', title: ITEMS[id]!.name }, icon(ITEMS[id]!.icon, 0.6), h('em', {}, `${have}/${n}`), h('small', {}, ITEMS[id]!.name)); }));
/** What you're short of, and where to go and get it. */
const wants = (c: Cost) => { const l = Object.entries(c).filter(([id, n]) => S.countAll(G.save, id) < n).slice(0, 4); return l.length ? h('dl', { class: 'why' }, h('dt', { class: 'head' }, 'Where to find what you need'), ...l.flatMap(([id]) => [h('dt', {}, ITEMS[id]!.name), h('dd', {}, findLine(G.save, id))])) : null; };
/** What a thing in the bag is for. */
const purpose = (id: string) => { const u = useLine(G.save, id), k = ITEMS[id]!.kind; return h('dl', { class: 'why' }, ...(u ? [h('dt', {}, 'Used for'), h('dd', {}, u)] : []), ...(k === 'mat' ? [h('dt', {}, 'Found in'), h('dd', {}, findLine(G.save, id))] : k === 'gift' ? [h('dt', {}, 'Good for'), h('dd', {}, id.startsWith('sv_') ? 'Selling in a different kind of world, or giving to a friend' : 'Giving to somebody who likes it, or selling')] : [])); };
const itemBtn = (x: S.Slot | null, on: () => void, sel = false, cls = '') => h('button', { class: `cell ${cls} ${sel ? 'sel' : ''} ${x ? ITEMS[x.id]!.kind : 'empty'}`, 'data-f': 1, title: x ? ITEMS[x.id]!.name : 'Empty', on: () => { audio.sfx('ui'); on(); } }, x ? icon(ITEMS[x.id]!.icon, 1) : null, x && x.n > 1 ? h('b', {}, String(x.n)) : null);
/** Every number, and how far it is from what is in your hand. `next` is what it would be after a turn at the bench. */
const weaponStats = (id: string, mk: number, next?: number) => { const w = WEAPONS[id]!, v = versus(G.save, id, mk), up = next ? figures(id, next) : null; return h('dl', { class: 'stats' },
  ...figures(id, mk).filter((f) => f.name !== 'Energy' || f.value || v?.by.find((q) => q.name === 'Energy')?.diff).flatMap((f) => { const d = v?.by.find((q) => q.name === f.name), u = up?.find((q) => q.name === f.name); return [h('dt', {}, f.name), h('dd', {}, f.show, u && u.value !== f.value ? h('em', { class: 'up' }, ` → ${u.show}`) : null, d ? h('em', { class: 'vs ' + (d.diff ? (d.good ? 'gain' : 'loss') : '') }, signed(d.diff)) : null)]; }),
  h('dt', {}, 'Speed'), h('dd', {}, w.rate < 0.2 ? 'Very fast' : w.rate < 0.3 ? 'Fast' : w.rate < 0.5 ? 'Steady' : 'Slow'), h('dt', {}, 'Heavy'), h('dd', {}, w.heavy), h('dt', {}, 'Special'), h('dd', {}, `${w.special.name}. ${w.special.desc}`), v ? h('dd', { class: 'than' }, `+ and − are against your ${v.than}`) : null); };
/** The same thing in one line, for a shop. */
const sizeUp = (id: string) => { const v = versus(G.save, id, 1); return h('p', { class: 'fine size' }, ...figures(id, 1).slice(0, 3).map((f, i) => { const d = v?.by[i]; return h('span', {}, `${f.name} ${f.show}`, d ? h('em', { class: 'vs ' + (d.diff ? (d.good ? 'gain' : 'loss') : '') }, signed(d.diff)) : null); }), v ? h('span', {}, `against your ${v.than}`) : null, h('span', {}, FORCES[forceOf(id)].name)); };
/** The numbers, and under them what sort of blow it is. */
const about = (id: string, mk: number, next?: number) => h('div', {}, weaponStats(id, mk, next), forceLine(id));
const pips = (mk: number) => h('span', { class: 'pips' }, ...Array.from({ length: MAX_MK }, (_, i) => h('i', { class: i < mk ? 'on' : '' })));
const empty = (t: string) => h('p', { class: 'empty' }, t);

// ---- bag -------------------------------------------------------------------------------------------------
function bagPane(box: HTMLElement): void {
  let sel = G.save.bag.findIndex(Boolean);
  const show = () => redraw(box, () => {
    const s = G.save, x = s.bag[sel] ?? null, d = x && ITEMS[x.id]!, r = S.renown(s), lo = S.FAME_AT[r - 1]!, hi = S.FAME_AT[r] ?? lo + 1;
    box.replaceChildren(h('div', { class: 'cols' },
      h('div', { class: 'left' }, h('h3', {}, 'Bag', h('small', {}, `${s.bag.filter(Boolean).length}/10 slots`), button('Sort', () => { const id = x?.id; sortBag(s); sel = Math.max(0, s.bag.findIndex((q) => (id ? q?.id === id : q))); audio.sfx('craft', 0.5); show(); }, { cls: 'mini', off: !s.bag.some(Boolean) })), h('div', { class: 'grid five' }, ...s.bag.map((q, i) => itemBtn(q, () => { sel = i; show(); }, i === sel, q && q.id === s.quick ? 'quick' : ''))),
        ...(TOOL_LIST.some(S_has) ? [h('h3', {}, 'Field tools', h('small', {}, 'Pick one for the quick button')), h('div', { class: 'grid five' }, ...TOOL_LIST.filter(S_has).map((t) => h('button', { class: 'cell' + (s.quick === t ? ' quick' : ''), 'data-f': 1, title: `${TOOLS[t].name}. ${TOOLS[t].opens} ${TOOLS[t].fight}`, on: () => { s.quick = t; audio.sfx('ui'); G.toast(TOOLS[t].fight, TOOLS[t].icon); show(); } }, icon(TOOLS[t].icon, 1))))] : []), h('h3', {}, 'Ready weapons', h('small', {}, 'Change these at the garage case')), h('div', { class: 'hands3' }, ...s.hands.map((id, i) => h('button', { class: 'cell wide ' + (i === s.hand ? 'sel' : ''), 'data-f': 1, disabled: !id, on: () => { s.hand = i; audio.sfx('ui'); show(); } }, id ? sprite(`weapons_${WEAPONS[id]!.icon}`, 0.7) : null, h('small', {}, id ? WEAPONS[id]!.name : 'Empty'))))),
      h('div', { class: 'right' }, x && d ? h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(d.icon, 2)), h('h4', {}, d.name), h('p', {}, d.desc), purpose(x.id), h('div', { class: 'acts' }, d.kind === 'use' ? button('Use', () => { if (tryUse(x.id)) show(); }, { off: !itemReady() && 'One at a time in a fight' }) : null, d.kind === 'use' ? button(s.quick === x.id ? 'Quick item' : 'Set as quick item', () => { s.quick = x.id; show(); }, { off: s.quick === x.id }) : null, d.kind !== 'key' && G.kind !== 'garage' ? button('Drop', () => { G.discard(sel); show(); }) : null)) : empty('Your next pickup goes here.'),
        h('div', { class: 'you' }, portrait(s.look), h('div', {}, h('h4', {}, s.name), h('p', {}, `Renown ${r} · ${S.RENOWN_NAME[r - 1]}`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, ((s.fame - lo) / (hi - lo)) * 100)}%` })), h('p', { class: 'fine' }, `Health ${Math.ceil(G.player.hp)}/${S.maxHp(s)} · Energy ${S.maxEnergy(s)}`), h('p', { class: 'fine' }, s.heat >= 3 ? 'Wanted. Bounty hunters may come after you in any world. It fades if you stay out of trouble for a few days.' : s.heat ? 'People are talking about something you did. It fades in a few days.' : 'Nobody’s looking for you')))))); });
  show();
}
// ---- people ------------------------------------------------------------------------------------------------
interface Card { n: string; p: string; d: number; j: string; t: string[]; h?: number; w?: number }
function peoplePane(box: HTMLElement): void {
  const s = G.save, l: { c: Card; m: S.PersonMem; w: number }[] = [];
  for (const w of Object.values(s.worlds)) for (const m of Object.values(w.people)) if (m.card) l.push({ c: JSON.parse(m.card) as Card, m, w: w.seed });
  l.sort((a, b) => (b.w === G.seed ? 1 : 0) - (a.w === G.seed ? 1 : 0) || b.m.rel - a.m.rel);
  box.replaceChildren(l.length ? h('div', { class: 'list people' }, ...l.map(({ c, m, w }) => h('div', { class: 'person' + (m.dead ? ' dead' : ''), 'data-f': 1, tabindex: 0 }, portrait(c.p, 'sm'), h('div', {}, h('h4', {}, c.n, h('span', { class: 'tier ' + S.tier(m) }, m.dead ? 'Dead' : S.TIER_LABEL[S.tier(m)])), h('p', {}, `${c.j} · ${c.t.join(', ')} · Danger ${c.d}`), h('p', { class: 'fine' }, [(c.w ?? w) >= 0 ? `${called(c.w ?? w)} · ${c.w ?? w}` : w === -2 ? 'The Citadel' : 'Home', m.sided === 'with' ? 'Backed them' : m.sided === 'against' ? 'Opposed them' : m.sided ? 'Found a third way' : '', m.anchor && !m.dead ? 'Holding a line' : '', m.silenced ? 'Keeping your secret' : '', m.grudge ? 'Holds a grudge' : ''].filter(Boolean).join(' · '))), h('div', { class: 'rel' }, h('i', { style: `left:${50 + m.rel / 2}%` }))))) : empty('Speak to someone to start this page.'));
}
// ---- map ----------------------------------------------------------------------------------------------------
/** Below ground you only know the rooms you have stood in. */
function underMap(box: HTMLElement): void {
  const m = G.map, room = G.deep!.poi.startsWith('seal'), col = mapColours(m), c = h('canvas', { class: 'map', width: m.w * 4, height: m.h * 4 }), x = c.getContext('2d')!, seen = G.deep!.seen;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (seen.has(Math.floor(i / 6) * 100 + Math.floor(j / 6)) && m.c(i, j) !== T_LIQUID) { x.fillStyle = col[m.c(i, j) === T_PATH ? 2 : 0]!; x.fillRect(i * 4, j * 4, 4, 4); }
  for (const p of m.props) if (!p.gone && p.label && seen.has(Math.floor(p.x / TILE / 6) * 100 + Math.floor(p.y / TILE / 6))) { x.fillStyle = p.tag === 'up' || p.tag === 'down' ? '#4fe8d0' : '#ffb45e'; x.fillRect((p.x / TILE) * 4 - 4, (p.y / TILE) * 4 - 4, 8, 8); }
  box.replaceChildren(h('div', { class: 'mapwrap' }, h('div', { class: 'mapbox' }, c, h('div', { class: 'pin me', style: `left:${(G.player.x / m.pw) * 100}%;top:${(G.player.y / m.ph) * 100}%` }, h('i'), h('span', {}, '')))), h('p', { class: 'fine' }, room ? 'One room. Somebody meant to keep it.' : `${themeOf(G.prof!).name} · floor ${G.deep!.depth}. Teal marks the stairs. ${themeOf(G.prof!).rule}`));
}
/** Shuts the notebook and gets it out of the picture. */
const camera = (close: () => void) => button([icon(125, 0.6), 'Photo mode'], () => { close(); void photo(); });
function mapPane(box: HTMLElement, close: () => void): void {
  if (G.kind === 'under') { underMap(box); box.append(h('div', { class: 'acts' }, camera(close))); return; }
  if (G.kind === 'garage' || G.kind === 'citadel') { box.replaceChildren(empty(G.kind === 'garage' ? 'Garage · the ring is by the bench, and the yard’s through the front door.' : G.map.hall === 'yard' ? 'The yard · the Exchange at the end, beds on the right, stove on the left.' : 'Citadel · parts west, arms and curios east, lab north, ring south.'), h('div', { class: 'acts' }, camera(close))); return; }
  const map = G.outside?.map ?? G.map, d = G.d!, P = G.inside ? G.inside.back : G.player, c = h('canvas', { class: 'map', width: map.w * 4, height: map.h * 4 }), x = c.getContext('2d')!, col = mapColours(map), sc = S.SEEN_W / map.w;
  for (let j = 0; j < map.h; j++) for (let i = 0; i < map.w; i++) { if (!S.isSeen(d, Math.floor(i * sc), Math.floor(j * sc))) continue; const t = map.c(i, j); x.fillStyle = col[t === T_LIQUID ? 1 : t === T_PATH ? 2 : 0]; x.fillRect(i * 4, j * 4, 4, 4); }
  const at = (px: number, py: number) => [(px / TILE) * 4, (py / TILE) * 4] as const;
  for (const p of map.props) if (!p.gone && p.kind === 'tree') { const [a, b] = at(p.x, p.y); if (S.isSeen(d, Math.floor((p.x / TILE) * sc), Math.floor((p.y / TILE) * sc))) { x.fillStyle = 'rgba(20,30,20,.35)'; x.fillRect(a - 2, b - 4, 4, 4); } }
  const mark = (px: number, py: number, f: string, r = 4) => { const [a, b] = at(px, py); x.fillStyle = '#1a1420'; x.fillRect(a - r - 1, b - r - 1, r * 2 + 2, r * 2 + 2); x.fillStyle = f; x.fillRect(a - r, b - r, r * 2, r * 2); };
  for (const b of map.buildings) if (S.isSeen(d, Math.floor((b.x / TILE) * sc), Math.floor((b.y / TILE) * sc))) mark(b.x, b.y - 30, '#ffb45e', 6);
  const pins: HTMLElement[] = [], pin = (px: number, py: number, t: string, cls = '') => pins.push(h('div', { class: 'pin ' + cls, style: `left:${(px / map.pw) * 100}%;top:${(py / map.ph) * 100}%` }, h('i'), h('span', {}, t)));
  for (const q of map.pois) if (d.found.includes(q.tag)) pin(q.x, q.y, altName(q.alt) ?? POI_NAME[q.kind]!, d.opened[q.tag] ? 'done' : '');
  for (const q of map.sites) if (d.flags['pin:' + q.tag]) { const done = !!d.opened[`u${q.tag}:1:findbox`] || !!d.opened[q.tag + 'c']; pin(q.x, q.y, SEAL[q.kind].name, done ? 'done' : S_has(OPENS[q.kind]) ? 'seal can' : 'seal'); }
  const o = objectiveOf(); if (o?.x !== undefined && !G.inside) pin(o.x, o.y!, '', 'obj');
  pin(P.x, P.y, '', 'me');
  const side = h('div', { class: 'mapside' }), tell = (): void => redraw(side, () => side.replaceChildren(heading(entry(G.save, G.seed)), h('p', { class: 'fine' }, `${BIOME_INFO[G.prof!.biome].label} · Landmarks ${d.found.length}/${map.pois.length}`), tools(G.seed, tell), ...map.sites.filter((q) => d.flags['pin:' + q.tag] && !d.opened[`u${q.tag}:1:findbox`] && !d.opened[q.tag + 'c']).map((q) => h('p', { class: 'fine' }, icon(TOOLS[OPENS[q.kind]].icon, 0.5), `${SEAL[q.kind].name} · ${S_has(OPENS[q.kind]) ? `your ${TOOLS[OPENS[q.kind]].name.toLowerCase()} will do it` : 'you can’t open that yet'}`)), h('div', { class: 'acts end' }, button([icon(242, 0.6), 'Make a postcard'], () => void postcard(G.seed)), camera(close))));
  tell(); box.replaceChildren(h('div', { class: 'mapcols' }, h('div', { class: 'mapwrap' }, h('div', { class: 'mapbox' }, c, ...pins)), side));
}
const S_has = (t: Tool): boolean => !!G.save.up[t];
/** Doors you’ve seen and not been through, and what you’ve worked out about numbers. */
function comeBack(): (HTMLElement | null)[] {
  const s = G.save, l = shut(s), lore = LORES.filter((k) => s.story['lore_' + k]), done = s.survey?.done ?? 0;
  return [...(l.length ? [h('h3', {}, 'To come back for'), ...l.sort((a, b) => Number(b.ready) - Number(a.ready)).slice(0, 30).map((q) => h('p', { class: 'note' + (q.ready ? ' ready' : '') }, icon(TOOLS[OPENS[q.kind]].icon, 0.5), h('b', {}, `${called(q.seed)} · ${q.seed}`), `${SEAL[q.kind].name}. ${q.ready ? 'You could open that now.' : 'Not yet.'}`))] : []),
    ...(lore.length ? [h('h3', {}, 'What numbers say'), ...lore.map((k) => h('p', { class: 'note' }, LORE[k]!.line))] : []), ...(done ? [h('h3', {}, 'For the survey desk'), h('p', { class: 'note' }, `${done} ${done === 1 ? 'place' : 'places'} found by description. ${s.survey!.log.slice(-8).join(', ')}.`)] : [])];
}
// ---- journal ---------------------------------------------------------------------------------------------------
/** Folded away, with the newest chapter showing. */
const past = (s: S.Save): HTMLElement[] => { const l = soFar(s), last = l[l.length - 1]; return last ? [h('details', { class: 'sofar' }, h('summary', { 'data-f': 1 }, h('b', {}, 'The story so far'), h('small', {}, last.title)), ...l.map((c) => h('p', { class: 'note' }, h('b', {}, c.title), c.text)))] : []; };
function journalPane(box: HTMLElement): void {
  const show = (): void => redraw(box, () => {
  const s = G.save, o = plot(), q = tasks(s), on = following(s), pick = (id: string | null) => { follow(id); audio.sfx('quest', 0.5); show(); };
  const way = (id: string | null, now: boolean) => button(now ? 'Following' : 'Follow', () => pick(id), { cls: 'mini wide' + (now ? ' lit' : '') }), jots = Object.values(s.worlds).filter((w) => w.note && w.seed >= 0).sort((a, b) => b.lastDay - a.lastDay).slice(0, 40);
  box.replaceChildren(h('div', { class: 'scroll journal' }, h('h3', {}, 'The man in grey'), h('div', { class: 'obj' }, h('p', {}, o?.text ?? 'The door’s shut. See who’s calling.'), way(null, !on)),
    h('div', { class: 'digits' }, ...s.digits.map((d) => h('b', { class: d === null ? 'no' : '' }, d === null ? '?' : String(d)))), h('p', { class: 'fine' }, s.digits.every((d) => d !== null) ? 'His home address' : s.digits.some((d) => d !== null) ? 'His home address · fill in all five places' : 'Five digits to find. Each clue has its own place.'),
    ...past(s),
    ...(q.length ? [h('h3', {}, 'Open tasks'), ...q.map((x) => h('div', { class: 'task' + (x.ready ? ' ready' : '') + (x === on || x.id === on?.id ? ' on' : '') }, h('div', {}, h('h4', {}, x.title), h('p', {}, x.goal), h('p', { class: 'fine' }, x.note)), way(x.id, x.id === on?.id)))] : []),
    ...comeBack(), ...pages(s).flatMap((m, i) => [i ? null : h('h3', {}, 'Mysteries'), h('div', { class: 'myst' + (m.end ? ' done' : '') }, h('h4', {}, m.title), h('ul', {}, ...m.lines.map((t) => h('li', {}, t))), m.end ? h('p', { class: 'fine' }, m.end) : m.nudge ? h('p', { class: 'fine nudge' }, m.nudge) : null)]),
    ...casebook(s).flatMap((m, i) => [i ? null : h('h3', {}, 'Cases'), h('div', { class: 'myst' + (m.end ? ' done' : '') }, h('h4', {}, m.title), h('ul', {}, ...m.lines.map((t) => h('li', {}, t))), m.end ? h('p', { class: 'fine' }, m.end) : null)]),
    ...(jots.length ? [h('h3', {}, 'Notes on worlds'), ...jots.map((w) => h('p', { class: 'note' }, h('b', {}, `${called(w.seed)} · ${w.seed}`), w.note!))] : []),
    ...(s.evidence.length ? [h('h3', {}, 'Evidence'), h('ul', {}, ...s.evidence.map((e) => h('li', {}, evidenceText(e))))] : []), h('h3', {}, 'Field notes'), ...[...s.journal].reverse().map((n) => h('p', { class: 'note' }, h('b', {}, `Day ${n.day + 1}`), n.text)), s.journal.length ? null : empty('Nothing written yet.')));
  });
  show();
}
// ---- crew ----------------------------------------------------------------------------------------------------------
let onCrew: () => void = () => {};
export const setCrewChange = (f: () => void) => { onCrew = f; };
function crewPane(box: HTMLElement): void {
  const show = () => redraw(box, () => {
    const s = G.save;
    box.replaceChildren(s.crew.length ? h('div', { class: 'list people' }, ...s.crew.map((c) => { const on = s.active === crewKey(c), m = S.mem(S.delta(s, c.seed), c.id); return h('div', { class: 'person' + (on ? ' on' : '') }, portrait(c.portrait, 'sm'), h('div', {}, h('h4', {}, c.name, h('span', { class: 'tier ' + S.tier(m) }, S.TIER_LABEL[S.tier(m)])), h('p', {}, `${c.job[0]!.toUpperCase() + c.job.slice(1)} · ${called(c.seed)} · Danger ${c.danger}`), c.gift ? h('p', { class: 'gift' }, icon(44, 0.6), `${favourOf(c).why}`) : c.favour ? h('p', { class: 'gift' }, icon(49, 0.6), `Meet at ${favourOf(c).spot} on ${c.favour}`) : favourReady(c) ? h('p', { class: 'gift' }, icon(49, 0.6), 'Wants a word') : null, h('div', { class: 'acts' }, button(on ? 'Wait at the garage' : 'Travel with me', () => { s.active = on ? null : crewKey(c); onCrew(); show(); }, { off: G.kind === 'interior' }), c.story ? null : button('Send home', () => { sendHome(s, c); onCrew(); show(); }), c.story || G.kind === 'interior' ? null : button('Settle at the Citadel', () => { if (!settle(s, c)) return; G.toast(`${c.name} is moving to the Citadel`, 44); onCrew(); show(); }, { off: tied(s, c) ? 'Solve the theft first' : undefined })))); })) : empty('Earn someone’s trust, then ask them to travel.'), s.dog ? h('div', { class: 'person dogrow' }, portrait('crumb', 'sm'), h('div', {}, h('h4', {}, 'Crumb'), h('p', {}, 'Crumb noses out hidden finds.'), h('div', { class: 'acts' }, button(s.story.walkies ? 'Stay home, girl' : 'Come for a walk', () => { s.story.walkies = !s.story.walkies; onCrew(); show(); })))) : '');
  });
  show();
}
// ---- options ---------------------------------------------------------------------------------------------------------
/** What each setting is called, and what it does. */
export const HARD: Record<typeof G.set.difficulty, [string, string]> = {
  story: ['Story', 'Enemies hit about half as hard, and they’re easier to beat.'],
  normal: ['Normal', 'A fair fight. Watch for the red marks on the ground.'],
  hard: ['Hard', 'Enemies hit harder and last longer.'],
};
/** The buttons on the glass, for anybody who hasn’t got any others. */
const GLASS: [string, string][] = [
  ['Moving', 'Put your {thumb} thumb down anywhere on its side of the screen, and push.'], ['Hit', 'Tap. Three in a row, and the third lands hardest.'], ['Heavy', 'Hold, then let go. The longer you hold, the harder it lands.'], ['Special', 'Your weapon’s own trick. It uses energy, and takes a moment to come back.'],
  ['Roll', 'Tap to roll clear of a blow. Hold it while you move, to run.'], ['Shield', 'Hold to raise your forcefield. It uses energy. Raise it just as a blow lands, and the blow’s thrown back.'], ['Item', 'Uses whatever you’ve chosen as your quick item in the bag.'], ['Swap', 'Changes to your next weapon.'], ['Portal gun', 'The green swirl at the top of the screen. It opens a door home, or to another world.'],
];
export function optionsPane(box: HTMLElement, close?: () => void): void {
  const s = G.set, save = () => { G.saveSettings(); audio.setVolumes(s.music, s.sfx); setHaptics(s.haptics); layoutTouch(); refreshTouch(); };
  const show = () => redraw(box, () => {
    const step = (label: string, val: string, dn: () => void, up: () => void, note?: string) => h('div', { class: 'opt-row' }, h('span', {}, label, note ? h('small', {}, note) : null), h('div', {}, button('-', () => { dn(); save(); show(); }, { cls: 'mini' }), h('b', {}, val), button('+', () => { up(); save(); show(); }, { cls: 'mini' })));
    const flag = (label: string, on: boolean, f: () => void) => h('div', { class: 'opt-row' }, h('span', {}, label), button(on ? 'On' : 'Off', () => { f(); save(); show(); }, { cls: 'mini wide' + (on ? ' lit' : '') }));
    const c = (v: number, a: number, b: number) => Math.round(Math.max(a, Math.min(b, v)) * 100) / 100, D = ['story', 'normal', 'hard'] as const;
    const cyc = (d: number) => { s.difficulty = D[(D.indexOf(s.difficulty) + d + 3) % 3]!; };
    box.replaceChildren(h('div', { class: 'scroll opts-list' },
      step('Music', Math.round(s.music * 100) + '%', () => (s.music = c(s.music - 0.1, 0, 1)), () => (s.music = c(s.music + 0.1, 0, 1))), step('Sounds', Math.round(s.sfx * 100) + '%', () => (s.sfx = c(s.sfx - 0.1, 0, 1)), () => (s.sfx = c(s.sfx + 0.1, 0, 1))),
      step('Difficulty', HARD[s.difficulty][0], () => cyc(-1), () => cyc(1), HARD[s.difficulty][1]), step('Text speed', { 0.6: 'Slow', 1: 'Normal', 1.8: 'Fast', 6: 'Instant' }[String(s.textSpeed)] ?? 'Normal', () => { const T = [0.6, 1, 1.8, 6]; s.textSpeed = T[Math.max(0, T.indexOf(s.textSpeed) - 1)]!; }, () => { const T = [0.6, 1, 1.8, 6]; s.textSpeed = T[Math.min(3, T.indexOf(s.textSpeed) + 1)]!; }),
      step('Screen shake', Math.round(s.shake * 100) + '%', () => (s.shake = c(s.shake - 0.25, 0, 1.5)), () => (s.shake = c(s.shake + 0.25, 0, 1.5))), step('Button size', Math.round(s.buttons * 100) + '%', () => (s.buttons = c(s.buttons - 0.1, 0.7, 1.4)), () => (s.buttons = c(s.buttons + 0.1, 0.7, 1.4))),
      flag('Left-handed buttons', s.left, () => (s.left = !s.left)), flag('Vibration', s.haptics, () => (s.haptics = !s.haptics)), flag('Hints', s.hints, () => (s.hints = !s.hints)), flag('Small map while you play', s.mini, () => (s.mini = !s.mini)), flag('Reduce flashing', s.calm, () => (s.calm = !s.calm)),
      platform() !== 'android' ? h('div', { class: 'opt-row' }, h('span', {}, 'Full screen'), button('Toggle', toggleFullscreen, { cls: 'mini wide' })) : null,
      h('details', { class: 'keys' }, h('summary', { 'data-f': 1 }, 'Controls'), input.source === 'touch' ? h('table', {}, ...GLASS.map(([k, t]) => h('tr', {}, h('th', {}, k), h('td', {}, t.replace('{thumb}', s.left ? 'right' : 'left'))))) : h('table', {}, ...[['', 'Keyboard and mouse', 'Controller'], ['Move', 'WASD or arrows', 'Left stick'], ['Light attack', 'J or left click', 'X'], ['Heavy (hold)', 'K or right click', 'Y'], ['Special', 'Q or L', 'RB'], ['Roll, hold to run', 'Space', 'B'], ['Rift step (tap), trap (hold)', 'V', 'LT and X'], ['Forcefield (hold)', 'Shift', 'LT'], ['Quick item', 'F', 'RT'], ['Swap weapon', 'X', 'LB'], ['Ask your companion', 'C', 'D-pad'], ['Talk, use', 'E', 'A'], ['Portal gun', 'R', 'Left stick click'], ['Menu / map', 'Tab / M', 'Right stick click / Back'], ['Photo mode', 'P', 'On the map page']].map((r, i) => h('tr', {}, ...r.map((t) => h(i ? 'td' : 'th', {}, t)))))),
      close && G.save ? h('div', { class: 'acts end' }, button('Save now', () => G.persist(false)), button('Save and return to title', () => { close(); leave(false); }), platform() !== 'web' ? button('Save and exit', () => leave(true)) : null) : null));
  });
  show();
}
let leave: (exit: boolean) => void = () => {};
/** What leaving does: saves first, and asks if that did not work. */
export const setLeave = (f: typeof leave) => { leave = f; };

// ---- relics ------------------------------------------------------------------------------------------------------------
function relicPane(box: HTMLElement): void {
  let sel = G.save.worn[0] ?? G.save.relics[0] ?? '';
  const show = (): void => redraw(box, () => {
    const s = G.save, r = RELIC[sel];
    box.replaceChildren(s.relics.length ? h('div', { class: 'cols' }, h('div', { class: 'left' }, h('h3', {}, 'Worn', h('small', {}, `${s.worn.length}/${WORN}. A fourth replaces the oldest.`)), h('div', { class: 'hands3' }, ...Array.from({ length: WORN }, (_, i) => RELIC[s.worn[i] ?? '']).map((q) => h('button', { class: 'cell wide ' + (q && q.id === sel ? 'sel' : ''), 'data-f': 1, disabled: !q, on: () => { sel = q!.id; audio.sfx('ui'); show(); } }, q ? icon(64 + q.icon, 1) : null, h('small', {}, q?.name ?? 'Empty')))),
      h('h3', {}, 'Found', h('small', {}, `${RELICS.filter((q) => s.relics.includes(q.id)).length}/${RELICS.length}`)), h('div', { class: 'grid relics' }, ...[...RELICS, ...GIVEN.filter((q) => s.relics.includes(q.id))].map((q) => { const own = s.relics.includes(q.id); return h('button', { class: `cell ${q.id === sel ? 'sel' : ''} ${s.worn.includes(q.id) ? 'quick' : ''} ${own ? '' : 'unknown'}`, 'data-f': 1, disabled: !own, title: own ? q.name : 'Undiscovered', on: () => { sel = q.id; audio.sfx('ui'); show(); } }, icon(64 + q.icon, 1)); }))),
      h('div', { class: 'right' }, r ? h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(64 + r.icon, 2)), h('h4', {}, r.name), h('p', {}, r.desc), h('p', { class: 'fine' }, r.lore), h('div', { class: 'acts' }, button(s.worn.includes(r.id) ? 'Take it off' : 'Wear it', () => { wear(r.id); audio.sfx('craft', 0.6); show(); }, { cls: 'lit' }))) : null)) : empty('Look under ruins, win hard arena bouts or ask at a market. Wear up to three.'));
  });
  show();
}
// ---- discoveries -----------------------------------------------------------------------------------------------------------
const CREATURES = Object.values(ENEMIES).filter((e) => !e.human && !e.boss), BOSSES = Object.values(ENEMIES).filter((e) => !e.human && e.boss && !['grey', 'quiet'].includes(e.id));
const PEOPLES: Record<string, [string, string]> = { human: ['Humans', 'farmerw'], oculi: ['Oculi', 'oculi1'], verdan: ['Verdan', 'goblin'], blip: ['Blips', 'imp'], saurian: ['Saurians', 'saurian1'], mothkin: ['Mothkin', 'moth2'], myconid: ['Myconids', 'myco2'], automaton: ['Automata', 'auto1'], tidefolk: ['Tidefolk', 'tide1'], corvid: ['Corvids', 'corvid1'], lithic: ['Lithics', 'lithic1'], reefkin: ['Reefkin', 'axol1'], vulpin: ['Vulpins', 'vulp1'], skyfolk: ['Skyfolk', 'avi1'], floran: ['Florans', 'flor1'], ossian: ['Ossians', 'oss1'] };
const SIGHTS = ['ruins', 'arena', 'balloon', 'statue', 'skull', 'wreck', 'train', 'circus', 'observatory', 'clock', 'treehouse', 'dish', 'arch', 'fireside', 'market', 'hand'], FISH = ['fish', 'oddfish', 'eel', 'ghostfish', 'goldfish', 'boot'];
/** A drawer of them. Pick one and its page opens underneath. */
function beasts(l: typeof CREATURES, size: number, badge?: (e: (typeof CREATURES)[number]) => HTMLElement | null): HTMLElement {
  const c = G.save.codex, leaf = h('div', { class: 'leaf' }, h('p', { class: 'fine' }, 'Pick one to see what you’ve worked out about it.')), known = (id: string) => (c.kills[id] ?? 0) + (c.bosses[id] ?? 0);
  const row = (t: string, v?: string) => (v ? [h('dt', {}, t), h('dd', {}, v)] : []);
  const cells = l.map((e) => { const n = known(e.id), read = c.read.includes(e.id), p = page(e.id, n, read, e.boss ? DECK[e.id] : undefined); const b: HTMLElement = h('button', { class: 'cell beast' + (p ? '' : ' unknown'), 'data-f': 1, disabled: !p, title: p ? e.name : 'Undiscovered', on: () => {
    audio.sfx('ui'); for (const q of cells) q.classList.toggle('sel', q === b);
    leaf.replaceChildren(h('h4', {}, p!.name), h('p', {}, p!.look), h('dl', { class: 'stats' }, ...row('Attacks', p!.comes), ...row('', p!.leaves), ...row('Carries', p!.carries), ...row('Resists', p!.shrugs), ...row('Made of', known(e.id) >= 3 || read ? `${MADE_NAME[material(e)]}. Mind less: ${(Object.keys(FORCES) as Force[]).filter((f) => MATCH[f][material(e)] <= 0.85).map((f) => FORCES[f].name.toLowerCase()).join(', ') || 'nothing'}. Mind most: ${(Object.keys(FORCES) as Force[]).filter((f) => MATCH[f][material(e)] >= 1.2).map((f) => FORCES[f].name.toLowerCase()).join(', ')}` : undefined), ...row('Works', p!.works), ...row('Juno', p!.reading)), p!.more ? h('p', { class: 'fine' }, p!.more) : '');
    leaf.scrollIntoView({ block: 'nearest' });
  } }, sprite('cr_' + e.sprite, size), h('small', {}, p ? e.name : '?'), badge?.(e) ?? null); return b; });
  return h('div', {}, h('div', { class: 'grid beasts' }, ...cells), leaf);
}
function codexPane(box: HTMLElement): void {
  /** What each page wants, in a sentence, for anybody wondering how to fill it. */
  const HOW: Record<string, string> = {
    creatures: 'Beat one to add it. Beat 25 of a kind and you do 8% more damage to them.', bosses: 'The biggest of each kind. Look in dens, and on the lowest floor under ruins.', biomes: 'Visit one of each. The scanner tells you what a number is before you open the door.',
    laws: 'Some worlds have a rule of their own, like low gravity or a sun that never sets.', peoples: 'Speak to one of each.', sights: 'Strange places, marked on your map as you find them.', versions: 'Now and then a landmark turns out to be a much odder version of itself.',
    finds: 'One in each kind of land, shut behind ice, crystal, a gap, a false wall or a silence. You need the right field tool to get in. Fit them to weapons at the bench.', combos: 'Hit something with one kind of weapon, then another. Some pairs set each other off.', rare: 'A very few numbers lead somewhere wrong. The needle on the dial won’t settle when you’ve got one.',
    origins: 'Made once, by one person. You get each of them in one way only, and it’s never by buying.', fish: 'Build a rod at the bench, then stand beside some water.',
  };
  const show = (): void => redraw(box, () => {
    const s = G.save, c = s.codex, had = (b: string): boolean => !!s.story['ex_' + b] || S.countAll(s, 'fd_' + b) > 0 || s.weapons.some((w) => w.mods?.includes('fd_' + b));
    const sets: { id: string; name: string; have: number; of: number; pay: number; body: HTMLElement }[] = [
      { id: 'creatures', name: 'Creatures', have: CREATURES.filter((e) => c.kills[e.id]).length, of: CREATURES.length, pay: 250, body: beasts(CREATURES, 0.62, (e) => { const n = c.kills[e.id] ?? 0; return n ? h('b', { class: n >= 25 ? 'gold' : '' }, n >= 25 ? `${n} *` : String(n)) : null; }) },
      { id: 'bosses', name: 'Guardians', have: BOSSES.filter((e) => c.bosses[e.id]).length, of: BOSSES.length, pay: 400, body: beasts(BOSSES, 0.42) },
      { id: 'biomes', name: 'Kinds of land', have: c.biomes.length, of: BIOMES.length, pay: 200, body: h('p', { class: 'chips' }, ...BIOMES.map((b) => h('span', { class: c.biomes.includes(b) ? '' : 'no' }, c.biomes.includes(b) ? BIOME_INFO[b].label : '?'))) },
      { id: 'laws', name: 'Local laws', have: c.laws.length, of: Object.keys(LAWS).length, pay: 200, body: h('p', { class: 'chips' }, ...Object.entries(LAWS).map(([k, l]) => h('span', { class: c.laws.includes(k) ? '' : 'no' }, c.laws.includes(k) ? l.label : '?'))) },
      { id: 'peoples', name: 'Peoples', have: Object.keys(PEOPLES).filter((k) => c.peoples.includes(k)).length, of: Object.keys(PEOPLES).length, pay: 200, body: h('div', { class: 'grid faces' }, ...Object.entries(PEOPLES).map(([k, [n, p]]) => h('div', { class: 'faced' + (c.peoples.includes(k) ? '' : ' unknown') }, portrait(p, 'sm'), h('small', {}, c.peoples.includes(k) ? n : '?')))) },
      { id: 'sights', name: 'Landmarks', have: SIGHTS.filter((k) => c.sights.includes(k)).length, of: SIGHTS.length, pay: 300, body: h('p', { class: 'chips' }, ...SIGHTS.map((k) => h('span', { class: c.sights.includes(k) ? '' : 'no' }, c.sights.includes(k) ? POI_NAME[k]! : '?'))) },
      { id: 'versions', name: 'Rare landmarks', have: VARIANTS.filter((v) => c.sights.includes('v_' + v.id)).length, of: VARIANTS.length, pay: 400, body: h('div', { class: 'grid beasts' }, ...VARIANTS.map((v) => { const met = c.sights.includes('v_' + v.id); return h('div', { class: 'cell beast' + (met ? '' : ' unknown'), title: met ? v.name : '?' }, sprite('lm_v_' + v.id, 0.42), h('small', {}, met ? v.name : '?')); })) },
      { id: 'finds', name: 'Sealed treasures', have: FINDS.filter((f) => had(f.biome)).length, of: FINDS.length, pay: 500, body: h('div', { class: 'odds' }, ...FINDS.map((f) => { const met = had(f.biome); return h('div', { class: 'origin' + (met ? '' : ' unknown') }, icon(f.icon, 1), h('div', {}, h('h4', {}, met ? f.name : '?'), h('small', {}, BIOME_INFO[f.biome].label), met ? h('p', {}, `${f.desc} ${f.does}`) : null)); })) },
      { id: 'combos', name: 'Weapon combos', have: COMBO_LIST.filter((k) => s.story['cb_' + k]).length, of: COMBO_LIST.length, pay: 150, body: h('div', { class: 'odds' }, ...COMBO_LIST.map((k) => { const met = !!s.story['cb_' + k]; return h('div', { class: 'origin' + (met ? '' : ' unknown') }, icon(COMBOS[k].icon, 1), h('div', {}, h('h4', {}, met ? COMBOS[k].name : '?'), met ? h('p', {}, COMBOS[k].line) : null)); })) },
      { id: 'rare', name: 'Rare worlds', have: c.rare.length, of: RARE_LIST.length, pay: 400, body: h('div', { class: 'odds' }, ...RARE_LIST.map((r) => { const met = c.rare.includes(r.id), done = Object.values(s.worlds).some((w) => w.visits > 0 && w.flags[{ midnight: 'dawn', mirror: 'mirror', sleeping: 'woke' }[r.id]] || r.id === 'sleeping' && w.flags.sat); return h('div', { class: 'origin' + (met ? '' : ' unknown') }, h('h4', {}, met ? r.name : '?'), met ? h('p', {}, done ? r.after : r.page) : null); })) },
      { id: 'origins', name: 'Legendary things', have: c.origins.length, of: ORIGINS.length, pay: 500, body: h('div', { class: 'odds' }, ...ORIGINS.map((o) => { const met = c.origins.includes(o.id), w = WEAPONS[o.id]; return h('div', { class: 'origin' + (met ? '' : ' unknown') }, met ? sprite(w ? `weapons_${w.icon}` : `icons_${RELIC[o.id]!.icon + 64}`, w ? 0.7 : 1.2) : null, h('div', {}, h('h4', {}, met ? w?.name ?? RELIC[o.id]!.name : '?'), met ? h('small', {}, o.from) : null, met ? h('p', {}, `${o.lore} ${o.how}`) : null, met ? h('p', { class: 'fine' }, o.use) : null)); })) },
      { id: 'fish', name: 'Fish', have: FISH.filter((k) => c.fish[k]).length, of: FISH.length, pay: 120, body: h('div', { class: 'grid five' }, ...FISH.map((k) => h('div', { class: 'cell' + (c.fish[k] ? '' : ' unknown'), title: c.fish[k] ? ITEMS[k]!.name : '?' }, icon(ITEMS[k]!.icon, 1), c.fish[k] ? h('b', {}, String(c.fish[k])) : null))) },
    ];
    const worlds = Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length, claim = (q: (typeof sets)[number]) => { const half = q.have * 2 >= q.of && !c.paid.includes(q.id + ':half'), all = q.have >= q.of && !c.paid.includes(q.id + ':all'); return half || all ? button(all && !half ? 'Complete this page for a relic' : `Halfway reward · ${q.pay} credits`, () => { if (half) { c.paid.push(q.id + ':half'); G.gain('credits', q.pay); G.fame(5); show(); } else { c.paid.push(q.id + ':all'); G.fame(15); const r = pickRelic(q.id.length, q.of); if (r) void giveRelic(r).then(() => { G.ui.endTalk(); show(); }); else { G.gain('credits', q.pay * 3); show(); } } }, { cls: 'lit' }) : null; };
    box.replaceChildren(h('div', { class: 'scroll codex' }, h('p', { class: 'fine' }, `Worlds visited ${worlds} · Creatures defeated ${Object.values(c.kills).reduce((a, b) => a + b, 0)} · People helped ${s.helped}${s.deep ? ` · Deepest floor ${s.deep}` : ''}${s.lit.length ? ` · Towns answered ${s.lit.length}` : ''}`), h('p', { class: 'fine' }, 'Fill half a page for credits. Fill all of it for a relic.'),
      ...sets.map((q) => h('details', { class: 'set', open: q.have > 0 }, h('summary', { 'data-f': 1 }, h('b', {}, q.name), h('span', { class: 'meter' }, h('i', { style: `width:${(q.have / q.of) * 100}%` })), h('small', {}, `${q.have}/${q.of}`)), h('p', { class: 'fine' }, HOW[q.id]!), claim(q), q.body))));
  });
  show();
}
// ---- the needle: fishing, bells and dials ------------------------------------------------------------------------------------
interface NeedleArg { title: string; hint: string; rounds: number; zone: number; speed: number; icon: number }
function needle(a: NeedleArg): Promise<number> {
  return new Promise((ok) => {
    let hits = 0, round = 0, t = Math.random(), at = 0, hold = 0, last = performance.now(), alive = true;
    const bar = h('div', { class: 'nbar' }, h('i', { class: 'nzone' }), h('i', { class: 'nneedle' })), pipsEl = h('div', { class: 'npips' }), hit = button('Now!', () => stop(), { cls: 'lit' }), el = h('div', { class: 'veil needle' }, h('section', { class: 'panel nbox', role: 'dialog', 'aria-label': a.title }, h('div', { class: 'nhead' }, icon(a.icon, 1.4), h('div', {}, h('h2', {}, a.title), h('p', { class: 'fine' }, a.hint))), bar, h('div', { class: 'nfoot' }, pipsEl, hit)));
    const zone = bar.querySelector<HTMLElement>('.nzone')!, tip = bar.querySelector<HTMLElement>('.nneedle')!, marks: boolean[] = [];
    const paint = () => pipsEl.replaceChildren(...Array.from({ length: a.rounds }, (_, i) => h('i', { class: marks[i] === undefined ? '' : marks[i] ? 'yes' : 'miss' })));
    const deal = () => { at = 0.12 + Math.random() * (0.76 - a.zone); zone.style.left = at * 100 + '%'; zone.style.width = a.zone * 100 + '%'; };
    const pos = () => { const k = t % 2; return k < 1 ? k : 2 - k; };
    const off = push({ el, ok: () => stop(), back: () => finish() });
    const finish = () => { if (!alive) return; alive = false; off(); ok(hits); };
    const stop = () => { if (hold > 0 || !alive) return; const p = pos(), good = p >= at && p <= at + a.zone; marks.push(good); if (good) hits++; audio.sfx(good ? 'perfect' : 'uiBad'); bar.classList.toggle('good', good); bar.classList.toggle('bad', !good); paint(); round++; hold = 0.45; };
    const tick = (now: number) => {
      if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (hold > 0) { hold -= dt; if (hold <= 0) { bar.classList.remove('good', 'bad'); if (round >= a.rounds) { finish(); return; } deal(); } } else t += dt * a.speed * (1 + round * 0.12);
      tip.style.left = pos() * 100 + '%'; requestAnimationFrame(tick);
    };
    paint(); deal(); requestAnimationFrame(tick);
  });
}

const MENU = [{ label: 'Bag', icon: 1 }, { label: 'Journal', icon: 31 }, { label: 'Map', icon: 43 }, { label: 'People', icon: 44 }, { label: 'Crew', icon: 63 }, { label: 'Relics', icon: 88 }, { label: 'Codex', icon: 127 }, { label: 'Options', icon: 0 }];
const menu = (start = 0) => panel('Notebook', (b, close) => ({ tabs: MENU, start, onTab: (i) => [bagPane, journalPane, (x: HTMLElement) => mapPane(x, close), peoplePane, crewPane, relicPane, codexPane, (x: HTMLElement) => optionsPane(x, close)][i]!(b) }), { cls: 'wide' });

// ---- bench -----------------------------------------------------------------------------------------------------------------
function bench(): Promise<unknown> {
  let sel = 0;
  return panel('Workbench', (box) => {
    const two = (list: { key: string; row: HTMLElement; detail: () => HTMLElement }[], redo: () => void) => {
      if (sel >= list.length) sel = 0;
      box.replaceChildren(h('div', { class: 'cols bench' }, h('div', { class: 'list left' }, ...list.map((l, i) => { l.row.classList.toggle('sel', i === sel); l.row.dataset.f = '1'; if (i === sel) l.row.dataset.first = '1'; l.row.addEventListener('click', () => { sel = i; audio.sfx('ui', 0.6); redraw(box, redo); }); return l.row; })), h('div', { class: 'right' }, list[sel]?.detail() ?? empty('No plans here yet'))));
    };
    const row = (art: HTMLElement, name: string, note: string, cls = '') => h('button', { class: 'rowb ' + cls }, art, h('span', {}, name), h('small', {}, note));
    const done = (err: string | null, ok: string) => { if (err) { G.toast(err, 47); audio.sfx('uiBad'); } else { G.toast(ok, 53); audio.sfx('craft'); G.player.maxHp = S.maxHp(G.save); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 25); } };
    const weapons = (): void => two(WEAPON_LIST.filter((w) => !w.legend || G.save.weapons.some((x) => x.id === w.id)).map((w) => {
      const own = G.save.weapons.find((x) => x.id === w.id), locked = S.benchTier(G.save) < w.bench;
      return { key: w.id, row: row(sprite(`weapons_${w.icon}`, 0.5), w.name, own ? `Mark ${own.mk}` : locked ? 'Upgrade bench' : S.canPay(G.save, w.cost) ? 'Ready to build' : 'Parts missing', own ? 'own' : locked ? 'lock' : S.canPay(G.save, w.cost) ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, sprite(`weapons_${w.icon}`, 1.4)), h('h4', {}, w.name, own ? pips(own.mk) : null), h('p', {}, w.desc), about(w.id, own?.mk ?? 1, own && own.mk < MAX_MK ? own.mk + 1 : undefined), own ? (own.mk < MAX_MK ? costRow(mkCost(w.id, own.mk)) : h('p', { class: 'fine' }, 'Fully upgraded')) : costRow(w.cost), own ? (own.mk < MAX_MK ? wants(mkCost(w.id, own.mk)) : null) : wants(w.cost), h('div', { class: 'acts' }, own ? button(own.mk < MAX_MK ? `Upgrade to Mark ${own.mk + 1}` : 'Complete', () => { done(S.upgradeWeapon(G.save, w.id), `${w.name} improved`); redraw(box, weapons); }, { off: own.mk >= MAX_MK ? true : own.mk >= 2 + S.benchTier(G.save) ? 'Upgrade bench' : !S.canPay(G.save, mkCost(w.id, own.mk)) }) : button('Build', () => { done(S.craftWeapon(G.save, w.id), `Built ${w.name}`); redraw(box, weapons); }, { off: locked ? 'Upgrade bench' : !S.canPay(G.save, w.cost) }))) };
    }), weapons);
    const kit = (): void => two(RECIPES.filter((r) => !r.story || G.save.story[r.story]).map((r) => { const it = ITEMS[r.out]!, locked = S.benchTier(G.save) < r.bench, can = S.canPay(G.save, r.cost), dry = (k: number) => S.craft({ ...G.save }, r, k); return { key: r.out, row: row(icon(it.icon, 0.8), `${it.name} × ${r.n}`, `Have ${S.countAll(G.save, r.out)}`, locked ? 'lock' : can ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(it.icon, 2)), h('h4', {}, it.name), h('p', {}, it.desc), costRow(r.cost), wants(r.cost), h('div', { class: 'acts' }, ...[1, 5].map((k) => button(k === 1 ? `Make ${r.n}` : `Make ${r.n * k}`, () => { const q = S.craft(G.save, r, k); done('err' in q ? q.err : null, 'err' in q ? '' : `${it.name} × ${q.bag + q.shelves}${q.shelves ? ` · ${q.bag ? `${q.shelves} ` : ''}on your shelves` : ''}`); redraw(box, kit); }, { off: locked ? 'Upgrade bench' : !Object.entries(r.cost).every(([id, n]) => S.countAll(G.save, id) >= n * k) || ('err' in dry(k) && 'Make room first') })))) }; }), kit);
    const ups = (g: 'gun' | 'suit' | 'garage' | 'field') => { const f = (): void => two(UPGRADES.filter((u) => u.group === g && (!u.story || G.save.story[u.story])).map((u) => { const own = !!G.save.up[u.id], need = u.needs && !G.save.up[u.needs], locked = S.benchTier(G.save) < u.bench, can = !own && !need && !locked && S.canPay(G.save, u.cost) && G.save.credits >= u.credits; return { key: u.id, row: row(icon(u.icon, 0.8), u.name, own ? 'Installed' : need ? 'Plan locked' : locked ? 'Upgrade bench' : can ? 'Ready' : 'Parts missing', own ? 'own' : need || locked ? 'lock' : can ? 'can' : ''), detail: () => h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(u.icon, 2)), h('h4', {}, u.name), h('p', {}, u.desc), own ? h('p', { class: 'fine' }, 'Installed') : own ? null : costRow(u.cost), own || need ? null : wants(u.cost), !own && u.credits ? h('p', { class: 'credits ' + (G.save.credits >= u.credits ? 'ok' : 'no') }, icon(36, 0.6), `${u.credits} Rift Credits`) : null, own ? null : h('div', { class: 'acts' }, button('Install', () => { done(S.buyUpgrade(G.save, u.id), u.name); redraw(box, f); }, { off: need ? 'Prerequisite missing' : locked ? 'Upgrade bench' : !can }))) }; }), f); return f; };
    const T = [weapons, kit, ups('gun'), ups('suit'), ups('garage'), ...(UPGRADES.some((u) => u.group === 'field' && G.save.story[u.story!]) ? [ups('field')] : [])];
    return { tabs: [{ label: 'Weapons', icon: 46 }, { label: 'Kit', icon: 20 }, { label: 'Portal gun', icon: 62 }, { label: 'Suit', icon: 55 }, { label: 'Garage', icon: 0 }, ...(T.length > 5 ? [{ label: 'Tools', icon: 192 }] : [])], onTab: (i) => { sel = 0; T[i]!(); } };
  }, { cls: 'wide' });
}

// ---- dial and scanner ---------------------------------------------------------------------------------------------------------
export function scanLines(p: WorldProfile, lv: number, known: boolean): [string, string][] {
  const L: [string, string][] = [], info = BIOME_INFO[p.biome];
  if (known) L.push(['Name', p.name]);
  if (lv >= 1 || known) L.push(['Terrain', `${info.label}, ${{ island: 'one island', valley: 'broken valley', river: 'river country', ring: 'ring lake', archipelago: 'islands', plain: 'open plain', spiral: 'spiral water', delta: 'river delta', lakes: 'lake country', causeway: 'stepping islands' }[p.landform]}${p.second ? `, stitched to ${BIOME_INFO[p.second].label.toLowerCase()}` : ''}`], ['Weather', { clear: 'clear', snow: 'snow', ashfall: 'ashfall', rain: 'rain', spores: 'spores', dust: 'dust', fog: 'fog', motes: 'light motes', petals: 'falling petals', leaves: 'falling leaves', bubbles: 'rising bubbles', neonrain: 'lit rain', embers: 'embers' }[p.weather]]);
  if (p.law && (lv >= 1 || known)) L.push(['Local law', known ? LAWS[p.law].label : LAWS[p.law].scan]);
  if (lv >= 2 || known) L.push(['Population', p.folk ? p.folk : p.people ? `about ${p.people}, ${p.species.map(([s]) => s).join(' and ')}` : 'No reply'], ['Settlement', { thriving: 'thriving', village: 'village', outpost: 'outpost', cartel: 'held by a cartel', feud: 'divided', hermit: 'one household', lonely: 'empty' }[p.state]]);
  if (lv >= 3) L.push(['Danger', `${p.danger}/10`], ['Threats', p.calm ? 'none at all' : [...info.wild.map((e) => ENEMIES[e]!.name), ...(p.pois.includes('den') ? [ENEMIES[APEX[p.biome]!]!.name] : [])].join(', ') + (p.hush ? ', and something quiet' : '')]);
  if (lv >= 4) L.push(['Resources', p.richness > 1.5 ? 'very rich' : p.richness > 1.1 ? 'good' : p.richness > 0.8 ? 'fair' : 'thin'], ['Finds', [...new Set(p.res)].map((r) => ITEMS[r]!.name.toLowerCase()).join(', ') + (p.pois.includes('vault') ? ', a vault' : '') + (p.pois.includes('monolith') ? ', a black stone' : '')]);
  if (lv >= 5) L.push(['Turning point', DIVERGENCES[p.divergence]!.short], ['Your other life', { unborn: 'Never born', loved: 'Beloved', wanted: 'Wanted', buried: 'Buried', ordinary: 'Ordinary' }[p.echo]]);
  return L;
}
function dialPanel(away: boolean): Promise<number | 'citadel' | 'home' | undefined> {
  let v = '', offered = false;                                              // a number the story filled in, not one you typed
  return panel<number | 'citadel' | 'home'>('Dial a world', (box, close) => {
    const s = G.save, lv = S.scanLevel(s), o = objectiveOf() as { seed?: number } | null;
    const disp = h('div', { class: 'disp' }), read = h('div', { class: 'read' }), go = button('Open the door', () => { if (v) close(Number(v)); }, { cls: 'go' });
    // Out in a world the gun can also take you home. Handing it to a thumbstick first keeps that one press away.
    const home = away ? button('Go home', () => close('home'), { cls: 'go' }) : null; if (home) home.dataset.first = '1';
    const upd = () => {
      disp.textContent = v.padStart(1, '_'); go.disabled = !v; read.replaceChildren();
      heard();
      if (!v) { read.append(h('p', {}, 'Every number is a different world. Dial the same one again and it’s still there, just as you left it.')); for (const f of fitting(0)) read.append(h('p', { class: 'fit' }, icon(255, 0.5), h('span', {}, `Wanted: ${f.text.charAt(0).toLowerCase()}${f.text.slice(1)}. `, f.q.told ? h('b', {}, `Begins ${String(f.q.w).slice(0, S.exStage(s) >= 3 ? 3 : 2)}.`) : null))); return; }
      const n = Number(v), p = G.profile(n), w = s.worlds[n], L = scanLines(p, lv, !!w?.visits), e = entry(s, n);
      if (e.been) { read.append(heading(e)); L.shift(); }
      read.append(...(L.length ? [h('dl', {}, ...L.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))] : [h('p', {}, 'Fit a scanner at the bench to see ahead.')]));
      if (p.rare) read.prepend(h('p', { class: w?.visits ? 'odd' : 'warn odd' }, w?.visits ? RARE[p.rare].name : 'The needle won’t settle on this one. It’s a rare world, and something’s wrong with it.'));
      if (p.secret && !w?.visits) read.append(h('p', { class: 'fine' }, 'The needle goes straight there, as if somebody’s waiting.'));
      if (w?.visits) read.append(h('p', { class: 'fine' }, `Previous visits · ${w.visits}`));
      if (s.marks[n]) read.append(h('p', { class: 'fine' }, s.marks[n]!));
      if (n === s.zero && !s.up.null) { read.append(h('p', { class: 'warn' }, s.digits.every((d) => d !== null) ? 'Install the Null Stabilizer at home.' : 'No foothold. The gun can’t open a door here.')); go.disabled = true; }
      if (lastDoor(n)) read.append(h('p', { class: 'warn' }, zeroNote()));
      if (lv >= 2 || w?.visits) { const k = sealsOf(p); if (k.length) read.append(h('p', { class: 'fine' }, icon(249, 0.5), `Something shut · ${k.map((q) => SEAL[q].scan).join(', ')}`)); }
      for (const f of fitting(n)) { const got = f.yes.filter(Boolean).length; read.append(h('p', { class: 'fit ' + (f.all ? 'yes' : got ? 'some' : '') }, icon(255, 0.5), h('span', {}, `${f.text}. `, h('b', {}, f.all ? 'That’s the one.' : lv >= 2 ? [['Fits', true], ['Doesn’t', false]].flatMap(([w, y]) => { const l = f.q.of.filter((_, i) => f.yes[i] === y).map(sayClause); return l.length ? [`${w}: ${l.join(', ')}`] : []; }).join('. ') : `${got} of ${f.yes.length} fit`)))); }
      if (n === dailyOf()) read.append(h('p', { class: 'fine' }, icon(242, 0.5), 'Today’s number, for everybody.'));
      read.append(tools(n, () => { redraw(read, upd); fill(); }));
      if (away && G.kind === 'world' && n === G.seed) { read.append(h('p', { class: 'warn' }, 'Already here')); go.disabled = true; }
    };
    // Asking every number that starts the way yours does whether it’s the one. Nobody answers. You count the ones that don’t.
    const ear = h('div', { class: 'ear' }), heard = () => { const l = fitting(0).slice(0, 3); ear.replaceChildren(...l.map((f, i) => { const wide = wideEar(), least = wide ? 2 : 3; return button([icon(255, 0.5), `Listen${v ? ` down ${v}…` : ''} ${l.length > 1 ? `(${i + 1})` : ''}`], () => { const r = listen(f.q, v); audio.sfx('dial'); ear.querySelector('p')?.remove(); ear.append(h('p', { class: 'fine' }, !r ? 'Only hiss.' : r.fit ? `${r.fit} of the ${r.hi - r.lo + 1} from ${r.lo} fit “${f.text.toLowerCase()}”. ${v.length < 4 ? 'Try another digit.' : 'You’re very close.'}` : `Hiss. None of the ${r.hi - r.lo + 1} from ${r.lo}.`)); }, { cls: 'mini wide', off: v.length < least ? `Dial ${least} digits first` : v.length > 4 ? 'That’s all of it' : undefined }); })); };
    const key = (k: string) => { audio.sfx('dial', 0.7, 0.9 + (Number(k) || 5) * 0.03); if (offered && k !== '<') v = ''; offered = false; if (k === '<') v = v.slice(0, -1); else if (v.length < 9) v = String(Math.min(MAX_SEED, Number(v + k))); upd(); };
    const pad = h('div', { class: 'pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', '?'].map((k) => h('button', { 'data-f': 1, 'aria-label': k === '<' ? 'Delete' : k === '?' ? 'Random' : k, on: () => { if (k === '?') { v = String(1000 + Math.floor(Math.random() * 98999)); audio.sfx('dial'); upd(); } else key(k); } }, k === '<' ? 'DEL' : k === '?' ? 'ANY' : k)));
    const go2 = (n: number) => { v = String(n); audio.sfx('dial'); upd(); fill(); };
    const ent = (n: number, t: string, cls = '', e?: Entry) => h('button', { class: `rowb ${cls}${v === String(n) ? ' sel' : ''}`, 'data-f': 1, on: () => go2(n) }, h('b', {}, String(n)), h('span', {}, t, e?.been && (e.terrain || e.law) ? h('small', {}, [e.terrain, e.law].filter(Boolean).join(' · ')) : null), e?.fav ? sprite('keep_60', 0.45) : null, e?.note ? icon(38, 0.5) : null);
    // Looking for one you have been to: any part of the number, either name, the ground, the law, or what you wrote about it.
    const known = new Set([...atlas(s)].filter((e) => e.been).flatMap((e) => e.terrain.split(', '))), find = h('input', { type: 'text', maxLength: 40, 'data-f': 1, 'aria-label': 'Search your worlds', placeholder: 'Search your worlds', autocomplete: 'off', enterkeyhint: 'search' }), rows = h('div', { class: 'list' }), clear = h('button', { class: 'wipe', 'data-f': 1, 'aria-label': 'Clear the search', on: () => { find.value = ''; audio.sfx('uiBack', 0.5); fill(); find.focus(); } }, h('i'));
    find.dataset.picks = [...known].sort().slice(0, 12).join('|');
    const MOST = 150, fill = (): void => redraw(rows, () => {
      const q = find.value.trim(), all = atlas(s), l = search(all, q), name = (e: Entry) => (e.been || !e.mark ? e.name : e.mark); clear.hidden = !q;
      if (q) { rows.replaceChildren(h('h3', {}, l.length === 1 ? 'One world' : `${l.length} worlds`), ...l.slice(0, MOST).map((e) => ent(e.seed, name(e), e.been ? '' : 'can', e)), l.length ? '' : empty('Nowhere you know matches that.')); return; }
      const saved = l.filter((e) => !e.been && (e.mark || e.note || e.fav)), seen = l.filter((e) => !saved.includes(e)), lead = o?.seed !== undefined ? [ent(o.seed, s.worlds[o.seed]?.visits ? called(o.seed) : 'Next lead', 'own')] : [];
      rows.replaceChildren(...lead, saved.length ? h('h3', {}, 'Saved numbers') : '', ...saved.slice(0, MOST).map((e) => ent(e.seed, name(e), 'can', e)), seen.length ? h('h3', {}, 'Visited worlds') : '', ...seen.slice(0, MOST).map((e) => ent(e.seed, name(e), '', e)), seen.length > MOST ? h('p', { class: 'fine' }, `And ${seen.length - MOST} more. Search for them.`) : '');
    });
    find.addEventListener('input', fill);
    find.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (find.value) { find.value = ''; fill(); } else pad.querySelector('button')?.focus(); } else if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); rows.querySelector<HTMLElement>('[data-f]')?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); pad.querySelector('button')?.focus(); } });
    box.replaceChildren(h('div', { class: 'cols dial' }, h('div', { class: 'left' }, disp, pad, ear, home ? h('div', { class: 'ways' }, go, home) : go), h('div', { class: 'mid' }, read), h('div', { class: 'right' }, s.story.citadel && G.kind !== 'citadel' ? button('The Citadel', () => close('citadel'), { icon: 62, cls: 'cit' }) : null, h('div', { class: 'find' }, icon(60, 0.6), find, clear), rows, s.act >= 1 && s.story.daily !== today() ? button('Today’s number', () => go2(dailyOf()), { icon: 242, cls: 'cit' }) : null)));
    const onKey = (e: KeyboardEvent) => { if (!box.isConnected || /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName ?? '') || !document.querySelector('#ui')?.lastElementChild?.contains(box)) return; if (/^\d$/.test(e.key)) { key(e.key); if (!go.disabled) go.focus(); } else if (e.key === 'Backspace') { e.stopPropagation(); key('<'); } };
    window.addEventListener('keydown', onKey, true);
    if (o?.seed !== undefined && !s.worlds[o.seed]?.visits) { v = String(o.seed); offered = true; }
    upd(); fill();
    return { onClose: () => window.removeEventListener('keydown', onKey, true) };
  }, { cls: 'wide teal' });
}

// ---- shop ------------------------------------------------------------------------------------------------------------------------
interface ShopArg { stock: StockLine[]; factor: number; who: string; buys?: boolean; portrait?: string; seed: number; id: string; line?: string }
/** Souvenirs are worth little at home and a good deal a long way from it. */
function sellPrice(id: string, factor: number, seed: number): number {
  const it = ITEMS[id]!, base = (it.price * 0.5) / Math.max(0.85, factor);
  if (!id.startsWith('sv_')) return Math.max(1, Math.floor(base));
  const here = seed >= 0 ? G.profile(seed).biome : '', want = 1.5 + ((seed * 7 + id.charCodeAt(3) * 13 + S.day(G.save)) >>> 0) % 10 / 11;
  return Math.max(1, Math.floor(id === 'sv_' + here ? base * 0.5 : base * 2 * want));
}
/** At a counter what matters about a part is what it goes into. What it’s like is on its page in the bag. */
const goesInto = (id: string): string => { const use = ITEMS[id]!.kind === 'mat' ? useLine(G.save, id, 2) : ''; return use ? `For ${use}.` : ITEMS[id]!.desc; };
function shop(a: ShopArg): Promise<unknown> {
  return panel(a.who, (box) => {
    const s = G.save, key = `shop:${a.id}:${S.day(s)}`, d = S.delta(s, a.seed), sold = () => (d.flags[key] ? (JSON.parse(d.flags[key] as string) as Record<string, number>) : {});
    for (const k of Object.keys(d.flags)) if (k.startsWith(`shop:${a.id}:`) && k !== key) delete d.flags[k];
    const show = (tab: number): void => redraw(box, () => {
      const gone = sold(), purse = h('p', { class: 'credits' }, icon(36, 0.6), `${s.credits} Rift Credits`);
      if (tab === 0) {
        box.replaceChildren(purse, a.line ? h('p', { class: 'fine' }, a.line) : '', h('div', { class: 'list goods' }, ...a.stock.map((l) => { const w = l.weapon, it = w ? null : ITEMS[l.id]!, n = l.n - (gone[l.id] ?? 0), price = Math.max(1, Math.round(l.price * a.factor)), own = w && s.weapons.some((x) => x.id === l.id); return h('div', { class: 'good' }, w ? sprite(`weapons_${WEAPONS[l.id]!.icon}`, 0.5) : icon(it!.icon, 1), h('div', {}, h('h4', {}, w ? WEAPONS[l.id]!.name : it!.name, h('small', {}, w ? '' : `${n} left · carrying ${S.count(s, l.id)}`)), h('p', {}, w ? WEAPONS[l.id]!.desc : goesInto(l.id)), w ? sizeUp(l.id) : null), h('div', { class: 'acts' }, ...(w ? [1] : n >= 5 ? [1, 5] : [1]).map((k) => button([icon(36, 0.5), String(price * k), k > 1 ? h('em', {}, `× ${k}`) : null], () => { if (s.credits < price * k) return; if (w) { if (!S.addWeapon(s, l.id)) { G.toast('Weapon case full', 47); return; } } else S.give(s, l.id, k); s.credits -= price * k; gone[l.id] = (gone[l.id] ?? 0) + k; d.flags[key] = JSON.stringify(gone); audio.sfx('coin'); show(0); }, { off: own ? 'Already owned' : n < k ? 'Sold out' : s.credits < price * k || (!w && !fits(l.id, k) && 'Bag full') })))); })));
      } else {
        const mine = s.bag.map((x, i) => ({ x, i })).filter((q) => q.x && ITEMS[q.x.id]!.price > 0);
        box.replaceChildren(purse, h('div', { class: 'list goods' }, ...mine.map(({ x }) => { const it = ITEMS[x!.id]!, p = sellPrice(x!.id, a.factor, a.seed), hot = x!.id.startsWith('sv_') && p > it.price; return h('div', { class: 'good' }, icon(it.icon, 1), h('div', {}, h('h4', {}, it.name, h('small', {}, `× ${x!.n}`), hot ? h('small', { class: 'hot' }, 'In demand') : null), h('p', {}, it.desc)), h('div', { class: 'acts' }, ...[1, x!.n].filter((k, i, l) => l.indexOf(k) === i).map((k) => button([icon(36, 0.5), String(p * k), h('em', {}, k === 1 ? 'one' : 'all')], () => { S.take(s, it.id, k); s.credits += p * k; audio.sfx('coin'); show(1); })))); }), mine.length ? null : empty('No buyers here for what you’re carrying.')));
      }
    });
    return { tabs: [{ label: 'Buy', icon: 36 }, ...(a.buys ? [{ label: 'Sell', icon: 1 }] : [])], onTab: show };
  });
}
const fits = (id: string, n: number) => { let room = 0; for (const x of G.save.bag) room += !x ? ITEMS[id]!.stack : x.id === id ? ITEMS[id]!.stack - x.n : 0; return room >= n; };

function gift(a: { who: string }): Promise<unknown> {
  return panel<string>(`Gift for ${a.who}`, (box, close) => { const l = G.save.bag.filter((x): x is S.Slot => !!x && ITEMS[x.id]!.kind !== 'key'); l.sort((x, y) => (GIFTS.includes(y.id) ? 1 : 0) - (GIFTS.includes(x.id) ? 1 : 0)); box.replaceChildren(h('p', { class: 'fine' }, 'One gift a day per person. They remember favourites.'), l.length ? h('div', { class: 'list' }, ...l.map((x) => h('button', { class: 'rowb', 'data-f': 1, on: () => close(x.id) }, icon(ITEMS[x.id]!.icon, 0.8), h('span', {}, ITEMS[x.id]!.name), h('small', {}, ITEMS[x.id]!.kind === 'gift' ? 'Gift' : 'Useful')))) : empty('Nothing in your bag.')); }, { cls: 'slim' });
}
const stuck = (q?: S.Quest) => q?.kind === 'bounty' && q.state === 'active' && !huntable(q);
/** What the board knows about the herd, when it is worth knowing before you go. */
function herdNote(q: S.Quest): HTMLElement | null {
  if (q.state !== 'active') return null; if (!huntable(q)) return h('p', { class: 'fine' }, 'The quarry is gone for good. This one can be swapped.');
  const k = quarry(q), left = q.need - q.have; if (k.now >= left) return null;
  return h('p', { class: 'fine' }, k.day > S.day(G.save) ? `${k.now ? `Only ${k.now} there today.` : 'None there today.'} More return on day ${k.day + 1}.` : `About ${k.now} there at a time. A herd returns two days after it’s cleared.`);
}
function board(a: { bounty: boolean }): Promise<unknown> {
  return panel(a.bounty ? 'Bounty board' : 'Notice board', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save;
      if (!a.bounty) {
        const ask = G.people.filter((p) => p.quest && !S.mem(G.d!, p.id).quest && !S.mem(G.d!, p.id).dead), dis = G.people.filter((p) => p.dispute?.side === 'a' && !G.d!.disputes[p.dispute.id]);
        box.replaceChildren(h('div', { class: 'scroll notices' }, h('p', { class: 'note' }, `${G.prof!.name} · ${{ thriving: 'Visitors welcome. Please bring your own chair.', village: 'Kindly stop teaching the well new words.', outpost: 'Drinking water only. Wash boots elsewhere.', cartel: 'Keep your receipt where we can see it.', feud: 'Public meeting adjourned until we agree where to sit.', hermit: 'Knock once if you’ve brought tea. Otherwise don’t.', lonely: 'We’ll be back before the paste dries.' }[G.prof!.state]}`), ...ask.map((p) => h('p', { class: 'note' }, h('b', {}, 'Help wanted'), `Ask ${p.name}.`)), ...dis.map((p) => h('p', { class: 'note' }, h('b', {}, 'Taking sides'), `${p.name} and ${G.people.find((q) => q.id === p.dispute!.other)?.name ?? 'someone'} are asking for a hearing.`)), G.save.heat >= 2 ? h('p', { class: 'note' }, h('b', {}, 'Wanted'), 'A familiar face in a white coat. They’ve got the hair right.') : null, G.prof!.authored || G.prof!.danger < 4 ? null : h('p', { class: 'note' }, h('b', {}, 'Warning'), `Danger ${G.prof!.danger}/10. Take care beyond town.`)));
        return;
      }
      const up = offered(s), live = Object.entries(s.hunts ?? {}).flatMap(([k, r]) => (HUNT[k]?.report && !r.done ? [[HUNT[k]!, r] as const] : [])), owed = owing(s);
      const named = [...owed.map(([q]) => h('div', { class: 'good' }, icon(q.art, 1), h('div', {}, h('h4', {}, q.title), h('p', {}, 'It’s over, one way or another. Tell Ott about it.')))), ...live.map(([q, r]) => h('div', { class: 'good' }, icon(q.art, 1), h('div', {}, h('h4', {}, q.title), h('p', {}, q.goal(r)), h('p', { class: 'fine' }, 'It stays yours until it’s settled. What you’ve found out is in your journal.')))), ...(up ? [h('div', { class: 'good named' }, icon(up.art, 1), h('div', {}, h('h4', {}, up.title), h('p', {}, up.poster), h('p', { class: 'fine' }, `${up.by} will pay ${worth(up)} credits plus 2 rift crystal. No hurry.`)), h('div', { class: 'acts' }, button('Take it down', () => { take(up); show(); }, { cls: 'lit' })))] : [])];
      box.replaceChildren(...(named.length ? [h('h3', {}, 'Named criminals'), h('div', { class: 'list short' }, ...named), h('h3', {}, 'Today’s hunts')] : []), h('p', { class: 'fine' }, 'Three new bounties each day. Return here for payment.'), h('div', { class: 'list' }, ...bounties().map((b) => { const mine = s.quests.find((q) => q.id === b.id), st = mine?.state; return h('div', { class: 'good' }, icon(52, 1), h('div', {}, h('h4', {}, b.title), h('p', {}, `${b.goal}. ${b.text}`), h('p', { class: 'fine' }, `Pays ${b.reward.credits} credits plus ${b.reward.items.map((i) => `${i.n} ${ITEMS[i.id]!.name.toLowerCase()}`).join(', ')}`), herdNote(mine ?? b)), h('div', { class: 'acts' }, st === 'ready' ? button('Collect', () => { complete(mine!); show(); }, { cls: 'lit' }) : stuck(mine) ? button('Replace', () => { if (!swapBounty(mine!)) G.toast('Contract handed back', 53); show(); }) : button(st === 'active' ? `${mine!.have}/${mine!.need}` : st === 'done' ? 'Paid' : 'Accept', () => { takeBounty(b); show(); }, { off: !!st || !huntable(b) && 'Already dealt with' }))); })));
      for (const q of s.quests) if (q.kind === 'bounty' && q.state === 'ready' && !bounties().some((b) => b.id === q.id)) box.append(h('div', { class: 'good' }, icon(52, 1), h('div', {}, h('h4', {}, q.title), h('p', {}, 'Earlier bounty complete')), h('div', { class: 'acts' }, button('Collect', () => { complete(q); show(); }, { cls: 'lit' }))));
    });
    show();
  });
}
// ---- storage and the weapon case ---------------------------------------------------------------------------------------------------
/** Gifts and rewards that had nowhere to go. */
const waiting = () => { const l = Object.keys(G.save.story).filter((k) => k.startsWith('owed:') && ITEMS[k.slice(5)]).map((k) => `${ITEMS[k.slice(5)]!.name} × ${G.save.story[k]}`); return l.length ? h('p', { class: 'fine' }, `Waiting for room · ${l.join(', ')}`) : ''; };
function locker(): Promise<unknown> {
  return panel('Shelves', (box) => {
    let tab = 0;
    const show = (): void => redraw(box, () => {
      if (tab) return keepsakes(box);
      const s = G.save, size = S.lockerSize(s);
      box.replaceChildren(h('h3', {}, 'Bag', h('small', {}, 'Select to store')), h('div', { class: 'grid ten' }, ...s.bag.map((x, i) => itemBtn(x, () => { if (!x) return; const left = S.stash(s, x.id, x.n); s.bag[i] = left ? { id: x.id, n: left } : null; S.fixQuick(s); show(); }))),
        h('div', { class: 'acts' }, button('Store all materials', () => { s.bag.forEach((x, i) => { if (x && ITEMS[x.id]!.kind === 'mat') { const l = S.stash(s, x.id, x.n); s.bag[i] = l ? { id: x.id, n: l } : null; } }); S.fixQuick(s); show(); }), button('Sort bag and shelves', () => { sortBag(s); sortShelves(s); audio.sfx('craft', 0.5); show(); })),
        h('h3', {}, 'Shelves', h('small', {}, `${s.locker.length}/${size} slots. The bench draws from here.`)), h('div', { class: 'grid ten' }, ...Array.from({ length: size }, (_, i) => s.locker[i] ?? null).map((x, i) => itemBtn(x, () => { if (!x) return; const k = Math.min(x.n, ITEMS[x.id]!.stack), left = S.give(s, x.id, k); x.n -= k - left; if (!x.n) s.locker.splice(i, 1); if (left) G.toast('Bag full', 47); show(); }))), waiting());
    });
    if (keeps(G.save).length) return { tabs: [{ label: 'Storage', icon: 1 }, { label: 'Keepsakes', icon: 44 }], onTab: (i) => { tab = i; show(); } };
    show(); return undefined;
  }, { cls: 'wide' });
}
function weaponCase(): Promise<unknown> {
  let sel = G.save.weapons[0]?.id ?? '';
  return panel('Weapon case', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save, w = s.weapons.find((x) => x.id === sel);
      box.replaceChildren(s.weapons.length ? h('div', { class: 'cols' }, h('div', { class: 'left' }, h('h3', {}, 'Case', h('small', {}, `${s.weapons.length}/${S.CASE}`)), h('div', { class: 'grid four' }, ...Array.from({ length: S.CASE }, (_, i) => s.weapons[i]).map((x) => h('button', { class: 'cell wpn ' + (x?.id === sel ? 'sel ' : '') + (x && s.hands.includes(x.id) ? 'quick' : ''), 'data-f': 1, disabled: !x, title: x ? WEAPONS[x.id]!.name : '', on: () => { sel = x!.id; show(); } }, x ? sprite(`weapons_${WEAPONS[x.id]!.icon}`, 0.6) : null)))),
        h('div', { class: 'right' }, w ? h('div', { class: 'detail' }, h('h4', {}, WEAPONS[w.id]!.name, pips(w.mk)), h('p', {}, WEAPONS[w.id]!.desc), about(w.id, w.mk), h('h3', {}, 'Equip in'), h('div', { class: 'hands3' }, ...[0, 1, 2].map((i) => h('button', { class: 'cell wide ' + (s.hands[i] === w.id ? 'sel' : ''), 'data-f': 1, on: () => { const k = s.hands.indexOf(w.id); if (k === i) { if (s.hands.filter(Boolean).length > 1) s.hands[i] = null; } else { if (k >= 0) s.hands[k] = s.hands[i] ?? null; s.hands[i] = w.id; } if (!s.hands[s.hand]) s.hand = Math.max(0, s.hands.findIndex(Boolean)); audio.sfx('ui'); show(); } }, s.hands[i] ? sprite(`weapons_${WEAPONS[s.hands[i]!]!.icon}`, 0.6) : null, h('small', {}, s.hands[i] ? WEAPONS[s.hands[i]!]!.name : `Slot ${i + 1}`)))), fittings(w, show)) : null)) : empty('Build your first weapon at the bench.'));
    });
    show();
  }, { cls: 'wide' });
}

setOpener(async (p, a) => {
  switch (p) {
    case 'menu': return menu((a as number) ?? 0);
    case 'bench': return bench();
    case 'timing': return needle(a as NeedleArg);
    case 'reel': return reel(a as ReelArg);
    case 'tune': return tune(a as ReelArg);
    case 'exchange': return (await exchange()) ?? null;
    case 'cook': return stove();
    case 'letterbox': return (await album()) ?? null;
    case 'dial': return (await dialPanel(!!(a as { away?: boolean } | undefined)?.away)) ?? null;
    case 'shop': return shop(a as ShopArg);
    case 'gift': return (await gift(a as { who: string })) ?? null;
    case 'board': return board(a as { bounty: boolean });
    case 'locker': return locker();
    case 'case': return weaponCase();
    case 'photo': return photo();
    case 'photos': return photos();
    case 'jukebox': return jukebox();
    case 'tank': return tank();
    case 'cabinet': return cabinet();
    case 'cards': return corkboard();
    case 'museum': return museum((a as { id: string }).id);
    case 'lights': return (await lights()) ?? null;
    default: return null;
  }
});
