// The egg. It sits by the heater for a day, and then somebody small decides that you are family.
import { G } from './game.ts';
import { makeDog } from './folk.ts';
import { propHooks } from './interact.ts';
import * as S from './state.ts';
import type { Actor } from './actor.ts';

const KIND: [string, string][] = [['rabbit', 'Button'], ['snail', 'Lantern'], ['redfox', 'Biro'], ['sheep', 'Mrs Pepper'], ['lizard', 'Plonk'], ['mothlet', 'Fidget'], ['ladybird', 'Dame Judith']];
export const pet = (): { sprite: string; name: string } | null => { try { return JSON.parse(String(G.save.story.pets ?? 'null')) as { sprite: string; name: string } | null; } catch { return null; } };
export function addPet(x: number, y: number): void {
  const q = pet(); if (!q) return;
  const f = G.map.nearestFree(x, y, 7), a: Actor = makeDog(q.sprite, f.x, f.y);
  a.tag = 'critter'; a.r = 6; a.scale = 0.66; a.cd = 20;
  if (G.kind === 'garage') a.still = true;
  G.actors.push(a);
}
let dig = 40;
/** Small animals find small things. */
export function tickPet(dt: number): void {
  if (G.kind !== 'world' || G.busy || G.inCombat()) return;
  const a = G.actors.find((q) => q.tag === 'critter' && !q.gone); if (!a) return;
  dig -= dt; if (dig > 0 || a.moving) return;
  dig = 45 + Math.random() * 50;
  a.emote(47, 1.2); G.sfx('pickup', a.x, a.y, 1.4); G.sparks(a.x, a.y, 6, '#c9a56c', 50);
  G.drop(['herb', 'screws', 'copper', 'cloth', 'bone', 'lens', 'rift'][Math.floor(Math.random() ** 1.6 * 7)]!, 1, a.x, a.y);
}
export function dressEgg(): void {
  const s = G.save;
  if (S.count(s, 'egg') && !s.story.egg && !s.story.pets) { S.take(s, 'egg', 1); s.story.egg = S.day(s) + 1; }
  if (s.story.egg) G.map.add({ sprite: 'pr_extra_5', x: 118, y: 206, bw: 26, bh: 12, kind: 'use', tag: 'egg', label: S.day(s) >= Number(s.story.egg) ? 'The egg is moving' : 'Speckled egg', light: { r: 46, c: '#ffcf87', dy: -10 } });
}
export function initPets(): void {
  G.hooks.tick.push(tickPet);
  propHooks.push(async (p) => {
    if (p.tag !== 'egg' || G.kind !== 'garage') return false;
    const s = G.save;
    if (S.day(s) < Number(s.story.egg)) { await G.ui.say(null, 'It is warm. When you put your ear against it, something in there puts its ear against you.'); return true; }
    const pick = KIND.filter(([k]) => G.known('cr_' + k)), [sprite, name] = (pick.length ? pick : [['rabbit', 'Button'] as [string, string]])[(s.born >>> 3) % Math.max(1, pick.length)]!;
    G.sfx('break'); G.sparks(p.x, p.y - 14, 18, '#fff0d0', 90); G.map.removeProp(p); delete s.story.egg;
    s.story.pets = JSON.stringify({ sprite, name });
    addPet(p.x, p.y + 20); G.sfx('level'); G.ui.banner(name, 'has decided about you');
    await G.ui.say(null, `Out of the shell comes something small, damp, and entirely sure of itself. It looks at you. It looks at the empty bed. It climbs in, turns round twice, and gets out again, as if to say: not mine. Then it sits on your foot. ${name}. It seems to have come with the name.`);
    S.log(s, `The egg hatched. ${name} lives here now.`);
    return true;
  });
}
