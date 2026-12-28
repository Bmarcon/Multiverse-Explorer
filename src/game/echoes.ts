// What you did, put where you can see it. Runs once as you arrive, on top of a finished world, and never while you are looking.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { CAMP, CARTER, DEN, FEAR, GRAVE, HERO, LOST, MACHINE, MOURN, NOTES, CALLS, ROBBED, RUMOURS, SCRAPPED, SCREEN, SUPPER, TABLE, TENDED, THANKS_AT, WATCH } from '../content/echoes.ts';
import { PASSIVE } from '../content/enemies.ts';
import { LODGERS } from '../content/strays.ts';
import { boarded } from '../world/houses.ts';
import type { Prop } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { Actor } from './actor.ts';
import { cold } from './ambient.ts';
import { changes, did, milestones, mood, now, type Change, type Mood } from './deeds.ts';
import { gossip } from './events.ts';
import { manners, provoke, flee, fill, late } from './folk.ts';
import { makeFoe } from './foes.ts';
import { G } from './game.ts';
import { settle, vacate, victim } from './lodgers.ts';
import { caravanStock, extraTargets, propHooks } from './interact.ts';
import { roster } from './places.ts';
import * as S from './state.ts';
import { regard } from './talk.ts';

type P2 = { x: number; y: number };
const any = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const words = (t: string, w: Record<string, string>) => fill(t).replaceAll('{N}', G.save.name.toUpperCase()).replace(/\{(\w)\}/g, (m, k: string) => (k === 'A' ? w.a?.toUpperCase() : w[k]) ?? m);

// ---- this visit ----------------------------------------------------------------------------------------------
interface Bit { key: string; note?: string; x: number; y: number }
interface Player { a: Actor; lines: string[]; t: number; every: number; i: number; pair?: Actor }
let bits: Bit[] = [], taken: P2[] = [], talkers: Player[] = [], runners: { a: Actor; at: P2; r: number; sp: number }[] = [], seats: Actor[] = [], guards: { a: Actor; said: number; t: number }[] = [], uses = new Map<string, () => Promise<void> | void>(), spoken: { a: Actor; label: string; run: () => Promise<void> | void }[] = [], look: Mood = { standing: 'stranger', fear: 0, hero: 0 }, sync = 0;
const clear = () => { bits = []; own = []; taken = []; talkers = []; runners = []; seats = []; guards = []; uses = new Map(); spoken = []; look = { standing: 'stranger', fear: 0, hero: 0 }; };
export const mind = (): Mood => look;

// ---- tools for putting things down, shared with the hand-made worlds -------------------------------------------------
/** Somewhere open, near a point, clear of doors, houses, furniture and the place you land. The same place every time. */
export function spot(x: number, y: number, gap = 40, far = 300): P2 | null {
  const m = G.map, ok = (X: number, Y: number) => {
    if (X < 70 || Y < 70 || X > m.pw - 70 || Y > m.ph - 70 || m.blocked(X, Y, 14) || dist(X, Y, m.spawn.x, m.spawn.y) < 64) return false;
    for (const b of m.buildings) if (dist(X, Y, b.doorX, b.doorY + 14) < 46 || Math.abs(X - b.x) < b.w / 2 + Math.max(18, gap * 0.7) && Y < b.y + 10 && Y > b.y - 205) return false;
    for (const q of m.props) if (!q.gone && !q.floor && q.kind !== 'building' && Math.abs(q.x - X) < gap + q.bw / 2 && Math.abs(q.y - Y) < gap * 0.7 + q.bh / 2) return false;
    // Nothing is put where a tree or a tower would stand in front of it.
    for (const q of m.props) if (!q.gone && q.y > Y && q.y - Y < 120 && (q.sprite.startsWith('tr_') && Math.abs(q.x - X) < 52 || q.sprite.startsWith('lm_') && Math.abs(q.x - X) < q.bw / 2 + 24)) return false;
    return !taken.some((q) => dist(q.x, q.y, X, Y) < gap);
  };
  for (let r = 0; r <= far; r += 20) for (let i = 0, n = r ? 6 + Math.floor(r / 20) * 2 : 1; i < n; i++) { const a = (i / n) * Math.PI * 2 + r * 0.7, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * 0.8); if (ok(X, Y)) { taken.push({ x: X, y: Y }); return { x: X, y: Y }; } }
  return null;
}
let nth = 0;
/** Stands something up. Give it a label and something to do, and it can be looked at. */
export function put(sprite: string, at: P2, o: Partial<Prop> = {}, does?: string | (() => Promise<void> | void)): Prop {
  const tag = does ? `echo:${nth++}` : undefined, p = G.map.add({ sprite, x: at.x, y: at.y, bw: 0, bh: 0, kind: does ? 'use' : 'deco', ...(tag ? { tag } : {}), ...o });
  if (does) uses.set(p.tag!, typeof does === 'string' ? () => G.ui.say(null, does) : does);
  return p;
}
/** Something worth a line in the journal, once, when it comes into view. */
export function notice(key: string, at: P2, note?: string): void { bits.push({ key, x: at.x, y: at.y, ...(note ? { note } : {}) }); }
export const label = (c: Change): string => `${c.k}${c.x ? ':' + c.x : ''}:${c.lvl}`;
/** Somebody living here is where you put them, for as long as this visit lasts. */
export function seat(id: string, x: number, y: number, fx = 0, fy = 1): Actor | undefined {
  const a = G.person(id); if (!a || a.dead || a.ally || a.team !== 'folk') return undefined;
  a.x = a.homeX = x; a.y = a.homeY = y; a.fx = fx; a.fy = fy; a.still = true; a.hidden = false; a.mode = 'idle'; a.modeT = 6; seats.push(a); if (a.tag === 'in') a.tag = undefined; return a;
}
/** Somebody passing through: seen, spoken to, never remembered as a person. */
export function stranger(sprite: string, at: P2, o: Partial<Actor> = {}): Actor { const a = new Actor('folk', sprite, at.x, at.y); a.mode = 'script'; a.maxHp = a.hp = 60; a.tag = 'echo'; Object.assign(a, o); G.actors.push(a); return a; }
/** Things said aloud when you are near enough to hear, in turn. With a pair, they take it in turns. */
export function chatter(a: Actor, lines: string[], pair?: Actor, every = 7): void { talkers.push({ a, lines, t: 1.2 + talkers.length * 1.7, every, i: 0, ...(pair ? { pair } : {}) }); if (pair) { a.partner = pair; pair.partner = a; } }
/** Runs about a spot. Children, dogs, and one machine. */
export function roam(a: Actor, at: P2, r: number, sp = 92): void { a.mode = 'script'; runners.push({ a, at, r, sp }); }
export function meet(a: Actor, name: string, run: () => Promise<void> | void): void { spoken.push({ a, label: name, run }); }
export const daytime = () => late.f() || G.prof?.law === 'night' || G.hour >= 6 && G.hour < 21.5;
const mid = (a: P2, b: P2): P2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const doorOf = (p: Person | undefined): P2 => { const b = p && G.map.buildings[p.home]; return b ? { x: b.doorX, y: b.doorY + 30 } : p ? { x: p.x, y: p.y } : G.map.centre; };
/** Leaves the player and whoever is with them standing on open ground. */
function unstick(): void { G.map.rebuildSolid(); for (const a of G.actors) if ((a === G.player || a.ally || a.pet) && G.map.blocked(a.x, a.y, 6)) { const q = G.map.nearestFree(a.x, a.y, 8); a.x = q.x; a.y = q.y; } }

// ---- one ordinary change at a time ------------------------------------------------------------------------------------------
const say = (t: string) => G.ui.say(null, t);
function show(c: Change, name: string, r: Rng): void {
  const m = G.map, d = G.d!, who = (id?: string) => G.people.find((p) => p.id === id), quiet = !!d.flags.quiet, L = c.lvl, key = label(c), P: Record<string, string> = { p: name };
  const note = (at: P2, k?: string) => { const t = NOTES[k ?? `${c.k}:${L}`]; if (t) notice(k ?? key, at, words(t, P)); };
  const biome = G.prof!.biome, town = m.centre;
  switch (c.k) {
    case 'fear': {
      const easing = look.standing !== 'feared' && c.lvl < 3 && G.d!.deeds!.some((q) => q.k === 'amend' || q.k === 'task');
      if (L >= 2) m.buildings.forEach((b, i) => {
        if (b.role === 'clinic' || b.role === 'garage' || (L < 3 && i % 2)) return;
        const home = G.people.filter((p) => p.home === b.i); if (home.some((p) => (d.people[p.id]?.rel ?? 0) >= 40)) return;
        const pr = m.props[b.prop]; if (pr) (pr.over ??= []).push(...boarded(b.sprite).slice(0, easing ? 1 : 9).map(([dx, dy], k) => ({ s: 'pr_echo_2', dx, dy: dy + 17, k: 0.8, flip: (i + k) % 2 > 0 })));
      });
      if (L >= 2) { const q = spot(town.x + 70, town.y + 40, 50); if (q) put('pr_echo_7', q, { bw: 50, bh: 16, label: 'Shutters' }, FEAR.shop[easing ? 1 : 0]!); const k = spot(m.spawn.x + 60, m.spawn.y - 90); if (k) put('pr_echo_4', k, { bw: 20, bh: 8, label: 'Chalkboard' }, FEAR.list[easing ? 1 : 0]!); }
      note(G.player, easing ? 'fear:easing' : undefined);
      if (quiet || easing) break;
      const folk = G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.person.story && (a.mem?.rel ?? 0) < 15);
      const watch = L >= 3 ? folk.filter((a) => a.person!.danger >= 4 && a.person!.job !== 'child').slice(0, 1) : [];
      if (L >= 2) folk.forEach((a, i) => { if (!watch.includes(a) && (L >= 3 || i % 2 === 0) && m.buildings[a.person!.home]) { a.mode = 'inside'; a.hidden = true; a.still = true; a.tag = 'in'; } });
      if (L >= 3) {
        const an = Math.atan2(m.spawn.y - town.y, m.spawn.x - town.x), at = (k: number) => m.nearestFree(town.x + Math.cos(an + k) * 190, town.y + Math.sin(an + k) * 160, 9);
        for (let i = 0; i < 2; i++) { const q = at(i ? 0.35 : -0.35), a = i && watch.length ? seat(watch[0]!.person!.id, q.x, q.y) : i === 0 || G.people.length > 3 ? stranger('guard', q, { hue: 200 }) : undefined; if (a) { a.face(m.spawn.x, m.spawn.y); guards.push({ a, said: 0, t: 0 }); } }
      }
      break;
    }
    case 'hero': {
      note(G.player, 'hero:1');
      const pal = G.people.filter((p) => !d.people[p.id]?.dead && !d.people[p.id]?.away && !d.people[p.id]?.moved).sort((a, b) => (d.people[b.id]?.rel ?? 0) - (d.people[a.id]?.rel ?? 0)), o = who(pal[pal.length - 1]?.id); P.a = o?.name ?? 'the cat';
      if (L >= 2) {
        const q = spot(m.spawn.x - 64, m.spawn.y - 40), full = !(d.opened['basket'] && d.opened['basket']! > S.day(G.save));
        if (q) { note(q, 'hero:2'); const b = put('pr_echo_8', q, { bw: 22, bh: 10, label: full ? 'Basket' : 'Empty basket', alpha: full ? undefined : 0.85 }, async () => {
          if (d.opened['basket'] && d.opened['basket']! > S.day(G.save)) { await say(HERO.empty); return; }
          await say(words(r.pick(HERO.basket), P)); d.opened['basket'] = S.day(G.save) + 4; b.label = 'Empty basket'; G.sfx('open'); for (const id of [any(['bread', 'stew', 'tea']), 'herb', 'sv_' + biome]) { const left = G.gain(id, id === 'herb' ? 2 : 1); if (left) G.drop(id, left, q.x, q.y + 12); }
        }); }
      }
      if (L >= 3) {
        const q = spot(mid(m.spawn, town).x, mid(m.spawn, town).y, 48); if (q) { note(q, 'hero:3'); put('pr_echo_1', q, { bw: 30, bh: 10, label: 'Painted sign' }, words(r.pick(HERO.sign), P)); }
        if (!quiet && daytime() && G.seed !== 3) {
          const g = spot(town.x - 60, town.y + 90, 54) ?? town, own = G.actors.find((a) => a.person?.job === 'child' && a.team === 'folk' && !a.hidden && !a.person.quiet), sp = G.people[0]?.species ?? 'human', local = r.pick(G.people.filter((p) => p.species === sp));
          put('pr_echo_12', g, { bw: 26, bh: 8, label: 'Painted hoop' }, 'A barrel hoop, painted the right green and stood on end. Somebody small has worn a path straight through it.');
          const k = own ?? stranger(sp === 'human' ? 'pip' : sp === 'reefkin' ? 'axol3' : sp === 'myconid' ? 'myco3' : local?.sprite ?? 'pip', { x: g.x + 30, y: g.y + 16 }, { scale: sp === 'human' ? 0.86 : 0.72, hue: sp === 'human' ? r.pick([70, 150, 210]) : local?.hue ?? 0 });
          if (own) { own.x = g.x + 30; own.y = g.y + 16; }
          chatter(k, HERO.kid.map((t) => words(t, P)), undefined, 6.5); roam(k, g, 74, 104);
          if (!own) meet(k, 'Somebody being you', async () => { const v = { name: 'A small explorer', portrait: k.sprite, pitch: 1.5, actor: k }; for (const t of HERO.meet) await G.ui.say(v, words(t, P)); await G.ui.say({ name: G.save.name, portrait: G.save.look + '_smile', pitch: 1.05 }, HERO.reply.replace(/[“”]/g, '')); await G.ui.say(v, HERO.after, { emote: 44 }); });
        }
      }
      break;
    }
    case 'meal': case 'feud': {
      const [id, v] = c.x!.split(':') as [string, 'a' | 'b' | 'third'], A = G.people.find((p) => p.dispute?.id === id && p.dispute.side === 'a'), B = G.people.find((p) => p.dispute?.id === id && p.dispute.side === 'b'), T = SUPPER[id]; if (!A || !B || !T || quiet) break;
      P.a = A.name; P.b = B.name; const home = mid(doorOf(A), doorOf(B));
      if (c.k === 'meal') {
        const q = spot(home.x, home.y, 62) ?? spot(town.x, town.y + 70, 50); if (!q) break;
        const out = daytime(), a = out ? seat(A.id, q.x - 36, q.y + 1, 1, 0) : undefined, b = out ? seat(B.id, q.x + 36, q.y + 1, -1, 0) : undefined; note(q);
        if (L >= 2) put('pr_echo_0', q, { bw: 44, bh: 12, label: L >= 3 ? 'A place laid' : 'Table', light: L >= 3 ? { r: 70, c: '#ffc36b', dy: -24, flicker: true } : undefined }, async () => {
          const t = 'seat:' + id, sat = d.opened[t] && d.opened[t]! > S.day(G.save); await say(L < 3 ? TABLE[0]! : sat ? TABLE[2]! : TABLE[1]!); if (L < 3 || sat || !a || !b) return;
          d.opened[t] = S.day(G.save) + 1; G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); for (const w of [a, b]) { S.addRel(w.mem!, 4); w.emote(44, 1.6); }
        });
        if (a && b) chatter(a, T.meal.flat().map((t) => words(t, P)), b, 5.5);
      } else {
        const [l, w] = v === 'a' ? [B, A] : [A, B], [tl, tw] = v === 'a' ? T.a : T.b; P.l = l.name; P.w = w.name;
        const at = doorOf(l), s = m.nearestFree(at.x + 34, at.y + 2, 9), a = daytime() ? seat(l.id, s.x, s.y, 0.2, -1) : undefined; note(s);
        if (a) chatter(a, [words(tl, P)], undefined, 13); const o = G.person(w.id); if (o && !o.hidden) chatter(o, [words(tw, P)], undefined, 16);
        if (L >= 2) { const q = spot(home.x, home.y, 50); if (q) { for (const k of [-1, 1]) put(`pr_${biome}_11`, { x: q.x + k * 46, y: q.y }); put(`pr_${biome}_11`, q, { label: 'Fence' }, words(SCREEN[0]!, P)); } }
        if (L >= 3) { const q = spot(at.x - 60, at.y + 40, 50); if (q) put('pr_echo_10', q, { bw: 60, bh: 8, label: 'A sheet on a line' }, SCREEN[1]!); }
      }
      break;
    }
    case 'grave': {
      const w = who(c.x); if (!w) break; P.a = w.name; const at = doorOf(w), q = spot(at.x - 58, at.y + 14, 40); if (!q) break; note(q);
      put(L >= 2 ? 'pr_common_11' : 'pr_echo_13', q, { bw: 20, bh: 8, label: L >= 2 ? 'Read the stone' : 'Candles', light: { r: 46, c: '#ffb45e', dy: -10, flicker: true } }, words(GRAVE[L - 1]!, P)); if (L >= 2) put('pr_echo_13', { x: q.x + 26, y: q.y + 6 }, { scale: 0.7, light: { r: 40, c: '#ffb45e', dy: -8, flicker: true } });
      const kin = w.ties.find((t) => t.kind !== 'rival' && G.person(t.to) && !G.person(t.to)!.person!.story)?.to; if (L >= 3 && kin && daytime() && !quiet) { const s = m.nearestFree(q.x - 26, q.y + 16, 8), a = seat(kin, s.x, s.y, 0.6, -0.6); if (a) chatter(a, MOURN, undefined, 12); }
      break;
    }
    case 'watch': {
      const an = Math.atan2(m.spawn.y - town.y, m.spawn.x - town.x) + 0.5, q = spot(town.x + Math.cos(an) * 230, town.y + Math.sin(an) * 190, 60); if (!q) break; note(q);
      const l = G.people.filter((p) => p.job !== 'child' && !d.people[p.id]?.dead && !d.people[p.id]?.away); P.a = l[0]?.name ?? '?'; P.b = l[1]?.name ?? P.a;
      put('pr_echo_9', q, { bw: 56, bh: 14, label: 'Barricade', light: { r: 90, c: '#ffb45e', dy: -30, flicker: true } }, WATCH[0]!); if (L >= 2) { const k = spot(q.x + 60, q.y + 16, 40); if (k) put('pr_echo_4', k, { bw: 20, bh: 8, label: 'Chalked rota' }, words(WATCH[1]!, P)); } if (L >= 3) { const k = spot(q.x - 74, q.y + 10, 44); if (k) put('pr_echo_15', k, { bw: 50, bh: 14 }); }
      break;
    }
    case 'raidlost': {
      const b = m.buildings[0], pr = b && m.props[b.prop]; if (!b || !pr) break; const q = spot(b.doorX + 70, b.doorY + 40, 44); if (!q) break; note(q);
      if (L < 3) { const w = boarded(b.sprite)[0]!; if (!pr.over) pr.over = [{ s: 'pr_echo_2', dx: w[0], dy: w[1] + 17, k: 0.8 }]; } put(L < 3 ? 'pr_common_3' : 'pr_common_2', q, { bw: 26, bh: 12, label: L < 3 ? 'Empty crate' : 'Mended window' }, LOST[L - 1]!);
      break;
    }
    case 'cart': {
      const q = spot(town.x + 120, town.y + 100, 70, 380); if (!q) break; note(q);
      if (L < 2) { put('pr_common_2', q, { bw: 30, bh: 14, label: 'Crates' }, CARTER.crates); break; }
      put('lm_stall_food', q, { bw: 104, bh: 30, kind: 'stall', light: { r: 90, c: '#ff9a4a', dy: -50 } }); if (quiet) break;
      const a = stranger('farmerm', { x: q.x + 4, y: q.y + 18 }, { hue: 30 }); chatter(a, CARTER.hello, undefined, 15); if (L >= 3) put('pr_common_14', { x: q.x + 66, y: q.y + 6 }, { bw: 20, bh: 8 });
      meet(a, 'The carter', async () => { await G.ui.open('shop', { stock: caravanStock(), factor: 0.9 * regard.price(), who: 'The carter', buys: true, portrait: 'farmerm', seed: G.seed, id: 'carter' }); });
      break;
    }
    case 'rob': { const q = spot(town.x - 130, town.y + 110, 60, 380); if (!q) break; note(q); if (L === 1) put('pr_extra_4', q, { bw: 50, bh: 18, label: 'Broken cart' }, ROBBED[0]!); else if (L === 2) put('pr_echo_4', q, { bw: 20, bh: 8, label: 'Notice' }, ROBBED[1]!); else put('pr_echo_7', q, { bw: 50, bh: 16, label: 'Shut stall' }, ROBBED[2]!); break; }
    case 'mend': {
      const lone = !G.people.length, base = lone || L < 2 ? m.spawn : town, q = spot(base.x + 80, base.y + 40, 40) ?? m.spawn; note(q); if (quiet) break;
      const a = stranger('robot', q, { hue: 0 }), T = lone ? MACHINE.alone : MACHINE.town; if (L >= 2) roam(a, q, lone ? 90 : 150, 36); chatter(a, T.map((t) => t.split('”')[0]!.replace('“', '')), undefined, 17); let i = 0;
      meet(a, 'The machine you mended', async () => { a.face(G.player.x, G.player.y); await say(T[i++ % T.length]!); a.emote(44, 1.4); });
      if (L >= 3) { const k = spot(q.x - 70, q.y + 30, 44); if (k) { for (const j of [-1, 0, 1, 2]) put('keep_63', { x: k.x + j * 15, y: k.y + (j % 2) * 3 }, { scale: 0.42 + (j % 2 ? 0.08 : 0), flip: j % 2 === 0 }); put('', { x: k.x + 6, y: k.y + 4 }, { label: 'Row of pebbles' }, MACHINE.row); } }
      break;
    }
    case 'scrap': { const q = spot(town.x - 90, town.y + 130, 48, 380); if (!q) break; note(q); put(L === 3 ? 'pr_echo_13' : 'pr_extra_11', q, { bw: 20, bh: 10, label: L === 3 ? 'Flowers' : L === 2 ? 'Under a blanket' : 'What’s left of a machine', light: L < 3 ? { r: 34, c: '#4fe8d0', dy: -14, flicker: true } : undefined, hue: L === 2 ? 40 : undefined }, SCRAPPED[L - 1]!); break; }
    case 'thanks': {
      const w = who(c.x); if (!w) break; const kind = G.save.quests.find((k) => k.seed === G.seed && k.who === w.id && k.state === 'done' && k.kind !== 'bounty')?.kind ?? 'fetch', at = doorOf(w), q = spot(at.x + 62, at.y + 6, 36); P.a = w.name; if (!q || !THANKS_AT[kind]) break; note(q);
      const [s, n, o] = ({ fetch: [`pr_${biome}_13`, 'Labelled barrels', {}], hunt: [`pr_${biome}_12`, 'A lamp left lit', { light: { r: 92, c: '#ffcf75', dy: -44, flicker: true } }], deliver: ['pr_echo_14', 'Letterbox', {}], find: ['pr_echo_13', 'On the sill', {}], clear: ['pr_echo_10', 'Washing', { bw: 56, bh: 8 }], thief: ['pr_common_2', 'Fund box', {}], courier: ['pr_echo_14', 'A letter', {}] } as Record<string, [string, string, Partial<Prop>]>)[kind]!;
      put(s, q, { bw: 18, bh: 8, label: n, ...o }, words(THANKS_AT[kind]!, P)); break;
    }
    case 'den': {
      const o = m.pois.find((k) => k.kind === 'den'); if (!o) break; const q = spot(o.x + 60, o.y + 70, 40) ?? o; note(q);
      for (let i = 0; i < 3; i++) { const b = m.nearestFree(o.x - 70 + i * 60, o.y + 90 + (i % 2) * 30, 8), a = new Actor('wild', PASSIVE[biome]![i % PASSIVE[biome]!.length]!, b.x, b.y); a.passive = true; a.human = false; a.r = 8; a.maxHp = a.hp = 8; a.onDeath = () => G.drop('bone', 1, a.x, a.y); G.actors.push(a); }
      if (L >= 2) { const lone = !G.people.length; put(lone ? `pr_${biome}_5` : 'pr_extra_3', q, { floor: !lone, label: lone ? 'Claw marks' : 'Picnic' }, DEN[lone ? 2 : 1]!); } break;
    }
    case 'camp': {
      const q = spot(m.spawn.x + 60, m.spawn.y - 56, 44); if (!q) break; note(q);
      put('pr_common_4', q, { bw: 22, bh: 10, label: 'Your old campfire', alpha: L < 3 ? 0.9 : undefined, light: L >= 3 ? { r: 130, c: '#ff9a4a', dy: -10, flicker: true } : { r: 26, c: '#ff7a4a', dy: -6 } }, async () => { await say(CAMP[L - 1]!); if (L >= 3) { G.player.hp = G.player.maxHp; G.sfx('heal'); } });
      if (L >= 2) for (const k of [-1, 1]) put(`pr_${biome}_7`, { x: q.x + k * 42, y: q.y + 8 }, { bw: 22, bh: 10, flip: k > 0 }); break;
    }
    case 'beast': settle(c, name, r); break;
    case 'tended': { const o = m.byTag.get(c.x ?? ''); if (!o || L < 2) break; note(o); put('pr_echo_13', { x: o.x + 34, y: o.y + 8 }, { label: 'Flowers', light: { r: 46, c: '#ffb45e', dy: -10, flicker: true } }, TENDED[L - 2]!); if (L >= 3) put(`pr_${biome}_5`, { x: o.x - 32, y: o.y + 6 }); break; }
  }
}

// ---- hand-made worlds add their own ---------------------------------------------------------------------------------------------
export interface Own { changes: (s: S.Save, t: number) => Change[]; show: (l: Change[]) => void; room?: (role: string, l: Change[]) => void; tick?: (dt: number, l: Change[]) => void; call: (c: Change) => { who: string; from: string; p: string; pitch: number; t: string[] } | undefined; rumour?: (c: Change) => string | undefined }
export const OWN: Record<number, Own> = {};
/** Everything that is different about a world today, and why. The same save and the same day always give the same list. */
export function worldChanges(s: S.Save, seed: number, t = now(s)): Change[] { const d = s.worlds[seed]; if (!d) return []; return [...changes(d, t, d.deeds?.length ? roster(seed) : []), ...(OWN[seed]?.changes(s, t) ?? [])]; }

function arrive(): void {
  clear(); vacate(); nth = 0; cold.clear();
  if (G.kind !== 'world') return;
  milestones(G.save);
  const t = now(G.save), d = G.d!, l = worldChanges(G.save, G.seed, t); look = mood(d.deeds ?? [], t);
  if (!l.length) return;
  const name = G.prof!.name, r = new Rng(hash32(G.seed, 0xec0e5));
  own = l.filter((c) => c.k === 'story'); OWN[G.seed]?.show(own);
  for (const c of l) if (c.k !== 'story') show(c, name, r);
  unstick(); open = [talkers.length, spoken.length];
}
/** The same, indoors. */
export function furnish(role: string): void {
  if (!OWN[G.seed]?.room) return;
  talkers.length = Math.min(talkers.length, open[0]); spoken.length = Math.min(spoken.length, open[1]);
  OWN[G.seed]!.room!(role, worldChanges(G.save, G.seed).filter((c) => c.k === 'story'));
}
let open: [number, number] = [0, 0], own: Change[] = [];
/** What is said, who runs where, and who has had enough of you. */
function tick(dt: number): void {
  if ((sync -= dt) < 0) { sync = 1.5; if (G.save.act >= 1) milestones(G.save); if (G.kind === 'garage') seek(); }
  if (G.kind !== 'world' && G.kind !== 'interior') return;
  const p = G.player, d = G.d!, out = G.kind === 'world', free = !G.busy && !G.inCombat() && !G.dead;
  if (free && out && bits.length) for (const b of bits) if (dist(b.x, b.y, p.x, p.y) < 210) { bits = bits.filter((q) => q !== b); if (b.note && !(d.noted ??= []).includes(b.key)) { d.noted.push(b.key); if (d.noted.length > S.NOTED_MAX) d.noted.shift(); S.log(G.save, b.note); } if (d.told === b.key) delete d.told; break; }
  for (const q of talkers) {
    if (q.a.gone || q.a.dead || q.a.hidden || q.a.team === 'foe' || !G.actors.includes(q.a)) continue;
    if (!q.a.person || q.pair) q.a.modeT = Math.max(q.a.modeT, 4); if (q.pair) q.pair.modeT = Math.max(q.pair.modeT, 4);
    if (!free || dist(q.a.x, q.a.y, p.x, p.y) > 150 || (q.t -= dt) > 0) continue;
    const who = q.pair && q.i % 2 ? q.pair : q.a; if (who.bubble || who.gone || who.dead || who.team === 'foe' || who.mode === 'flee') continue;
    who.say(q.lines[q.i % q.lines.length]!, 3); who.noticed = 10; if (q.pair) q.pair.noticed = 10; q.i++; q.t = q.pair && q.i % 2 ? 2.8 : q.every * (0.8 + Math.random() * 0.5);
  }
  if (!out) return;
  if (own.length) OWN[G.seed]?.tick?.(dt, own);
  // Everybody has a bed to go to. The ones who were only passing slip away when nobody is looking.
  if ((seats.length || runners.length) && !daytime()) {
    for (const a of seats) { a.still = !!a.person?.still; if (a.mode === 'script') { a.mode = 'idle'; a.script = undefined; } }
    for (const q of runners) if (!q.a.person && q.sp > 60 && dist(q.a.x, q.a.y, p.x, p.y) > 420) q.a.gone = true;
    talkers = talkers.filter((q) => !seats.includes(q.a)); seats = []; runners = runners.filter((q) => !q.a.person && !q.a.gone);
  }
  for (const q of runners) {
    if (q.a.gone || q.a.dead || q.a.hidden) continue;
    if (G.talking === q.a || q.a.mode === 'flee') { q.a.script = undefined; continue; } if (dist(q.a.x, q.a.y, p.x, p.y) > 700) continue;
    if (q.a.mode !== 'script') q.a.mode = 'script'; if (q.a.script || (q.a.cd -= dt) > 0) continue;
    const an = Math.random() * Math.PI * 2, x = q.at.x + Math.cos(an) * q.r * (0.4 + Math.random() * 0.6), y = q.at.y + Math.sin(an) * q.r * 0.7; q.a.cd = q.sp > 60 ? 0.2 + Math.random() * 1.2 : 1.5 + Math.random() * 4; if (!G.map.blocked(x, y, 9)) { q.a.line = 0; q.a.script = { x, y, speed: q.sp, done: () => {} }; } if (Math.random() < 0.25 && q.sp > 60) q.a.hop = 0.5;
  }
  for (const g of guards) {
    if (g.a.gone || g.a.dead || g.a.team === 'foe' || G.busy) continue;
    const k = dist(g.a.x, g.a.y, p.x, p.y); g.t -= dt; if (k > 260) { g.said = 0; continue; } if (k < 130) g.a.face(p.x, p.y); g.a.noticed = 5; g.a.modeT = Math.max(2, g.a.modeT);
    if (k > 118 - g.said * 9 || g.t > 0) continue;
    g.a.say(FEAR.warn[g.said]!, 2.6, 46); g.t = 3.6; if (++g.said < 3) continue;
    if (g.a.person) provoke(g.a); else { const f = makeFoe('gunner', g.a.x, g.a.y, { tag: 'watch' }); f.sprite = 'guard'; f.hue = 200; f.aggro = true; f.cd = 0.8; g.a.gone = true; }
  }
}

// ---- how a whole place behaves ------------------------------------------------------------------------------------------------------
const wary = (a: Actor) => !!look.fear && look.standing !== 'welcome' && (a.mem?.rel ?? 0) < 15 && !a.ally && !a.person?.story;
function shy(a: Actor, d: number, dt: number): boolean {
  if (!look.fear || a.still || d > 150 || !wary(a) || G.kind !== 'world' || G.d?.flags.quiet) return false;
  a.cd -= dt; const b = G.map.buildings[a.person!.home];
  if (look.fear >= 2 && b) { a.partner = undefined; a.line = 0; a.say(any(FEAR.notice), 1.6, 50); a.script = { x: b.doorX, y: b.doorY, speed: 108, done: () => { a.mode = 'inside'; a.hidden = true; a.still = true; a.tag = 'in'; G.sfx('door', a.x, a.y); } }; return true; }
  if (d < 96 && a.cd <= 0) { a.cd = 9; a.say(any(FEAR.notice), 1.8, 50); flee(a, 0.7); return true; }
  return false;
}
/** One piece of news a day, at most, from the last places that moved on without you. */
export interface News { seed: number; c: Change; key: string; who?: string }
export function newsOf(s: S.Save, seed: number): News[] {
  const d = s.worlds[seed]; if (!d?.deeds?.length || d.flags.quiet || seed < 0) return [];
  const t = now(s), then = Math.min(t, d.lastDay + 1), was = new Map(worldChanges(s, seed, then).map((c) => [`${c.k}:${c.x ?? ''}`, c.lvl]));
  const order = ['story', 'beast', 'hero', 'meal', 'grave', 'fear', 'feud', 'watch', 'cart', 'mend', 'raidlost', 'rob', 'den', 'camp', 'thanks', 'tended', 'scrap'];
  return worldChanges(s, seed, t).filter((c) => c.lvl >= 2 && c.lvl > (was.get(`${c.k}:${c.x ?? ''}`) ?? 0) && !d.noted?.includes(label(c)) && d.told !== label(c)).sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).map((c) => ({ seed, c, key: label(c) }));
}
const lately = (s: S.Save) => Object.values(s.worlds).filter((w) => w.seed >= 0 && w.deeds?.length && !(s.where.kind === 'world' && s.where.seed === w.seed)).sort((a, b) => b.lastDay - a.lastDay);
let queue: number[] = [];
/** Looks at one world at a time, so that coming home never costs a frame. */
function seek(): void {
  const s = G.save, st = s.story, today = S.day(s); if (!st.gun || st.message || Number(st.wordDay ?? -1) >= today || G.busy || (s.act === 3 && !st.benchTalk)) return;
  if (!queue.length) { if (Number(st.askDay ?? -1) >= today) return; queue = lately(s).slice(0, 14).map((w) => w.seed); st.askDay = today; if (!queue.length) return; }
  const seed = queue.shift()!; if (ring(seed)) { st.wordDay = today; queue = []; }
}
/** Somebody there who likes you well enough to pick up the telephone. */
const friend = (s: S.Save, seed: number, not: string[]): Person | undefined => roster(seed).filter((p) => { const m = s.worlds[seed]?.people[p.id]; return m && m.met && !m.dead && !m.away && !m.moved && m.rel >= 15 && !not.includes(p.id) && !p.quiet; }).sort((a, b) => s.worlds[seed]!.people[b.id]!.rel - s.worlds[seed]!.people[a.id]!.rel)[0];
/** How it’s told. Whatever you’ve let go has words of its own. */
const tale = (how: 'call' | 'rumour', k: string, x: string | undefined, lvl: number): string | undefined => (k === 'beast' ? LODGERS[x ?? '']?.[how][Math.max(0, lvl - 2)] : (how === 'call' ? CALLS : RUMOURS)[k]);
function ring(seed: number): boolean {
  const s = G.save, n = newsOf(s, seed); if (!n.length) return false;
  for (const q of n) {
    const f = q.c.k === 'story' ? OWN[seed]?.call(q.c)?.who : tale('call', q.c.k, q.c.x, q.c.lvl) ? friend(s, seed, q.c.k === 'beast' ? [victim(seed, s)?.id ?? ''] : q.c.x ? [q.c.x] : [])?.id : undefined; if (!f) continue;
    s.worlds[seed]!.told = q.key; const id = `w|${seed}|${f}|${q.c.k}|${q.c.lvl}|${q.c.x ?? ''}`, l = String(s.story.inbox ?? '').split(',').filter(Boolean); if (l.includes(id) || String(s.story.heard ?? '').split(',').includes(id)) continue;
    l.push(id); s.story.inbox = l.join(','); s.story.message = 1; G.sfx('dial'); const m = G.map.byTag.get('machine'); if (m && G.kind === 'garage') m.light = { r: 26, c: '#ff5a4a', dy: -20, flicker: true }; return true;
  }
  return false;
}
const names = (s: S.Save, seed: number, x?: string): Record<string, string> => {
  if (LODGERS[x ?? '']) { const a = victim(seed, s)?.name ?? 'somebody'; return { p: G.profile(seed).name, a, b: '', l: '', w: '' }; }
  const R = roster(seed), [id, v] = (x ?? '').split(':'), A = R.find((p) => p.dispute?.id === id && p.dispute!.side === 'a'), B = R.find((p) => p.dispute?.id === id && p.dispute!.side === 'b'), one = R.find((p) => p.id === x);
  return { p: G.profile(seed).name, a: one?.name ?? A?.name ?? '', b: B?.name ?? '', l: (v === 'a' ? B : A)?.name ?? '', w: (v === 'a' ? A : B)?.name ?? '' };
};
/** A call from somewhere that changed, put back together from its number. Nothing if this version cannot make sense of it. */
export function call(id: string): { from: string; p: string; pitch: number; t: string[] } | undefined {
  const [w, n, who, k, lvl, x] = id.split('|'), seed = Number(n); if (w !== 'w' || !Number.isInteger(seed) || !G.save.worlds[seed]) return undefined;
  if (k === 'story') { const c = OWN[seed]?.call({ k: 'story', x, lvl: Number(lvl) as Change['lvl'], days: 0 }); return c && { from: c.from, p: c.p, pitch: c.pitch, t: c.t }; }
  const f = roster(seed).find((q) => q.id === who), t = tale('call', k!, x, Number(lvl)); if (!f || !t) return undefined;
  return { from: `${f.name}, ${G.profile(seed).name}`, p: f.portrait, pitch: f.pitch, t: [words(t, names(G.save, seed, x || undefined)), `Number’s ${seed}, if you’ve lost it.`] };
}
/** What the pedlar knows. He never says who told him. */
function rumour(): string | undefined {
  const s = G.save; for (const w of lately(s).slice(0, 5)) { for (const q of newsOf(s, w.seed)) { const t = q.c.k === 'story' ? OWN[w.seed]?.rumour?.(q.c) : tale('rumour', q.c.k, q.c.x, q.c.lvl); if (t) { w.told = q.key; return `${words(t, names(s, w.seed, q.c.x))} Seed ${w.seed}.`; } } }
  return undefined;
}

export function initEchoes(): void {
  G.hooks.end.push(() => { clear(); queue = []; sync = 0; });
  G.hooks.enter.push(arrive);
  G.hooks.tick.push(tick);
  G.hooks.kill.push((a) => { if (G.kind !== 'world') return; if (a.tag === 'apex') did(G.save, G.seed, 'guardian'); if (a.tag === 'watch') did(G.save, G.seed, 'kill', 'watch'); });
  propHooks.push(async (p) => { const f = p.tag && uses.get(p.tag); if (!f || G.kind !== 'world' && G.kind !== 'interior') return false; await f(); return true; });
  extraTargets.push((see) => { if (G.kind === 'world' || G.kind === 'interior') for (const q of spoken) if (!q.a.gone && !q.a.hidden && G.actors.includes(q.a)) see(q.a.x, q.a.y, 50, () => (G.target = { label: q.label, run: () => void (async () => { if (G.busy) return; G.busy++; G.talking = q.a; q.a.script = undefined; q.a.face(G.player.x, G.player.y); try { await q.run(); } finally { G.ui.endTalk(); G.talking = null; G.busy--; } })() }), -6); });
  manners.f = shy;
  manners.notice = (a) => { if (!a.person || a.ally || G.kind !== 'world') return undefined; const rel = a.mem?.rel ?? 0; if (wary(a) && look.standing === 'feared') return any(FEAR.notice); if (look.fear && rel >= 15 && Math.random() < 0.5) return any(FEAR.friend); if (look.hero && rel > -15 && Math.random() < 0.7) { a.hop = 0.75; return any(HERO.notice); } return undefined; };
  // Somebody up at the Citadel for the day has news of home.
  const visitor = (a: Actor): string | undefined => { const o = a.from; if (!o || o.seed < 0 || a.tag === 'crew') return undefined; const n = newsOf(G.save, o.seed).find((q) => tale('call', q.c.k, q.c.x, q.c.lvl) && !q.c.x?.split(':').includes(o.id)); if (!n) return undefined; G.save.worlds[o.seed]!.told = n.key; return words(tale('call', n.c.k, n.c.x, n.c.lvl)!, names(G.save, o.seed, n.c.x)); };
  regard.hello = (a) => { if (G.kind === 'citadel') { const t = visitor(a); return t ? [t, -44] : undefined; } if (!a.person || a.ally || a.tag === 'crew' || G.kind === 'garage' || G.d?.flags.quiet) return undefined; if (look.fear && wary(a) && Math.random() < 0.8) return look.standing === 'feared' ? [any(FEAR.hello), 50] : [any(FEAR.mend)]; if (look.hero && (a.mem?.rel ?? 0) > -15 && Math.random() < 0.5) return [any(HERO.hello), 44]; return undefined; };
  regard.price = () => (G.kind === 'garage' || G.kind === 'citadel' ? 1 : [1, 0.97, 0.92, 0.86][look.hero]! * [1, 1.05, 1.15, 1.3][look.fear]!);
  gossip.f = rumour;
}
