// The parts of the last round of repairs that live in menus: crew, bench, bag, bounties, the dial, and a friend who is only ever one person.
import { begin, open, talk } from './lib.mjs';
const t = await open({ viewport: { width: 1280, height: 720 } }), p = t.page, need = (ok, why) => { if (!ok) throw new Error(why); };
const shot = (n) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) : null), text = () => p.evaluate(() => document.getElementById('ui').textContent);
const button = (name) => p.locator('#ui').getByRole('button', { name }).first(), wait = (ms = 150) => p.waitForTimeout(ms);
const menu = async (i) => { await p.evaluate((n) => { void MVX.ui.open('menu', n); }, i); await wait(); }, close = async () => { await p.keyboard.press('Escape'); await wait(); };
const go = async (seed) => { await p.evaluate((n) => { const P = MVX.places; if (n === -1) P.enterGarage(); else if (n === -2) P.enterCitadel(); else P.enterWorld(n); MVX.G.save.clock = Math.floor(MVX.G.save.clock / 1440) * 1440 + 600; }, seed); await wait(200); };
/** Every line on offer from somebody, then goodbye. */
const lines = async (who) => { await p.evaluate((w) => { void MVX.talkTo(MVX.G.actors.find((a) => (w === 'ally' ? a.ally : a.person?.id === w && !a.ally))); }, who); for (let i = 0; i < 60; i++) { await wait(60); const l = await p.locator('#ui .opt').allTextContents(); if (l.length) return l; await p.evaluate(() => document.querySelector('#ui .say')?.click()); } throw new Error('no menu from ' + who); };
const pick = async (s) => { await p.locator('#ui .opt', { hasText: s }).first().click(); await talk(p); };
try {
  await begin(p); await p.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(p);
  await p.evaluate(() => { const s = MVX.G.save; Object.assign(s.story, { gun: 1, dead: 1 }); s.act = 2; s.credits = 500; });

  // The friend who moved in twice.
  await go(42); const name = await p.evaluate(() => { const a = MVX.G.actors.find((q) => q.person?.id === 'p0'); a.person.canJoin = true; a.mem.rel = 90; a.mem.met = true; return a.person.name; });
  need((await lines('p0')).some((l) => l.includes('Come with me')), 'cannot recruit'); await pick('Come with me');
  await go(7); const l = await lines('ally'); need(!l.some((x) => x.includes('Come with me')), 'asked to join twice: ' + l.join('|')); await shot('ally'); await pick('Goodbye');
  await go(-1); need(await p.evaluate((n) => MVX.G.actors.filter((a) => a.person?.name === n).length === 1, name), 'there are two of them');

  // Home and back, and a move to the Citadel.
  await p.evaluate(() => { Object.assign(MVX.G.save.crew[0], { trips: 5, gift: 'knot', told: 'a' }); });
  await menu(4); await shot('crew'); await button('Send home').click(); await wait(); need(/Earn someone/.test(await text()), 'still in the crew'); await close();
  await go(42); await lines('p0'); await pick('Come with me'); need(await p.evaluate(() => MVX.G.save.crew.length === 1 && MVX.G.save.crew[0].gift === 'knot'), 'they forgot'); await go(-1);
  await p.evaluate(() => { MVX.G.save.quests.push({ id: '42:p1', seed: 42, who: 'p1', whoName: '', kind: 'thief', title: 'T', text: '', goal: '', need: 1, have: 0, suspects: ['p0'], culprit: 'p2', state: 'active', reward: { credits: 0, items: [], rel: 0, fame: 0 } }); });
  await menu(4); need(await button('Settle at the Citadel').isDisabled(), 'can move away in the middle of a theft'); await close(); await p.evaluate(() => { MVX.G.save.quests = []; });
  await menu(4); await button('Settle at the Citadel').click(); await wait(); await close(); await go(-2); need(await p.evaluate((n) => MVX.G.actors.filter((a) => a.person?.name === n).length === 1 && MVX.G.actors.find((a) => a.person?.name === n).mem === MVX.G.save.worlds[42].people.p0, name), 'somebody else moved to the Citadel');

  // The bench: nothing leaves your bag unless the result has somewhere to go.
  await go(-1); await p.evaluate(() => { const s = MVX.G.save; s.bag = s.bag.map(() => ({ id: 'scrap', n: 30 })); s.locker = Array.from({ length: MVX.S.lockerSize(s) }, () => ({ id: 'scrap', n: 120 })); s.bag[0] = { id: 'cloth', n: 5 }; s.bag[1] = { id: 'herb', n: 5 }; MVX.G.player.hp = 30; void MVX.ui.open('bench'); });
  await wait(); await p.locator('#ui .tab').nth(1).click(); await wait(); const make = p.locator('#ui .acts button').first(); need(await make.isDisabled(), 'offers what will not fit'); await shot('bench'); need(/Make room first/.test(await text()), 'does not say why');
  await p.evaluate(() => { MVX.G.save.locker.pop(); }); await p.locator('#ui .tab').nth(0).click(); await p.locator('#ui .tab').nth(1).click(); await wait(); await make.click(); await wait(); need(await p.evaluate(() => MVX.S.countAll(MVX.G.save, 'medgel') === 2 && MVX.G.save.quick === null), 'the medgel is missing'); await close();

  // The bag: put down means put down, and one thing at a time in a fight.
  await go(42); await p.evaluate(() => { const G = MVX.G; G.save.bag = G.save.bag.map(() => null); MVX.S.give(G.save, 'scrap', 2); G.actors = [G.player]; }); await menu(0); await button('Drop').click(); await close(); await wait(2200); need(await p.evaluate(() => MVX.S.count(MVX.G.save, 'scrap') === 0 && MVX.G.pickups.some((k) => k.id === 'scrap')), 'it jumped back into the bag'); await shot('dropped');
  await p.evaluate(() => { const G = MVX.G; MVX.S.give(G.save, 'medgel', 4); G.player.hp = 1; G.cds.item = 0; G.combatT = 5; }); await menu(0); await button(/^Use$/).click(); await wait(); need(await button(/^Use/).isDisabled(), 'several at once in a fight'); await shot('bag'); await close(); need(await p.evaluate(() => MVX.S.count(MVX.G.save, 'medgel') === 3), 'used more than one');

  // The shelves: once to read, twice to move.
  await go(-1); await p.evaluate(() => { const s = MVX.G.save; s.bag = s.bag.map(() => null); s.locker = [{ id: 'battery', n: 4 }]; void MVX.ui.open('locker'); }); await wait(); const cell = p.locator('.stock .cell.mat').first(); await cell.click(); await wait(); await shot('shelves');
  need(/Battery Cell/.test(await p.locator('.label').textContent()) && await p.evaluate(() => MVX.G.save.locker.length === 1), 'one press moved it, or said nothing'); await cell.click(); await wait(); need(await p.evaluate(() => !MVX.G.save.locker.length && MVX.S.count(MVX.G.save, 'battery') === 4), 'a second press did not move it'); await close();

  // A keepsake with a message in it, read slowly. The question used to land on top of the line before it, and nothing answered after that.
  for (const say of ['Shut it', 'Read it']) {
    await go(42); await p.evaluate(() => { const G = MVX.G; G.actors = [G.player]; G.save.quests = [{ id: '42:p0', seed: 42, who: 'p0', whoName: 'A', kind: 'find', twist: 'read', title: 'T', text: '', goal: '', need: 1, have: 0, state: 'active', reward: { credits: 0, items: [], rel: 0, fame: 0 } }]; G.map.add({ sprite: 'pr_common_14', x: G.player.x, y: G.player.y + 14, bw: 0, bh: 0, kind: 'clue', tag: 'find:p0', label: 'Worn keepsake', data: { find: '42:p0' } }); });
    await wait(300); await p.keyboard.press('KeyE'); await wait(1300); need(/Half hidden/.test(await text()), 'something was said on top of finding it'); await p.locator('#ui .say').click(); await p.locator('#ui .opt', { hasText: say }).click({ timeout: 5000 }); await talk(p, [], 6000); need(await p.evaluate(() => !MVX.G.busy && !MVX.ui.modal()), `${say} and the game never came back`);
  }
  await p.evaluate(() => { MVX.G.save.quests = []; }); await go(42);

  // A bounty that can no longer be done.
  await p.evaluate(() => { MVX.G.combatT = 0; void MVX.ui.open('board', { bounty: true }); }); await wait(600); await shot('board'); await button('Accept').click(); await wait(300);
  await p.evaluate(() => { const s = MVX.G.save, q = s.quests.at(-1), d = MVX.S.delta(s, q.toSeed), keep = MVX.G.kind; void keep; for (let i = 0; i < 60; i++) d.cleared[i] = -1; }); await close(); await p.evaluate(() => { void MVX.ui.open('board', { bounty: true }); }); await wait(600); await shot('swap'); await button('Replace').click(); await wait(500); need(await p.evaluate(() => MVX.G.save.quests.filter((q) => q.kind === 'bounty').length === 1 && MVX.quests.huntable(MVX.G.save.quests.at(-1))), 'the new one cannot be done either'); await close();

  // The dial, opened a hundred times, still hears each key once.
  const left = await p.evaluate(async () => { let n = 0; const add = window.addEventListener, rem = window.removeEventListener; window.addEventListener = function (k, ...a) { if (k === 'keydown') n++; return add.call(this, k, ...a); }; window.removeEventListener = function (k, ...a) { if (k === 'keydown') n--; return rem.call(this, k, ...a); }; for (let i = 0; i < 100; i++) { const f = MVX.ui.open('dial', { away: true }); document.querySelector('#ui .panel .close').click(); await f; } window.addEventListener = add; window.removeEventListener = rem; return n; });
  need(left === 0, `${left} dials are still listening`); await p.evaluate(() => { void MVX.ui.open('dial', { away: true }); }); await wait(); for (const k of '71') await p.keyboard.press(k); await wait(); need((await p.locator('#ui .disp').textContent()).endsWith('71'), 'heard ' + await p.locator('#ui .disp').textContent()); await close();
  need(!t.errors.length, t.errors.join('\n'));

  // One bad frame isn't the last one. A whole second of them says so, and the save is still there afterwards.
  await p.evaluate(() => { const f = MVX.G.refreshFlow; let n = 0; MVX.G.refreshFlow = function (...a) { if (n++ < 5) throw new Error('on purpose'); return f.apply(this, a); }; }); const at = await p.evaluate(() => MVX.G.time); await wait(900);
  need(await p.evaluate((x) => MVX.G.time > x + 0.2, at), 'a few bad frames stopped everything'); need(!(await p.locator('.gaveup').count()), 'gave up too soon');
  await p.evaluate(() => { MVX.G.persist(); MVX.G.refreshFlow = () => { throw new Error('on purpose'); }; }); await p.locator('.gaveup').waitFor({ timeout: 9000 }); await shot('gaveup');
  await p.getByRole('button', { name: 'Restart the game' }).click(); await p.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]'), null, { timeout: 20000 });
  need((await p.getByRole('button', { name: /Continue as/ }).count()) === 1, 'the save went'); t.errors.splice(0, t.errors.length, ...t.errors.filter((e) => !e.includes('on purpose')));
  need(!t.errors.length, t.errors.join('\n')); console.log('PASS fixes');
} catch (e) { console.log('FAIL', e.message.split('\n').slice(0, 6).join('\n'), t.errors.join('\n')); await p.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/fail.png' : 'dist/fail.png' }).catch(() => {}); process.exitCode = 1; }
await t.close();
