// The small things: weather, footprints, grass, birds, and a star now and again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, heard, start, tick } from './help/play.ts';
import { gust, lean, now, prints, PRINTS, squallAt, star, underfoot } from '../src/game/ambient.ts';
import { makeFoe } from '../src/game/foes.ts';
import { updateFolk } from '../src/game/folk.ts';
import { CHATTER, CHATTER_PLAYER, CHATTER_RIVAL } from '../src/content/voices.ts';
import type { Actor } from '../src/game/actor.ts';
import { profile, type WorldProfile } from '../src/world/profile.ts';

const D = 1 / 20;
const open = (seed: number): S.Save => { for (const f of G.hooks.end) f(); return start(seed); };
const run = (secs: number, each?: () => void) => { for (let t = 0; t < secs; t += D) { G.time += D; updateFolk(D); tick(D); each?.(); } };
const some = (q: (p: WorldProfile) => boolean): number => { for (let i = 1; i < 60000; i++) { const p = profile(i, 0); if (!p.authored && q(p)) return i; } throw new Error('no such world'); };
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** The middle of the next blow in this world, on the clock. */
const blow = (seed: number): number => { const p = profile(seed, G.save.zero); for (let c = 0; c < 40 * S.DAY; c += 4) if (squallAt(p, c) >= 1) return c; throw new Error('it never blows'); };

test('the weather is the same for everybody, and gives over', () => {
  open(-1); let wild = 0; for (let i = 1; i < 260; i++) { const p = profile(i, 0); let on = 0, was = squallAt(p, 0); for (let c = 0; c < 6 * S.DAY; c += 5) { const v = squallAt(p, c); assert.ok(v >= 0 && v <= 1); assert.equal(v, squallAt(p, c)); assert.ok(Math.abs(v - was) <= 0.7, 'all at once'); was = v; if (v > 0) { on++; const h = (((c + (p.night - 19) * 60) % S.DAY + S.DAY) % S.DAY) / 60; assert.ok(h >= 8.9 && h < 19, 'in the middle of the night'); } } if (on) wild++; assert.ok(on * 5 < 6 * 101, 'most of the day'); if (p.authored || p.weather === 'fog' && p.law !== 'storm' || p.hush) assert.equal(on, 0, `${i}`); }
  assert.ok(wild > 40, `${wild}`); for (const n of [3, 47, 112, 808, 2600]) for (let c = 0; c < 9 * S.DAY; c += 30) assert.equal(squallAt(profile(n, 0), c), 0, 'nobody rehearsed for that');
});
test('people go in, somebody says why, and they come out again', () => {
  const seed = some((p) => p.weather === 'rain' && p.people >= 5 && p.state === 'village' && !p.hush && !p.law), s = open(seed); s.clock = blow(seed) - 40; P.enterWorld(seed); const out = () => G.actors.filter((a) => a.person && a.team === 'folk' && !a.still && a.person.job !== 'guard'), n = out().length; run(2); assert.ok(n >= 3); assert.equal(out().filter((a) => a.mode === 'inside').length, 0); assert.equal(gust.v, 0);
  const a = out()[0]!; G.player.x = a.x + 60; G.player.y = a.y + 60; const said: string[] = []; let fast = 0; s.clock = blow(seed) - 6; run(30, () => { s.clock += D * 1.6; for (const q of G.actors) if (q.bubble?.text && !said.includes(q.bubble.text)) said.push(q.bubble.text); if (gust.v > 0) for (const q of out()) if (q.moving) fast++; });
  assert.ok(gust.v > 0.9); assert.ok(out().filter((q) => q.mode === 'inside' && q.hidden).length >= n - 1, 'still stood in it'); assert.ok(said.some((t) => /washing|In! In!|hold off/.test(t)), said.join('|')); void fast;
  // They are at home, if you knock.
  const b = out().find((q) => q.mode === 'inside')!.person!.home; P.enterRoom(G.map.buildings[b]!); assert.ok(G.actors.some((q) => q.person?.home === b)); P.enterWorld(seed); s.clock += 160; run(3); assert.equal(gust.v, 0); assert.equal(out().filter((q) => q.mode === 'inside').length, 0); assert.ok(out().every((q) => !q.hidden));
});
test('you leave a line behind you, and it fills in', () => {
  const s = open(3); void s; P.enterWorld(3); const p = G.player, y0 = p.y; p.human = true; let n = 0; for (let i = 0; i < 80 && !n; i++) { const x = G.map.centre.x + 200 + i * 12; if (underfoot(G.map, x, G.map.centre.y + 260) && underfoot(G.map, x + 90, G.map.centre.y + 260)) { p.x = x; p.y = G.map.centre.y + 260; n = 1; } } assert.ok(n, 'nowhere soft'); void y0;
  G.actors = [p]; G.cam.x = p.x; G.cam.y = p.y; for (let i = 0; i < 60; i++) { p.moving = true; p.fx = 1; p.fy = 0; p.x += 1.5; tick(D); } const l = prints.filter(Boolean); assert.ok(l.length >= 6 && l.length <= 10, `${l.length}`); assert.ok(l.every((q) => q.on === 'snow' && !q.paw)); assert.ok(new Set(l.map((q) => Math.round(q.y))).size === 2, 'left and right'); p.moving = false; for (let i = 0; i < 40; i++) tick(D); assert.equal(prints.length, l.length, 'nobody is walking');
  for (let i = 0; i < 9000; i++) { p.moving = true; p.x += i % 200 < 100 ? 2 : -2; tick(D); } assert.ok(prints.length <= PRINTS, `${prints.length}`); P.enterWorld(42); tick(D); assert.equal(prints.length, 0, 'they stay in their own world');
  const grass = some((q) => q.biome === 'meadow' && !q.second); P.enterWorld(grass); G.cam.x = p.x; for (let i = 0; i < 90; i++) { G.player.moving = true; G.player.x += 2; tick(D); } assert.equal(prints.length, 0, 'on grass');
});
test('grass leans away from you and stands up again', () => {
  const seed = some((q) => q.biome === 'meadow' && !q.second && q.people > 2); open(seed); const t = G.map.props.find((p) => p.wild && /^pr_[a-z]+_4$/.test(p.sprite) && !p.bh)!; assert.ok(t); const p = G.player; G.actors = [p]; p.x = t.x - 40; p.y = t.y + 2; G.cam.x = t.x; G.cam.y = t.y; let most = 0; for (let i = 0; i < 40; i++) { p.moving = true; p.fx = 1; p.x += 1.8; tick(D); most = Math.max(most, Math.abs(lean.get(t)?.k ?? 0)); } assert.ok(most > 0.05 && most <= 0.5, `${most}`); assert.ok(lean.size <= 60); p.moving = false; for (let i = 0; i < 160; i++) tick(D); assert.equal(lean.size, 0, 'still leaning');
});
test('nothing small stays for a fight', () => {
  const seed = some((q) => q.biome === 'meadow' && !q.hush && q.people > 2); open(seed); const p = G.player, l = G.actors.filter((a) => a.passive).slice(0, 5); assert.ok(l.length >= 3); G.actors = [p, ...l]; l.forEach((a, i) => { const q = G.map.nearestFree(p.x + Math.cos(i * 1.3) * 130, p.y + Math.sin(i * 1.3) * 130, 8); a.x = a.homeX = q.x; a.y = a.homeY = q.y; }); run(3); const was = l.map((a) => far(a, p)); assert.ok(was.every((d) => d < 230), 'they were only grazing'); const f = makeFoe('raider', p.x + 60, p.y); G.actors.push(f); f.aggro = true; run(3.5, () => { G.combatT = 3; }); assert.ok(l.filter((a, i) => far(a, p) > was[i]! + 60).length >= l.length - 1, l.map((a) => Math.round(far(a, p))).join()); f.gone = true; G.combatT = 0; run(2); assert.ok(l.every((a) => a.mode !== 'flee'));
});
test('a star falls at night, not in the rain, and not while you are talking', () => {
  const seed = some((q) => q.biome === 'meadow' && q.weather === 'clear' && !q.hush && !q.law && q.people > 2), s = open(seed); const till = (h: number) => { s.clock += ((h - G.hour + 24) % 24) * 60; }; till(13); now.star(); tick(D); assert.equal(star.t, -1, 'at lunchtime'); till(23); G.busy = 1; tick(D); assert.equal(star.t, -1); G.busy = 0; tick(D); assert.ok(star.t >= 0); let n = 0; for (let i = 0; i < 200; i++) { tick(D); if (star.t < 0) n++; } assert.ok(n > 170, 'it is over quickly'); void heard;
  const wet = some((q) => q.weather === 'rain' && !q.hush && !q.law); P.enterWorld(wet); for (let i = 0; i < 6000; i++) tick(D); assert.equal(star.t, -1);
});
test('small talk takes turns, gets to the end, and isn’t repeated while it’s still in the air', () => {
  const seed = some((q) => q.state === 'village' && q.people >= 7 && !q.hush && !q.law && q.weather === 'clear'), s = open(seed); s.clock = Math.floor(s.clock / S.DAY) * S.DAY + 700; P.enterWorld(seed);
  const all = [...CHATTER, ...CHATTER_RIVAL, ...Object.values(CHATTER_PLAYER).flat()], first = new Map(all.map((l) => [l[0] as string, l])), p = G.player, c = G.map.centre; p.x = c.x + 170; p.y = c.y + 150;
  const heardNow = new Map<Actor, string>(), openers: string[] = [], going = new Map<string, number>(); let done = 0;
  run(150, () => { for (const a of G.actors) { const t = a.bubble?.text; if (!t || heardNow.get(a) === t) continue; heardNow.set(a, t); if (first.has(t)) { openers.push(t); going.set(t, 1); } else for (const [o, k] of going) if (first.get(o)![k] === t) { if (k + 1 === first.get(o)!.length) { going.delete(o); done++; } else going.set(o, k + 1); } } });
  assert.ok(openers.length >= 6, `only ${openers.length} chats`); assert.ok(done >= openers.length - 3, `${done} of ${openers.length} got to the end`);
  for (let i = 0; i < openers.length; i++) assert.ok(!openers.slice(Math.max(0, i - 6), i).includes(openers[i]!), `${openers[i]} twice in a row`);
  assert.equal(new Set(all.map((l) => l[0])).size, all.length, 'two exchanges start the same way'); for (const l of all) for (const t of l) assert.ok(t.length <= 30, `too long for a bubble: ${t}`);
});
