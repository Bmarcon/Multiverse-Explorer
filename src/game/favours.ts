// Companions have somewhere they need to go. Travel together for a while, ask, and take them.
import { dist } from '../engine/math.ts';
import { Rng, hash32, hashStr } from '../engine/rng.ts';
import { ABILITY } from '../content/abilities.ts';
import { FAVOURS, NAMED_FAVOURS, type Favour } from '../content/favours.ts';
import { RELIC } from '../content/relics.ts';
import type { Trait } from '../content/voices.ts';
import { findSeed } from '../world/profile.ts';
import type { Actor } from './actor.ts';
import { crewOf } from './crew.ts';
import { activeCompanion } from './folk.ts';
import { G } from './game.ts';
import * as S from './state.ts';

/** Four friends have their own story. A favour that was already promised, or done, keeps the words it was promised in. */
export const favourOf = (c: S.Companion): Favour => ((!c.favour && !c.gift || c.named) && NAMED_FAVOURS[c.story ?? '']) || (FAVOURS[c.traits[0] as Trait] ?? FAVOURS.warm);
/** They will talk about it once you have been a few places together, and they have reason to like you. */
export const favourReady = (c: S.Companion): boolean => !c.favour && !c.gift && (c.trips ?? 0) >= 2 && S.mem(S.delta(G.save, c.seed), c.id).rel >= 45;

/** The line that starts it, for the conversation menu. */
export function favourTopic(a: Actor, say: (t: string, emote?: number) => Promise<void>) {
  const c = crewOf(a);
  if (!c) return [];
  const f = favourOf(c);
  if (c.favour && !c.gift) return [{ t: 'Remind me where we’re going', tag: 'heart', run: async () => { await say(`World ${c.favour}. Meet me at ${f.spot}. Make sure I’m with you when we get there.`); } }];
  if (!favourReady(c)) return [];
  return [{ t: f.opener, tag: 'heart', run: async () => {
    for (const [i, t] of f.ask.entries()) await say(t, i ? undefined : 49);
    const k = await G.ui.choose([{ t: 'Tell me the number', tag: 'heart' }, { t: 'I can’t just now', tag: 'bye' }]);
    if (k !== 0) { await say('All right. Ask me again when there’s time.'); return; }
    const s = G.save, n = findSeed(new Rng(hash32(s.zero, hashStr(c.name + c.seed))), f.want);
    if (NAMED_FAVOURS[c.story ?? ''] === f) c.named = true;
    c.favour = n; s.marks[n] = `${f.title} · Go with ${c.name} to ${f.spot}`;
    if (!s.dialled.includes(n)) s.dialled.push(n);
    await say(`${n}. I can get as far as saying it on my own. For the rest I’d like you there.`, 44);
    S.log(s, `${c.name} wants me along. Find ${f.spot} on ${n}.`); G.toast(`${f.title} · ${n}`, 44); G.sfx('quest');
  } }];
}
let busy = false;
async function arrive(a: Actor, c: S.Companion, x: number, y: number): Promise<void> {
  const f = favourOf(c), s = G.save, who = { name: c.name, portrait: c.portrait, pitch: c.pitch, actor: a };
  busy = true; G.busy++; G.talking = a;
  // Words in brackets are what you see and hear, not what they say.
  const tell = async (l: string[]) => { for (const t of l) await (t.startsWith('(') ? G.ui.say(null, t.slice(1, -1)) : G.ui.say(who, t)); };
  try {
    a.face(x, y); G.player.face(x, y); G.cam.focus = { x: (x + G.player.x) / 2, y: (y + G.player.y) / 2 - 14 };
    G.ui.banner(f.title, c.name);
    await new Promise<void>((ok) => G.waits.push({ t: 1.5, ok }));
    await tell(f.here);
    const k = await G.ui.choose([{ t: f.a, tag: 'heart' }, { t: f.b, tag: 'heart' }]);
    await tell(k === 0 ? f.ra : f.rb);
    c.gift = f.gift; c.told = k === 0 ? 'a' : 'b';
    const m = S.mem(S.delta(s, c.seed), c.id); m.rel = Math.max(m.rel, 85);
    delete s.marks[c.favour!]; s.helped++;
    a.emote(44, 3); G.sfx('level'); G.addFx({ sprite: 'fx_15', x: a.x, y: a.y - 18, dur: 0.8, scale: 1.2, grow: 0.6 }); S.retune(s);
    S.log(s, `${f.title} with ${c.name}. We chose “${k === 0 ? f.a : f.b}”.`);
    G.ui.endTalk();
    G.ui.banner(`${c.name} has your back`, RELIC[f.gift]!.desc); G.toast(f.why, 44); if (c.story && ABILITY[c.story]) G.toast(ABILITY[c.story]!.better, 54); G.fame(6);
  } finally { G.cam.focus = null; G.ui.endTalk(); G.talking = null; G.busy--; busy = false; G.persist(); }
}
export function initFavours(): void {
  G.hooks.enter.push(() => {
    const c = G.save.crew.find((q) => `${q.seed}:${q.id}` === G.save.active);
    if (c && G.kind === 'world' && c.lastTrip !== G.seed) { c.trips = (c.trips ?? 0) + 1; c.lastTrip = G.seed; S.addRel(S.mem(S.delta(G.save, c.seed), c.id), 4); if (favourReady(c)) G.toast(`${c.name} wants a word`, 49); }
    const f = G.save.crew.find((q) => q.favour === G.seed && !q.gift);
    if (!f || G.kind !== 'world') return;
    const poi = G.map.pois.find((q) => q.kind === favourOf(f).want.poi);
    if (poi && !G.d!.found.includes(poi.tag)) G.d!.found.push(poi.tag);
    G.toast(f === c ? `${f.name} recognises this place` : `Bring ${f.name} here as your active companion`, 49);
  });
  G.hooks.tick.push(() => {
    if (busy || G.busy || G.kind !== 'world' || G.inCombat()) return;
    const a = activeCompanion(), c = a && crewOf(a);
    if (!a || !c || c.gift || c.favour !== G.seed || a.downT > 0) return;
    const p = G.map.pois.find((q) => q.kind === favourOf(c).want.poi);
    if (p && dist(p.x, p.y, G.player.x, G.player.y) < 130 && dist(a.x, a.y, G.player.x, G.player.y) < 120) void arrive(a, c, p.x, p.y);
  });
}
/** Where the active companion's own errand is, for the arrow and the map. */
export const favourSpot = (): { x: number; y: number; spot: string } | undefined => { const c = G.save.crew.find((q) => q.favour === G.seed && !q.gift && `${q.seed}:${q.id}` === G.save.active), f = c && favourOf(c), q = f && G.kind === 'world' ? G.map.pois.find((o) => o.kind === f.want.poi) : undefined; return q && { x: q.x, y: q.y, spot: f!.spot }; };
