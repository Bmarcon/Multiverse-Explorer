// One evening, when enough of the lights are on. You come home, and it isn't the football.
import { audio } from '../engine/audio.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { AGAIN, ALL, BACK, BITS, DAYHINT, DOOR, DUSK, GAP, HIM, HOW, INDOORS, KNOWS, LATE, LISTEN, LITNOW, LIVED, LIVED2, LOGGED, NEW, NIGHT, NOTYET, OPEN, PAIRS, REPLY, SMALL, THEN, YOU } from '../content/evening.ts';
import { crewKey } from '../game/crew.ts';
import { fill } from '../game/folk.ts';
import { G } from '../game/game.ts';
import { album, homeTune, mementoes, room, sounds, type Photo } from '../game/home.ts';
import { extraTargets, propHooks } from '../game/interact.ts';
import { voice as answers } from '../game/lines.ts';
import { LANES, air, type Shown } from '../game/onair.ts';
import { quietSeed } from '../game/relight.ts';
import * as S from '../game/state.ts';
import type { GameMap } from '../world/map.ts';
import { SECRET_SEEDS } from '../world/profile.ts';
import { log, pick, st, tell } from './lib.ts';

/** How many towns have to be lit before there's a crowd. See SPOILERS-3 for how that was arrived at. */
export const ENOUGH = 12, MOST = 44;
export interface Voice { key: string; seed: number; name: string; town: string; portrait: string; hue: number; pitch: number; child: boolean; says?: string; rel: number }
interface Line { v?: Voice; t: string; me?: boolean; fast?: boolean }
type Talk = Line[];

// ---- who's on ---------------------------------------------------------------------------------------------------------------
const CITY = ['nine', 'ixi', 'skiv', 'ladle', 'magda', 'kesh', 'ott', 'wendel', 'prill', 'teodor', 'yun', 'corin', 'aurel', 'bettany', 'toll', 'pell', 'teague'];
const at = (s: S.Save, key: string): { d?: S.WorldDelta; m?: S.PersonMem } => { const [n, id] = key.split(':') as [string, string], d = s.worlds[Number(n)]; return { d, m: d?.people[id] }; };
/** The one true thing they'd say. Taken from a pile, so that no two of them say the same. */
function because(s: S.Save, p: Photo, pile: Record<keyof typeof HOW, string[]>): string | undefined {
  const own = KNOWS[p.key]; if (own) { const t = own(s); if (t) return t; }
  const { d, m } = at(s, p.key), take = (k: keyof typeof HOW) => pile[k].shift(); if (!m || !d) return undefined;
  const id = p.key.slice(p.key.indexOf(':') + 1), l = s.lives?.[p.seed]; if (l?.end) for (const k of ['a', 'b', 'c', 'd']) if (l.d[k] === id) { const t = LIVED[`${l.id}:${k}:${l.end}`]; if (t) return t.replace('{d}', String(l.d.name ?? 'the hall')); }
  for (const r of Object.values(s.lives ?? {})) if (r.id === 'letter' && r.end && r.d.to === p.seed && r.d.b2 === id) return LIVED['letter:b2:sent'];
  const D = d.deeds ?? [], did = (k: string) => D.some((q) => q.k === k);
  return (m.fear > 50 && m.rel < 40 ? take('scared') : undefined) ?? (did('kill') && Object.values(d.people).some((q) => q.dead) ? take('killed') : undefined) ?? (m.sided === 'against' || m.grudge ? take('cross') : undefined) ?? (S.tier(m) === 'hostile' ? undefined
    : (m.anchor ? take('anchor') : undefined) ?? (m.sided === 'both' ? take('middle') : m.sided === 'with' ? take('sided') : undefined) ?? (m.quest === 'done' ? take('done') : m.quest === 'failed' ? take('failed') : undefined) ?? (m.giftDay !== undefined ? take('gift') : undefined)
    ?? (did('raid') ? take('raid') : undefined) ?? (did('guardian') ? take('big') : undefined) ?? (s.lit.includes(p.seed) ? take('lit') : undefined) ?? (m.rel >= 55 ? take('close') : undefined) ?? take('met'));
}
/** Everybody you know who'd pick up: alive, not in this room, and not somebody who'd rather you were dead. Best friends first. */
export function voices(s = G.save): Voice[] {
  const r = new Rng(hash32(s.zero, 0xe7e + S.day(s))), pile = Object.fromEntries(Object.entries(HOW).map(([k, l]) => [k, r.shuffle([...l])])) as Record<keyof typeof HOW, string[]>;
  const L = album(s).filter((p) => !p.dead && p.seed !== -1 && !SECRET_SEEDS.includes(p.seed) && !s.crew.some((c) => crewKey(c) === p.key)), out: Voice[] = [];
  for (const p of L) {
    const m = at(s, p.key).m, id = p.key.slice(p.key.indexOf(':') + 1); if (!m) continue; const says = because(s, p, pile); if (!says && (S.tier(m) === 'hostile' || m.fear > 50 && m.rel < 40)) continue;
    const child = p.job === 'child', h = hash32(p.seed, id.length * 7 + p.name.length) >>> 0;
    out.push({ key: p.key, seed: p.seed, name: p.name, town: p.seed >= 0 ? G.profile(p.seed).name : CITY.includes(id) ? 'The Citadel' : '', portrait: p.portrait, hue: p.hue, pitch: child ? 1.5 : 0.8 + (h % 60) / 100, child, says, rel: m.rel + (KNOWS[p.key] ? 60 : 0) + (m.anchor ? 40 : 0) });
  }
  // Towns where you never stopped to ask anybody's name. Somebody there's got a radio all the same.
  for (const n of s.lit) { if (out.length >= 16) break; if (out.some((v) => v.seed === n)) continue; const p = answers(n, s); if (p) out.push({ key: `${n}:${p.id}`, seed: n, name: p.name, town: G.profile(n).name, portrait: p.portrait, hue: p.hue ?? 0, pitch: p.pitch, child: p.job === 'child', says: pile.lit.shift(), rel: 0 }); }
  return out.sort((a, b) => b.rel - a.rel || (a.key < b.key ? -1 : 1)).slice(0, MOST);
}

// ---- putting it together ------------------------------------------------------------------------------------------------------
type Stage = 'open' | 'body' | 'listen' | 'peak' | 'new' | 'wait' | 'all' | 'then' | 'night' | 'late';
let cast: Voice[] = [], stage: Stage = 'open', queue: Talk[] = [], spare: Talk[] = [], r = new Rng(1), t = 0, ids = 0, spoke = false, tapped = false, answered: 'say' | 'tap' | 'them' | '' = '', from: Voice | undefined, again = false, bits = 0, seenPip = false;
interface Lane { talk: Talk; i: number; left: number; gap: number }
let lanes: (Lane | null)[] = [];
const kid = () => cast.find((v) => v.key === '3:pip') ?? cast.find((v) => v.child) ?? cast[1] ?? cast[0]!;
/** Hands out the parts. Everybody in one exchange is somebody different, from somewhere different if there's enough of them. */
function parts(l: string[], who: Record<string, Voice> = {}): Talk {
  const used = Object.values(who);
  return l.map((q) => {
    const m = /^([A-Z]):(.*)$/s.exec(q)!, k = m[1]!; if (k === 'P') who.P ??= used.includes(kid()) ? fresh(used) : kid(); else who[k] ??= fresh(used); if (!used.includes(who[k]!)) used.push(who[k]!);
    return { v: who[k]!, t: fill(m[2]!).replace('{c}', String(cast.length)).replace('{t}', who[k]!.town || 'the Citadel') };
  });
}
let turn = 0;
/** Whoever hasn't had a go for a while. */
function fresh(not: Voice[]): Voice { const n = cast.length; for (const far of [true, false]) for (let i = 0; i < n; i++) { const v = cast[(turn + i) % n]!; if (!not.includes(v) && (!far || !not.some((q) => q.seed === v.seed && q.seed >= 0))) { turn = (turn + i + 1) % n; return v; } } return cast[turn++ % n]!; }
/** What everybody has to say about you, with a bit of nothing in between. */
function stories(): Talk[] {
  const s = G.save, by = (k: string) => cast.find((v) => v.key === k), done = new Set<Voice>(), named: Talk[] = [];
  for (const p of PAIRS) { const a = by(p.a), b = by(p.b); if (a && b && (!p.if || p.if(s))) { named.push(p.t.map((q, i) => ({ v: i % 2 ? b : a, t: q }))); if (p.a !== '3:osk') { done.add(a); done.add(b); } } }
  for (const [n, q] of Object.entries(s.lives ?? {})) { const l = q.end ? LIVED2[q.id] : undefined, a = by(`${n}:${q.d.a}`), b = by(`${q.d.to}:${q.d.b2}`); if (l && a && b) { named.push(l.map((x, i) => ({ v: i % 2 ? b : a, t: x }))); done.add(a); done.add(b); } }
  if (s.story.ending === 'stay' && s.story.greyAlly) { const nine = by('-2:nine'), him: Voice = { key: 'him', seed: -2, name: 'Somebody', town: 'The Citadel', portrait: 'greyopen', hue: 0, pitch: 0.72, child: false, rel: 0 }; named.push([{ v: him, t: HIM[0]! }, ...(nine ? [{ v: nine, t: HIM[1]! }] : [])]); }
  const told: Talk[] = cast.filter((v) => v.says && !done.has(v)).map((v) => [{ v, t: fill(v.says!) }]);
  // The best of them first and last, and the rest in any order.
  const first = told.splice(0, 3), l = r.shuffle([...told.slice(0, 21), ...named]), small = r.shuffle(SMALL.map((q) => q)), out: Talk[] = [...first];
  spare = [...told.slice(21), ...small.slice(8).map((q) => parts(q))]; let k = 0; l.forEach((q, i) => { out.push(q); if (i % 3 === 1 && k < 8) out.push(parts(small[k++]!)); }); return out;
}
/** Whoever rang in from the dark, if somebody has got there since. */
const newcomer = (): Voice | undefined => { const n = Number(st().airFrom ?? 0); if (!n) return undefined; const q = G.save.lit.includes(n) ? answers(n) : undefined; return { key: 'new', seed: n, name: q?.name ?? 'Somebody', town: G.profile(n).name, portrait: q?.portrait ?? '', hue: q?.hue ?? 0, pitch: q?.pitch ?? 1.1, child: false, rel: 0 }; };

// ---- when -------------------------------------------------------------------------------------------------------------------
export const ready = (s = G.save): boolean => !!s.story.ending && s.act >= 6 && s.lit.length >= ENOUGH && !!s.story.tape && !s.story.greyFight;
export const dark = (): boolean => G.hour >= 18.5 || G.hour < 5;
const tonight = () => ready() && !st().airDone && dark();
export const airState = () => ({ stage, lanes, cast, queue, answered, again });
let loud = 0;
function crowd(v: number): void { loud = v; if (room.crowd === v) return; room.crowd = v; sounds(); }
function indoors(when: keyof typeof INDOORS, only?: string): void {
  const l = INDOORS[when], n = new Set<string>(); let d = 0.6;
  for (const a of G.actors) { if (!a.person || a.gone || a.hidden) continue; const id = a.person.id, own = l[id] ?? (a.tag === 'crew' ? l['*'] : undefined); if (!own || only && id !== only || n.has(own)) continue; n.add(own); const at = d; d += 5.5; later.push({ t: at, f: () => { if (!a.gone && G.kind === 'garage') a.say(own, 4.5); } }); }
}
let later: { t: number; f: () => void }[] = [];
export function start(): void {
  const s = G.save, q = st(); delete q.radioOff; again = !!q.airDone; cast = voices(s); if (!cast.length) return;
  r = new Rng(hash32(s.zero, 0xa1e + S.day(s) * 3 + ids)); turn = 0; spoke = tapped = seenPip = false; answered = ''; t = bits = 0; later = []; lanes = Array.from({ length: LANES }, () => null); air.lanes = air.lanes.map(() => null); air.on = true;
  from = newcomer(); stage = 'open'; queue = [];
  if (again) { queue = [...AGAIN.map((l) => parts(l)), ...(from ? [parts(G.save.lit.includes(from.seed) ? LITNOW : NOTYET, { N: from })] : [])]; } else { const who: Record<string, Voice> = {}; queue = OPEN.map((l) => parts(l, who)); }
  G.sfx('dial'); audio.duck(0.35); crowd(0.5); indoors('start');
}
export function stop(): void { if (!air.on) return; air.on = false; air.lanes = air.lanes.map(() => null); lanes = []; queue = []; spare = []; cast = []; later = []; room.crowd = 0; audio.duck(1); const p = G.kind === 'garage' ? G.map?.byTag.get('fridge') : undefined; if (p) p.light = undefined; }
/** Down again, and the ordinary tune back. */
function off(): void { stop(); G.sfx('uiBack'); sounds(); homeTune(); }

// ---- running it ----------------------------------------------------------------------------------------------------------------
const WIDE: Record<Stage, number> = { open: 1, body: 3, listen: 1, peak: 0, new: 0, wait: 0, all: 3, then: 1, night: 2, late: 1 }, GAPS: Record<Stage, [number, number]> = { open: [0.5, 1], body: [0.9, 2.8], listen: [1.4, 1.6], peak: [1, 1], new: [1, 1], wait: [1, 1], all: [0.05, 0.3], then: [1, 1.2], night: [1.5, 3], late: [9, 16] };
const reads = (l: Line): number => (l.fast ? 1.3 : stage === 'open' ? 1.5 + l.t.length * 0.05 : Math.max(2.4, 2.1 + l.t.length * 0.068));
function show(i: number, l: Line): void {
  const v = l.v, q: Shown = { id: ++ids, name: l.me ? G.save.name : v?.name ?? '', town: l.me ? 'here' : v?.town ?? '', portrait: l.me ? G.save.look : v?.portrait ?? '', hue: v?.hue ?? 0, t: l.t, old: false }; air.lanes = air.lanes.map((o, k) => (k === i ? q : o));
  if (l.t[0] !== '(') audio.speak(v?.pitch ?? 1, l.t.length); const p = G.map.byTag.get('fridge'); if (p) p.light = { r: 74 + Math.min(40, l.t.length * 0.5), c: '#ffb45e', dy: -74 };
  if (v?.key === '3:pip' && !seenPip && l.t.includes('FIRST')) { seenPip = true; later.push({ t: 2.5, f: () => indoors('pip', 'dot') }); }
}
const begin = (i: number, talk: Talk) => { lanes[i] = { talk, i: 0, left: reads(talk[0]!), gap: 0 }; show(i, talk[0]!); };
const idle = () => !queue.length && lanes.every((l) => !l);
const clear = () => { lanes = lanes.map(() => null); air.lanes = air.lanes.map(() => null); queue = []; };
const one = (v: Voice | undefined, q: string, o: Partial<Line> = {}): Line => ({ ...(v ? { v } : {}), t: q, ...o });
function go(to: Stage): void {
  stage = to; t = 0; const s = G.save;
  if (to === 'body') { queue = stories(); crowd(0.8); }
  else if (to === 'listen') queue = [parts(LISTEN[spoke ? 1 : 0])];
  else if (to === 'peak') crowd(1.4);
  else if (to === 'new') {
    clear(); crowd(0); audio.duck(0); G.texts = []; const n = Number(st().airFrom ?? 0) || quietSeed(); if (n) st().airFrom = n;
    from = { key: 'new', seed: n, name: 'Somebody', town: n ? G.profile(n).name : '', portrait: '', hue: 0, pitch: 1.1, child: false, rel: 0 };
  } else if (to === 'all') {
    const c = cast.length; st().airDone = 1; if (from?.seed) s.marks[from.seed] = `${G.profile(from.seed).name} · Somebody there said hello`; log(LOGGED.replace('{c}', String(c + (answered === 'them' ? 0 : 1)))); G.persist();
    queue = ALL.map((q) => { const v = fresh([]); return [one(v, q.replace('{t}', v.town || 'the Citadel'), { fast: true })]; }); G.sfx('perfect'); audio.play('ending'); audio.duck(0.75); crowd(1.8);
    for (let i = 0; i < 26; i++) G.addFx({ x: 482 + (Math.random() - 0.5) * 20, y: 66, vx: (Math.random() - 0.62) * 90, vy: (Math.random() - 0.3) * 60, dur: 1.2 + Math.random(), size: 2, color: '#ffe9a8' });
  } else if (to === 'then') { crowd(0.5); queue = [parts(THEN(answered !== 'them', s.dog), from ? { N: from } : {})]; }
  else if (to === 'night') {
    crowd(0.35); audio.duck(0.6); queue = NIGHT.map((l) => parts(l)); const e = s.story.ending;
    if (e === 'walk') queue.splice(3, 0, [one(undefined, DOOR.taps)]); else if (s.story.greyDead) queue.splice(3, 0, [one(undefined, GAP)]); indoors('late');
  } else if (to === 'late') { crowd(0.2); queue = []; }
}
function tick(dt: number): void {
  if (G.kind !== 'garage' || G.dead) { stop(); notice = 0; return; }
  if (G.map !== was) { was = G.map; notice = 0; if (air.on) crowd(loud); }
  if (!air.on) { murmur(dt); return; }
  if (G.busy) return;
  t += dt; for (const q of [...later]) if ((q.t -= dt) <= 0) { later.splice(later.indexOf(q), 1); q.f(); }
  bits -= dt; const many = { open: 2.4, body: 0.9, listen: 2, peak: 0.16, new: 0, wait: 0, all: 0.14, then: 1.6, night: 2.2, late: 5 }[stage]; if (many && bits <= 0) { bits = many * (0.6 + Math.random() * 0.8); drift(stage === 'all'); }
  lanes.forEach((l, i) => {
    if (!l) return; if (l.gap > 0) { if ((l.gap -= dt) <= 0) { lanes[i] = null; air.lanes = air.lanes.map((o, k) => (k === i ? null : o)); } return; }
    if ((l.left -= dt) > 0) return; if (++l.i < l.talk.length) { l.left = reads(l.talk[l.i]!); show(i, l.talk[l.i]!); return; }
    const [a, b] = GAPS[stage]; l.gap = a + Math.random() * (b - a); const o = air.lanes[i]; if (o) air.lanes = air.lanes.map((x, k) => (k === i ? { ...o, old: true } : x));
  });
  // It starts with one, and then there's somebody else, and then you can't keep up.
  const wide = stage === 'body' ? (t < 14 ? 1 : t < 34 ? 2 : 3) : WIDE[stage], busy = lanes.filter(Boolean).length; if (queue.length && busy < wide) { const i = [1, 0, 2].find((k) => !lanes[k])!, last = lanes.findIndex((l) => l && l.i === 0 && l.left > reads(l.talk[0]!) - 0.9 && !l.talk[0]!.fast); if (last < 0) begin(i, queue.shift()!); }
  switch (stage) {
    case 'open': if (idle()) go('body'); break;
    case 'body': if (idle()) go('listen'); break;
    case 'listen': if (idle()) go(again ? 'night' : 'peak'); break;
    case 'peak': if (t > 7) go('new'); break;
    case 'new': { const k = [2.2, 6.4, 10.4]; NEW.forEach((q, i) => { if (t >= k[i]! && t - dt < k[i]!) { air.lanes = air.lanes.map(() => null); show(1, one(i < 2 ? from : undefined, q)); if (i === 2) { G.sfx('ui'); crumb(); } } }); if (t > 13.4) { stage = 'wait'; t = 0; } break; }
    case 'wait': if (answered && t > 2.6) go('all'); else if (!answered && t > 12) reply('them'); break;
    case 'all': if (idle()) go('then'); break;
    case 'then': if (idle()) go('night'); break;
    case 'night': if (idle()) go('late'); break;
    case 'late': if (idle() && t > 8) { t = 0; if (!spare.length) spare = r.shuffle([...LATE]).map((q) => parts(q)); queue = [spare.shift()!]; } break;
  }
}
/** Two taps used to mean something in this house. */
function crumb(): void { const d = G.actors.find((a) => a.sprite === 'crumb' && !a.gone); if (d) later.push({ t: 1.4, f: () => { d.emote(48, 2.4); } }); }
function reply(how: 'say' | 'tap' | 'them'): void {
  if (answered || stage !== 'wait' && stage !== 'new') return; answered = how; stage = 'wait'; t = -2.4; const best = cast.find((v) => !v.child) ?? cast[0]!; air.lanes = air.lanes.map(() => null);
  show(1, how === 'them' ? one(best, REPLY.them) : how === 'tap' ? one(undefined, REPLY.tap) : one(undefined, REPLY.say, { me: true })); if (how === 'tap') G.sfx('ui'); later.push({ t: 2.4, f: () => { if (from) show(2, one(from, BACK[how])); } });
}
/** Bits of it, floating about under the set. */
function drift(all: boolean): void { const q = BITS[Math.floor(Math.random() * BITS.length)]!; G.texts.push({ text: all ? 'hello' : `…${q}…`, x: 392 + Math.random() * 62, y: 104 + Math.random() * 40, t: -0.9, color: all ? '#ffe9a8' : '#c9b49a', big: false }); if (G.texts.length > 24) G.texts.shift(); }
let was: GameMap | undefined, notice = 0, wait = 0;
/** Before you've turned it up. You can hear there's somebody. */
function murmur(dt: number): void {
  if (G.busy) return; const p = G.map.byTag.get('fridge'); if (!p) return;
  if (tonight()) {
    if (!notice) { notice = 1; delete st().radioOff; crowd(0.3); p.light = { r: 60, c: '#ffb45e', dy: -74 }; p.label = 'Somebody’s talking'; wait = 1.6; bits = 3; } else if (notice === 1 && (wait -= dt) <= 0) { notice = 2; G.toast(DUSK, 49); }
    if ((bits -= dt) <= 0) { bits = 2 + Math.random() * 2; drift(false); }
  } else if (notice > 0) { notice = 0; crowd(0); p.light = undefined; p.label = 'Radio'; } else if (ready() && !st().airDone && !st().airHint) { st().airHint = 1; wait = 2; notice = -1; } else if (notice === -1 && (wait -= dt) <= 0) { notice = 0; G.toast(DAYHINT, 49); }
}

/** What there is to do with a radio. False hands it back to the fridge. */
async function dial(): Promise<boolean> {
  const s = G.save, more = { t: mementoes(s).some((x) => x.id === 'pip') ? 'The fridge, and the rest of it' : 'Something else', tag: 'ask' as const }; let back = true;
  if (air.on) {
    if (stage === 'new' || stage === 'wait') { if (!answered) await pick([{ t: '“Hello. We’re here.”', tag: 'heart', run: () => reply('say') }, { t: 'Tap once', tag: 'heart', run: () => reply('tap') }, { t: 'Wait', tag: 'bye' }], 'The whole radio’s gone quiet.'); return true; }
    const door = s.story.ending === 'walk' && (stage === 'night' || stage === 'late') && !tapped;
    await pick([
      !spoke && (stage === 'body' || stage === 'late') && { t: `“${YOU[0]}”`, tag: 'talk', run: () => { spoke = true; const w: Voice[] = [], l: Talk = YOU.slice(1).map((q) => { const v = fresh(w); w.push(v); return one(v, q); }), i = lanes.findIndex((x) => !x); const k = i < 0 ? 1 : i; begin(k, [one(undefined, YOU[0]!, { me: true }), ...l]); } },
      door && { t: 'Tap once', tag: 'heart', run: () => { tapped = true; G.sfx('ui'); queue.unshift([one(undefined, DOOR.back), one(undefined, DOOR.after)]); t = 9; } },
      { t: 'Turn it down', tag: 'side', run: () => off() }, { ...more, run: () => { back = false; } }, { t: 'Leave it on', tag: 'bye' },
    ], 'Radio'); return back;
  }
  if (tonight()) { await tell('There’s somebody on it. There’s somebody behind them, and somebody behind that.'); await pick([{ t: 'Turn it up', tag: 'heart', run: () => start() }, { ...more, run: () => { back = false; } }, { t: 'Leave it for now', tag: 'bye' }], 'Radio'); return back; }
  if (st().airDone) { await pick([{ t: 'See who’s on', tag: 'heart', run: () => start() }, { ...more, run: () => { back = false; } }, { t: 'Leave it', tag: 'bye' }], 'Radio'); return back; }
  return false;
}
export function initEvening(): void {
  G.hooks.tick.push(tick); G.hooks.end.push(() => { stop(); was = undefined; notice = 0; });
  // Nobody wants the kettle when there's somebody on the radio.
  extraTargets.push((see) => { const p = G.kind === 'garage' && (air.on || notice > 0) ? G.map.byTag.get('fridge') : undefined; if (p) see(p.x, p.y, 48, () => (G.target = { prop: p, label: p.label! }), -44); });
  propHooks.unshift(async (p) => (G.kind === 'garage' && p.tag === 'fridge' && ready() ? dial() : false));

}
