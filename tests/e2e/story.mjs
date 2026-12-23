// Plays the whole story through the real interface, from the title screen to an ending.
//   node tests/e2e/story.mjs [answered|walk|stay|alone] [shot dir]
// `alone` loses the clinic once and the last fight with Grey once, kills him, and still has six promises.
import { open, begin, talk, use, enter, leave, travel, beat, hold, free, pass, wreck, state, picked } from './lib.mjs';
const alone = process.argv[2] === 'alone', end = alone ? 'answered' : process.argv[2] ?? 'walk', dir = process.argv[3], T0 = Date.now();
const { page, errors, close } = await open();
/** You lose, and the game puts you back where you can try again. It is over once you are up, nobody is talking, and `clean` says the place has been cleared. */
const fall = async (clean) => {
  await free(page); await page.evaluate(() => { const { G, hurt } = MVX; G.player.hurtT = 0; hurt(G.player, 9999, { pure: true }); });
  await page.waitForFunction(() => MVX.G.dead, null, { timeout: 5000 }); await page.waitForFunction(() => !MVX.G.dead, null, { timeout: 30000 }); await talk(page); await free(page); await page.waitForFunction(clean, null, { timeout: 15000 });
};
let n = 0; const shot = async (k) => { if (dir) await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${k}.png` }); };
const say = async (t) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's', t, JSON.stringify(await state(page)));
const act = { answered: ['Leave it on, as'], walk: ['Smash it'], stay: ['Turn it round'] }[end];
try {
  await begin(page);
  await page.evaluate(() => { MVX.G.set.textSpeed = 80; });
  await talk(page);
  await use(page, 'locker'); await use(page, 'bench', ['Biscuit']); await say('prologue');
  await use(page, 'machine');
  await travel(page, 3); await shot('hollowmere');
  await use(page, 'pip', [end === 'stay' ? 'Frighten' : end === 'walk' ? 'truth' : 'bread']); await say('pip');
  await enter(page, 'clinic'); await page.waitForTimeout(300); await shot('clinic'); await use(page, 'ilse', ['Goodbye']);
  await leave(page);
  await page.evaluate(() => { const G = MVX.G, q = G.map.pois.find((p) => p.kind === 'den'); G.player.x = q.x; G.player.y = q.y + 170; G.snapCam(); });
  await page.waitForTimeout(1500); await shot('rimeback');
  await beat(page, 'rimeback'); await page.waitForTimeout(500);
  await page.evaluate(() => { for (const k of MVX.G.pickups) { k.x = MVX.G.player.x; k.y = MVX.G.player.y; } }); await page.waitForTimeout(900); await say('crab');
  await enter(page, 'clinic'); await use(page, 'ilse', ['three ember crystals']); await say('boiler');
  await leave(page); await page.waitForTimeout(1200);
  await talk(page, [{ answered: 'Side with Ilse', walk: 'You can go together', stay: 'Side with Bram' }[end]]); await shot('argued'); await say('argument');
  await travel(page, -2); await shot('citadel'); await use(page, 'nine', ['Goodbye']); await use(page, 'ixi', ['Goodbye']); await say('citadel');
  await travel(page, 47, ['Play along']); await shot('cinder'); await use(page, 'sable', ['Goodbye']);
  await enter(page, 'store'); await shot('store'); await use(page, 'collars'); await leave(page);
  await enter(page, 'base'); await use(page, 'vance', end === 'walk' ? ['Take it from him'] : ['touched my collars', 'Tear out', 'Not yet']);
  if (end === 'walk') { await page.waitForTimeout(600); await shot('vance'); await beat(page, 'vance'); await page.waitForTimeout(400); await enter(page, 'base'); await use(page, 'ledger', ['Tear out']); }
  await leave(page); await say('ledger');
  await page.waitForTimeout(300); await use(page, 'sable', ['Come with me']); await say('sable joins');
  await travel(page, 112); await shot('choir'); await use(page, 'oom', ['Goodbye']); await use(page, 'thessaly', ['Goodbye']);
  await page.evaluate(() => { MVX.G.gain('rift', 3); MVX.G.gain('copper', 6); });
  await enter(page, 'temple'); await shot('temple'); await use(page, 'device', act); await leave(page); await say('choir');
  if (end === 'walk') { await page.waitForTimeout(1200); await shot('choirmother'); await beat(page, 'choirmother'); }
  await travel(page, 808); await shot('halden'); await use(page, 'crumb'); await enter(page, 'garage'); await use(page, 'tapes'); await leave(page);
  await page.evaluate(() => { const G = MVX.G, q = G.map.pois.find((p) => p.kind === 'relay'); G.player.x = q.x; G.player.y = q.y + 210; G.snapCam(); });
  await page.waitForTimeout(1500); await shot('warden'); await beat(page, 'warden'); await page.waitForTimeout(700);
  await use(page, await page.evaluate(() => MVX.G.map.pois.find((p) => p.kind === 'relay').tag));
  await enter(page, 'garage'); await use(page, 'tapes', ['Come on home']); await leave(page); await say('halden');
  await travel(page, -2); await use(page, 'ixi'); await say('the blood');
  await travel(page, -1, ['Reach for your weapon']); await page.waitForTimeout(500); await shot('grey'); await say('bench');
  await beat(page, 'greyboss'); await page.waitForTimeout(400); await talk(page); await say('call');
  await travel(page, 3); await shot('quiet'); await enter(page, 'clinic'); await use(page, 'ilse', ['Light it']); await page.waitForTimeout(400);
  if (alone) {
    await page.waitForFunction(() => MVX.G.actors.some((a) => a.tag === 'siege' && !a.gone), null, { timeout: 40000 }); await fall(() => !MVX.G.save.story.siege && !MVX.G.hostiles().length && !MVX.G.actors.some((a) => a.tag === 'guest')); const again = await page.evaluate(() => ({ siege: MVX.G.save.story.siege, foes: MVX.G.hostiles().length, guests: MVX.G.actors.filter((a) => a.tag === 'guest').length, act: MVX.G.save.act, kind: MVX.G.kind, seed: MVX.G.seed, goal: document.getElementById('goal').textContent, stuck: MVX.G.busy }));
    if (again.siege || again.foes || again.guests || again.act !== 3 || again.seed !== 3 || again.stuck || !/Ilse/.test(again.goal)) throw new Error('after losing the clinic: ' + JSON.stringify(again));
    await say('siege lost'); await enter(page, 'clinic'); await use(page, 'ilse', ['Light it']); await page.waitForTimeout(400);
  }
  await shot('siege'); await hold(page); await say('siege won');
  await travel(page, 2600); await shot('archive'); await use(page, 'juno', ['Goodbye']);
  await page.evaluate(() => { const G = MVX.G, q = G.map.pois.find((p) => p.kind === 'den'); G.player.x = q.x; G.player.y = q.y + 190; G.snapCam(); });
  await page.waitForTimeout(1500); await shot('wyrm'); await beat(page, 'wyrm'); await page.waitForTimeout(400);
  await use(page, 'juno'); await say('route');
  if (end === 'answered') {
    await page.evaluate(() => { const S = MVX.S, s = MVX.G.save; for (const [k, id] of [[3, 'ilse'], [47, 'mirela'], [112, 'oom'], [2600, 'juno'], [-1, 'dot'], [-2, 'ladle']]) { const m = S.mem(S.delta(s, k), id); m.rel = 60; m.met = true; } });
    for (const [k, id, room] of [[2600, 'juno'], [3, 'ilse', 'clinic'], [47, 'mirela'], [112, 'oom'], [-2, 'ladle'], [-1, 'dot']]) { if ((await state(page)).seed !== k) await travel(page, k); if (k === -1) { await use(page, 'machine'); await travel(page, -1); } if (room) await enter(page, room); await use(page, id, ['hold a line', 'Goodbye']); if (room) await leave(page); }
    await say('six lines');
  } else await travel(page, -1);
  await page.evaluate(() => { const s = MVX.G.save; for (const k of ['bench1', 'bench2', 'bench3', 'null']) s.up[k] = true; });
  // The last digit comes from Juno. Without all five there is nowhere to go.
  const five = await page.evaluate(() => ({ digits: MVX.G.save.digits, zero: MVX.G.save.zero, route: MVX.G.save.story.route }));
  if (five.digits.some((d) => d === null) || five.digits.join('') !== String(five.zero).padStart(5, '0') || five.route !== 1) throw new Error('his address is not finished: ' + JSON.stringify(five));
  await say('stabilizer');
  await travel(page, await page.evaluate(() => MVX.G.save.zero)); await shot('zero'); await say('zero');
  await enter(page, 'garage'); await page.waitForTimeout(200); await shot('him');
  if (alone) {
    await use(page, 'him', ['Enough.']); await page.waitForFunction(() => MVX.G.save.story.zeroStage === 'grey' && MVX.G.hostiles().length, null, { timeout: 15000 }); await fall(() => MVX.G.save.story.zeroStage === 'met' && !MVX.G.hostiles().length); const g = await page.evaluate(() => ({ foes: MVX.G.hostiles().length, stage: MVX.G.save.story.zeroStage, stuck: MVX.G.busy })); if (g.foes || g.stage !== 'met' || g.stuck) throw new Error('after losing to Grey: ' + JSON.stringify(g));
    await say('lost to Grey'); await enter(page, 'garage');
    await page.evaluate(() => { const u = MVX.G.ui, c = u.choose; window.offers = []; u.choose = (o, ...a) => { window.offers.push(o.map((x) => x.t)); return c.call(u, o, ...a); }; });
  }
  if (end === 'stay' || alone) await use(page, 'him', ['Enough.']); else await use(page, 'him', ['wept while', 'kept the collars', 'Play him', 'Lay Juno']);
  if (end === 'stay' || alone) { await page.waitForTimeout(700); await shot('duel'); await beat(page, 'greylast', ['Finish it']); await page.waitForTimeout(500); await talk(page, ['Finish it']); }
  await page.waitForFunction(() => MVX.G.actors.some((a) => a.tag === 'final'), null, { timeout: 40000 }); await free(page); await shot('thequiet');
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { const f = MVX.G.actors.find((a) => a.tag === 'final'); if (f && !MVX.G.busy) MVX.hurt(f, f.maxHp * 0.12, { from: MVX.G.player }); MVX.G.player.hp = MVX.G.player.maxHp; }); await page.waitForTimeout(500); if (i === 4) { await page.waitForTimeout(2600); await shot('answering'); } }
  for (let i = 0; i < 20; i++) { const b = await page.evaluate(() => { const f = MVX.G.actors.find((a) => a.tag === 'final'); if (!f) return 1; if (!MVX.G.busy) MVX.hurt(f, f.maxHp * 0.1, { from: MVX.G.player }); return 0; }); if (b) break; await page.waitForTimeout(200); }
  await talk(page, [{ answered: 'All six', walk: 'Let him hold', stay: 'Hold the door yourself' }[end]], 90000); await page.waitForTimeout(600); await shot('home'); await say('ending');
  const e = await page.evaluate(() => MVX.G.save.story.ending);
  if (e !== end) throw new Error('wrong ending: ' + e);
  // Prove the run went the way it meant to: the fallback click takes the last option, which is always a real one.
  const want = { answered: ['bread', 'three ember crystals', 'Side with Ilse', 'Play along', 'touched my collars', 'Tear out', 'Come with me', 'Leave it on, as', 'Come on home', 'Light it', 'hold a line', 'wept while', 'kept the collars', 'Play him', 'Lay Juno', 'All six'].filter((w) => !alone || !['wept while', 'kept the collars', 'Play him', 'Lay Juno'].includes(w)).concat(alone ? ['Enough.', 'Finish it'] : []), walk: ['truth', 'three ember crystals', 'You can go together', 'Play along', 'Take it from him', 'Tear out', 'Smash it', 'Come on home', 'Light it', 'wept while', 'kept the collars', 'Play him', 'Lay Juno', 'Let him hold'], stay: ['Frighten', 'three ember crystals', 'Side with Bram', 'Play along', 'touched my collars', 'Turn it round', 'Come on home', 'Light it', 'Enough.', 'Finish it', 'Hold the door yourself'] }[end];
  const lost = want.filter((w) => !picked.some((t) => t.includes(w))); if (lost.length) throw new Error('never offered: ' + lost.join(' | '));
  const s = await page.evaluate(() => { const q = MVX.G.save.story; return { pipHow: q.pipHow, fuel: q.fuel, choir: q.choir, act: MVX.G.save.act, digits: MVX.G.save.digits.every((d) => d !== null), pledges: MVX.S.pledgedWorlds(MVX.G.save), marks: document.body.innerText.match(/[{}]| \/ /g) }; });
  const flags = { answered: { pipHow: 'bread', fuel: 'store', choir: 'oom' }, walk: { pipHow: 'truth', fuel: 'ice', choir: 'thessaly' }, stay: { pipHow: 'fear', fuel: 'own', choir: 'third' } }[end];
  for (const [k, v] of Object.entries(flags)) if (s[k] !== v) throw new Error(`${k} is ${s[k]}, not ${v}`);
  if (s.act !== 6 || !s.digits || s.marks || (end === 'answered' && s.pledges < 6)) throw new Error('wrong state: ' + JSON.stringify(s));
  if (alone) { const last = await page.evaluate(() => ({ menu: window.offers.find((o) => o.some((x) => x.includes('All six'))), dead: MVX.G.save.story.greyDead, ally: !!MVX.G.save.story.greyAlly, home: !!MVX.G.save.story.greyHome })); if (!last.menu || last.menu.length !== 2 || last.menu.some((x) => x.includes('Let him')) || !last.dead || last.ally || last.home) throw new Error('without Grey: ' + JSON.stringify(last)); }
  console.log('PASS', process.argv[2] ?? end);
} catch (e) { console.log('FAIL', e.message, e.message.includes('it was at') ? '' : await wreck()); await shot('fail'); try { await say('at'); } catch {} process.exitCode = 1; }
if (errors.length) { console.log('page errors:', errors.slice(0, 5)); process.exitCode = 1; }
await close();
