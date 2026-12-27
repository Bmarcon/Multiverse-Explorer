// The web copy, with a game already under way in it, for trying something new without playing up to it first. Usage: node tools/preview.mjs <folder>
// Run `npm run build` and then `node tools/page.mjs <folder>` before it. A game already saved in the page is never touched.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { begin, open, talk } from '../tests/e2e/lib.mjs';
const out = resolve(process.argv[2] ?? 'release/page'), { page, errors, close } = await open();
await begin(page); await talk(page);
await page.evaluate(() => {
  const { G, S, places, profile, wedge } = MVX, s = G.save; s.name = 'Lake test'; s.act = 2;
  Object.assign(s.story, { walk: 0, intro: 1, wire: 1, coil: 0, gun: 1, dead: 1, plan_wedge: 1 }); for (const k of ['move', 'use', 'dial', 'talk', 'recall', 'rift1']) s.story['h_' + k] = 1;
  Object.assign(s.up, { scan1: true, scan2: true, suit1: true, suit2: true, blink: true, wedge: true }); S.addWeapon(s, 'saw', 3); S.addWeapon(s, 'rail', 2); s.credits = 200; s.clock = 6 * S.DAY; for (const [k, n] of [['rift', 25], ['medgel', 5]]) S.give(s, k, n);
  // Two quiet cold worlds, one bitter one and one of glass, as if you’d been. Then the bank of a lake with company.
  const pick = (n, f) => { for (; ; n++) { const p = profile(n, s.zero); if (!p.rare && !p.secret && !p.authored && f(p)) return n; } }, L = [pick(1000, (p) => p.biome === 'frost' && p.danger === 9), pick(1000, (p) => p.biome === 'glass' && p.danger === 5), pick(1000, (p) => p.biome === 'frost' && !p.second && p.danger <= 2)]; for (const n of L) { S.delta(s, n).visits = 1; s.dialled.push(n); wedge.keep(n, true); }
  places.enterWorld(9760); s.clock += ((10 - G.hour + 24) % 24) * 60; G.busy = 0; const m = G.map, at = m.sites.find((q) => q.kind === 'gap'); G.d.flags['pin:' + at.tag] = 1; s.hp = G.player.hp = G.player.maxHp; G.persist();
  window.WHERE = [Math.round(at.x - m.spawn.x), Math.round(at.y - m.spawn.y)];
});
await page.waitForTimeout(400);
const kept = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('mvx.')))), at = await page.evaluate(() => WHERE); if (errors.length) throw new Error(errors.join('\n')); await close();
writeFileSync(join(out, 'ready.js'), `// A game to try things in, put there only if there isn’t one already.\n(() => { const L = ${JSON.stringify(kept)}; let s; try { s = localStorage; s.length; } catch { const m = new Map(); s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; try { Object.defineProperty(window, 'localStorage', { configurable: true, value: s }); } catch { return; } }\n  if (!Object.keys(L).some((k) => /slot|save/.test(k) && s.getItem(k))) for (const k in L) if (s.getItem(k) === null) s.setItem(k, L[k]); })();\n`);
const f = join(out, 'index.html'), t = readFileSync(f, 'utf8'); if (!t.includes('ready.js')) writeFileSync(f, t.replace(/<script/, '<script src="ready.js"></script>\n<script'));
console.log(`ready: ${Object.keys(kept).join(', ')}; the lake is ${at.join(', ')} from the landing`);
