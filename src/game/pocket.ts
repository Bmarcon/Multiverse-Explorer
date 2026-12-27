// Bring it with you. Something wanders out of a door you’ve left ajar, and if you like the look of it you can fold it up and keep it.
// There are two ways to let it go. In a fight it goes for whatever’s nearest, and that might be you. For good, it changes the place you leave it in, and lodgers.ts knows how.
import { clamp, dist, TAU } from '../engine/math.ts';
import { ENEMIES } from '../content/enemies.ts';
import { LODGERS } from '../content/strays.ts';
import { UPGRADE } from '../content/weapons.ts';
import { BIOME_INFO, isListed, type WorldProfile } from '../world/profile.ts';
import type { Actor } from './actor.ts';
import { did } from './deeds.ts';
import { makeFoe, spent } from './foes.ts';
import { G, type Ajar } from './game.ts';
import { sideOf } from './ground.ts';
import { called } from './home.ts';
import { extraTargets } from './interact.ts';
import { living, water } from './lodgers.ts';
import * as S from './state.ts';
import { GOES, OPENS } from './wedge.ts';
import { hint } from '../story/lib.ts';

/** How long it’ll fight for you, more or less. How far off you put it down. How many of them there can be about at once. */
export const SPELL = 32, THROW = 92, CROWD = 2;
/** A bit more in it than one that lives here, or a camp would be the end of it. The small ones have the most to prove. */
const hardy = (id: string): number => clamp(98 / ENEMIES[id]!.hp, 1.5, 3);
export const nameOf = (id: string): string => ENEMIES[id]?.name ?? 'thing';

// ---- what lives over there -----------------------------------------------------------------------------------------
/** What might come through from this side of a world: whatever lives there. The ones that’ll settle down somewhere come more often, because they’re the nosy ones. */
export const locals = (biome: WorldProfile['biome']): [string, number][] => BIOME_INFO[biome].wild.filter((id) => !ENEMIES[id]!.human).map((id) => [id, LODGERS[id] ? 2.2 : 1]);
/** How likely one is to come through, by how bad it is over there. Nowhere peaceful ever sends anything. */
export const odds = (p: WorldProfile): number => (p.calm || p.secret || p.authored ? 0 : clamp(0.24 + p.danger * 0.05, 0, 0.72));
/** What the dial says about that, for somewhere you’ve been or can see that far into. */
export function company(n: number): string {
  const p = G.profile(n), k = odds(p); if (!k) return ''; const l = [...new Set([p.biome, ...(p.second ? [p.second] : [])].flatMap((b) => locals(b).sort((a, c) => c[1] - a[1]).slice(0, p.second ? 2 : 3).map(([id]) => nameOf(id))))];
  return `${k > 0.55 ? 'As often as not, something’ll follow it through' : k > 0.36 ? 'Something might follow it through' : 'Now and then something follows it through'}: ${l.slice(0, -1).join(', ')}${l.length > 1 ? ' or ' : ''}${l[l.length - 1]}.`;
}
const due = new WeakMap<Ajar, number>();
/** It’s been to a birthday. It comes through more often than not, and it comes through on your side. */
const jolly = (w: Ajar): boolean => w.does.includes('cheer') || w.does.includes('party');
const cheered = (w: Ajar): number => { const k = odds(G.profile(w.seed)); return k && jolly(w) ? Math.max(k, 0.9) : k; };
const strays = (): Actor[] => G.actors.filter((a) => a.stray !== undefined && !a.dead && !a.gone);
function puff(x: number, y: number, big = 1): void { G.addFx({ sprite: 'fx_12', x, y: y - 16, dur: 0.45, scale: 0.4 * big, grow: 1.2 }); for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 90; G.addFx({ x, y: y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, dur: 0.35 + Math.random() * 0.3, size: 2, color: i % 3 ? '#66ffe3' : '#ffffff' }); } }
/** Out it comes, and has a look round. That’s your chance, one way or the other. */
export function wander(w: Ajar): Actor | undefined {
  const p = G.profile(w.seed), a = Math.random() * TAU, q = G.map.nearestFree(w.x + Math.cos(a) * w.r * 0.45, w.y + Math.sin(a) * w.r * 0.4, 9), side = sideOf(w, q.x, q.y) === w.other && p.second ? p.second : p.biome;
  let k = Math.random() * locals(side).reduce((s, [, n]) => s + n, 0), id = locals(side)[0]![0]; for (const [i, n] of locals(side)) if ((k -= n) <= 0) { id = i; break; }
  const f = makeFoe(id, q.x, q.y, { tag: 'stray', danger: p.danger }); f.stray = w.seed; f.start('stun', 1.3); f.lostT = 1.6; f.face(G.player.x, G.player.y); f.emote(48, 1.2);
  if (jolly(w)) { f.glad = true; f.wild = SPELL; f.lostT = 0; f.emote(44, 1.6); }
  puff(q.x, q.y); G.sfx('portalOpen', q.x, q.y, 1.3); G.shake(2); G.toast(`Something’s come through · ${nameOf(id)}${f.glad ? ', and it’s had cake' : ''}`, UPGRADE.wedge!.icon); met(f); return f;
}
/** The first one gives you an idea. */
function met(a: Actor): void {
  const s = G.save, st = s.story; if (!st.plan_pocket) { st.plan_pocket = 1; G.waits.push({ t: 3.5, ok: () => { S.log(s, `Something followed a door through on ${G.seed}: a ${nameOf(a.def!.id)}. It isn’t properly here yet, so it’d fold up small. I’ve drawn a pocket for it.`); G.toast('An idea · Side Pocket. Build it at the bench', 31); } }); }
  if (S.pockets(s)) hint('pocket1', 'Fold it up, and walk over to it before it’s back, and you can keep it', UPGRADE.pocket!.icon);
}

// ---- folding one up ---------------------------------------------------------------------------------------------------
export const holding = (s = G.save): S.Kept[] => (s.pocket ?? []).filter((q) => !q.out);
/** Come through from somewhere else, folded, and hanging there for a moment. */
const ripe = (a: Actor): boolean => a.stray !== undefined && (a.away > 0 || !!a.glad) && !a.dead && !a.gone && !!a.def && !a.def.human && !a.elite;
export function keep(a: Actor): S.Kept | undefined {
  const s = G.save, room = S.pockets(s); if (!ripe(a) || !room) return undefined;
  const q: S.Kept = a.kept ?? { id: a.def!.id, from: a.stray!, lvl: a.level, hp: 1, day: S.day(s) }; q.hp = clamp(a.hp / a.maxHp, 0.05, 1); q.day = S.day(s); delete q.out; if (s.route && !a.kept) q.way = 1;
  const l = (s.pocket ?? []).filter((o) => o !== q), in_ = l.filter((o) => !o.out), old = in_.length >= room ? in_[0] : undefined; s.pocket = [...l, q];
  a.gone = true; a.away = 0; const p = G.player; for (let i = 0; i < 10; i++) G.addFx({ x: a.x + (p.x - a.x) * (i / 10), y: a.y - 16 + (p.y - a.y) * (i / 10), dur: 0.2 + i * 0.03, size: 3, color: '#66ffe3' });
  G.sfx('fold'); G.float(p.x, p.y - 50, `${nameOf(q.id)} folded up`, '#9ff5e4', true); a.kept = undefined;
  if (old) { release(old, a.x, a.y); G.toast(`The ${nameOf(old.id)} had to come out`, UPGRADE.pocket!.icon); }
  hint('pocket2', 'It’s in the gun. Open the dial to let it out again', UPGRADE.pocket!.icon); return q;
}

// ---- letting it out ---------------------------------------------------------------------------------------------------------
/** It’s had some sleep. A third of the way back for every day it’s been in there. */
export const health = (q: S.Kept, s = G.save): number => clamp(q.hp + Math.max(0, S.day(s) - q.day) * 0.34, 0.05, 1);
function release(q: S.Kept, x: number, y: number): Actor {
  const at = G.map.nearestFree(x, y, 9), a = makeFoe(q.id, at.x, at.y, { tag: 'stray', danger: q.lvl }), hp = health(q);
  a.stray = q.from; a.kept = q; a.wild = SPELL; a.maxHp = Math.round(a.maxHp * hardy(q.id)); a.hp = Math.max(1, Math.round(a.maxHp * hp)); q.out = 1; q.hp = hp; q.day = S.day(G.save); a.start('stun', 0.8); a.cd = 0.3;
  a.onDeath = () => { drop(q); G.toast(`You’ve lost the ${nameOf(q.id)}`, 45); };
  puff(at.x, at.y, 1.4); G.sfx('unfold', at.x, at.y); G.shake(3); return a;
}
const drop = (q: S.Kept): void => { const s = G.save; s.pocket = (s.pocket ?? []).filter((o) => o !== q); if (!s.pocket.length) delete s.pocket; };
/** Why it can’t come out here, if it can’t. */
export function stuck(): string | undefined { return G.kind !== 'world' ? (G.kind === 'garage' ? 'Not in the garage' : G.kind === 'citadel' ? 'Not in the Citadel' : 'Only outside') : G.d?.flags.norecall || G.save.story.siege && G.seed === 3 ? 'Not now' : strays().length > CROWD ? 'There are enough of them out already' : undefined; }
/** Throws it down in front of you. Stand back. */
export function letOut(i: number): Actor | undefined {
  const q = holding()[i], no = stuck(); if (!q || no) { G.sfx('uiBad'); if (no) G.toast(no, 62); return undefined; }
  const p = G.player, k = Math.hypot(p.fx, p.fy) || 1; let x = p.x, y = p.y; for (let d = THROW; d > 20; d -= 12) { x = p.x + (p.fx / k) * d; y = p.y + (p.fy / k) * d; if (!G.map.blocked(x, y, 9) && G.map.clear(p.x, p.y, x, y)) break; }
  if (p.act === 'idle') p.start('shoot', 0.25); const a = release(q, x, y); hint('pocket3', 'It goes for whatever’s nearest. Make sure that isn’t you', UPGRADE.pocket!.icon); return a;
}
/** Had enough. It’s forgotten what all that was about, and that includes you. */
function enough(a: Actor): void { a.aggro = false; a.lostT = 2.6; a.act = 'idle'; a.queue.length = 0; a.homeX = a.x; a.homeY = a.y; a.emote(a.glad ? 44 : 49, 1.8); G.teles = G.teles.filter((t) => t.by !== a); if (dist(a.x, a.y, G.player.x, G.player.y) < 420) G.toast(`The ${nameOf(a.def!.id)}’s had enough. ${a.glad ? 'It’s still pleased to see you' : 'Fold it up, or keep out of its way'}`, UPGRADE.pocket!.icon); }

// ---- letting it go ------------------------------------------------------------------------------------------------------------
/** Why it wouldn’t stay here, if it wouldn’t. */
export function unsettled(id: string): string | undefined {
  const p = G.prof; if (G.kind !== 'world' || !p || !G.d) return 'Only out in a world'; if (!LODGERS[id]) return 'It’s no good at staying anywhere'; if (p.authored || p.secret || p.rare || isListed(G.seed) || G.seed === G.save.zero || G.d.flags.quiet) return 'It won’t settle here';
  const l = living(); if (l) return l.id === id ? 'There’s one here already' : `The ${nameOf(l.id)} wouldn’t have it`; if (id === 'angler' && !shore()) return 'It wants deep water'; if (BIOME_INFO[p.biome].wild.includes(id)) return 'There are plenty here already'; return undefined;
}
/** The nearest bit of real water to here, and somewhere to stand next to it. */
export function shore(x = G.player.x, y = G.player.y, far = 1400): { x: number; y: number; wx: number; wy: number } | undefined {
  const m = G.map; for (let r = 24; r < far; r += 24) for (let i = 0, n = Math.max(8, Math.floor(r / 14)); i < n; i++) { const a = (i / n) * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (X < 60 || Y < 60 || X > m.pw - 60 || Y > m.ph - 60 || !m.wet(X, Y) || !m.wet(X + 20, Y) || !m.wet(X - 20, Y) || !m.wet(X, Y + 20) || !m.wet(X, Y - 20)) continue; const q = m.nearestFree(X, Y, 10); if (dist(q.x, q.y, X, Y) < 90) return { x: q.x, y: q.y, wx: X, wy: Y }; }
  return undefined;
}
/** Off it goes. You’ll see what comes of it in a day or two. */
export async function letGo(i: number): Promise<boolean> {
  const s = G.save, q = holding()[i], no = q ? unsettled(q.id) : 'Nothing there'; if (!q || no) { G.sfx('uiBad'); if (no) G.toast(no, 62); return false; }
  const L = LODGERS[q.id]!, p = G.player, at = G.map.nearestFree(p.x + p.fx * 56, p.y + p.fy * 46, 9), a = makeFoe(q.id, at.x, at.y, { tag: 'stray', danger: 1 }); a.team = 'folk'; a.def = undefined; a.human = false; a.mode = 'script'; a.r = ENEMIES[q.id]!.r; a.hover = ENEMIES[q.id]!.hover ?? 0;
  drop(q); did(s, G.seed, 'loose', q.id); s.story.let = Number(s.story.let ?? 0) + 1; puff(at.x, at.y, 1.4); G.sfx('unfold', at.x, at.y); a.face(p.x, p.y);
  S.log(s, `Let the ${nameOf(q.id)} go on ${G.seed}, ${called(G.seed)}.${q.won ? ` It had seen off ${q.won} for me.` : ''}`); G.persist(false);
  await G.ui.say(null, L.off); G.ui.endTalk();
  const an = Math.atan2(at.y - G.map.centre.y, at.x - G.map.centre.x), far = G.map.nearestFree(at.x + Math.cos(an) * 240, at.y + Math.sin(an) * 200, 10); a.line = 0; a.script = { x: far.x, y: far.y, speed: Math.max(70, ENEMIES[q.id]!.speed), done: () => { puff(a.x, a.y, 0.6); a.gone = true; } }; G.waits.push({ t: 5, ok: () => { a.gone = true; } });
  G.toast('Come back in a few days and see', 62); return true;
}
/** What the dial does with one: straight out in a fight, and otherwise it asks. */
export async function handle(i: number): Promise<void> {
  const q = holding()[i]; if (!q) return; if (G.inCombat()) { letOut(i); return; } if (G.busy) return; G.busy++; let go = -1;
  try {
    const L = LODGERS[q.id], seen = Number(G.save.story['let:' + q.id] ?? 0) >= 2, no = unsettled(q.id), out = stuck();
    go = await G.ui.choose([{ t: 'Let it out for a fight', tag: 'fear', off: out }, { t: 'Let it go here for good', tag: 'heart', off: no }, { t: 'Leave it where it is', tag: 'bye' }], `${L ? (seen ? L.does : L.hunch) : 'It’s a fighter. It wouldn’t know what to do with a home.'} It goes for whatever’s nearest, for half a minute or so.`);
  } finally { G.ui.endTalk(); G.busy--; }
  if (go === 0) letOut(i); else if (go === 1) await letGo(i);
}

// ---- every frame ------------------------------------------------------------------------------------------------------------------
let look = 0;
function tick(dt: number): void {
  const s = G.save; if (!s) return; if (s.pocket && !s.route) for (const q of s.pocket) delete q.way;
  if (G.kind === 'garage' || G.kind === 'citadel') left(); if (G.busy || G.dead || G.kind !== 'world') return;
  for (const w of G.ajar) {
    if (!due.has(w)) due.set(w, Math.random() < cheered(w) ? OPENS + 2.2 + Math.random() * (jolly(w) ? 3.5 : Math.max(1, w.life * 0.55 - GOES)) : Infinity);  // friends don’t hang about
    if (w.t >= due.get(w)! && w.k >= 1) { due.set(w, Infinity); if (strays().length < CROWD) wander(w); }
  }
  if ((look -= dt) > 0) return; look = 0.7;
  // One that’s got away from you goes and finds somewhere of its own.
  for (const a of strays()) if (!a.wild && !a.away && dist(a.x, a.y, G.player.x, G.player.y) > 820) { a.gone = true; if (a.kept) { drop(a.kept); G.toast(`The ${nameOf(a.def?.id ?? '')}’s gone`, 45); } }
}
/** You’ve gone somewhere else and it hasn’t. */
function left(): void { const l = (G.save.pocket ?? []).filter((q) => q.out); if (!l.length) return; for (const q of l) drop(q); G.toast(`You’ve left the ${nameOf(l[0]!.id)} behind`, 45); }
export function initPocket(): void {
  G.hooks.tick.push(tick); G.hooks.enter.push(left); water.f = shore; spent.f = enough;
  extraTargets.push((see) => { const room = S.pockets(G.save); if (!room || G.kind !== 'world') return; for (const a of G.actors) if (ripe(a)) { const full = !a.kept && holding().length >= room; see(a.x, a.y, 74, () => (G.target = { label: full ? `Swap the ${nameOf(holding()[0]!.id)} for it` : `Keep the ${nameOf(a.def!.id)}`, run: () => { keep(a); } }), -90); } });
}
