// Which town tells which story, and when somebody rings about it. Nothing here waits for you with its arms folded.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { guarded, manners } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { propHooks } from '../../game/interact.ts';
import { chat, lineCall, wire } from '../../game/lines.ts';
import { roster, story } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { needed, word, type Topic } from '../../game/talk.ts';
import { more, type Task } from '../../game/track.ts';
import { calls, message, onCall, tell } from '../lib.ts';
import { HERE, edge, hour, taken } from './back.ts';
import { hall, mast, swing } from './build.ts';
import { Cx, LAY, LIFE, free, sweep, type Life } from './lib.ts';
import { clocks, counting, half } from './memory.ts';
import { dropBand, dropBeasts, game, letter, nest, raiders, step } from './out.ts';

export const LIVES: Life[] = [half, clocks, counting, taken, hour, edge, hall, swing, mast, letter, game, nest, raiders, step];
for (const l of LIVES) LIFE[l.id] = l;
/** Days before a town rings, and between one ringing and the next. */
export const WAIT = 2, GAP = 2, OPEN = 2;
const all = (s = G.save): Cx[] => Object.entries(s.lives ?? {}).flatMap(([k, r]) => (LIFE[r.id] ? [new Cx(Number(k), r)] : []));
export const going = (s = G.save): Cx[] => all(s).filter((x) => !x.r.end);
const PARTS = ['a', 'b', 'c', 'd'];
/** Everybody in it is still where they were. */
const whole = (x: Cx): boolean => [...PARTS, 'b2'].every((k) => { const id = x.r.d[k], n = k === 'b2' ? x.to : x.seed; if (id === undefined) return true; const p = roster(n).find((q) => q.id === id), m = G.save.worlds[n]?.people[String(id)]; return !!p && !m?.dead && !m?.away && !m?.moved; });
/** Somebody died, or left with you. A story nobody has heard goes back in the hat. One that had begun is over. */
export function tidy(s = G.save): void {
  for (const x of going(s)) if (!whole(x)) { if (!x.r.at) delete s.lives![x.seed]; else { x.r.end = 'cut'; x.r.at = 99; x.r.day = S.day(s); S.log(s, `“${LIFE[x.r.id]!.title}” in ${x.town} won’t be finished now. Somebody it needed isn’t there.`); } }
  if (s.lives && !Object.keys(s.lives).length) delete s.lives;
}

/** Finds the next town with something to tell. Returns its number. */
export function offer(s = G.save): number | undefined {
  if (!s.story.ending || !s.lit.length) return undefined; tidy(s); const today = S.day(s), had = all(s);
  if (had.filter((x) => !x.r.end).length >= OPEN || Number(s.story.lifeDay ?? -9) + GAP > today || Object.keys(s.lives ?? {}).length >= S.LIVES_MAX) return undefined;
  const used = new Set(had.map((x) => x.r.id)), late = had.sort((a, b) => b.r.day - a.r.day).slice(0, 2).map((x) => LIFE[x.r.id]!.kind);
  const ready = s.lit.filter((n) => !s.lives?.[n] && s.worlds[n] && !(s.where.kind === 'world' && s.where.seed === n) && today - Math.floor(s.worlds[n]!.deeds?.find((q) => q.k === 'lit')?.d ?? s.worlds[n]!.lastDay) >= WAIT);
  for (const n of ready) {
    const r = new Rng(hash32(hash32(n, s.zero), 0x11fe)), people = roster(n).filter((p) => free(n, p)), l = r.shuffle(LIVES.filter((q) => !used.has(q.id))); l.sort((a, b) => Number(late.includes(a.kind)) - Number(late.includes(b.kind)));
    for (const L of l) { const d = L.cast(people, n, r); if (!d) continue; (s.lives ??= {})[n] = { id: L.id, at: 0, day: today, d }; s.story.lifeDay = today; message(`l|${n}`); return n; }
  }
  return undefined;
}
/** `l|number`: whoever it is about, ringing up. */
function lifeCall(id: string): { from: string; p: string; pitch: number; t: string[] } | undefined {
  const m = /^l\|(\d+)$/.exec(id), r = m && G.save.lives?.[m[1]!], L = r && LIFE[r.id]; if (!m || !r || !L) return undefined; const x = new Cx(Number(m[1]), r), a = x.p('a'); if (!a) return undefined;
  return { from: `${a.name}, ${x.town}`, p: a.portrait, pitch: a.pitch, t: [...L.call(x), `We’re on ${x.seed}. There’s no hurry.`] };
}

// ---- where you are ----------------------------------------------------------------------------------------------------------
let now: Cx[] = [];
const lay = (x: Cx) => { if (!G.d?.flags.quiet) LIFE[x.r.id]!.lay?.(x); };
LAY.f = (x) => { dropBeasts(); lay(x); };
HERE.f = () => now;
function arrive(): void { sweep(true); dropBeasts(); dropBand(); now = []; tidy(); if (G.kind !== 'world') return; now = all().filter((x) => (x.here || x.away) && x.r.end !== 'cut'); for (const x of now) lay(x); if (now.length) G.map.rebuildSolid(); }
let look = 0, busy = false;
/** One new voice a day. Whoever wants to know if it's only them goes first, and everybody else can wait until tomorrow. */
function tick(dt: number): void {
  if (G.busy) return;
  if ((look -= dt) < 0) { look = 2; if (!G.dead && !G.inCombat()) { const s = G.save, q = s.story, today = S.day(s); if (!q.lines && q.ending && q.gun && s.lit.length >= 2 && q.lifeDay !== today) { q.lines = 1; q.lifeDay = today - 1; message(`n0|${s.lit[s.lit.length - 1]}`); } offer(); if (G.kind === 'garage') { const c = chat(); if (c) message(c); void wire(); } if (G.kind === 'garage' && G.save.story.message) { const m = G.map.byTag.get('machine'); if (m && !m.light) { m.light = { r: 26, c: '#ff5a4a', dy: -20, flicker: true }; G.sfx('dial'); } } } }
  if (G.kind !== 'world' || G.dead) { if (now.length && G.dead) dropBand(); return; }
  for (const x of now) LIFE[x.r.id]!.tick?.(x, dt);
  if (!busy) { const a = G.actors.find((q) => q.held && q.tag === 'lifefoe' && !q.gone); if (a) { a.held = false; const x = now.find((q) => LIFE[q.r.id]!.held && q.here && !q.r.end); if (x) { busy = true; void LIFE[x.r.id]!.held!(x, a).finally(() => { busy = false; }); } } }
}
const asking = (x: Cx, a: Actor): boolean => x.r.at === 0 && x.here && x.is(a, 'a');
function topics(a: Actor, say: (t: string, e?: number) => Promise<void>): Topic[] {
  const out: Topic[] = []; if (!a.person || a.ally || a.tag === 'crew') return out;
  if (G.kind === 'citadel' && a.from && a.from.seed >= 0) {
    const r = G.save.lives?.[a.from.seed]; if (!r || !LIFE[r.id]) return out; const x = new Cx(a.from.seed, r);
    if (!r.end && r.at === 0) out.push({ t: 'How’s everybody at home?', tag: 'talk', run: async () => { const L = LIFE[r.id]!.call(x); if (x.is(a, 'a')) for (const t of L) await say(t); else { await say(`${x.n('a')}’s been trying to get hold of you.`); await say(`“${L[0]}” That’s what I was told to say. I’ve said it.`); } x.set('heard'); } });
    else if (r.end && r.end !== 'cut') out.push({ t: 'How’s everybody at home?', tag: 'talk', run: async () => { const L = LIFE[r.id]!.now(x, a); await say(L[S.day(G.save) % L.length]!); } });
    return out;
  }
  if (G.kind !== 'world') return out;
  for (const x of [...now, ...(G.save.lit.includes(G.seed) ? going().filter((q) => LIFE[q.r.id]!.anywhere && !now.some((n) => n.seed === q.seed)) : [])]) {
    const L = LIFE[x.r.id]!; if (x.r.end === 'cut') continue;
    if (asking(x, a)) out.push({ t: x.f('heard') ? 'You rang' : 'Is something the matter?', tag: 'quest', run: async () => { if (!x.f('heard')) for (const t of L.call(x)) await say(t); await L.start(x, a, say); x.set('heard'); x.go(1); G.toast(`${L.title} · added to your jobs`, 60); G.sfx('quest'); x.redo(); } });
    else if (x.r.end) { if (x.here && a.from?.seed === x.seed && !a.person.story) out.push({ t: 'How have things been?', tag: 'talk', run: async () => { const l = L.now(x, a); await say(l[(S.day(G.save) + spoke++) % l.length]!); } }); }
    else if (x.r.at >= 1 && L.topics && !a.person.story) out.push(...L.topics(x, a, say));
  }
  return out;
}
let spoke = 0;
const openTasks = (): Task[] => going().filter((x) => x.r.at >= 1 || x.f('heard')).map((x) => { const L = LIFE[x.r.id]!, seed = (x.r.at >= 1 ? L.seed?.(x) : undefined) ?? x.seed; return { id: `l:${x.seed}`, title: L.title, goal: x.r.at ? L.goal(x) : `See ${x.n('a')} in ${x.town}`, note: `${G.profile(seed).name} · ${seed}`, ready: false, seed, icon: 44, at: () => (x.r.at ? L.aim?.(x) : x.who('a') ?? x.door('a')) }; });

export function initLives(): void {
  calls.push(lifeCall, lineCall); more.push(openTasks);
  onCall.push((id) => { if (id.startsWith('n0|') && G.save.story.lines === 1) G.save.story.lines = 2; const m = /^l\|(\d+)$/.exec(id), r = m && G.save.lives?.[m[1]!]; if (r && m) { if (!r.at && !r.d.heard) r.d.heard = 1; if (!G.save.dialled.includes(Number(m[1]))) G.save.dialled.push(Number(m[1])); } });
  G.hooks.enter.push(arrive); G.hooks.tick.push(tick);
  G.hooks.end.push(() => { sweep(true); dropBeasts(); dropBand(); now = []; look = 0; busy = false; });
  const was = word.topics; word.topics = (a, say) => [...topics(a, say), ...was(a, say)];
  const keep = guarded.f; guarded.f = (p) => G.kind === 'world' && now.some((x) => !x.r.end && x.r.at >= 1 && (x.here && PARTS.some((k) => x.r.d[k] === p.id) || x.away && x.r.d.b2 === p.id) && !p.from) || keep(p);
  needed.f = (o) => going().some((x) => x.seed === o.seed && PARTS.some((k) => x.r.d[k] === o.id) || x.to === o.seed && x.r.d.b2 === o.id);
  const seen = manners.notice; manners.notice = (a) => { const x = G.kind === 'world' && a.person && !a.person.story && a.from?.seed === G.seed && Math.random() < 0.3 ? now.find((q) => q.here && q.r.end) : undefined, l = x ? LIFE[x.r.id]!.now(x, a).filter((t) => t.length < 46) : []; return l.length ? l[Math.floor(Math.random() * l.length)] : seen(a); };
  const mark = story.mark; story.mark = (p) => !p.from && now.some((x) => x.r.at === 0 && x.here && x.r.d.a === p.id) || !!mark?.(p);
  propHooks.push(async (p) => {
    if (p.tag !== 'board' || G.kind !== 'world') return false; const x = now.find((q) => q.here && !q.r.end && !q.r.at && !q.f('heard')); if (!x) return false;
    await tell(`Pinned to the board, in capitals, with ${x.n('a')}’s name at the bottom.`); await tell(`“${LIFE[x.r.id]!.call(x)[0]}”`); x.set('heard'); return false;
  });
}
