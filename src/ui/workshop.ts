// Things you do with your hands in the yard, and the picture you send somebody of a place they could go to as well.
import { audio } from '../engine/audio.ts';
import { draw, has, text } from '../engine/gfx.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { BIOME_INFO, LAWS, profile } from '../world/profile.ts';
import { ITEMS } from '../content/items.ts';
import { DISHES, PANTRY, type Dish } from '../content/kitchen.ts';
import { FIND, FIT_COST, findOf } from '../content/finds.ts';
import { FORCES, MADE_NAME, forceOf, strongVs, weakVs } from '../content/forces.ts';
import { STAGES } from '../content/yard.ts';
import { POI_NAME } from '../content/voices.ts';
import { WEAPONS } from '../content/weapons.ts';
import { today as daily, dailyOf } from '../game/daily.ts';
import { G } from '../game/game.ts';
import { called } from '../game/home.ts';
import * as S from '../game/state.ts';
import { HOOKUP, cooked, couldWire, give, hookUp, knows, lacking, met, ready, roomFor, stage, stir, wired, type Through } from '../game/yard.ts';
import { cant, forgets, known, knowing, learnt } from '../game/ideas.ts';
import { IDEAS, IDEA_LIST, THIRDS, THIRD_LIST, mixed, type Idea } from '../world/ideas.ts';
import { VARIANT } from '../content/variants.ts';
import { versionOf } from '../world/variants.ts';
import { button, h, icon, panel, redraw, sprite } from './core.ts';

const costRow = (c: Record<string, number>) => h('div', { class: 'cost' }, ...Object.entries(c).map(([id, n]) => { const have = S.countAll(G.save, id); return h('span', { class: have >= n ? 'ok' : 'no', title: ITEMS[id]!.name }, icon(ITEMS[id]!.icon, 0.6), h('em', {}, `${have}/${n}`), h('small', {}, ITEMS[id]!.name)); }));

// ---- the Exchange ------------------------------------------------------------------------------------------------------------
export function exchange(): Promise<unknown> {
  return panel<string>('The Exchange', (box, close) => {
    let tab = 0;
    const show = (): void => redraw(box, () => {
      const s = G.save, n = S.exStage(s);
      if (tab === 1) {
        const on = wired(), could = couldWire(), left = roomFor() - on.length;
        box.replaceChildren(h('div', { class: 'scroll' }, h('h3', {}, 'On the wire', h('small', {}, `${on.length}/${roomFor()}`)), on.length ? h('div', { class: 'list short' }, ...on.map((q) => h('div', { class: 'rowb' }, icon(252, 0.7), h('span', {}, called(q)), h('small', {}, `${q} · sends ${BIOME_INFO[G.profile(q).biome].label.toLowerCase()} parcels${knowing(q) ? ` · knows about ${knowing(q)}` : ''}`)))) : h('p', { class: 'empty' }, n ? 'Nobody yet.' : 'Build the pole first. Then you can connect towns here.'),
          h('h3', {}, 'Towns you could connect'), h('p', { class: 'fine' }, 'Anywhere you’ve got a friend. A town on the wire sends you something every day, for up to three days, until you unload it.'), could.length ? h('div', { class: 'list short' }, ...could.slice(0, 30).map((q) => h('div', { class: 'good' }, icon(252, 0.9), h('div', {}, h('h4', {}, called(q)), h('p', {}, `${q} · ${BIOME_INFO[G.profile(q).biome].label}`)), h('div', { class: 'acts' }, button('Connect', () => { void hookUp(q).then(show); }, { off: left <= 0 ? 'No room on the board' : !S.canPay(s, HOOKUP) && 'Parts missing' }))))) : h('p', { class: 'empty' }, 'Make a friend in a town, and it’ll turn up here.'), could.length ? costRow(HOOKUP) : ''));
        return;
      }
      const q = stage(s), art = (i: number) => h('div', { class: `cell exs ${i < n ? '' : 'unknown'}${i === n ? ' sel' : ''}`, title: i <= n ? STAGES[i]!.name : '?' }, sprite(`lm_v_ex${i + 1}`, 0.55));
      box.replaceChildren(h('div', { class: 'scroll' }, h('div', { class: 'grid exgrid' }, ...STAGES.map((_, i) => art(i))), q ? h('div', { class: 'detail' }, h('h4', {}, `${n + 1}. ${q.name}`), h('p', {}, q.ask), h('p', { class: 'fine' }, q.gives),
        h('h3', {}, 'Sealed treasures it needs', h('small', {}, 'Not sold anywhere')), h('div', { class: 'list short' }, ...q.finds.map((b) => { const f = findOf(b), done = !lacking(q, s).includes(b), have = S.countAll(s, f.id); return h('div', { class: 'good' }, icon(f.icon, 1), h('div', {}, h('h4', {}, f.name), h('p', {}, done ? 'It’s in.' : `In a sealed place, on a ${BIOME_INFO[b].label.toLowerCase()} world.`)), h('div', { class: 'acts' }, done ? h('b', { class: 'ok' }, 'Fitted') : button('Hand it over', () => { if (give(b)) { audio.sfx('craft'); show(); } }, { off: have ? undefined : 'Not found yet' }))); })),
        costRow(q.cost), q.credits ? h('p', { class: 'credits ' + (s.credits >= q.credits ? 'ok' : 'no') }, icon(36, 0.6), `${q.credits} Rift Credits`) : null, h('div', { class: 'acts' }, button('Build it', () => close('build'), { cls: 'lit', off: ready(q) ? undefined : lacking(q, s).length ? 'A sealed treasure is still missing' : 'Parts or credits missing' }))) : h('div', { class: 'detail' }, h('h4', {}, 'Finished'), h('p', {}, 'He’d have liked it. He’d have moved one of the wires.'), h('p', { class: 'fine' }, STAGES.map((x) => x.gives).join(' ')))));
    });
    return { tabs: [{ label: 'Building it', icon: 252 }, { label: 'On the wire', icon: 243 }], onTab: (i) => { tab = i; show(); } };
  }, { cls: 'wide' });
}

// ---- a plug in each hand -------------------------------------------------------------------------------------------------------
/** Who’s talking, who’s listening, and what about. It says what’ll come of it before you do it. */
export function plugs(): Promise<Through | undefined> {
  return panel<Through>('Put two towns through', (box, close) => {
    let a = -1, b = -1, k: Idea | null = null; const on = wired(), mine = learnt();
    const show = (): void => redraw(box, () => {
      const pick = (n: number) => { if (n === a) { a = b; b = -1; } else if (n === b) b = -1; else if (a < 0) a = n; else b = n; if (b < 0) k = null; else if (k && cant(b, k)) k = null; audio.sfx(n === a || n === b ? 'dial' : 'ui', 0.8); show(); };
      const town = (n: number) => h('button', { class: `rowb plug${n === a ? ' sel' : n === b ? ' sel hears' : ''}`, 'data-f': 1, 'data-n': n, on: () => pick(n) }, icon(n === a ? 49 : n === b ? 239 : 252, 0.75), h('span', {}, called(n), h('small', {}, knowing(n) ? `Knows about ${knowing(n)}` : BIOME_INFO[G.profile(n).biome].label)), h('em', {}, n === a ? 'talking' : n === b ? 'listening' : ''));
      const idea = (i: Idea) => { const q = IDEAS[i], no = b < 0 ? undefined : cant(b, i); return mine.includes(i) ? h('button', { class: `rowb idea${k === i ? ' sel' : ''}`, 'data-f': 1, 'data-k': i, disabled: b < 0 || !!no, on: () => { k = k === i ? null : i; audio.sfx('ui'); show(); } }, icon(q.icon, 0.8), h('span', {}, q.short, h('small', {}, no ?? q.town))) : h('div', { class: 'rowb lock' }, icon(48, 0.8), h('span', {}, '?', h('small', {}, 'Somebody somewhere’s got one of these. You’ll know it when you’re there.'))); };
      const out = k && b >= 0 ? forgets(b) : undefined, mix = k && b >= 0 ? mixed([...known(b).map((q) => q.k).filter((q) => q !== out), k]) : undefined, tried = mix && G.save.story['mix:' + mix];
      const about = k ? h('div', { class: 'detail tells' }, h('p', {}, h('b', {}, 'In the town: '), IDEAS[k].town), h('p', {}, h('b', {}, 'Left ajar: '), IDEAS[k].ring), out ? h('p', { class: 'warn' }, `They’ve only room for two. They’ll forget about ${IDEAS[out].word}.`) : null, mix ? h('p', { class: tried ? 'fine' : 'odd' }, tried ? `With what they know already, that makes ${THIRDS[mix].word}.` : 'They already know something that sounds a bit like this.') : null)
        : h('p', { class: 'fine' }, a < 0 ? 'Pick who’s talking.' : b < 0 ? 'Now pick who’s listening. They’re the ones it’ll change.' : met(a, b) ? 'Pick something for them to talk about.' : 'They’ve never spoken. They’ll say hello first. Pick something for them to talk about.');
      const can = b >= 0 && (!!k || !met(a, b));
      box.replaceChildren(h('div', { class: 'cols plugs' }, h('div', { class: 'left' }, h('h3', {}, 'On the wire'), h('div', { class: 'list' }, ...on.map(town))),
        h('div', { class: 'right' }, h('h3', {}, 'What about?', h('small', {}, `${mine.length}/${IDEA_LIST.length}${THIRD_LIST.some((m) => G.save.story['mix:' + m]) ? ` · ${THIRD_LIST.filter((m) => G.save.story['mix:' + m]).length} odd mixtures` : ''}`)), h('div', { class: 'list' }, ...IDEA_LIST.map(idea)), about, h('div', { class: 'acts' }, button(k || b < 0 || met(a, b) ? 'Put them through' : 'Just say hello', () => close({ a, b, ...(k ? { k } : {}) }), { cls: 'lit', off: can ? undefined : b < 0 ? 'Pick two towns' : 'Pick something to talk about' })))));
    });
    show();
  }, { cls: 'wide' });
}

// ---- the stove -----------------------------------------------------------------------------------------------------------------
export function stove(): Promise<unknown> {
  let pot: string[] = [], last: Dish | null = null;
  return panel('The stove', (box) => {
    const show = (): void => redraw(box, () => {
      const s = G.save, used = (id: string) => pot.filter((q) => q === id).length, book = DISHES.filter((d) => d.of.length);
      box.replaceChildren(h('div', { class: 'cols' }, h('div', { class: 'left' }, h('h3', {}, 'What you’ve got', h('small', {}, 'Bag and shelves')), h('div', { class: 'grid five' }, ...PANTRY.map((id) => { const n = S.countAll(s, id) - used(id); return h('button', { class: 'cell' + (n > 0 ? '' : ' unknown'), 'data-f': 1, disabled: n <= 0 || pot.length >= 3, title: ITEMS[id]!.name, on: () => { pot.push(id); audio.sfx('ui', 0.6); show(); } }, icon(ITEMS[id]!.icon, 1), h('b', {}, String(Math.max(0, n)))); })),
        h('h3', {}, 'In the pot', h('small', {}, 'Two or three things')), h('div', { class: 'grid five' }, ...[0, 1, 2].map((i) => h('button', { class: 'cell', 'data-f': 1, disabled: !pot[i], title: pot[i] ? `Take out the ${ITEMS[pot[i]!]!.name.toLowerCase()}` : 'Empty', on: () => { pot.splice(i, 1); show(); } }, pot[i] ? icon(ITEMS[pot[i]!]!.icon, 1) : null))), h('div', { class: 'acts' }, button('Light it', () => { const d = stir(pot); if (!d) return; last = d; pot = []; audio.sfx(d.of.length ? 'level' : 'uiBad'); show(); }, { cls: 'lit', off: pot.length < 2 && 'Put in two or three things first' })), last ? h('div', { class: 'detail' }, h('div', { class: 'big' }, icon(last.icon, 2)), h('h4', {}, last.name), h('p', {}, `${last.desc} ${last.does}`)) : null),
        h('div', { class: 'right' }, h('h3', {}, 'Recipes', h('small', {}, `${cooked()}/${book.length}`)), h('div', { class: 'list' }, ...book.map((d) => { const k = knows(d), can = k && d.of.every((id) => S.countAll(s, id) >= 1); return h('button', { class: 'rowb ' + (can ? 'can' : k ? '' : 'lock'), 'data-f': 1, disabled: !k, title: k ? d.does : 'Not yet', on: () => { if (can) { pot = [...d.of]; audio.sfx('ui'); show(); } } }, icon(k ? d.icon : 253, 0.8), h('span', {}, k ? d.name : '?', k ? h('small', {}, d.does) : null), k ? h('small', { class: 'ings' }, ...d.of.map((id) => icon(ITEMS[id]!.icon, 0.5))) : null); })), h('p', { class: 'fine' }, s.meal && s.meal.until > s.clock ? `Still full of ${ITEMS[s.meal.id]!.name.toLowerCase()}, for ${Math.ceil((s.meal.until - s.clock) / 60)} hours.` : 'Only one meal counts at a time: the last one you ate. It lasts nine hours by the clock in the corner.'))));
    });
    show();
  }, { cls: 'wide' });
}

// ---- postcards ---------------------------------------------------------------------------------------------------------------------
const SKY: Record<string, [string, string]> = { frost: ['#a9cbe8', '#eef5fb'], ash: ['#3a2530', '#c2562f'], verdant: ['#6fa8a0', '#dcecb0'], fungal: ['#3b2b5a', '#a86fc0'], glass: ['#e8a860', '#fbe8b8'], drowned: ['#4a6a78', '#b8c8b0'], meadow: ['#7fb8dc', '#f6eec0'], crystal: ['#4a4a88', '#c8b8f0'], city: ['#5a6870', '#c8c0a8'], neon: ['#1a1838', '#7a3a90'], reef: ['#3aa0b8', '#f8dcc0'], autumn: ['#b86a40', '#f8d890'], sky: ['#78a8e8', '#f8f0e0'], bloom: ['#e890b0', '#fff0d8'], bone: ['#a89888', '#f0e0c8'] };
const LAND: Record<string, string> = { frost: '#e8f1f8', ash: '#4c4148', verdant: '#5d8b46', fungal: '#5a4a72', glass: '#d9b172', drowned: '#7d8f7a', meadow: '#a9a34e', crystal: '#9a9fb8', city: '#6d7468', neon: '#3a3550', reef: '#d8b48a', autumn: '#b8703a', sky: '#c7d8a8', bloom: '#d58fb0', bone: '#d8cbb0' };
/** A small picture of somewhere, made from its number and nothing else, so that anybody’s is the same as yours. */
export function picture(n: number): HTMLCanvasElement {
  const p = profile(n, G.save.zero), c = h('canvas', { width: 480, height: 320, class: 'card' }), x = c.getContext('2d')!, r = new Rng(hash32(n, 0xca2d)), [a, b] = SKY[p.biome] ?? SKY.meadow!, g = x.createLinearGradient(0, 0, 0, 180); x.imageSmoothingEnabled = false;
  x.fillStyle = '#f4e3c1'; x.fillRect(0, 0, 480, 320); x.save(); x.beginPath(); x.rect(12, 12, 456, 238); x.clip(); const night = p.law === 'night'; g.addColorStop(0, night ? '#0e0e28' : a); g.addColorStop(1, night ? '#2a2a58' : b); x.fillStyle = g; x.fillRect(0, 0, 480, 250);
  if (night || p.biome === 'neon' || p.biome === 'crystal') for (let i = 0; i < 40; i++) { x.fillStyle = '#fff6d8'; x.fillRect(r.int(12, 466), r.int(14, 120), 2, 2); } else { x.fillStyle = 'rgba(255,250,220,.85)'; x.beginPath(); x.arc(r.int(60, 420), r.int(40, 80), p.law === 'noon' ? 30 : 17, 0, 7); x.fill(); }
  const hill = (y: number, k: number, al: number) => { x.fillStyle = LAND[p.biome] ?? '#888'; x.globalAlpha = al; x.beginPath(); x.moveTo(0, 260); const o = r.range(0, 9); for (let i = 0; i <= 480; i += 8) x.lineTo(i, y + Math.sin(i / 60 + o) * k + Math.sin(i / 23 + o * 2) * k * 0.3); x.lineTo(480, 260); x.fill(); x.globalAlpha = 1; }; hill(132, 16, 0.45); hill(156, 10, 0.7); hill(178, 5, 1);
  const at = (s: string, px: number, py: number, k = 1) => { if (has(s)) draw(x, s, px, py, { scale: k }); };
  for (let i = 0; i < 7; i++) at(`pr_${p.biome}_${r.int(0, 6)}`, r.int(24, 456), r.int(178, 194), 0.7); if (p.people > 1) for (let i = 0; i < 2; i++) at(`bd_${p.arch}_${i ? 2 : 0}`, 90 + i * 78 + r.int(-8, 8), 206 + i * 8, 0.62);
  const i = p.pois.length ? r.int(0, p.pois.length - 1) : -1, kind = i >= 0 ? p.pois[i]! : undefined, v = kind ? versionOf(p, i, kind) : undefined, lm = v ? 'lm_v_' + v : `lm_${kind}`; if (kind) at(has(lm) ? lm : 'pr_common_2', 336, 222, 0.95);
  at(`pr_${p.biome}_15`, 420, 238, 0.8); for (let k = 0; k < 6; k++) at(`pr_${p.biome}_${r.int(3, 5)}`, r.int(20, 460), r.int(226, 250), 0.8); at(`ch_${G.save.look}_s`, 226, 238, 1); x.restore();
  const T = (t: string, px: number, py: number, col: string, k = 1, al: 'l' | 'r' = 'l') => text(x, t, px, py, col, { font: 'body', align: al, scale: k, outline: col === '#fff' ? '#1a1420' : '#f4e3c1' });
  T('GREETINGS FROM', 24, 32, '#fff'); T(p.name, 24, 58, '#fff', 2); T(String(n), 458, 296, '#8a3a2a', 2, 'r'); T([BIOME_INFO[p.biome].label, p.law ? LAWS[p.law].label.toLowerCase() : '', kind ? (v ? VARIANT[v]!.name : POI_NAME[kind] ?? '') : ''].filter(Boolean).join(' · '), 24, 274, '#4a3040'); T('Dial it. It’s the same one for everybody.', 24, 298, '#7a5a50');
  return c;
}
/** What to paste to somebody. The number’s all they need. */
export const words = (n: number): string => { const p = profile(n, G.save.zero); return `${p.name}. Multiverse Explorer, number ${n}. ${[BIOME_INFO[p.biome].label, p.law ? LAWS[p.law].label.toLowerCase() : ''].filter(Boolean).join(', ')}. It’s the same place for everybody who dials it.`; };
async function send(c: HTMLCanvasElement, n: number): Promise<void> {
  const file = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (!file) return; const f = new File([file], `multiverse-${n}.png`, { type: 'image/png' }), nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  try { if (nav.canShare?.({ files: [f] })) { await nav.share({ files: [f], text: words(n) }); return; } } catch { return; }
  const a = h('a', { href: URL.createObjectURL(file), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); G.toast('Saved with your downloads', 242);
}
async function copy(n: number): Promise<void> { try { await navigator.clipboard.writeText(words(n)); G.toast('Copied. Paste it to somebody', 242); } catch { const t = h('textarea', { value: words(n) }); document.body.append(t); t.select(); const ok = document.execCommand?.('copy'); t.remove(); G.toast(ok ? 'Copied. Paste it to somebody' : `Tell them ${n}`, 242); } }
export function postcard(n: number): Promise<unknown> {
  const s = G.save, k = String(n); s.cards = [...(s.cards ?? []).filter((q) => q !== k), k].slice(-S.CARDS_MAX);
  return panel('Postcard', (box) => { const c = picture(n); box.replaceChildren(h('div', { class: 'cardbox' }, c, h('div', { class: 'acts' }, button([icon(242, 0.6), 'Send the picture'], () => void send(c, n), { cls: 'lit' }), button('Copy the words', () => void copy(n))), h('p', { class: 'fine' }, 'Whoever gets it only needs the number. It’ll be the same place, with the same people in it, waiting for whatever they do.'))); }, { cls: 'slim' });
}
/** The letterbox: every card you’ve made, and today’s. Gives back a number to go to. */
export function album(): Promise<number | undefined> {
  return panel<number>('Letterbox', (box, close) => {
    const show = (): void => redraw(box, () => { const s = G.save, t = dailyOf(), l = [...(s.cards ?? [])].reverse().map(Number).filter((n) => Number.isInteger(n) && n >= 0), done = s.story.daily === daily(); const thumb = (n: number) => { const c = picture(n); c.classList.add('thumb'); return c; };
      box.replaceChildren(h('div', { class: 'scroll' }, h('h3', {}, 'Today’s number', h('small', {}, 'The same for everybody, until midnight')), h('div', { class: 'good' }, thumb(t), h('div', {}, h('h4', {}, `${t} · ${profile(t, s.zero).name}`), h('p', {}, done ? 'You’ve been. So have some other people, probably.' : 'Wherever you are, somebody else is looking at this one, too. First visit of the day pays a little.')), h('div', { class: 'acts' }, button('Go', () => close(t), { cls: 'lit' }), button('Card', () => void postcard(t).then(show)))),
        h('h3', {}, 'Cards you’ve made', h('small', {}, `${l.length}/${S.CARDS_MAX}`)), l.length ? h('div', { class: 'list short' }, ...l.slice(0, 24).map((n) => h('div', { class: 'good' }, thumb(n), h('div', {}, h('h4', {}, called(n)), h('p', {}, String(n))), h('div', { class: 'acts' }, button('Go', () => close(n)), button('Look', () => void postcard(n).then(show)))))) : h('p', { class: 'empty' }, 'Make one from the map page, wherever you are.'))); }); show();
  }, { cls: 'wide' });
}

// ---- finds, on weapons --------------------------------------------------------------------------------------------------------------
/** What sort of blow it is, who minds, and who doesn’t. */
export const forceLine = (id: string): HTMLElement => { const f = forceOf(id), F = FORCES[f], up = strongVs(f), down = weakVs(f); return h('p', { class: 'force' }, icon(F.icon, 0.7), h('b', {}, F.name), up.length ? h('em', { class: 'gain' }, `Strong on ${up.map((m) => MADE_NAME[m].toLowerCase()).join(', ')}`) : null, down.length ? h('em', { class: 'loss' }, `Weak on ${down.map((m) => MADE_NAME[m].toLowerCase()).join(', ')}`) : null, h('small', {}, F.line)); };
export function fittings(w: S.WeaponInst, show: () => void): HTMLElement {
  const s = G.save, on = w.mods ?? [], n = S.slotsOf(s, w), spare = Object.keys(FIND).filter((id) => S.countAll(s, id) && !on.includes(id)), done = (e: string | null, ok: string) => { if (e) { G.toast(e, 47); audio.sfx('uiBad'); } else { G.toast(ok, 53); audio.sfx('craft'); } show(); };
  return h('div', { class: 'fits' }, h('h3', {}, 'Fitted', h('small', {}, `${on.length}/${n}${w.mk < 4 ? ' · one more slot at Mark 4' : ''}`)), h('div', { class: 'list short' }, ...on.map((id) => h('div', { class: 'good' }, icon(FIND[id]!.icon, 0.9), h('div', {}, h('h4', {}, `${FIND[id]!.mod} · ${FIND[id]!.name}`), h('p', {}, FIND[id]!.does)), h('div', { class: 'acts' }, button('Take off', () => done(S.unfit(s, w.id, id), `${FIND[id]!.name} back in your hand`))))),
    ...(on.length < n ? spare.map((id) => h('div', { class: 'good' }, icon(FIND[id]!.icon, 0.9), h('div', {}, h('h4', {}, FIND[id]!.name), h('p', {}, FIND[id]!.does)), h('div', { class: 'acts' }, button('Fit it', () => done(S.fit(s, w.id, id), `${FIND[id]!.mod} ${WEAPONS[w.id]!.name}`), { off: S.canPay(s, FIT_COST) ? undefined : 'Parts missing' })))) : [])), on.length < n && spare.length ? costRow(FIT_COST) : !on.length && !spare.length ? h('p', { class: 'fine' }, 'Sealed treasures fit here. Look for sealed places, and for the tools that open them.') : '');
}
