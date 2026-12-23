// After the ending: silent worlds that only need somebody to stand in them and make a noise.
import { audio } from '../engine/audio.ts';
import { TAU, dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { LIT_LINES, LIT_MILE } from '../content/events.ts';
import { ITEMS } from '../content/items.ts';
import { findSeed, profile } from '../world/profile.ts';
import { makePeople } from '../world/people.ts';
import type { Prop } from '../world/map.ts';
import { blast, later, plantHook } from './combat.ts';
import { makeFolk, walkTo } from './folk.ts';
import { makeFoe } from './foes.ts';
import { did } from './deeds.ts';
import { G } from './game.ts';
import { propHooks, spill } from './interact.ts';
import { songOf } from './places.ts';
import { giveRelic, pickRelic } from './relics.ts';
import * as S from './state.ts';

interface Siege { of: S.Save; d: S.WorldDelta; p: Prop; charge: number; hp: number; wave: number; t: number; bell: number }
let siege: Siege | null = null;
/** Ends the defence that is running. The kit goes back to the save that spent it, once, and only its own lock is lifted. */
function endSiege(refund: boolean): number {
  const q = siege; siege = null; if (!q) return 0;
  G.meter = null; delete q.d.flags.siege; delete q.d.flags.norecall;
  return refund ? S.deliver(q.of, 'anchor', 1) : 0;
}
const s0 = () => G.save;
export const relightState = () => siege;
/** Whether a kit would take in this world: silent, nobody's in particular, and still dark. */
export const canRing = (n: number): boolean => { if (!Number.isInteger(n) || n <= 0 || n === s0().zero || s0().lit.includes(n)) return false; const p = profile(n, s0().zero); return p.state === 'lonely' && !p.authored; };
/** A number that is still ringing. The same one until it is answered, and zero if there is none. */
export function quietSeed(): number {
  const s = G.save, k = s.lit.length, at = Number(s.story.ringing ?? 0);
  if (at && canRing(at)) return at;
  // The search is seeded, so walking on from a number that will not do always finds the same next one.
  let n = 0;
  for (let i = 0; i < 40 && !canRing(n); i++) n = findSeed(new Rng(hash32(s.zero, 0x9e1 + k + i * 0x1009)), { state: 'lonely', hush: i < 30, maxDanger: Math.min(10, 3 + k) });
  // Nearly every number has been answered by the time this matters. Walk on from the last one, and admit it if there is nobody left.
  for (let i = 0; i < 4000 && !canRing(n); i++) n = (n + 1) % 1_000_000_000;
  if (!canRing(n)) { delete s.story.ringing; return 0; }
  s.story.ringing = n; s.marks[n] = `${profile(n, s.zero).name} · A faint ring on an open line`;
  if (!s.dialled.includes(n)) s.dialled.push(n);
  return n;
}
/** Bag, then shelves, then on account until there is room. A kit is never lost to a full bag. */
export function deliverKit(n = 1): void {
  const had = S.count(G.save, 'anchor'), left = S.deliver(G.save, 'anchor', n);
  G.toast(left ? 'Make room for your free Anchor Kit at the garage.' : `Anchor Kit delivered · ${S.count(G.save, 'anchor') > had ? 'bag' : 'shelves'}`, 122);
}
/** People in other worlds who promised to hold the line. */
const holders = (): string[] => Object.values(G.save.worlds).flatMap((w) => Object.values(w.people).filter((m) => m.anchor && !m.dead && m.card).map((m) => (JSON.parse(m.card!) as { n: string }).n));

function plant(): boolean {
  const d = G.d, p = G.prof;
  if (G.kind !== 'world' || !d || !p || siege) { G.toast('Use outdoors in a silent town', 122); return false; }
  if (p.state !== 'lonely' || p.authored) { G.toast(G.save.lit.includes(G.seed) ? 'This world’s already lit' : 'The kit can’t take hold here', 122); return false; }
  if (!G.save.story.relight) { G.toast('The kit hums once and goes still.', 122); return false; }
  const c = G.map.centre;
  if (dist(G.player.x, G.player.y, c.x, c.y) > 260) { G.toast('Move closer to the town centre', 122); return false; }
  const q = G.map.nearestFree(G.player.x + G.player.fx * 30, G.player.y + G.player.fy * 26, 14), prop = G.map.add({ sprite: 'pr_extra_1', x: q.x, y: q.y, bw: 0, bh: 0, kind: 'deco', light: { r: 90, c: '#4fe8d0', dy: -20 } });
  siege = { of: G.save, d, p: prop, charge: 0, hp: 100, wave: 0, t: 3, bell: 18 }; d.flags.siege = 1; d.flags.norecall = 1;
  G.sfx('portalOpen'); G.shake(4); G.ui.banner('Defend the anchor', 'Stay close to charge it faster'); G.cam.focus = null;
  audio.play('boss');
  return true;
}
function tick(dt: number): void {
  const q = siege;
  if (!q) return;
  if (q.of !== G.save) { siege = null; return; }                        // somebody else's square. Their file remembers the kit.
  if (G.kind !== 'world' || G.dead) {
    // You fell, or stepped indoors. The light goes out, but the kit is not lost with it.
    const left = endSiege(true);
    (G.outside?.map ?? G.map).removeProp(q.p); for (const f of [...G.actors, ...(G.outside?.actors ?? [])]) if (f.tag === 'relight') f.gone = true;
    G.toast(left ? 'Make room for your free Anchor Kit at the garage.' : 'Signal lost · check your bag or shelves for the kit', 45); return;
  }
  if (G.busy) return;
  const P = G.player, near = dist(P.x, P.y, q.p.x, q.p.y) < 190, foes = G.hostiles().filter((a) => a.tag === 'relight');
  q.charge += dt * (near ? 1.35 : 0.25);
  // Anything that reaches the anchor leans on it.
  const on = foes.filter((a) => a.away <= 0 && dist(a.x, a.y, q.p.x, q.p.y) < 46).length;
  if (on) { q.hp -= dt * on * 3.2; if (Math.random() < dt * 5) G.sparks(q.p.x, q.p.y - 24, 4, '#ef5b5b', 70); } else q.hp = Math.min(100, q.hp + dt * 1.2);
  q.p.light = { r: 90 + q.charge * 2.4 + Math.sin(G.time * 5) * 6, c: q.hp < 35 ? '#ef5b5b' : '#ffd98a', dy: -24 };
  G.meter = { label: q.hp < 35 ? 'Clear the anchor!' : near ? 'The signal’s growing' : 'Move closer to the light', v: q.charge / 100, bad: q.hp < 35 };
  q.t -= dt;
  if (q.t <= 0 && q.charge < 94) {
    q.wave++; q.t = 13;
    const n = 2 + Math.min(5, Math.floor(q.wave * 0.7) + Math.floor(G.danger / 4));
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, f = G.map.nearestFree(q.p.x + Math.cos(a) * 270, q.p.y + Math.sin(a) * 200, 9), k = q.wave > 3 && i === 0 ? 'hushhound' : i % 3 === 0 ? 'shade' : 'shadeling', e = makeFoe(k, f.x, f.y, { tag: 'relight', elite: q.wave === 6 && i === 0 }); e.aggro = true; e.cd = 1; if (i % 2) { e.guardX = q.p.x; e.guardY = q.p.y; } G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 14, dur: 0.6, scale: 1, grow: 0.5 }); }
    G.sfx('quiet', q.p.x, q.p.y);
  }
  q.bell -= dt;
  if (q.bell <= 0) { q.bell = 17; const h = holders(); if (h.length) { const who = h[Math.floor(Math.random() * h.length)]!; G.toast(`${who} answers your call`, 54); P.hp = Math.min(P.maxHp, P.hp + 14 + h.length * 3); G.save.energy = Math.min(S.maxEnergy(G.save), G.save.energy + 30); blast(q.p.x, q.p.y, 120, 20 + h.length * 8, { team: 'player', push: 160 } as never); G.waves.push({ x: q.p.x, y: q.p.y, r: 10, speed: 260, max: 170, dmg: 0, hit: true, color: '#ffd98a' }); G.sfx('quest'); } }
  if (q.hp <= 0) { endSiege(true); q.p.sprite = 'pr_extra_1'; q.p.light = undefined; for (const f of foes) f.gone = true; G.sfx('quiet'); G.shake(6); G.toast('Anchor down · recover the kit and try again', 45); G.map.removeProp(q.p); songOf(); return; }
  if (q.charge >= 100) { endSiege(false); void answered(q.p); }
}
async function answered(p: Prop): Promise<void> {
  const d = G.d!, s = G.save;
  for (const a of G.hostiles()) if (dist(a.x, a.y, p.x, p.y) < 700) { G.addFx({ sprite: 'fx_15', x: a.x, y: a.y - 14, dur: 0.7, scale: 1, grow: 0.6 }); a.gone = true; }
  p.sprite = 'pr_extra_2'; p.light = { r: 260, c: '#ffd98a', dy: -26 };
  d.flags.lit = 1; d.flags.anchorX = Math.round(p.x); d.flags.anchorY = Math.round(p.y); s.lit.push(G.seed); did(s, G.seed, 'lit'); delete s.story.ringing;
  G.prof = G.profile(G.seed); G.shake(8); G.sfx('level');
  G.waves.push({ x: p.x, y: p.y, r: 10, speed: 320, max: 600, dmg: 0, hit: true, color: '#fff0c0' });
  brighten();
  G.busy++;
  try {
    songOf();
    G.people = makePeople(G.prof, G.map);
    { const g = G.people.find((q) => q.job !== 'child') ?? G.people[0]; if (g) s.story['guest:' + G.seed] = JSON.stringify(g); }
    // They come out of their own front doors, one at a time, blinking.
    const L = G.people.slice(0, 6); G.cam.focus = { x: p.x, y: p.y };
    for (const [i, q] of L.entries()) {
      const b = G.map.buildings[q.home] ?? G.map.buildings[0]!, a = makeFolk(q, b.doorX, b.doorY + 6), to = G.map.nearestFree(p.x + Math.cos((i / L.length) * TAU + 0.4) * 74, p.y + 26 + Math.sin((i / L.length) * TAU + 0.4) * 46, 8);
      a.mode = 'script'; G.actors.push(a); G.sfx('door', a.x, a.y); S.addRel(a.mem!, 30);
      void walkTo(a, to.x, to.y, 78).then(() => { a.face(p.x, p.y); a.homeX = a.x; a.homeY = a.y; });
      later(1.4 + i * 0.7, () => a.say(LIT_LINES[(G.seed + i) % LIT_LINES.length]!, 3.4, i === 2 ? 44 : undefined));
    }
    await new Promise<void>((ok) => G.waits.push({ t: 5.2, ok }));
    await G.ui.say(null, `In ${G.prof.name} a door opens. Then another. Across the square two people are shouting each other’s names from arm’s length.`);
    for (const a of G.actors) if (a.mode === 'script' && a.person) { a.mode = 'idle'; a.modeT = 2 + Math.random() * 4; }
    G.cam.focus = null;
    s.helped += 3; G.fame(18); G.gain('credits', 120 + s.lit.length * 20);
    spill([{ id: 'rift', n: 3 }, { id: 'null', n: 1 }, { id: 'sv_' + G.prof.biome, n: 2 }], p.x, p.y + 20);
    S.log(s, `${G.prof.name} answered on ${G.seed}. That makes ${s.lit.length}.`);
    const m = LIT_MILE[s.lit.length];
    if (m) { G.ui.endTalk(); G.ui.banner(m[0], `Worlds back in touch · ${s.lit.length}`); await G.ui.say(null, m[1]); const r = pickRelic(0x1e1 + s.lit.length); if (r) await giveRelic(r); }
    if (s.lit.length % 2 === 0) deliverKit();
    if (quietSeed()) G.toast('Another line is ringing', 62);
  } finally { G.cam.focus = null; G.ui.endTalk(); G.busy--; G.persist(); }
}
/** Lamps, windows and a notice board, for a place with people in it again. */
function brighten(): void {
  for (const q of G.map.props) if (!q.light && (/_12$/.test(q.sprite) || q.kind === 'building')) q.light = q.kind === 'building' ? { r: 110, c: '#ffb866', dy: -26 } : { r: 86, c: '#ffcf87', dy: -40 };
  if (!G.map.byTag.get('board')) G.map.add({ sprite: 'lm_notice', x: G.map.centre.x + 86, y: G.map.centre.y - 40, bw: 46, bh: 12, kind: 'use', tag: 'board', label: 'Notice board', light: { r: 50, c: '#ffc36b', dy: -20 } });
}
export function initRelight(): void {
  plantHook.f = plant;
  propHooks.push(async (p) => {
    if (p.tag === 'lights') { const L = s0().lit; await G.ui.say(null, `${L.length} light${L.length === 1 ? '' : 's'}. The one at ${profile(L[L.length - 1]!, s0().zero).name} keeps blinking. Then you make out a figure pacing past a window, a small bundle asleep against one shoulder.`); return true; }
    if (!p.tag?.startsWith('bell:')) return false;
    const n = Number(p.tag.slice(5)), f = profile(n, s0().zero);
    G.sfx('perfect', p.x, p.y); G.waves.push({ x: p.x, y: p.y - 14, r: 6, speed: 90, max: 90, dmg: 0, hit: true, color: '#ffd98a' });
    await G.ui.say(null, [`The bell knows your hand. A single bright note. ${f.name}, seed ${n}.`, `You set the bell swinging. A moment later ${f.name} rings back.`, `Somebody from ${f.name} has tied a strip of cloth round the rope. It’s worn smooth at the height of a small hand.`][(n + S.day(s0())) % 3]!);
    return true;
  });
  G.hooks.tick.push(tick);
  // Whatever is owed turns up as soon as there is a slot for it at home.
  let look = 0;
  G.hooks.tick.push((dt) => {
    if (G.kind !== 'garage' || G.busy || (look -= dt) > 0) return; look = 1;
    let came = false;
    for (const k of Object.keys(G.save.story)) if (k.startsWith('owed:') && ITEMS[k.slice(5)]) {
      const id = k.slice(5), n = S.owed(G.save, id), had = S.count(G.save, id), left = S.deliver(G.save, id, 0); if (left >= n) continue;
      came = true; G.toast(`${ITEMS[id]!.name}${n - left > 1 ? ` × ${n - left}` : ''} delivered · ${S.count(G.save, id) > had ? 'bag' : 'shelves'}`, ITEMS[id]!.icon);
    }
    if (came) G.persist();
  });
  // Going back to the title drops the defence without a refund here: the file still says it was running, and reading it pays.
  G.hooks.end.push(() => { siege = null; });
  G.hooks.enter.push(() => { endSiege(siege?.of === G.save); G.meter = null; const d = G.d!; if (d.flags.norecall && !G.prof!.authored) delete d.flags.norecall; if (d.flags.lit) { brighten(); G.map.add({ sprite: 'pr_extra_2', x: Number(d.flags.anchorX), y: Number(d.flags.anchorY), bw: 0, bh: 0, kind: 'deco', light: { r: 220, c: '#ffd98a', dy: -26 } }); } });
}
