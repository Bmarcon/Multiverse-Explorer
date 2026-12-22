// The title screen and the way out: full disks, damaged files, files from a newer version, and two saves in one sitting.
import { begin, open, talk } from './lib.mjs';
const t = await open(), p = t.page, need = (ok, why) => { if (!ok) throw new Error(why); };
const press = (name) => p.getByRole('button', { name, exact: false }).first().click(), text = () => p.evaluate(() => document.getElementById('ui').textContent), title = () => p.waitForSelector('.title [data-f]', { timeout: 8000 });
const slotText = async (i) => { await press('Load game'); await p.waitForTimeout(100); return p.locator('.slotb').nth(i).textContent(); };
const full = (on) => p.evaluate((q) => { const P = Storage.prototype; P.real ??= P.setItem; P.setItem = q ? () => { throw new DOMException('full', 'QuotaExceededError'); } : P.real; }, on);
const playing = () => p.waitForFunction(() => document.querySelector('.title') === null && MVX.G.map && !MVX.G.busy, null, { timeout: 12000 });
const options = async () => { await p.evaluate(() => { void MVX.ui.open('menu', 7); }); await p.waitForTimeout(150); };
try {
  await begin(p, 'Ryan'); await p.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(p);
  await p.evaluate(() => { MVX.G.save.credits = 17; MVX.G.persist(); MVX.G.save.credits = 917; });
  // A1: a full disk, and leaving anyway.
  await full(true); await options(); await press('Save and return to title'); await p.waitForTimeout(200);
  need(/Not saved/.test(await text()) && !(await p.$('.title')), 'left without saying the save failed');
  await press('Try again'); await p.waitForTimeout(100); need(/Still not saved/.test(await text()), 'no answer to a second failure');
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/notsaved.png' });
  await press('Keep playing'); await p.waitForTimeout(150); need(await p.evaluate(() => MVX.G.save.credits === 917 && !MVX.ui.modal() && document.getElementById('place').textContent.includes('Not saved')), 'cannot carry on playing');
  await full(false); await options();
  const writes = await p.evaluate(() => { let n = 0; const P = Storage.prototype, w = P.setItem; P.setItem = function (k, v) { if (k === 'mvx.save0') n++; return w.call(this, k, v); }; window.writes = () => { P.setItem = w; return n; }; return 0; }); void writes;
  await press('Save and return to title'); await title(); need((await p.evaluate(() => window.writes())) === 1, 'saved more than once on the way out'); need((await p.evaluate(() => JSON.parse(localStorage['mvx.save0']).credits)) === 917, 'the last save did not land');
  // Leaving without saving goes back to the older file.
  await press('Continue'); await playing(); await p.evaluate(() => { MVX.G.save.credits = 1; }); await full(true); await options(); await press('Save and return to title'); await p.waitForTimeout(200); await press('Leave without saving'); await title(); await full(false); need((await p.evaluate(() => JSON.parse(localStorage['mvx.save0']).credits)) === 917, 'the older save was touched');
  // A3: cooldowns and a planted kit stay with their own save.
  await press('Continue'); await playing(); await p.evaluate(() => { const G = MVX.G; Object.assign(G.save.story, { relight: 1, gun: 1 }); G.save.act = 6; MVX.places.enterWorld(404); G.player.x = G.map.centre.x; G.player.y = G.map.centre.y; MVX.S.give(G.save, 'anchor', 1); if (!MVX.item('anchor')) throw new Error('no siege'); G.cds.special = 6; });
  await p.waitForTimeout(200); await options(); await press('Save and return to title'); await title(); await press('New game'); await press('Begin'); await p.waitForFunction(() => MVX.G.save?.slot === 1 && MVX.G.save.story.intro); await p.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(p);
  need(await p.evaluate(() => MVX.G.cds.special === 0 && !MVX.G.meter && MVX.S.countAll(MVX.G.save, 'anchor') === 0), 'something came across from the other save');
  await options(); await press('Save and return to title'); await title(); need(/Load game/.test(await text()), 'no way to load'); await press('Load game'); await p.locator('.slotb').nth(0).click(); await playing(); need(await p.evaluate(() => MVX.S.countAll(MVX.G.save, 'anchor') === 1 && !MVX.G.d.flags.siege), 'the kit did not come back');
  await options(); await press('Save and return to title'); await title();
  // A2: damaged with a good copy, newer, damaged with none.
  await p.evaluate(() => { localStorage['mvx.save0'] = localStorage['mvx.save0'].slice(0, 300); localStorage['mvx.save2'] = '{"v":9,"future":1}'; delete localStorage['mvx.good1']; localStorage['mvx.save1'] = '{"v":1,"bag":[],"worlds":{}}'; }); await p.reload(); await title();
  need(!/Continue as/.test(await text()), 'offered to continue a damaged save'); need(/Damaged save/.test(await slotText(0)) && /newer version/.test(await p.locator('.slotb').nth(2).textContent()), 'the slots look empty: ' + (await text()));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/slots.png' });
  await press('Back'); await press('New game'); await p.waitForTimeout(100); need(/Choose a save to replace/.test(await text()), 'a new game went over a damaged save'); await press('Back');
  await press('Load game'); await p.locator('.slotb').nth(2).click(); await p.waitForTimeout(80); need(/left exactly as it was/.test(await text()), 'no word about the newer save'); await press('Back');
  await press('Load game'); await p.locator('.slotb').nth(1).click(); await p.waitForTimeout(80); need(/no earlier copy/.test(await text()), 'offered a copy that is not there'); await press('Back');
  await press('Load game'); await p.locator('.slotb').nth(0).click(); await p.waitForTimeout(80); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/broken.png' }); await press('Open the earlier copy'); await playing();
  need(await p.evaluate(() => MVX.G.save.name === 'Ryan' && localStorage['mvx.bad0'].length === 300 && localStorage['mvx.save2'] === '{"v":9,"future":1}'), 'not restored as promised');
  await options(); await press('Save and return to title'); await title();
  // A file that will not go says so.
  await p.evaluate(() => { const P = Storage.prototype; P.gone = P.removeItem; P.removeItem = () => {}; }); await press('Load game'); await press('Delete a save'); await p.locator('.slotb').nth(0).click(); await press('Delete save'); await p.waitForTimeout(80); need(/couldn’t be deleted/.test(await text()), 'a delete that failed went unmentioned');
  await p.evaluate(() => { Storage.prototype.removeItem = Storage.prototype.gone; }); await press('Try again'); await p.waitForTimeout(80); need(await p.evaluate(() => !localStorage['mvx.save0'] && !localStorage['mvx.good0'] && !localStorage['mvx.bad0']), 'not deleted');
  need(!t.errors.length, t.errors.join('\n')); console.log('PASS saves');
} catch (e) { console.log('FAIL', e.message, '\n', (await text()).slice(0, 300), t.errors.join('\n')); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/fail.png' }); process.exitCode = 1; }
await t.close();
