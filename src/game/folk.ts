// Everyone who is not simply an enemy: neighbours, companions, the dog, and animals minding their own business.
import { damp, dist, TAU } from '../engine/math.ts';
import { CHATTER, CHATTER_PLAYER, CHATTER_RIVAL, FIGHT_LINES, FLEE_LINES, HUSHED, NOTICE, type Exchange } from '../content/voices.ts';
import type { Happening } from '../content/company.ts';
import type { GameMap } from '../world/map.ts';
import { makePeople, steady, suit, type Person } from '../world/people.ts';
import type { WorldProfile } from '../world/profile.ts';
import { Actor, move } from './actor.ts';
import { gust } from './ambient.ts';
import { hurt, statuses, shoot } from './combat.ts';
import { folkDef } from './foes.ts';
import { did } from './deeds.ts';
import { FIRM, grip } from './footing.ts';
import { fleet, leaks } from './ground.ts';
import { pace } from './pace.ts';
import { turned } from './wane.ts';
import { G } from './game.ts';
import { closeFor } from './quests.ts';
import * as S from './state.ts';

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const speaker = (a: Actor) => ({ name: a.person?.name ?? '???', portrait: a.person?.portrait ?? a.sprite, pitch: a.person?.pitch ?? 1, actor: a });
export const fill = (t: string) => t.replaceAll('{n}', G.save.name);

/** Who lives in an ordinary town. Where you’d met them before names were matched to faces, they’re as you left them. */
export function townsfolk(p: WorldProfile, m: GameMap): Person[] { const l = steady(makePeople(p, m), G.save.zero); return G.save.worlds[p.seed]?.flags.named ? l : suit(l); }
export function makeFolk(p: Person, x = p.x, y = p.y): Actor {
  const a = new Actor('folk', p.sprite, x, y);
  a.person = p;
  a.from = p.from ?? S.origin(G.save, G.seed, p.id);
  a.mem = S.mem(a.from.seed === G.seed ? G.d! : S.delta(G.save, a.from.seed), a.from.id);
  a.hue = p.hue ?? 0;
  a.maxHp = a.hp = 40 + p.danger * 9;
  a.still = !!p.still;
  a.fx = Math.random() < 0.5 ? -0.8 : 0.8; a.fy = 0.6;
  a.modeT = Math.random() * 3;
  a.noticed = 2 + Math.random() * 2;
  a.scale = p.job === 'child' ? 0.86 : 1;
  return a;
}
export function makeCompanion(c: S.Companion, x: number, y: number): Actor {
  const a = new Actor('player', c.sprite, x, y);
  a.person = { id: c.id, name: c.name, species: c.species as Person['species'], sprite: c.sprite, portrait: c.portrait, job: c.job, traits: c.traits as Person['traits'], danger: c.danger, home: 0, x, y, ties: [], likes: [], pitch: c.pitch, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: false, canJoin: true, story: c.story };
  a.from = { seed: c.seed, id: c.id };
  a.mem = S.mem(S.delta(G.save, c.seed), c.id);
  a.ally = true; a.mode = 'follow'; a.hue = c.hue ?? 0;
  a.maxHp = a.hp = 70 + c.danger * 14 + S.renown(G.save) * 8;
  a.level = c.danger;
  return a;
}
export function makeDog(sprite: string, x: number, y: number): Actor {
  const a = new Actor('player', sprite, x, y);
  a.pet = true; a.human = false; a.mode = 'follow'; a.r = 8; a.maxHp = a.hp = 80;
  return a;
}
export const activeCompanion = () => G.actors.find((a) => a.ally && !a.gone);
export const dog = () => G.actors.find((a) => a.pet && !a.gone && a.tag !== 'critter');
/** Whether somebody has lost their voice. The clinic is where the Quiet cannot get in, and travellers bring their own. */
export const hushed = (a: Actor): boolean => !!a.person?.quiet || !!G.d?.flags.quiet && !!a.person && !a.ally && a.tag !== 'crew' && !['ilse', 'pip'].includes(a.person.story ?? '');
const BREATHS = HUSHED.filter((t) => !t.startsWith('('));
/** Speech has just come back, or just gone: nobody should be left holding half a sentence. */
export function clearBubbles(): void { for (const a of [...G.actors, ...(G.outside?.actors ?? [])]) if (a.person) a.bubble = undefined; chats.clear(); }
/** Nobody here’s been to bed in years. ideas.ts knows where. */
export const late = { f: (): boolean => false };
export const abed = (): boolean => (G.hour >= 22 || G.hour < 6) && !late.f();
const bed = () => abed() && G.kind === 'world';

/** Something the person walking with you may want to remark on. True if they will. */
export const witness = { f: (_on: Happening, _x?: string): boolean => false };
/** While two people at home are having a conversation worth hearing, nobody else starts one. */
export const hearing = { on: false };
/** People with a story have better things to say at home than what anybody says over a fence. */
const idler = (a: Actor) => !(G.kind === 'garage' && a.person?.story);
/** Something’s opened in the ground that they’d rather not stand in. wedge.ts knows. */
export const ring = { f: (_a: Actor, _dt: number): boolean => false, /** Something’s about to land on your own lot, and they’d rather it didn’t. */ duck: (_a: Actor, _dt: number): boolean => false };
/** How a whole place has come to feel about you can overrule what one person was going to do. Says true when it has. */
export const manners = { f: (_a: Actor, _d: number, _dt: number): boolean => false, notice: (_a: Actor): string | undefined => undefined };
/** What a person feels about you, after the world has had its say. */
export function tierOf(a: Actor) { return S.tier(a.mem!); }

// ---- harm ----------------------------------------------------------------------------------
export function witnesses(x: number, y: number, not?: Actor): Actor[] { return G.actors.filter((a) => a !== not && a.person && a.team === 'folk' && !a.dead && !a.hidden && a.mode !== 'inside' && dist(a.x, a.y, x, y) < 270 && G.map.clear(a.x, a.y, x, y)); }
/** Somebody the story still cannot do without. They will not be drawn into a fight, whoever starts it. */
export const guarded = { f: (_p: Person): boolean => false };
export function provoke(a: Actor): void {
  if (a.team === 'foe' || !a.person || guarded.f(a.person)) return;
  a.team = 'foe';
  a.def = folkDef(a.person);
  a.level = 5;
  a.aggro = true; a.lostT = 0; a.cd = 0.6; a.homeX = a.x; a.homeY = a.y;
  a.mode = 'idle';
  a.say(unheard(FIGHT_LINES, (q) => q), 1.8);
  a.onDeath = () => folkDeath(a);
}
function folkDeath(a: Actor): void {
  const m = a.mem!, p = a.person!;
  m.dead = true;
  did(G.save, G.seed, 'kill', p.id);
  G.save.heat += 2;
  G.fame(Math.round(p.danger * 0.8));
  S.log(G.save, `I killed ${p.name} in ${G.prof?.name ?? 'the Citadel'}.`);
  G.toast(`${p.name} is dead for good`, 52);
  closeFor(a.from ?? { seed: G.seed, id: p.id });
  for (const t of p.ties) { const o = G.people.find((q) => q.id === t.to); if (!o) continue; const k = S.mem(G.d!, o.id); if (t.kind === 'rival') continue; k.rel = Math.min(k.rel - 45, -55); k.grudge = true; k.locked = true; }
  for (const w of witnesses(a.x, a.y, a)) { S.addRel(w.mem!, -30); w.mem!.fear = Math.min(100, w.mem!.fear + 40); w.mem!.saw = (w.mem!.saw ?? 0) + 1; flee(w, 4); }
}
export function flee(a: Actor, t: number): void { if (a.still || a.team !== 'folk') return; a.mode = 'flee'; a.modeT = t; a.partner = undefined; if (Math.random() < 0.6) a.say(unheard(FLEE_LINES, (q) => q), 1.6, 50); }
/** You swung first. Everyone who can see it will have an opinion. */
export function assault(a: Actor): void {
  const m = a.mem!, p = a.person!;
  did(G.save, G.seed, 'attack', p.id);
  S.addRel(m, -30); m.grudge = true; m.fear = Math.min(100, m.fear + 12);
  if (m.rel < -20) m.locked = true;
  for (const w of witnesses(a.x, a.y, a)) {
    const tie = w.person!.ties.find((t) => t.to === p.id);
    S.addRel(w.mem!, tie?.kind === 'rival' ? 0 : -8);
    w.mem!.saw = (w.mem!.saw ?? 0) + 1;
    if (w.person!.danger >= 5 && tie && tie.kind !== 'rival') provoke(w); else flee(w, 3);
  }
  if (p.danger >= 2) provoke(a); else flee(a, 6);
}
/** Nothing they had already started will still land. */
function calm(a: Actor): void { a.act = 'idle'; a.strike = undefined; a.queue = []; a.dashing = false; a.aggro = false; a.enraged = false; a.vx = a.vy = 0; a.st = {}; a.pin = a.expose = 0; a.lure = undefined; }
/** You let them go. That settles it: they are a neighbour again, and only a new fight would make it otherwise. */
export function spare(a: Actor): void {
  if (!a.yielded) return;
  a.yielded = false; a.team = 'folk'; a.def = undefined; a.onDeath = undefined; a.mode = 'idle'; a.modeT = 4; calm(a);
  a.hp = Math.max(a.hp, a.maxHp * 0.5); a.mem!.grudge = false; S.addRel(a.mem!, 6);
  did(G.save, G.seed, 'spare', a.person!.id);
}
/** Beaten people yield once. Finishing them is a choice, and it is remembered as one. */
export function checkYield(a: Actor): void {
  if (a.team !== 'foe' || !a.person || a.yielded || a.dead || a.hp > a.maxHp * 0.25) return;
  a.yielded = true;
  a.team = 'folk'; a.def = undefined; a.mode = 'idle'; a.modeT = 6; calm(a);
  a.mem!.fear = 100; a.mem!.grudge = true;
  a.say('Enough! Hands up!', 3, 50);
  a.hp = Math.max(a.hp, a.maxHp * 0.1);
  G.fame(a.person.danger);
}

// ---- walking about -----------------------------------------------------------------------------
export function walk(a: Actor, x: number, y: number, sp: number, dt: number, slack = 5): boolean {
  const d = dist(a.x, a.y, x, y);
  if (d < slack) { a.moving = false; return true; }
  if ((a.ally || a.pet) && leaks(a.x, a.y)) sp *= Math.max(1, fleet(a));
  const dx = (x - a.x) / d, dy = (y - a.y) / d, ox = a.x, oy = a.y;
  // On ice you go where you were going, and then, after a bit, where you meant to.
  const g = grip(a) * (a.ally || a.pet ? 1.7 : 1); if (g < FIRM) { a.vx = damp(a.vx, dx * sp, g, dt); a.vy = damp(a.vy, dy * sp, g, dt); }
  let ok = g < FIRM ? move(G.map, a, a.vx * dt, a.vy * dt) : move(G.map, a, dx * sp * dt, dy * sp * dt);
  if (!ok && Math.hypot(a.x - ox, a.y - oy) < sp * dt * 0.4) { const s = a.id % 2 ? 1 : -1; ok = move(G.map, a, -dy * s * sp * dt, dx * s * sp * dt); a.line += dt; } else a.line = Math.max(0, a.line - dt * 0.5);
  a.fx = damp(a.fx, dx, 10, dt); a.fy = damp(a.fy, dy, 10, dt);
  a.moving = true; a.moveT += (dt * sp) / 62;
  return false;
}
const HOME = () => G.kind === 'world';
/** They’ve stopped walking. Their feet haven’t. */
function coast(a: Actor, dt: number): void { const g = grip(a); if (g >= FIRM || a.moving) { if (g >= FIRM) a.vx = a.vy = 0; return; } a.vx = damp(a.vx, 0, g, dt); a.vy = damp(a.vy, 0, g, dt); if (Math.hypot(a.vx, a.vy) < 3) a.vx = a.vy = 0; else move(G.map, a, a.vx * dt, a.vy * dt); }

export function updateFolk(real: number): void {
  const p = G.player, night = bed(), talking = G.talking, wild = HOME() && gust.v > 0.12;
  for (const a of G.actors) {
    if (a.gone || a === p) continue;
    if (a.team === 'foe') { if (a.person) checkYield(a); continue; }
    // Stood where you left them, in the middle of whatever it was. What they were saying carries on, and so does anybody who’s talking to you.
    const dt = a.script || a === talking || a.mode === 'script' ? real : real * pace(a);
    if (dt < real * 0.02) { if (a.bubble && (a.bubble.t += real) > a.bubble.dur) a.bubble = undefined; continue; }
    a.t += dt;
    a.flash = Math.max(0, a.flash - dt);
    a.hurtT = Math.max(0, a.hurtT - dt * 0.4);
    a.hop = Math.max(0, a.hop - dt);
    if (a.bubble) { a.bubble.t += dt; if (a.bubble.t > a.bubble.dur) a.bubble = undefined; }
    if (a.dead) { a.modeT += dt; if (a.modeT > 0.6) a.gone = true; continue; }
    if (a.script) { const s = a.script; if (walk(a, s.x, s.y, s.speed, dt, 6) || a.line > 2.5) { a.moving = false; a.script = undefined; a.line = 0; s.done(); } continue; }
    if (a.mode === 'script') { a.moving = false; continue; }
    if (a.vx || a.vy) coast(a, dt);
    if (a.ally || a.pet) { follower(a, dt); continue; }
    if (a.passive) { animal(a, dt); continue; }
    if (!a.person) continue;
    const m = a.mem!, d = dist(a.x, a.y, p.x, p.y);
    if (a === talking) { a.moving = false; a.face(p.x, p.y); continue; }
    if (d > 760) { if (a.mode === 'chat') endChat(a); a.moving = false; if (a.mode !== 'inside' && (!night && !wild || a.still)) continue; }
    a.modeT -= dt; a.noticed -= dt;
    // Bedtime, or weather you would not leave a dog out in. Walk to the door if you can be seen doing it.
    if (HOME() && !a.still && a.person.job !== 'guard' && G.map.buildings.length) {
      const b = G.map.buildings[a.person.home];
      if ((night || wild) && b && a.mode !== 'inside') {
        a.partner = undefined;
        if (d > 420 || walk(a, b.doorX, b.doorY, wild ? 84 : 44, dt, 14) || a.line > 4) { a.mode = 'inside'; a.hidden = true; a.moving = false; }
        continue;
      }
      if (!night && !wild && a.mode === 'inside' && b) { a.mode = 'idle'; a.hidden = false; a.x = b.doorX; a.y = b.doorY + 8; a.modeT = Math.random() * 4; }
    }
    if (a.mode === 'inside') continue;
    if (a.mode === 'flee') { const dx = a.x - p.x, dy = a.y - p.y, k = Math.hypot(dx, dy) || 1; walk(a, a.x + (dx / k) * 80, a.y + (dy / k) * 80, 96, dt); if (a.modeT <= 0) { a.mode = 'idle'; a.modeT = 2; } continue; }
    if (G.ajar.length && !G.busy && ring.f(a, dt)) { if (a.mode === 'chat') endChat(a); continue; }
    // Trouble nearby: stand well back, or help if you are liked and they are able.
    if (G.combatT > 0 && G.kind === 'world') {
      const near = G.actors.find((q) => q.team === 'foe' && !q.dead && q.aggro && dist(q.x, q.y, a.x, a.y) < 150);
      if (near && !near.person) {
        if (a.person.danger >= 5 && m.rel > -10) { helpFight(a, near, dt); continue; }
        if (!a.still) { a.mode = 'flee'; a.modeT = 1.4; continue; }
      }
    }
    if (!G.busy && manners.f(a, d, dt)) continue;
    // Look up when somebody comes over.
    if (d < 92 && !G.busy) {
      const t = S.tier(m);
      if (a.noticed <= 0 && !G.inCombat() && !hearing.on) {
        a.noticed = 14 + Math.random() * 14;
        const line = hushed(a) ? pick(BREATHS) : manners.notice(a) ?? (a.person.greet?.length && Math.random() < 0.6 ? pick(a.person.greet) : unheard(NOTICE[t], (q) => q));
        a.say(fill(line), 2.2, t === 'bound' || t === 'trusted' ? 44 : t === 'hostile' ? 46 : m.met ? undefined : 48);
        const o = a.partner; if (o && a.mode === 'chat') { o.noticed = 6; }
      }
      if (d < 64 && a.mode !== 'chat') { a.moving = false; a.fx = damp(a.fx, (p.x - a.x) / (d + 1), 8, dt); a.fy = damp(a.fy, (p.y - a.y) / (d + 1), 8, dt); continue; }
    }
    if (a.mode === 'chat') { chat(a, dt); continue; }
    if (a.still) { a.moving = false; if (a.modeT <= 0) { a.modeT = 2 + Math.random() * 4; const q = idler(a) && !hearing.on ? nearestTalker(a, 120) : undefined; if (q) startChat(a, q); else if (Math.random() < 0.5) { a.fx = Math.random() * 2 - 1; a.fy = Math.random(); } } continue; }
    if (a.mode === 'wander' && a.goal) { if (walk(a, a.goal.x, a.goal.y, 34, dt) || a.modeT <= 0 || a.line > 1) { a.mode = 'idle'; a.line = 0; a.modeT = 1.5 + Math.random() * 4; } continue; }
    a.moving = false;
    if (a.modeT <= 0) {
      const q = Math.random() < 0.62 ? nearestTalker(a, 230) : undefined;
      if (q) startChat(a, q);
      else { const an = Math.random() * TAU, r = 20 + Math.random() * 74, g = { x: a.person.x + Math.cos(an) * r, y: a.person.y + Math.sin(an) * r * 0.8 }; if (!G.map.blocked(g.x, g.y, 8)) { a.goal = g; a.mode = 'wander'; a.modeT = 6; } else a.modeT = 0.4; }
    }
  }
}

// ---- small talk between other people ---------------------------------------------------------------
function nearestTalker(a: Actor, r: number): Actor | undefined {
  const l = G.actors.filter((q) => q !== a && q.person && q.team === 'folk' && !q.dead && !q.partner && idler(q) && (q.mode === 'idle' || q.mode === 'wander') && dist(q.x, q.y, a.x, a.y) < r && q.y > 0);
  l.sort((x, y) => (a.person!.ties.some((t) => t.to === y.person!.id) ? 1 : 0) - (a.person!.ties.some((t) => t.to === x.person!.id) ? 1 : 0) || dist(x.x, x.y, a.x, a.y) - dist(y.x, y.y, a.x, a.y));
  return l[0];
}
function startChat(a: Actor, b: Actor): void {
  a.mode = b.mode = 'chat'; a.partner = b; b.partner = a; a.phase = 0; b.phase = -1; a.modeT = 9; b.modeT = 9;
  const tie = a.person!.ties.find((t) => t.to === b.person!.id), hush = hushed(a) || hushed(b);
  const about = a.mem!.sided || b.mem!.sided ? CHATTER_PLAYER.side : a.mem!.rel > 25 || b.mem!.rel > 25 ? CHATTER_PLAYER.good : a.mem!.rel < -25 || b.mem!.rel < -25 ? CHATTER_PLAYER.bad : null;
  const pool: readonly Exchange[] = hush ? [['…', '…']] : tie?.kind === 'rival' ? CHATTER_RIVAL : about && Math.random() < 0.4 ? about : CHATTER;
  const l = unheard(pool, (q) => q[0]);
  chats.set(a.id, [l, tie?.kind === 'rival' ? 46 : tie?.kind === 'sweet' ? 44 : 51]);
}
const chats = new Map<number, [readonly string[], number]>();
/** Picks something nobody has said for a while. In a crowd, the same joke twice in a minute is worse than no joke. */
const lately: string[] = [];
export function unheard<T>(l: readonly T[], key: (q: T) => string): T {
  const fresh = l.filter((q) => !lately.includes(key(q))), old = fresh.length ? fresh : [...l].sort((a, b) => lately.indexOf(key(a)) - lately.indexOf(key(b))).slice(0, Math.max(1, l.length >> 2)), q = pick(old), k = key(q), at = lately.indexOf(k);
  if (at >= 0) lately.splice(at, 1); lately.push(k); if (lately.length > 24) lately.shift(); return q;
}
function endChat(a: Actor): void { const b = a.partner; for (const q of [a, b]) if (q) { q.partner = undefined; if (q.mode === 'chat') q.mode = 'idle'; q.modeT = 4 + Math.random() * 8; } chats.delete(a.id); }
function chat(a: Actor, dt: number): void {
  const b = a.partner;
  if (!b || b.dead || b.mode !== 'chat' || b.team !== 'folk') { a.partner = undefined; a.mode = 'idle'; a.modeT = 2; return; }
  const d = dist(a.x, a.y, b.x, b.y), p = G.player;
  if (d > 40 && !(a.still && b.still) && a.phase < 1 && b.phase < 1) {
    if (!a.still && !(d < 60 && a.phase < 0)) walk(a, b.x + (a.x > b.x ? 34 : -34), b.y + 2, 40, dt);
    else { a.moving = false; a.face(b.x, b.y); }
    if (a.modeT < 1 || a.line > 1.5) { a.line = 0; endChat(a); }
    return;
  }
  a.moving = false;
  // Both turn to you if you walk right up, then go back to each other.
  const pd = dist(a.x, a.y, p.x, p.y), look = pd < 58 && a.noticed > 11;
  const tx = look ? p.x : b.x, ty = look ? p.y : b.y, q = Math.hypot(tx - a.x, ty - a.y) || 1;
  a.fx = damp(a.fx, (tx - a.x) / q, 10, dt); a.fy = damp(a.fy, (ty - a.y) / q, 10, dt);
  if (a.phase < 0) return;
  const c = chats.get(a.id);
  if (!c) { endChat(a); return; }
  // Turn about: opener, answer, and sometimes a last word. Then a look, and off they go.
  const [l, face] = c;
  if (a.phase === 0 || a.modeT <= 0 && a.phase < l.length) { const k = a.phase++; a.modeT = 2.9; (k % 2 ? b : a).say(l[k]!, 2.6); }
  else if (a.modeT <= 0 && a.phase === l.length) { a.phase = 9; a.modeT = 1.6; (Math.random() < 0.5 ? a : b).emote(face, 1.4); }
  else if (a.modeT <= 0) endChat(a);
}
function helpFight(a: Actor, f: Actor, dt: number): void {
  a.cd -= dt;
  const d = dist(a.x, a.y, f.x, f.y);
  a.face(f.x, f.y);
  if (d > 34 + f.r) walk(a, f.x, f.y, 70, dt, 20);
  else { a.moving = false; if (a.cd <= 0) { a.cd = 1.1; a.start('light', 0.3); hurt(f, 5 + a.person!.danger * 1.6, { kx: a.fx * 80, ky: a.fy * 80 }); G.swoosh(a, 36, 1.5, '#ffe9b8'); } }
  if (a.act !== 'idle') { a.actT += dt; if (a.actT > a.actDur) a.act = 'idle'; }
}

// ---- companions and the dog -------------------------------------------------------------------------
/** Crumb has somewhere to be. Says true when it has moved her. */
export const nose = { f: (_a: Actor, _dt: number): boolean => false };
function follower(a: Actor, dt: number): void {
  const p = G.player, d = dist(a.x, a.y, p.x, p.y);
  statuses(a, dt);
  if (a.downT > 0) { a.downT -= dt * (G.wears('knot') ? 2 : 1); a.moving = false; if (a.downT <= 0 || !G.inCombat() && a.downT < 9) { a.downT = 0; a.hp = a.maxHp * 0.5; a.say(a.pet ? '' : 'I’ve got my feet.', 1.6, a.pet ? 44 : 50); } return; }
  if (!G.inCombat()) a.hp = Math.min(a.maxHp, a.hp + dt * 6);
  if (G.ajar.length && !G.busy && ring.duck(a, dt)) return;
  if (a.pet && nose.f(a, dt)) return;
  if (d > 420) { const q = G.map.nearestFree(p.x - p.fx * 30, p.y - p.fy * 30, 7); a.x = q.x; a.y = q.y; return; }
  a.cd -= dt;
  if (a.act !== 'idle') { a.actT += dt; if (a.actT > a.actDur) a.act = 'idle'; }
  let f: Actor | undefined, fd = Infinity;
  if (G.inCombat()) for (const q of G.actors) if (q.team === 'foe' && !q.dead && q.aggro && !q.hidden && !(q.hp < q.maxHp && turned(q))) { const k = dist(q.x, q.y, a.x, a.y) + dist(q.x, q.y, p.x, p.y) * 0.4; if (k < fd && k < 330) { fd = k; f = q; } }
  if (f && !G.busy) {
    const e = dist(a.x, a.y, f.x, f.y), gun = !a.pet && ['guard', 'hunter', 'smith', 'drifter'].includes(a.person!.job), reach = gun ? 150 : 26 + f.r;
    a.face(f.x, f.y);
    if (e > reach || (gun && !G.map.clear(a.x, a.y, f.x, f.y))) walk(a, f.x, f.y, a.pet ? 128 : 100, dt, reach - 4);
    else {
      a.moving = false;
      if (a.cd <= 0) {
        const dmg = a.pet ? (6 + S.renown(G.save) * 1.5) * (G.wears('whistle') ? 3 : 1) : (7 + a.level * 2 + S.renown(G.save)) * (G.wears('knot') ? 1.4 : 1) * (a.tag !== 'critter' && !!a.from && !!S.crewAt(G.save, a.from)?.gift ? 1.35 : 1);
        a.cd = a.pet ? 1 : gun ? 0.95 : 0.8;
        a.start('light', 0.25);
        if (gun) { shoot({ x: a.x + a.fx * 14, y: a.y + a.fy * 8, ang: Math.atan2(f.y - a.y, f.x - a.x), speed: 340, life: 0.9, dmg, team: 'player', sprite: 14, from: a, tint: '#ffe9b8' }); G.sfx('shoot', a.x, a.y, 1.2); }
        else { hurt(f, dmg, { from: a, kx: a.fx * 90, ky: a.fy * 90 }); if (a.pet) G.sfx('bark', a.x, a.y); else G.swoosh(a, 36, 1.5, '#ffe9b8'); }
      }
    }
    return;
  }
  const want = a.tag === 'critter' ? 62 : a.pet ? 34 : 50;
  if (d > want + 16) {
    const sp = d > 170 ? 178 : d > 90 ? 122 : 88;
    const straight = G.map.clear(a.x, a.y, p.x, p.y), q = straight ? null : G.flow?.dir(a.x, a.y);
    if (q) walk(a, a.x + q.x * 24, a.y + q.y * 24, sp, dt, 1); else walk(a, p.x, p.y, sp, dt, want);
    if (a.line > 2.5) { a.line = 0; const f2 = G.map.nearestFree(p.x - p.fx * 26, p.y - p.fy * 26, 7); a.x = f2.x; a.y = f2.y; }
  } else {
    a.moving = false;
    if (d < 60) { a.fx = damp(a.fx, (p.x - a.x) / (d + 1), 4, dt); a.fy = damp(a.fy, (p.y - a.y) / (d + 1), 4, dt); }
    if (d < 15) { move(G.map, a, ((a.x - p.x) || 1) * dt * 3, ((a.y - p.y) || 1) * dt * 3); }
    if (a.pet) sniff(a, dt);
  }
}
/** Crumb points at things worth finding. */
function sniff(a: Actor, dt: number): void {
  a.modeT -= dt;
  if (a.modeT > 0 || G.kind !== 'world' || G.busy) return;
  a.modeT = 9 + Math.random() * 8;
  const q = G.map.props.find((o) => !o.gone && (o.kind === 'chest' || o.kind === 'clue' || o.kind === 'log' || o.res === 'rift') && !(o.tag && G.d!.opened[o.tag]) && dist(o.x, o.y, a.x, a.y) < 300);
  if (q) { a.face(q.x, q.y); a.emote(47, 1.8); G.sfx('bark', a.x, a.y); for (let i = 1; i < 7; i++) G.addFx({ sprite: 'icons_63', x: a.x + ((q.x - a.x) * i) / 7, y: a.y + ((q.y - a.y) * i) / 7, dur: 0.8 + i * 0.22, scale: 0.35, ground: true }); }
  else if (Math.random() < 0.4) a.emote(44, 1.2);
}
function animal(a: Actor, dt: number): void {
  const p = G.player, d = dist(a.x, a.y, p.x, p.y);
  if (d > 600) return;
  a.modeT -= dt;
  // They do not wait to find out whose fight it is.
  const row = G.inCombat() && d < 270;
  if (d < 62 || row || a.mode === 'flee') { if (d < 62 || row) { a.mode = 'flee'; a.modeT = row ? 0.7 + (a.id % 5) * 0.2 : 1.6; } const k = Math.hypot(a.x - p.x, a.y - p.y) || 1; walk(a, a.x + ((a.x - p.x) / k) * 60, a.y + ((a.y - p.y) / k) * 60, 104, dt); if (a.modeT <= 0) a.mode = 'idle'; return; }
  if (a.mode === 'wander' && a.goal) { if (walk(a, a.goal.x, a.goal.y, 26, dt) || a.modeT <= 0) { a.mode = 'idle'; a.modeT = 1 + Math.random() * 5; } return; }
  a.moving = false;
  if (a.modeT <= 0) { const an = Math.random() * TAU, r = 24 + Math.random() * 60; a.goal = { x: a.homeX + Math.cos(an) * r, y: a.homeY + Math.sin(an) * r }; a.mode = 'wander'; a.modeT = 4; }
}

/** Scripted walk, for scenes. Always resolves, even if somebody left a chair in the way. */
export function walkTo(a: Actor, x: number, y: number, speed = 62): Promise<void> { return new Promise((done) => { a.line = 0; a.script = { x, y, speed, done }; }); }
