// Doors you can’t open yet, the rooms behind them, and what a number can tell you if you know how to read it.
import { dist } from '../engine/math.ts';
import { ARRIVE, LODGERS, MARGINS } from '../content/chambers.ts';
import { FINDS, findOf } from '../content/finds.ts';
import { GROWN } from '../content/kitchen.ts';
import { LORE } from '../content/surveys.ts';
import { TOOLS } from '../content/tools.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { insideOf, type Chamber } from '../world/chamber.ts';
import type { GameMap, Prop } from '../world/map.ts';
import type { Does } from '../world/wedges.ts';
import { LORES, layNumbers, nextMirror } from '../world/numbers.ts';
import { profile, type WorldProfile } from '../world/profile.ts';
import { OPENS, SEAL, layForage, laySeals, sealsOf, type SealKind, type Site } from '../world/sealed.ts';
import { dressVersions } from '../world/variants.ts';
import { as, extra, stroll } from '../story/lib.ts';
import { arc, later } from './combat.ts';
import { deepKey } from './foes.ts';
import { G } from './game.ts';
import { leaks } from './ground.ts';
import { loot, propHooks, spill } from './interact.ts';
import { hasTool } from './match.ts';
import { detour, enterUnder, overlay, travel, wait } from './places.ts';
import { giveRelic, pickRelic } from './relics.ts';
import * as S from './state.ts';
import { found } from './surveys.ts';

const say = (t: string) => G.ui.say(null, t);
/** Laid over a world the moment you arrive, before anything you changed is put back the way you left it. */
overlay.f = (m: GameMap, p: WorldProfile, d: S.WorldDelta): void => {
  const n = m.props.length;
  // Anything written down past the end of the old furniture was put there for a day, and now that place belongs to something else.
  if (!d.flags.laid) { for (const k of Object.keys(d.gone)) if (Number(k) >= n) delete d.gone[Number(k)]; d.flags.laid = 1; }
  if (!d.flags.old) dressVersions(m, p);
  laySeals(m, p); layForage(m, p); layNumbers(m, p);
  for (const s of m.sites) if (d.opened[s.tag] && s.kind !== 'gap') opened(m.byTag.get(s.tag)!, s.kind);
  for (const s of m.sites) if (s.kind === 'gap' && d.opened[s.tag + 'c']) { const q = m.byTag.get(s.tag + 'c')!; q.label = undefined; delete q.light; }
  for (const l of ['rounds', 'thirteen']) if (d.opened['num:' + l]) { const q = m.byTag.get('num:' + l); if (q) { if (l === 'rounds') q.sprite = 'pr_common_3'; q.label = undefined; } }
};
function opened(p: Prop, k: SealKind): void { p.sprite = SEAL[k].open!; p.label = 'Go in'; }
/** Which country’s find is kept behind this one. */
const holds = (p: WorldProfile, i: number) => findOf(i ? p.second ?? p.biome : p.biome);

// ---- something in the way ------------------------------------------------------------------------------------------------
const STUCK: Record<SealKind, string> = {
  gap: 'It’s twenty feet of water with an islet in the middle. There’s a post this side and a post that side. There used to be a rope.', ice: 'It’s frozen a yard thick. There’s a shape in there, about the size of a box. You breathe on it. That’s not going to do it.',
  crystal: 'The cave’s grown shut. You flick a splinter, and the whole thing hums, very quietly, on one note.', wall: 'It’s a wall. But the ivy goes up to a line and stops, and the line’s the shape of a door.', veil: 'There’s nothing in the arch. It isn’t empty. You put your hand out, and can’t hear your own sleeve.',
};
/** Some of them give way to the right sort of ground as well. Only once you’ve got the drawing, so that the tool’s had its say first. */
const ALSO: Partial<Record<SealKind, [Does[], string, 'burn' | 'break' | 'rustle']>> = {
  ice: [['embers', 'noon'], 'You don’t have to do anything. You stand back, and it weeps, and it creaks, and it’s a doorway.', 'burn'], crystal: [['brittle'], 'You flick a splinter off it, the way you did before. This time the whole lot comes down round your feet.', 'break'],
  wall: [['roots'], 'The roots have found the line in the ivy before you have. They get their fingers in, and pull.', 'rustle'],
};
async function pry(p: Prop, s: Site): Promise<void> {
  const d = G.d!, k = s.kind, t = OPENS[k];
  if (k !== 'gap' && d.opened[s.tag]) { await enter(s); return; }
  const also = ALSO[k], here = also && !d.opened[s.tag] && G.save.story['plan_' + t] && (leaks(p.x, p.y + 4) ?? leaks(G.player.x, G.player.y));
  if (!hasTool(t) && also && here && also[0].some((q) => here.does.includes(q))) { G.sfx(also[2]); G.shake(4); G.sparks(p.x, p.y - 30, 26, SEAL[k].light, 120); await say(also[1]); d.opened[s.tag] = 1; opened(p, k); G.fame(3); pin(s, true); await wait(0.3); await enter(s); return; }
  if (!hasTool(t)) { pin(s); await say(STUCK[k]); await say(G.save.story['plan_' + t] ? `The ${TOOLS[t].name.toLowerCase()} would do it. The drawing’s on the bench at home.` : 'It’s on your map. You’ll be back.'); return; }
  if (k === 'gap') { const { x, y } = s.far!; arc(G.player.x, G.player.y - 16, x, y - 20, '#9ff0e0'); G.sfx('throw'); await wait(0.3); G.sfx('dodge'); G.player.face(x, y); await stroll(x, y, 460); G.shake(2); return; }
  const c = SEAL[k].light, x = p.x, y = p.y - 30; G.player.face(x, y);
  if (k === 'ice') for (let i = 0; i < 5; i++) { G.sfx('burn'); G.sparks(x + (i - 2) * 14, y, 10, i % 2 ? '#ff9a4a' : c, 60, -40); await wait(0.22); }
  if (k === 'crystal') { for (let i = 0; i < 3; i++) { G.sfx('perfect', undefined, undefined, 0.6 + i * 0.15); G.addFx({ sprite: 'fx_14', x: G.player.x, y: G.player.y - 16, dur: 0.5, scale: 1 + i, grow: 1, tint: '#d8c0ff' }); G.shake(2 + i); await wait(0.34); } G.sfx('break'); G.sparks(x, y, 34, c, 170); }
  if (k === 'wall') { G.sfx('quiet'); for (let i = 0; i < 4; i++) { G.addFx({ sprite: 'fx_12', x, y, dur: 0.6, scale: 0.7 + i * 0.25, grow: 0.4, tint: c }); await wait(0.2); } G.sfx('door'); }
  if (k === 'veil') { G.sfx('block', undefined, undefined, 0.6); await G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, ['Hello? You’ve left the door shut.', 'Excuse me. I think you forgot something.', 'It’s all right. You can go home now.'][G.seed % 3]!); G.shake(5); G.sparks(x, y, 30, '#6a6a86', 120, -50); G.sfx('door'); }
  d.opened[s.tag] = 1; opened(p, k); G.worked(4); G.fame(3); pin(s, true); await wait(0.4); await enter(s);
}
async function enter(s: Site): Promise<void> {
  const first = !G.d!.opened[`u${s.tag}:1:findbox`], { inside } = insideOf(G.prof!, s.i, s.kind);
  await G.ui.fade(true, '#0b0710'); enterUnder(s.tag, s.i, 1); await G.ui.fade(false);
  if (first) G.ui.banner(SEAL[s.kind].name, ARRIVE[inside][G.seed % ARRIVE[inside].length]!);
}
/** On the map from the first time you lay eyes on it, whether or not you can do anything about it. */
function pin(s: Site, quiet = false): void { const d = G.d!, k = 'pin:' + s.tag; if (d.flags[k]) return; d.flags[k] = 1; if (!quiet) { G.toast(`Pinned · ${SEAL[s.kind].name}`, 241); G.sfx('quest'); } }
/** Everywhere there’s still a door you didn’t open, and whether you could now. */
export function shut(s: S.Save): { seed: number; kind: SealKind; ready: boolean }[] {
  return Object.values(s.worlds).filter((w) => w.seed >= 0 && Object.keys(w.flags).some((k) => k.startsWith('pin:'))).flatMap((w) => sealsOf(profile(w.seed, s.zero)).flatMap((kind, i) => (w.flags[`pin:seal${i}`] && !w.opened[`useal${i}:1:findbox`] && !w.opened[`seal${i}c`] ? [{ seed: w.seed, kind, ready: !!s.up[OPENS[kind]] }] : [])));
}

// ---- inside -----------------------------------------------------------------------------------------------------------------
let room: Chamber | null = null;
overlay.room = (c: Chamber): void => {
  room = c; if (c.inside !== 'lodger') return; const l = LODGERS[c.pick % LODGERS.length]!, m = G.map, a = extra(l.sprite, m.centre.x + 26, m.centre.y + 12, G.player); a.still = true;
  m.add({ sprite: '', x: a.x, y: a.y, bw: 0, bh: 0, kind: 'use', tag: 'lodger', label: l.name });
};
async function prize(p: Prop, i: number, key: string): Promise<void> {
  const d = G.d!, f = holds(G.prof!, i), r = new Rng(hash32(G.seed, 0xf1d + i)); d.opened[key] = 1; p.label = undefined; delete p.light; G.sfx('open'); G.shake(3);
  G.sparks(p.x, p.y - 20, 22, '#ffe9a8', 90, -40); G.award(f.id, 1); const seen = Number(G.save.story.finds ?? 0); G.save.story.finds = seen + 1; G.addFx({ sprite: `icons_${f.icon}`, x: G.player.x, y: G.player.y - 58, vy: -9, dur: 2, scale: 1.3 });
  await say(`${f.name}. ${f.desc}`); if (!seen) await say('It’s the sort of thing you could bolt to a weapon. The case in the garage has room for one.');
  spill([...loot('poi7' + i, 2), { id: r.pick(GROWN.filter((g) => g.days)).id, n: 2 }], p.x, p.y + 10); G.fame(4); S.log(G.save, `${f.name}, from behind ${{ gap: 'a gap', ice: 'the ice', crystal: 'the crystal', wall: 'a wall', veil: 'a veil' }[sealsOf(G.prof!)[i]!]} in ${G.prof!.name}. ${G.seed}.`); found(G.seed, sealsOf(G.prof!)[i]!);
}
async function inside(p: Prop): Promise<boolean> {
  const q = G.deep!, d = G.d!, tag = p.tag ?? '', key = deepKey(tag), i = q.pi, L = room && LODGERS[room.pick % LODGERS.length]!;
  if (tag === 'findbox') {
    if (d.opened[key]) return true; if (G.actors.some((a) => a.tag === 'keeper' && !a.dead && !a.gone) || G.map.groups.some((g) => g.tag === 'keeper' && !G.spawned.has(g.i))) { await say('Not while it’s looking at you like that.'); return true; }
    if (room?.inside === 'lodger' && !d.opened[deepKey('lodger')]) { await as(L!.name, L!.sprite, L!.pitch)('Were you going to say hello first?'); return true; }
    p.sprite = 'pr_common_3'; await prize(p, i, key); return true;
  }
  if (tag === 'lodger' && L) {
    const it = as(L.name, L.sprite, L.pitch); if (d.opened[key]) { await it(L.say[L.say.length - 1]!); return true; }
    for (const t of L.say) await it(t); const c = await G.ui.choose([{ t: L.yes, tag: 'heart' }, { t: L.no, tag: 'talk' }], L.ask); for (const t of c === 1 ? L.rn : L.ry) await it(t); d.opened[key] = 1; G.fame(2); return true;
  }
  if (tag === 'chalk') {
    const next = LORES.find((l) => !G.save.story['lore_' + l]), had = d.flags['chalk' + i] as string | undefined, l = had ?? next;
    if (l) { await say(LORE[l]!.line); if (!had) { d.flags['chalk' + i] = l; G.save.story['lore_' + l] = 1; G.toast('Written in your journal', 31); G.fame(3); S.log(G.save, `Chalked on a wall in ${G.prof!.name}. ${LORE[l]!.line}`); } }
    await say(MARGINS[(G.seed + i) % MARGINS.length]!); return true;
  }
  if (tag === 'soak') { G.player.hp = G.player.maxHp; G.player.st = {}; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); await say('You get in with your boots on. It’s that sort of day.'); return true; }
  return false;
}

// ---- what the number says ------------------------------------------------------------------------------------------------------
async function number(p: Prop, l: string): Promise<void> {
  const d = G.d!, s = G.save, k = 'num:' + l, day = S.day(s);
  if (l === 'mirror') { const to = nextMirror(G.seed), c = await G.ui.choose([{ t: `Go through to ${to}`, tag: 'ask', off: detour.f(to) }, { t: 'Close it quietly', tag: 'bye' }], 'There’s a door standing up by itself. It’s on the latch. You can hear the same wind on the other side, going the other way.'); if (c === 0) { s.marks[to] = 'Through the door on the latch'; if (!s.dialled.includes(to)) s.dialled.push(to); later(0.1, () => void travel(to)); } }
  if (l === 'thirteen' && !d.opened[k]) {
    d.opened[k] = 1; p.label = undefined; const n = Number(s.story.dug ?? 0) + 1; s.story.dug = n; G.sfx('break'); G.sparks(p.x, p.y - 6, 14, '#a9764a', 80); spill([{ id: 'credits', n: 13 * (3 + G.danger) }, ...loot('poi6t', 1).filter((q) => q.id !== 'credits')], p.x, p.y + 8);
    if (n < 13) await say(`There’s a tin, with a label tied on in very neat writing. “${['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n - 1]} of thirteen.”`); else if (n === 13) { await say('“Thirteen of thirteen. If you’ve got them all then you’re as stubborn as I am, and I’d have liked you. That’s why.”'); const r = pickRelic(0x13); if (r) await giveRelic(r); G.fame(13); }
  }
  if (l === 'twins') {
    const r = new Rng(hash32(hash32(s.born | 0, day), G.seed)), f = r.pick(FINDS), crops = r.sample(GROWN.filter((g) => g.days), 2); if (!d.opened[k]) { d.opened[k] = 1; await as('The pedlar', 'corvid2', 1.1)('Two the same at the end! I never forget a number that rhymes.'); }
    await G.ui.open('shop', { stock: [{ id: f.id, n: 1, price: 620 }, ...crops.map((g) => ({ id: g.id, n: 6, price: g.price * 2 })), { id: 'flour', n: 10, price: 5 }, { id: 'salt', n: 10, price: 5 }, { id: 'rift', n: 2, price: 34 }], factor: 1, who: 'The pedlar', buys: true, portrait: 'corvid2', seed: G.seed, id: 'pedlar' });
  }
  if (l === 'rounds' && !d.opened[k]) { d.opened[k] = 1; p.sprite = 'pr_common_3'; p.label = undefined; G.sfx('open'); const n = Number(s.story.rounds ?? 0) + 1; s.story.rounds = n; await say('You nearly walked past it. That was the idea.'); spill(loot('poi6r', 3), p.x, p.y + 8); if (n % 4 === 1) { const r = pickRelic(0x100, n); if (r) await giveRelic(r); } }
  if (l === 'stairs') {
    if (d.opened[k]! > day) { await say('It’s said what it had to say today.'); return; } d.opened[k] = day + 3; const n = truth(); G.sfx('quiet');
    await say(n ? `The stone says, as if you’d asked it the time, “${n.seed}. There’s ${SEAL[n.kind].scan} there. ${n.line}”` : 'The stone says, “You’ve got everything I’d have told you about.” It sounds pleased.'); if (n) { s.marks[n.seed] = `${SEAL[n.kind].name} · the stone said so`; if (!s.dialled.includes(n.seed)) s.dialled.push(n.seed); G.toast(`World ${n.seed} saved to your dial`, 62); }
  }
}
/** Somewhere you could get into today, and preferably somewhere with something you still need. */
export function truth(): { seed: number; kind: SealKind; line: string } | null {
  const s = G.save, r = new Rng(hash32(G.seed, S.day(s) + 0x57a1)); let any: { seed: number; kind: SealKind; line: string } | null = null;
  for (let t = 0; t < 3000; t++) { const seed = r.int(10000, 99999); if (s.worlds[seed]?.visits) continue; const p = profile(seed, s.zero), k = sealsOf(p)[0]; if (!k || !hasTool(OPENS[k])) continue; const f = findOf(p.biome), need = !s.story['ex_' + p.biome] && !S.countAll(s, f.id), q = { seed, kind: k, line: need ? 'You’ll want what’s behind it.' : 'Mind your head.' }; if (need) return q; any ??= q; }
  return any;
}

let near = 0;
export function initSealed(): void {
  propHooks.unshift(async (p) => {
    const tag = p.tag ?? ''; if (G.kind === 'under' && G.deep?.poi.startsWith('seal')) return inside(p); if (G.kind !== 'world') return false;
    if (tag.startsWith('num:')) { await number(p, tag.slice(4)); return true; }
    const m = /^seal(\d)([bc]?)$/.exec(tag), s = m && G.map.sites.find((q) => q.i === Number(m[1])); if (!s) return false;
    if (m[2] === 'b' && !hasTool(OPENS.gap)) { await say('The other post’s right there, twenty feet off. You’d want something to throw at it. The gun will still take you home.'); return true; }
    if (m[2] === 'b') { const n = G.map.byTag.get(s.tag)!; arc(G.player.x, G.player.y - 16, n.x, n.y - 20, '#9ff0e0'); G.sfx('throw'); await wait(0.2); await stroll(n.x, n.y + 10, 460); return true; }
    if (m[2] === 'c') { if (!G.d!.opened[tag]) await prize(p, s.i, tag); return true; }
    await pry(p, s); return true;
  });
  G.hooks.tick.push((dt) => { if ((near -= dt) > 0 || G.kind !== 'world' || G.busy) return; near = 0.4; for (const s of G.map.sites) if (!G.d!.flags['pin:' + s.tag] && dist(s.x, s.y, G.player.x, G.player.y) < 210) pin(s); });
  G.hooks.end.push(() => { room = null; });
}
