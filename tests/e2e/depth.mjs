// The survey desk, the tools, the yard and what they open, seen from the player's chair. `shots=DIR` keeps a picture of each.
import { mkdirSync } from 'node:fs';
import { open, begin, free, few, wreck, pass, talk, travel } from './lib.mjs';
const dir = process.argv.find((a) => a.startsWith('shots='))?.slice(6); if (dir) mkdirSync(dir, { recursive: true });
/** Somebody a third of the way through, with every plan learnt and something of everything. */
const kit = () => { const { G, S } = MVX, s = G.save; Object.assign(s.story, { gun: 1, desk: 1, tut: 9, ex: 0, sweep: 1 }); s.act = 2; s.credits = 9000; for (const t of ['line', 'coil', 'fork', 'phase', 'hailer']) { s.up[t] = true; s.story['plan_' + t] = 1; } s.quick = 'coil'; for (const [i, n] of Object.entries({ scrap: 40, copper: 60, screws: 80, alloy: 12, circuit: 14, lens: 14, cloth: 30, ember: 12, rift: 8, herb: 6 })) S.deliver(s, i, n); G.player.dead = false; };
const errs = new Map();
const shot = async (page, name) => { if (dir) await page.screenshot({ path: `${dir}/${name}.png` }); };
const shows = async (page, name, arg, tabs = 1) => { await page.evaluate(([n, a]) => { window.CLOSED = false; MVX.G.ui.open(n, a).then(() => { window.CLOSED = true; }); }, [name, arg]); await page.waitForSelector('.panel', { timeout: 6000 }).catch((e) => { throw new Error(`${name} ${arg ?? ''} never opened. ${errs.get(page).join(' | ')}`); }); for (let i = 0; i < tabs; i++) { if (tabs > 1) await page.evaluate((k) => document.querySelectorAll('.tab')[k]?.click(), i); await page.waitForTimeout(250); await shot(page, `p-${name}${arg ?? ''}${i || ''}`); } await page.evaluate(() => document.querySelector('.panel .close')?.click()); await page.waitForTimeout(80); };
const parts = {
  async yard(page) {
    await page.evaluate(() => { MVX.yard.enter(); }); await pass(page, 0.6); await free(page); await shot(page, 'yard-0');
    for (let n = 0; n < 6; n++) { await page.evaluate(() => { const { G, S, yard } = MVX, s = G.save, q = yard.stage(); for (const b of q.finds) { S.deliver(s, 'fd_' + b, 1); if (!yard.give(b)) throw new Error('would not take ' + b); } for (const [i, k] of Object.entries(q.cost)) S.deliver(s, i, k); if (!yard.ready(q)) throw new Error('not ready for ' + q.name); window.BUILT = false; void yard.build().then(() => { window.BUILT = true; }); }); await talk(page); await page.waitForFunction(() => window.BUILT); await page.waitForTimeout(150); if (n % 2 || n === 5) await shot(page, `yard-${n + 1}`); }
    const ex = await page.evaluate(() => MVX.S.exStage(MVX.G.save)); if (ex !== 6) throw new Error(`the Exchange stopped at ${ex}`);
    await shows(page, 'exchange', undefined, 2); await shows(page, 'cook'); await shows(page, 'letterbox');
  },
  async desk(page) {
    await page.evaluate(() => { MVX.places.enterCitadel(); const d = MVX.G.map.byTag.get('desk'); if (!d) throw new Error('no survey desk'); const f = MVX.G.map.nearestFree(d.x, d.y + 40, 8); MVX.G.player.x = f.x; MVX.G.player.y = f.y; MVX.G.snapCam(); }); await pass(page, 0.4); await talk(page); await shot(page, 'desk');
    await page.evaluate(() => { MVX.G.save.dialled.push(1060); }); await shows(page, 'bench', undefined, 6); for (const i of [0, 1, 2, 3, 4]) await shows(page, 'menu', i); await shows(page, 'dial');
  },
  async games(page) {
    for (const [k, a] of [['reel', { title: 'A bite!', hint: 'Hold to wind in, let go to give it line.', pull: 1, size: 0.3, icon: 115 }], ['tune', { title: 'Tune the receiver', hint: 'Make your wave lie on top of the grey one.', icon: 251 }]]) {
      await page.evaluate(([n, q]) => { window.GOT = null; MVX.G.ui.open(n, q).then((r) => { window.GOT = r; }); }, [k, a]); await page.waitForSelector('.needle'); await page.waitForTimeout(300); await shot(page, k);
      if (k === 'tune') await page.locator('.needle .btn.lit').click(); await page.waitForFunction(() => window.GOT !== null, null, { timeout: 40000 });
    }
    await page.evaluate(() => { window.GOT = null; MVX.G.ui.open('reel', { title: 'x', hint: 'y', pull: 0.1, size: 0.7, icon: 115 }).then((r) => { window.GOT = r; }); });
    // Somebody who keeps the float over the fish brings it in.
    await page.evaluate(() => { const id = setInterval(() => { const z = document.querySelector('.nzone'), f = document.querySelector('.nfish'); if (!f) { clearInterval(id); return; } const a = parseFloat(z.style.left) + parseFloat(z.style.width) / 2, on = parseFloat(f.style.left) > a; z.closest('.veil').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (!on) window.dispatchEvent(new PointerEvent('pointerup')); }, 16); }); await page.waitForFunction(() => window.GOT !== null, null, { timeout: 40000 }); const got = await page.evaluate(() => window.GOT); if (!got) throw new Error('an easy fish got away');
  },
  async seals(page) {
    for (const kind of ['gap', 'ice', 'crystal', 'wall', 'veil']) {
      const n = await page.evaluate((k) => { for (let i = 1000; i < 9000; i++) if (MVX.sealsOf(MVX.G.profile(i)).includes(k)) return i; return -1; }, kind); if (n < 0) throw new Error(`nowhere has a ${kind}`);
      await travel(page, n); await page.evaluate((k) => { const G = MVX.G, q = G.map.sites.find((s) => s.kind === k); if (!q) throw new Error(`no ${k} was laid`); G.map.groups.length = 0; G.foes?.splice?.(0); const f = G.map.nearestFree(q.x, q.y + 46, 9); G.player.x = f.x; G.player.y = f.y; G.snapCam(); }, kind); await pass(page, 0.7); await talk(page); await shot(page, `seal-${kind}`); await shows(page, 'menu', 1);
    }
  },
  async tools(page) {
    // Across the water and back, by the rope, on real frames.
    const n = await page.evaluate(() => { for (let i = 1000; i < 9000; i++) if (MVX.sealsOf(MVX.G.profile(i))[0] === 'gap') return i; }); await travel(page, n);
    const across = async (tag) => { await page.evaluate((t) => { const G = MVX.G; for (const a of G.actors) if (a.team === 'foe') a.gone = true; G.map.groups.length = 0; const q = G.map.byTag.get(t); G.player.x = q.x; G.player.y = q.y + 22; }, tag); await pass(page, 0.3); await page.evaluate((t) => { const s = MVX.G.map.byTag.get(t); MVX.useProp(s); }, tag); await pass(page, 2.2); return page.evaluate(() => { const G = MVX.G, s = G.map.sites.find((q) => q.kind === 'gap'); return { over: Math.hypot(G.player.x - s.far.x, G.player.y - s.far.y) < 70, script: !!G.player.script, busy: G.busy }; }); };
    let r = await across('seal0'); if (!r.over || r.script || r.busy) throw new Error(`did not land: ${JSON.stringify(r)}`); await page.evaluate(() => { void MVX.useProp(MVX.G.map.byTag.get('seal0c')); }); await talk(page); if (!(await page.evaluate(() => MVX.S.countAll(MVX.G.save, 'fd_' + MVX.G.prof.biome)))) throw new Error('the islet was empty'); await shot(page, 'islet');
    await page.evaluate(() => MVX.useProp(MVX.G.map.byTag.get('seal0b'))); await pass(page, 2.2); if (await page.evaluate(() => { const G = MVX.G, s = G.map.sites[0]; return Math.hypot(G.player.x - s.x, G.player.y - s.y) > 80; })) throw new Error('could not get back off the islet');
    // Each of them, pointed at something with teeth.
    for (const t of ['line', 'coil', 'fork', 'phase', 'hailer']) { const q = await page.evaluate((k) => { const G = MVX.G, s = G.save; G.player.hp = G.player.maxHp; s.energy = 999; G.cds.tool = 0; s.quick = k; for (const a of G.actors) if (a.team === 'foe') a.gone = true; const f = MVX.foe('wolf', G.player.x + 60, G.player.y, {}); f.hp = f.maxHp = 500; f.aggro = true; G.player.face(f.x, f.y); window.FOE = f; const e = s.energy; MVX.item(k); return { spent: e - s.energy, cd: G.cds.tool }; }, t); await pass(page, 0.25); await shot(page, `tool-${t}`); if (!(q.cd > 0)) throw new Error(`${t} did nothing: ${JSON.stringify(q)}`); await pass(page, 0.3); }
  },
  async deep(page) {
    const seen = new Set(); for (let i = 1000; i < 6000 && seen.size < 7; i++) { const q = await page.evaluate((a) => { for (let n = a; n < 6000; n++) { const p = MVX.G.profile(n); if (!p.pois.some((k) => k === 'grotto' || k === 'vault' || k === 'ruin')) continue; const t = MVX.themeOf(p).id; if (window.SEEN?.includes(t) || t === 'deep') continue; (window.SEEN ??= []).push(t); return { n, t }; } return null; }, i); if (!q) break; seen.add(q.t); i = q.n; await travel(page, q.n); await page.evaluate(() => { const G = MVX.G, i = G.map.pois.findIndex((p) => p.kind === 'grotto' || p.kind === 'vault' || p.kind === 'ruin'); MVX.places.enterUnder(G.map.pois[i].tag, i, 1); }); await pass(page, 1); await talk(page); await shot(page, `deep-${q.t}`); }
    if (seen.size < 6) throw new Error(`only ${[...seen]} underground`);
  },
};
const only = process.argv.find((a) => a.startsWith('only='))?.slice(5).split(','); let bad = 0;
await few(Object.entries(parts).filter(([k]) => !only || only.includes(k)), async ([name, f]) => { const { page, errors, close } = await open(); errs.set(page, errors); try { await begin(page); await page.evaluate(kit); await talk(page); await f(page); if (errors.length) throw new Error(errors.join('\n')); console.log('ok', name); } catch (e) { bad++; console.log('FAILED', name, String(e.message ?? e).slice(0, 900)); } await close(); });
process.exit(bad ? 1 : 0);
