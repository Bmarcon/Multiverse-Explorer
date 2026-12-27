// The web copy, with a game already under way in it, for trying something new without playing up to it first. Usage: node tools/preview.mjs <folder>
// Run `npm run build` and then `node tools/page.mjs <folder>` before it. It goes in the first empty slot, once. A game already saved in the page is never touched.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { begin, open, talk } from '../tests/e2e/lib.mjs';
const NAME = 'Creature test', out = resolve(process.argv[2] ?? 'release/page'), { page, errors, close } = await open();
await begin(page); await talk(page);
const told = await page.evaluate((name) => {
  const { G, S, places, profile, wedge, wedgeOf, rare } = MVX, RARES = rare.RARE, s = G.save; s.name = name; s.act = 2;
  Object.assign(s.story, { walk: 0, intro: 1, wire: 1, coil: 0, gun: 1, dead: 1, plan_wedge: 1 }); for (const k of ['move', 'use', 'dial', 'talk', 'recall', 'rift1']) s.story['h_' + k] = 1;
  Object.assign(s.up, { scan1: true, scan2: true, suit1: true, suit2: true, blink: true, wedge: true, scan3: true, trap: true, pocket: true, pocket2: true }); Object.assign(s.story, { plan_pocket: 1, plan_pocket2: 1 }); for (const w of ['baton', 'nailer', 'hammer']) S.addWeapon(s, w, 3); s.credits = 200; s.clock = 6 * S.DAY; for (const [k, n] of [['rift', 80], ['medgel', 6]]) S.give(s, k, n);
  const plain = (n) => { const p = profile(n, s.zero); return p.rare || p.secret || p.authored || n === s.zero ? null : p; }, pick = (n, f) => { for (const end = n + 300000; n < end; n++) { const p = plain(n); if (p && f(p, wedgeOf(p))) return n; } throw new Error('nowhere like that: ' + f); };
  // Somewhere to stand: green, dry, a bit dangerous, with water to freeze and plenty living there.
  const here = pick(4000, (p) => { if (p.biome !== 'meadow' || p.second || p.law || p.weather !== 'clear' || p.danger !== 3 || p.people < 4) return false; const m = places.buildWorld(p.seed).map, t = m.spawn, near = m.groups.filter((g) => Math.hypot(g.x - t.x, g.y - t.y) < 700); if (near.length < 3) return false; let wet = 0; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 60 + i * 7; if (m.wet(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r)) wet++; } return wet > 4; });
  // One of everything there is, called what it does, as if you’d been. Mild ones, then a few that aren’t.
  const L = []; for (let n = 1000, got = new Set(); got.size < 25 && n < 60000; n++) { const p = plain(n), w = p && wedgeOf(p); if (!p || p.danger > 4 || w.other || w.does.length > 1 || got.has(w.does[0]) || n === here) continue; got.add(w.does[0]); L.push(n); }
  L.push(pick(1000, (p, w) => w.other && w.does[0] === 'ice'), pick(1000, (p, w) => p.danger < 6 && w.does.join() === 'storm,ice'), pick(1000, (p, w) => p.danger === 9 && w.does.join() === 'storm'), pick(1000, (p, w) => p.danger === 9 && w.does.join() === 'embers'));
  for (const n of L) { const d = S.delta(s, n), p = profile(n, s.zero); d.visits = 1; d.name = wedgeOf(p).name + (p.danger === 9 ? ', fierce' : ''); s.dialled.push(n); } for (const n of [L.at(-3), L.at(-2), L.at(-4)]) wedge.keep(n, true);
  // Somebody to come along.
  let mate; for (let n = 3000; !mate && n < 3400; n++) { const p = plain(n); if (p) { mate = places.buildWorld(n).people.find((q) => q.canJoin && !q.story && q.species === 'human'); if (mate) { s.crew.push({ seed: n, id: mate.id, name: mate.name, sprite: mate.sprite, portrait: mate.portrait, danger: mate.danger, species: mate.species, traits: mate.traits, job: mate.job, mood: 70, pitch: mate.pitch, hue: mate.hue }); s.active = `${n}:${mate.id}`; } } }
  S.delta(s, here).visits = 1; S.delta(s, here).name = 'By the water'; s.dialled.push(here);
  // Two of each kind that won’t settle: one you’ve seen through, to leave ajar, and one you haven’t been to.
  for (const k of ['still', 'backwards']) { let n = 20000; const next = () => { for (n++; rare.rareOf(n) !== k || profile(n, s.zero).danger > 5; n++); return n; }; const a = next(), b = next(); S.delta(s, a).visits = 1; S.delta(s, a).flags.won = 1; S.delta(s, a).name = `${RARES[k].name}, already seen through`; s.dialled.push(a); s.marks[b] = `Won’t settle. ${k === 'still' ? 'One' : 'The other'} to go and see`; wedge.keep(a, true); }
  // Places with something living in them because of you, and one with somebody who ought to be given a fright.
  const town = (n, name, id, ago) => { const d = S.delta(s, n); d.visits = 1; d.name = name; d.lastDay = 0; s.dialled.push(n); if (id) d.deeds = [{ k: 'loose', d: s.clock / S.DAY - ago, x: id }]; }, calm = (p) => p.state === 'village' && !p.second && !p.law && p.danger >= 3 && p.danger <= 5;
  town(pick(40000, (p) => calm(p) && p.biome === 'autumn'), 'A moss golem, three days in', 'golem', 3.2); town(pick(41000, (p) => calm(p) && p.biome === 'crystal'), 'An advert, six days in', 'adbot', 6.2); town(pick(42000, (p) => calm(p) && p.biome === 'autumn'), 'A bone slime, six days in', 'slime', 6.2);
  town(pick(43000, (p) => { if (!calm(p) || p.biome !== 'verdant' || p.danger < 4) return false; const m = places.buildWorld(p.seed).map; return m.groups.filter((g) => g.tag === 'camp').length > 1; }), 'Raiders. Nobody’s let one go here yet');
  s.pocket = [{ id: 'beeknight', from: 12000, lvl: 5, hp: 1, day: 6, won: 2 }, { id: 'wolf', from: 12001, lvl: 5, hp: 1, day: 6 }]; S.give(s, 'circuit', 2); S.give(s, 'bread', 2);
  // At home, next to the card rack, in the morning.
  s.clock = 6 * S.DAY + 9 * 60; places.enterGarage(); { const r = G.map.byTag.get('rack'), p = G.player; p.x = r.x; p.y = r.y + 16; p.face(r.x, r.y); G.snapCam(); } G.busy = 0; s.hp = G.player.hp = G.player.maxHp; G.persist();
  return { worlds: L.length, with: s.crew[0]?.name, crystals: S.count(s, 'rift') };
}, NAME);
await page.waitForTimeout(400);
const save = await page.evaluate(() => localStorage.getItem('mvx.save' + MVX.G.save.slot)), set = await page.evaluate(() => localStorage.getItem('mvx.settings')); if (errors.length) throw new Error(errors.join('\n')); if (!save) throw new Error('nothing was saved'); await close();
writeFileSync(join(out, 'ready.js'), `// A game to try things in, put in the first empty slot, once.\n(() => { const SAVE = ${JSON.stringify(save)}, SET = ${JSON.stringify(set)}, GIVEN = ${JSON.stringify('mvx.given.' + NAME)}; let s; try { s = localStorage; s.length; } catch { const m = new Map(); s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; try { Object.defineProperty(window, 'localStorage', { configurable: true, value: s }); } catch { return; } }\n  try { if (s.getItem(GIVEN)) return; const used = Array.from({ length: s.length }, (_, i) => s.key(i)), free = [0, 1, 2].find((i) => !used.some((k) => new RegExp('^mvx\\\\.[a-z]+' + i + '$').test(k))); if (free === undefined) return; s.setItem('mvx.save' + free, SAVE); s.setItem('mvx.at' + free, String(Date.now())); if (SET && s.getItem('mvx.settings') === null) s.setItem('mvx.settings', SET); s.setItem(GIVEN, '1'); } catch { /* no room for it. The game still starts */ } })();\n`);
const f = join(out, 'index.html'), t = readFileSync(f, 'utf8'); if (!t.includes('ready.js')) writeFileSync(f, t.replace(/<script/, '<script src="ready.js"></script>\n<script'));
console.log('ready: ' + JSON.stringify(told));
