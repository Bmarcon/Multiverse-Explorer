// The Long Way Home on glass: the rack of cards by the ring, what the gun shows while you’re walking one, and what there is to show for it at the end.
import { audio } from '../engine/audio.ts';
import { ITEMS } from '../content/items.ts';
import { COUSIN, LENGTH, TODAY } from '../content/routes.ts';
import { BIOME_INFO, LAWS, profile } from '../world/profile.ts';
import { changed, type Shared } from '../world/routes.ts';
import { UPGRADE } from '../content/weapons.ts';
import { G } from '../game/game.ts';
import { called } from '../game/home.ts';
import { RARE } from '../game/rare/index.ts';
import { another, beyond, cards, filling, haul, hops, notNow, short, strayed, ways, type Card, type Walked, type Way } from '../game/route.ts';
import { nameOf } from '../game/pocket.ts';
import { costOf, keep, offer, ready } from '../game/wedge.ts';
import * as S from '../game/state.ts';
import { input } from '../engine/input.ts';
import { button, h, icon, panel, redraw } from './core.ts';
import { pocketRows, scanLines } from './panels.ts';

/** A number in five little windows. `like` lights the digits that are already where they’re going, and `at` marks the one that’s different. */
const wheels = (n: number, like?: number, at = -1) => { const t = String(n), q = like === undefined ? '' : String(like); return h('span', { class: 'wheels' }, ...[...t].map((d, i) => h('b', { class: (q && q[i] === d ? 'in' : '') + (i === at ? ' turn' : '') }, d))); };
const ground = (n: number): string => { const p = G.profile(n); return BIOME_INFO[p.biome].label + (p.second ? ` and ${BIOME_INFO[p.second].label.toLowerCase()}` : ''); };
/** What the two of them have in common, which is why the needle catches. */
const why = (q: Shared | null): string => { if (!q) return 'The way you came'; const t = [q.country ? BIOME_INFO[q.country].label : '', q.law ? LAWS[q.law].label.toLowerCase() : ''].filter(Boolean).join(', and '); return t[0]!.toUpperCase() + t.slice(1); };
const dots = (n: number, f: number | null) => h('div', { class: 'charges', 'aria-label': `${n} charge${n === 1 ? '' : 's'}` }, ...Array.from({ length: Math.min(8, n) }, () => h('i', { class: 'on' })), f === null ? null : h('i', { style: `--k:${Math.round(f * 100)}%` }), h('span', {}, n > 8 ? `${n} charges` : n ? `${n} charge${n > 1 ? 's' : ''}` : 'No charges'));
const been = (n: number) => !!G.save.worlds[n]?.visits;

// ---- the rack --------------------------------------------------------------------------------------------------------------------------
export function rackPanel(): Promise<Card | undefined> {
  let sel = 0;
  return panel<Card>('The card rack', (box, close) => {
    const s = G.save, no = notNow(s);
    const own = (c: Card) => (c.cousin ? COUSIN : c.day ? TODAY : LENGTH[c.kind]), name = (c: Card) => own(c).name, note = (c: Card) => own(c).note;
    const pick = (): void => redraw(box, () => {
      const L = cards(s), c = L[sel]!;
      box.replaceChildren(h('div', { class: 'cols rack' }, h('div', { class: 'left list' }, ...L.map((q, i) => h('button', { class: `rowb card-row${i === sel ? ' sel' : ''}${q.day ? ' today' : ''}`, 'data-f': 1, on: () => { sel = i; audio.sfx('ui'); pick(); } }, icon(q.cousin ? 49 : q.day ? 242 : 241, 0.8), h('span', {}, name(q), h('small', {}, `${q.a} to ${q.b}`)), q.best ? h('em', {}, `Best ${q.best}`) : null))),
        h('div', { class: 'right' }, h('div', { class: 'ticket' }, h('div', {}, h('small', {}, 'From'), wheels(c.a), h('p', {}, ground(c.a), been(c.a) ? ` · ${called(c.a)}` : '')), h('div', {}, h('small', {}, 'To'), wheels(c.b), h('p', {}, ground(c.b), been(c.b) ? ` · ${called(c.b)}` : ''))),
          h('p', { class: 'fine' }, `${note(c)}${c.odd ? ' The needle shook when you picked it up.' : ''} It can be done in ${c.par} hops. ${c.best ? `Your best is ${c.best}. ` : ''}${c.day && c.best ? 'You’ve been paid for it once, so this time’s for the count.' : 'You’re paid at the end, and more for going through bad places.'}`),
          h('p', { class: 'fine' }, 'One digit at a time, and only where two places share a country or a law. Every new world costs a charge, and you earn those by doing things. Until you get there the gun won’t take you home. It’ll call it in, and you’ll lose half of what you found on the way.'),
          s.up.wedge ? h('p', { class: 'packed' }, icon(UPGRADE.wedge!.icon, 0.5), h('span', {}, 'Packed: ', ready(s).length ? ready(s).map((n) => offer(n).w?.name ?? String(n)).join(', ') : 'nothing', '.')) : null,
          no ? h('p', { class: 'warn' }, no) : null,
          h('div', { class: 'acts end' }, button('Set off', () => close(c), { cls: 'go', off: no }), c.at > 2 ? null : button('Another card', () => { another(c.at, s); G.persist(); audio.sfx('open', 0.5); pick(); }), s.up.wedge ? button('Change what’s packed', () => { bag(); }) : null))));
    });
    // Three to take with you. On the way there’s only these, and wherever you’ve just been.
    const bag = (): void => redraw(box, () => {
      const on = ready(s), l = [...on].reverse().concat(Object.values(s.worlds).filter((w) => w.visits && w.seed >= 0 && !on.includes(w.seed)).sort((a, b) => b.lastDay - a.lastDay).map((w) => w.seed)).filter((n) => offer(n).w).slice(0, 80);
      box.replaceChildren(h('p', { class: 'fine' }, `Take ${S.READY_MAX} doors you can leave ajar. On the way you’ve only got these, and the places you’ve already passed.`), h('div', { class: 'list' }, ...l.map((n) => { const w = offer(n).w!, y = on.includes(n); return h('button', { class: `rowb${y ? ' sel' : ''}`, 'data-f': 1, 'aria-pressed': String(y), on: () => { keep(n, !y, s); audio.sfx('ui'); bag(); } }, icon(w.icon, 0.7), h('span', {}, w.name, h('small', {}, `${called(n)} · ${n}`)), h('em', {}, y ? 'Packed' : '')); })), h('div', { class: 'acts end' }, button('Done', () => { G.persist(); pick(); }, { cls: 'go' })));
    });
    pick();
  }, { cls: 'wide' });
}

// ---- out on one ----------------------------------------------------------------------------------------------------------------------------
export function routePanel(a: { stuck?: string }): Promise<number | 'call' | { ajar: number } | { pocket: number } | undefined> {
  return panel<number | 'call' | { ajar: number } | { pocket: number }>('The long way home', (box, close) => {
    const s = G.save, r = s.route!, lv = S.scanLevel(s), here = r.on[r.on.length - 1]!, far = (n: number) => [...String(n)].filter((d, i) => d !== String(r.b)[i]).length;
    // The end first if you can see it, then whatever’s new, nearest first, then wherever you’ve been.
    const L = ways(s).sort((x, y) => Number(y.end) - Number(x.end) || Number(x.back) - Number(y.back) || Number(x.been) - Number(y.been) || far(x.n) - far(y.n) || x.n - y.n);
    let sel: Way | null = null;
    const read = h('div', { class: 'read' }), go = button('Open the door', () => { if (sel) close(sel.n); }, { cls: 'go' }), rows = h('div', { class: 'list' }), left = h('div', { class: 'left' }), dial = h('div', { class: 'cols dial route' }, left, h('div', { class: 'mid' }, read), h('div', { class: 'right' }, rows));
    // As much as the scanner can tell in one line, so that they can be held up against each other.
    const glance = (w: Way): string => (w.back ? 'Where you came from' : w.been ? 'Been there' : [w.strange && !been(w.n) ? 'It won’t settle' : been(w.n) ? called(w.n) : ground(w.n) !== why(w.why) ? ground(w.n) : '', lv >= 3 ? `danger ${G.profile(w.n).danger}` : '', !w.end && lv >= 2 ? ((k: number) => (k ? `${k} on` : 'goes nowhere'))(beyond(w.n, s).length) : ''].filter(Boolean).join(' · ') || 'Never been');
    const facts = (w: Way): HTMLElement[] => {
      const p = G.profile(w.n), seen = been(w.n), D = scanLines(p, lv, seen).filter(([k]) => k !== 'Left ajar'), out: HTMLElement[] = [], next = beyond(w.n, s), t = short(w, s);
      if (w.end) out.push(h('p', { class: 'fit yes' }, h('b', {}, 'That’s the one you’re walking to.')));
      if (p.rare && !seen) out.push(h('p', { class: 'warn odd' }, 'The needle won’t settle. Something’s wrong with this one, and it takes two charges to hold the door.')); else if (p.rare) out.push(h('p', { class: 'odd' }, RARE[p.rare].name));
      if (w.been) out.push(h('p', { class: 'fine' }, 'You’ve been through here on this route, so the door’s still warm. It won’t cost a charge.')); else out.push(h('p', { class: t ? 'warn' : 'fine' }, t ? `${t}. ${filling(s) === null ? 'There aren’t any left to earn here, so go back and round.' : 'Gather, fight, open something or help somebody here to earn one.'}` : `Costs ${w.cost > 1 ? 'two charges' : 'a charge'}.`));
      if (!w.end && lv >= 2) out.push(h('p', { class: 'fine' }, next.length ? `${next.length} way${next.length > 1 ? 's' : ''} on from there${lv >= 4 ? `: ${next.slice(0, 9).join(', ')}${next.length > 9 ? '…' : ''}` : ''}.` : 'It doesn’t go anywhere else. You’d have to come back this way.', next.includes(r.b) ? h('b', {}, ' One of them’s the end.') : null));
      out.push(h('dl', {}, h('dt', {}, 'In common'), h('dd', {}, why(w.why)), ...D.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])));
      if (lv >= 5) { const m = next.map((n) => [n, G.profile(n).danger] as const).sort((x, y) => x[1] - y[1]); if (m.length) out.push(h('p', { class: 'fine' }, `Quietest after that · ${m.slice(0, 3).map(([n, d]) => `${n} (${d}/10)`).join(', ')}.`)); }
      return out;
    };
    const upd = (): void => {
      go.disabled = !sel || !!a.stuck || !!short(sel, s); [...rows.children].forEach((e) => e.classList.toggle('sel', !!sel && (e as HTMLElement).dataset.n === String(sel.n)));
      if (sel) { read.replaceChildren(h('div', { class: 'to' }, wheels(sel.n, r.b, changed(here, sel.n))), ...facts(sel)); return; }
      const f = filling(s);
      read.replaceChildren(h('p', {}, `${hops(r) ? `Hop ${hops(r)}. ` : ''}It can be done in ${r.par}.${r.day && s.routes?.day === r.day && s.routes.best ? ` Your best today is ${s.routes.best}.` : ''}`), h('p', {}, L.length > 1 ? 'Pick a way on. Each one’s a digit away, and has something in common with where you are.' : 'The only way from here is the way you came.'), h('p', { class: 'fine' }, f === null ? 'You’ve had both the charges there are here.' : 'There’s a charge to be had here. Gather things, win a fight, help somebody or open something that’s shut.'), hops(r) ? h('p', { class: 'path' }, r.on.slice(-12).join(' · ')) : '');
    };
    const take = (w: Way, fire: boolean) => { sel = w; audio.sfx('dial', 0.7); upd(); if (fire && input.source !== 'touch' && !go.disabled) go.focus(); };
    const row = (w: Way) => { const e = h('button', { class: `rowb way${w.end ? ' own' : ''}${w.been ? ' was' : ''}${w.strange ? ' odd' : ''}`, 'data-f': 1, on: () => take(w, true) }, wheels(w.n, r.b, changed(here, w.n)), h('span', {}, w.end ? 'The end' : w.back && !w.why ? 'The way you came' : why(w.why), h('small', {}, glance(w))), w.cost ? h('em', { class: short(w, s) ? 'no' : '' }, ...Array.from({ length: w.cost }, () => h('i'))) : null); e.dataset.n = String(w.n); e.addEventListener('focus', () => { if (input.source !== 'touch') { sel = w; upd(); } }); return e; };
    const hand = s.up.wedge ? [...new Set([...r.pack, ...r.on.slice(0, -1).reverse()])].filter((n) => n !== here && offer(n).w).slice(0, 9) : [];
    rows.replaceChildren(...(a.stuck ? [h('p', { class: 'warn' }, a.stuck + '.')] : []), ...(G.inCombat() ? pocketRows(close) : []), ...L.map(row), ...(G.inCombat() ? [] : pocketRows(close)), ...(hand.length ? [h('h3', {}, 'Leave ajar'), ...hand.map((n) => { const { w, off } = offer(n); return h('button', { class: 'rowb ajar', 'data-f': 1, disabled: !!off, title: `Leave ${n} ajar`, on: () => { audio.sfx('dial'); close({ ajar: n }); } }, icon(w!.icon, 0.7), h('span', {}, w!.name, h('small', {}, off ?? `${called(n)} · ${n}`)), h('em', {}, icon(ITEMS.rift!.icon, 0.45), `${costOf(w!)}`)); })] : []));
    left.replaceChildren(h('div', { class: 'ticket small' }, h('div', {}, h('small', {}, 'Here'), wheels(here, r.b)), h('div', {}, h('small', {}, 'To'), wheels(r.b, here))), dots(r.ch, filling(s)), h('div', { class: 'ways' }, go, button('Call it in', () => { sure(); }, { cls: 'call' })));
    // It says exactly what stays behind before you do it.
    const sure = (): void => redraw(box, () => {
      const q = haul(s), l = q.items.filter((x) => x.lose), n = l.reduce((k, x) => k + x.lose, 0), kept = q.items.filter((x) => x.n > x.lose);
      const pile = (t: string, l: { id: string; k: number }[], cr: number) => h('div', { class: 'pile' }, h('h3', {}, t), h('div', { class: 'piled' }, ...l.map((x) => h('span', { title: ITEMS[x.id]!.name }, icon(ITEMS[x.id]!.icon, 0.7), `${x.k}`)), cr ? h('span', { title: 'Credits' }, icon(36, 0.7), String(cr)) : null, l.length || cr ? null : h('p', { class: 'fine' }, 'Nothing')));
      box.replaceChildren(h('div', { class: 'sure' }, h('p', {}, n || q.fee ? 'You’ll be home at once. Half of what you’ve found since you set off stays behind, and it’s gone for good.' : 'You’ll be home at once. You haven’t found anything yet, so there’s nothing to leave behind.'), n || q.fee ? h('div', { class: 'cols' }, pile('Stays behind', l.map((x) => ({ id: x.id, k: x.lose })), q.fee), pile('Comes with you', kept.map((x) => ({ id: x.id, k: x.n - x.lose })), q.credits - q.fee)) : null, ...strayed(s).map((x) => h('p', { class: 'warn' }, `The ${nameOf(x.id)} stays behind too. It’ll be fine. It lives out here.`)), h('p', { class: 'fine' }, 'Whatever you had before you set off is safe, and so is your key ring, and anything you’ve learned.'), h('div', { class: 'acts end' }, button('Carry on', () => { box.replaceChildren(dial); upd(); }, { cls: 'go' }), button('Call it in', () => close('call'), { cls: 'call' }))));
    });
    const top = rows.querySelector<HTMLElement>('.way'); if (top) top.dataset.first = '1';
    box.replaceChildren(dial); upd();
  }, { cls: 'wide teal' });
}

// ---- there -----------------------------------------------------------------------------------------------------------------------------------
export function walkedPanel(w: Walked): Promise<void> {
  return panel<void>('You walked it', (box, close) => {
    const n = w.on.length - 1, p = w.prize, worst = Math.max(...w.on.map((x) => profile(x, G.save.zero).danger));
    box.replaceChildren(h('div', { class: 'walked' }, h('div', { class: 'ticket' }, h('div', {}, h('small', {}, 'From'), wheels(w.a)), h('div', {}, h('small', {}, 'To'), wheels(w.b, w.b))),
      h('p', {}, n <= w.par ? `${n} hops. It can’t be done in fewer.` : `${n} hops. It can be done in ${w.par}.`, w.best !== undefined ? ` Your best today is ${w.best}.` : ''), h('ol', { class: 'path' }, ...w.on.slice(-24).map((x) => h('li', {}, String(x)))),
      p.credits || p.items.length ? h('div', { class: 'piled' }, h('span', {}, icon(36, 0.8), String(p.credits)), ...p.items.map((x) => h('span', { title: ITEMS[x.id]!.name }, icon(ITEMS[x.id]!.icon, 0.8), String(x.n)))) : h('p', { class: 'fine' }, 'You’ve been paid for today’s already.'),
      h('p', { class: 'fine' }, `Everything you found on the way is yours.${worst >= 7 ? ' They paid extra for the bad bit.' : ''} The gun will take you home again.`), h('div', { class: 'acts end' }, button('Good', () => close(), { cls: 'go' }))));
  });
}
