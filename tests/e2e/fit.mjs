// What’s on the screen while you play has to share it: health, the small map, the goal, where you are, a lesson, notices and the buttons. Every size of screen, either hand, and the largest writing.
//   node tests/e2e/fit.mjs [touch] [desk]     SHOTS=folder keeps a picture of each
import { open, begin, talk, few, wreck } from './lib.mjs';
const SIZES = { touch: ['640x360', '740x360', '844x390', '932x430', '960x411', '1024x600', '1104x884', '832x750', '750x832', '672x841', '884x1104', '390x844', '360x740', '412x915'], desk: ['1024x768', '1280x720', '1366x768', '1600x900', '1920x1080'] };
const NOTE = ['You tread on a twig. The crack runs all the way up the tree.', '+4 Rift Credits'], LESSON = ['Special', 'Your special: every blow you’ve landed in the last five seconds lands again'], GOAL = 'Find who was counting the evens, in another town you lit';
const pick = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SIZES);
const run = async (k) => {
  const touch = k === 'touch', { page, errors, close } = await open({ viewport: { width: 960, height: 411 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), bad = []; let n = 0;
  try {
    await begin(page); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page);
    await page.evaluate((touch) => { const { G, S, input } = MVX, s = G.save; if (touch) input.source = 'touch'; for (const q of ['wrench', 'nailer', 'blade']) S.addWeapon(s, q, 2); s.credits = 5000; S.give(s, 'medgel', 5); s.quick = 'medgel'; s.act = 2; G.set.hints = false; for (const q of ['wire', 'coil', 'dead', 'gun', 'nine', 'ixi', 'citadel', 'hintMove', 'hintUse', 'hintFight']) s.story[q] = 1; MVX.places.enterWorld(1008); for (const f of G.actors) if (f.team === 'foe') f.gone = true; const a = G.actors.find((q) => q.person), p = G.map.nearestFree(a.x + 22, a.y + 12, 8); G.player.x = p.x; G.player.y = p.y; G.snapCam(); }, touch);
    await page.waitForTimeout(900);
    for (const size of SIZES[k]) {
      const [width, height] = size.split('x').map(Number); await page.setViewportSize({ width, height });
      for (const left of touch ? [false, true] : [false]) for (const text of [1, 1.3]) {
        await page.evaluate(([left, text, NOTE, LESSON]) => { const { G, ui } = MVX; G.set.left = left; G.set.text = text; window.dispatchEvent(new Event('resize')); document.getElementById('toasts').replaceChildren(); for (const t of NOTE) ui.toast(t + ' ', 48); const L = document.querySelector('#lesson'); document.body.classList.add('teaching'); L.className = 'on'; L.innerHTML = `<b>${LESSON[0]}</b><span>${LESSON[1]}</span>`; }, [left, text, NOTE.map((t) => t + '\u200b'.repeat(n % 7)), LESSON]);
        await page.waitForTimeout(260); n++;
        const out = await page.evaluate(([touch, goal]) => {
          document.getElementById('goal').textContent = goal;
          const q = (s) => [...document.querySelectorAll(s)].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width).map((e) => { const r = e.getBoundingClientRect(); return { n: e.id || e.className, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
          const S = q('.vitals > *, .goal, #place, #sys, #toasts, #lesson.on'), all = [...S, ...(touch ? q('.tb') : [])], out = [];
          for (const s of S) { if (s.l < -1 || s.t < -1 || s.r > innerWidth + 1 || s.b > innerHeight + 1) out.push(`${s.n} runs off the screen`); for (const o of all) if (o !== s && s.l < o.r - 2 && o.l < s.r - 2 && s.t < o.b - 2 && o.t < s.b - 2) out.push([s.n, o.n].sort().join(' lies on ')); }
          if (!S.some((s) => s.n === 'toasts') || !S.some((s) => s.n === 'lesson')) out.push('the notices or the lesson didn’t show'); return [...new Set(out)];
        }, [touch, GOAL]);
        for (const o of out) bad.push(`${size}${left ? ', left-handed' : ''}${text > 1 ? ', largest text' : ''}: ${o}`); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/fit-${size}${left ? 'l' : ''}${text > 1 ? 'b' : ''}.png` });
      }
    }
  } catch (e) { bad.push(String(e.stack ?? e).slice(0, 900) + (await wreck())); }
  await close(); bad.push(...new Set(errors)); console.log(`${bad.length ? 'FAIL' : 'PASS'} ${k}, ${n} screens${bad.slice(0, 30).map((b) => `\n  ${b}`).join('')}`); return !bad.length;
};
process.exit((await few(pick, run)).every(Boolean) ? 0 : 1);
