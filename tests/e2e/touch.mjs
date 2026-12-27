// Looks at every screen the way a finger does. Nothing may cover a button, spill out of it, or fall off the edge.
//   node tests/e2e/touch.mjs [size ...]     PART=windows or PART=people does half of it, SEEDS=3,47 picks the worlds
import { open, begin, talk, few, wreck } from './lib.mjs';
const SIZES = { phone: [844, 390], fold: [832, 720], tall: [672, 841], upright: [390, 844], small: [640, 360], desktop: [1280, 720] };
const PART = process.env.PART, SEEDS = (process.env.SEEDS ?? '3,1008').split(',').map(Number);
const pick = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SIZES);
/** Runs in the page: problems with whatever is on the screen now. */
const look = () => {
  const out = [], W = innerWidth, H = innerHeight, seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && e.checkVisibility(); };
  const name = (e) => `${e.className || e.tagName} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 34)}"`;
  const scroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) return p; return null; };
  for (const e of document.querySelectorAll('#ui button, #ui [data-f], #ui summary')) {
    if (!seen(e)) continue;
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);
    if (x < 0 || y < 0 || x > W || y > H) out.push(`off the screen: ${name(e)}`);
    else if (!e.disabled && !(t && (e === t || e.contains(t)))) out.push(`covered by ${t ? name(t) : 'nothing'}: ${name(e)}`);
    if (r.right > W + 1 || r.left < -1) out.push(`runs off the side: ${name(e)}`);
    if (e.matches('.opt') && r.height > H * 0.4) out.push(`far too tall: ${name(e)}`);
    for (const k of e.querySelectorAll('img, span, b, small, p, h4')) { if (!seen(k)) continue; const q = k.getBoundingClientRect(); if (q.bottom > r.bottom + 3 || q.top < r.top - 3 || q.right > r.right + 3 || q.left < r.left - 3) { out.push(`${k.tagName} spills ${Math.round(Math.max(q.bottom - r.bottom, r.top - q.top, q.right - r.right, r.left - q.left))}px out of ${name(e)}`); break; } }
  }
  for (const e of document.querySelectorAll('#ui p, #ui h2, #ui h3, #ui h4, #ui dd, #ui .rowb, #ui .good, #ui .person, #ui .opt-row, #ui .task, #ui .set')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); if (r.right > W + 1) out.push(`text runs off the side: ${name(e)}`); else if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth && getComputedStyle(e).display !== 'inline') out.push(`too wide by ${e.scrollWidth - e.clientWidth}px: ${name(e)}`); }
  for (const e of document.querySelectorAll('#ui .panel, #ui .say, #ui .inner')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); if (r.top < -1 || r.bottom > H + 1 || r.left < -1 || r.right > W + 1) out.push(`window off the screen: ${name(e).slice(0, 40)}`); }
  void scroller; return [...new Set(out)];
};
/** How long a press may take to land. With the whole picture drawn by the processor, one frame of a window can take a second or two. */
const PRESS = 15000;
const run = async (k) => {
  const [w, h] = SIZES[k], touch = k !== 'desktop', { page, errors, close } = await open({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const bad = new Map(), check = async (where) => { await page.waitForTimeout(120); for (const p of await page.evaluate(look)) bad.set(p, bad.get(p) ?? where); }; let screens = 0;
  const tap = async (sel) => { const b = page.locator(sel).last(); if (touch) await b.tap({ timeout: PRESS }); else await b.click({ timeout: PRESS }); };
  try {
    await check('title'); await page.getByRole('button', { name: 'New game' }).click(); await check('new game'); await page.getByRole('button', { name: 'Begin' }).click(); await page.waitForFunction(() => MVX.G.map && MVX.G.save?.story.intro);
    await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page);
    // The buttons under the right thumb, with everything on show.
    await page.evaluate((touch) => { const { G, S, input } = MVX, s = G.save; if (touch) input.source = 'touch'; for (const q of ['wrench', 'nailer', 'blade']) S.addWeapon(s, q, 2); s.credits = 5000; s.fame = 60; for (const [q, n] of [['medgel', 5], ['copper', 9], ['rift', 6], ['screws', 20], ['bread', 2], ['alloy', 8], ['circuit', 4], ['battery', 4], ['ember', 5]]) S.give(s, q, n); s.quick = 'medgel'; s.act = 2; G.set.hints = false; for (const q of ['wire', 'coil', 'dead', 'gun', 'nine', 'ixi', 'citadel', 'hintMove', 'hintUse', 'hintFight']) s.story[q] = 1; MVX.places.enterWorld(1008); for (const f of G.actors) if (f.team === 'foe') f.gone = true; const a = G.actors.find((q) => q.person); const p = G.map.nearestFree(a.x + 22, a.y + 12, 8); G.player.x = p.x; G.player.y = p.y; G.snapCam(); }, touch);
    await page.waitForTimeout(700);
    if (touch) for (const p of await page.evaluate(() => { const out = [], R = [...document.querySelectorAll('.tb')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ e, r: e.getBoundingClientRect() }));
      for (const { e, r } of R) { if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < 0 || r.top < 0) out.push(`button off the screen: ${e.className}`); for (const k of e.children) { const q = k.getBoundingClientRect(); if (q.width && (q.top < r.top - 1 || q.bottom > r.bottom + 1 || q.left < r.left - 1 || q.right > r.right + 1)) out.push(`${k.tagName} spills out of ${e.className}`); } }
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i].r, b = R[j].r, d = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2); if (d < (a.width + b.width) / 2 - 3) out.push(`${R[i].e.className} overlaps ${R[j].e.className}`); }
      const S = [...document.querySelectorAll('.vitals > *, .goal, #place, #sys')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ e, r: e.getBoundingClientRect() })); for (const s of S) { if (s.r.right > innerWidth + 1 || s.r.left < -1) out.push(`${s.e.id || s.e.className} off the screen`); for (const o of [...R, ...S]) if (o !== s && s.r.left < o.r.right - 2 && o.r.left < s.r.right - 2 && s.r.top < o.r.bottom - 2 && o.r.top < s.r.bottom - 2) out.push(`${s.e.id || s.e.className} overlaps ${o.e.id || o.e.className}`); }
      return [...new Set(out)]; })) bad.set(p, 'the thumb buttons');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/touch-${k}.png` });
    // Every window, and every tab in it. Home has been lived in by now.
    await page.evaluate(() => { const { G, S } = MVX, s = G.save; Object.assign(s.story, { pip: 1, pipHow: 'bread', boiler: 1, rime: 1, quietDone: 1, digit2: 1, vance: 'bluff', choir: 'third', tape: 1, blood: 1 }); s.relics = ['tooth', 'globe', 'frog', 'eye', 'bell']; s.show = ['r.tooth', 'k.pip']; Object.assign(s.up, { tank: true, cabinet: true, jukebox: true });
      s.codex.fish = { fish: 6, boot: 1, eel: 2 }; for (const [i, n] of [1000, 1060, 1111, 1200, 1300].entries()) { const w = S.delta(s, n); w.visits = 1 + i; const m = S.mem(w, 'p1'); m.met = true; m.rel = 20 + i; m.card = JSON.stringify({ n: 'Somebody With A Long Name', p: 'farmerw', d: 2, j: 'Lamplighter', t: [] }); if (i === 1) m.dead = true; } });
    if (PART !== 'people') for (const [p, arg] of [['menu', 0], ['bench'], ['dial'], ['dial', { away: true }], ['locker'], ['case'], ['photos'], ['jukebox'], ['tank'], ['cabinet'], ['board', { bounty: false }], ['board', { bounty: true }], ['gift', { who: 'Somebody With A Long Name' }], ['shop', 'stock']]) {
      await page.evaluate(([p, arg]) => { const a = arg === 'stock' ? { stock: ['medgel', 'copper', 'rift', 'tea', 'record', 'battery'].map((id) => ({ id, n: 3, price: 12 })), factor: 1, who: 'Somebody With A Long Name', buys: true, portrait: 'scholar', seed: 1008, id: 'x' } : arg; void MVX.ui.open(p, a); }, [p, arg]);
      await page.waitForFunction(() => document.querySelector('#ui .panel, #ui .picture'), null, { timeout: 10000 }); const tabs = await page.locator('#ui .tab').count();
      for (let i = 0; i < Math.max(1, tabs); i++) { if (tabs) { await page.locator('#ui .tab').nth(i).click({ timeout: PRESS }); await page.waitForFunction((n) => document.querySelectorAll('#ui .tab')[n]?.classList.contains('on'), i, { timeout: 5000 }); } await check(`${p}${tabs ? ' tab ' + (i + 1) : ''}`); screens++; if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/touch-${k}-${p}${i}.png` }); }
      if (await page.locator('#ui .close').count()) await tap('#ui .close'); else await page.keyboard.press('Escape'); await page.waitForFunction(() => !MVX.ui.modal(), null, { timeout: 5000 }).catch(() => {});
      if (await page.evaluate(() => MVX.ui.modal())) { bad.set(`${p} would not close`, p); await page.keyboard.press('Escape'); }
    }
    // Talk to people with real taps: every subject once, then a real tap on the way out.
    if (PART !== 'windows') for (const seed of SEEDS) {
      await page.evaluate((n) => { MVX.places.enterWorld(n); for (const f of MVX.G.actors) if (f.team === 'foe') f.gone = true; }, seed); await page.waitForTimeout(200);
      const ids = await page.evaluate(() => MVX.G.actors.filter((a) => a.person && !a.gone && a.mode !== 'inside').slice(0, 5).map((a) => a.person.id));
      for (const id of ids) {
        if (!(await page.evaluate((q) => { const a = MVX.G.actors.find((b) => b.person?.id === q); if (!a || a.gone || a.team === 'foe' || MVX.G.busy) return false; void MVX.talkTo(a); return true; }, id))) continue;
        const done = new Set(); let gone = false;
        for (let n = 0; n < 160 && !gone; n++) {
          await page.waitForTimeout(100);
          if (await page.locator('#ui .panel').count()) { await tap('#ui .panel .close'); continue; }
          if (await page.locator('#ui .picture').count()) { await tap('#ui .picture'); continue; }
          const opts = await page.locator('#ui .opt').evaluateAll((L) => L.map((e) => ({ t: e.textContent, off: e.disabled })));
          if (!opts.length) { if (await page.evaluate(() => !MVX.G.busy)) { gone = true; break; } if (await page.locator('#ui .say').count()) await tap('#ui .say').catch(() => {}); continue; }
          await check(`talking to ${id} in ${seed}`); screens++;
          let i = opts.findIndex((o) => !o.off && !done.has(o.t) && !/Attack|Kill|Threaten|Frighten|heard of me/.test(o.t) && !/^(Goodbye|Not|Leave|Never|I need)/.test(o.t)); if (i < 0) i = opts.length - 1;
          done.add(opts[i].t); const b = page.locator('#ui .opt').nth(i);
          try { if (touch) await b.tap({ timeout: PRESS }); else await b.click({ timeout: PRESS }); } catch { bad.set(`could not be pressed: "${opts[i].t}"`, `${id} in ${seed}`); await page.evaluate((j) => document.querySelectorAll('#ui .opt')[j]?.click(), opts.length - 1); }
        }
        if (!gone) { bad.set(`no way out of talking to ${id}`, String(seed)); await page.evaluate(() => MVX.ui.endTalk()); break; }
      }
    }
  } catch (e) { bad.set(String(e.stack ?? e).slice(0, 900) + (await wreck()), 'the test itself'); }
  await close(); for (const e of new Set(errors)) bad.set(e, 'an error');
  console.log(`${bad.size ? 'FAIL' : 'PASS'} ${k} ${w}x${h}, ${screens} screens${[...bad].slice(0, 40).map(([p, at]) => `\n  [${at}] ${p}`).join('')}`); return !bad.size;
};
const ok = (await few(pick, run)).every(Boolean);
process.exit(ok ? 0 : 1);
