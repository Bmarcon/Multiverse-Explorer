// The title screen when things go wrong underneath it: an engine as old as the build promises, a disk that says no, a picture that is missing, and a button pressed twice.
import { readFileSync } from 'node:fs'; import { join } from 'node:path';
import { open, root, talk } from './lib.mjs';
const need = (ok, why) => { if (!ok) throw new Error(why); }, only = process.argv.slice(2), fixture = (v) => readFileSync(join(root, `tests/fixtures/save-${v}.json`), 'utf8');
const press = (p, name) => p.getByRole('button', { name, exact: false }).first().click(), text = (p) => p.evaluate(() => document.getElementById('ui').textContent), playing = (p) => p.waitForFunction(() => document.querySelector('.title') === null && MVX.G.map && !MVX.G.busy, null, { timeout: 15000 }), says = (p, q) => p.waitForFunction((t) => document.getElementById('ui').textContent.includes(t), q, { timeout: 5000 });
/** A phone's files, where each one can be made to refuse. window.NO says what. */
const phone = (files) => {
  const m = new Map(Object.entries(files)); window.DISK = m; window.NO = { read: [], write: [], remove: [], move: [] }; const no = (k, f) => window.NO[k].includes(f);
  window.MVXNative = { read: (k) => (no('read', k) ? '' : m.get(k) ?? ''), has: (k) => m.has(k), write: (k, v) => !no('write', k) && !!m.set(k, v), remove: (k) => { if (no('remove', k)) return false; m.delete(k); return true; }, move: (a, b) => { if (no('move', a) || !m.has(a) || m.has(b)) return false; m.set(b, m.get(a)); m.delete(a); return true; }, vibrate() {}, quit() {} };
};
const cases = {
  /** Nothing newer than Chrome 87, a 1.3 save, and two swings at your own reflection. */
  async old() {
    const t = await open({ arg: fixture('1.3.0'), init: (save) => {
      for (const [o, names] of [[Object, ['hasOwn', 'groupBy']], [Array.prototype, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with']], [String.prototype, ['at', 'isWellFormed']], [Object.getPrototypeOf(Uint8Array.prototype), ['at', 'findLast', 'toSorted', 'toReversed', 'with']], [window, ['structuredClone']]]) for (const n of names) delete o[n];
      if (!localStorage['mvx.save0']) localStorage['mvx.save0'] = save;
    } }), p = t.page;
    need(!/Damaged/.test(await text(p)) && /Continue as/.test(await text(p)), 'the save does not open'); need(await p.evaluate((s) => localStorage['mvx.save0'] === s, fixture('1.3.0')), 'the file was changed by looking at it');
    await press(p, 'Continue'); await playing(p); await p.evaluate(() => { MVX.G.set.textSpeed = 80; MVX.S.addWeapon(MVX.G.save, 'wrench', 3); MVX.G.save.hands[0] = 'wrench'; MVX.G.save.hand = 0; MVX.G.persist(); });
    await p.reload(); await p.waitForSelector('.title [data-f]'); await press(p, 'Continue'); await playing(p); await talk(p);
    await p.evaluate(() => { MVX.places.enterWorld(1066); const G = MVX.G, q = G.map.props.find((x) => x.label === 'Standing mirror'); G.map.groups.length = 0; G.player.x = q.x + 60; G.player.y = q.y + 40; }); await p.waitForFunction(() => MVX.G.actors.some((a) => a.tag === 'reflection') && !MVX.G.look, null, { timeout: 30000 });
    // Swing until it has had to answer twice. The blow it answers with is the part that used to stop the game.
    await p.evaluate(() => { window.blows = 0; let was = 0; MVX.G.hooks.tick.push(() => { MVX.G.player.hp = MVX.G.player.maxHp; const a = MVX.G.actors.find((q) => q.tag === 'reflection'); if (a?.act === 'light' && was !== 'light') window.blows++; was = a?.act; }); });
    for (let i = 0; i < 60 && (await p.evaluate(() => window.blows)) < 2; i++) { await p.keyboard.press('j', { delay: 60 }); await p.waitForTimeout(250); } need((await p.evaluate(() => window.blows)) >= 2, 'it never swung back: the fight has stopped'); return t;
  },
  /** The copy will not go, and then the save will not. Neither ever turns into an empty slot. */
  async erase() {
    const t = await open({ arg: { save0: fixture('1.1.0'), good0: fixture('1.1.0'), at0: '1' }, init: phone }), p = t.page, del = async () => { await press(p, 'Load game'); need(/· 11 worlds ·/.test(await text(p)), 'counts places nobody has been: ' + (await text(p))); await press(p, 'Delete a save'); await p.locator('.slotb').nth(0).click(); await press(p, 'Delete save'); };
    await p.evaluate(() => { NO.remove = ['good0']; }); await del(); await says(p, 'couldn’t be deleted. Nothing in it has changed'); need(await p.evaluate(() => DISK.has('save0') && MVX.G.slot(0).state === 'ok'), 'it said nothing had changed, and it had'); await press(p, 'Back'); need(/Continue as/.test(await text(p)), 'the save is gone');
    await p.evaluate(() => { NO.remove = ['save0']; }); await del(); await says(p, 'can still be opened'); await p.evaluate(() => { NO.remove = []; }); await press(p, 'Try again'); await p.waitForFunction(() => !DISK.size, null, { timeout: 4000 }); need(!/Continue as|Load game/.test(await text(p)), 'still offered'); return t;
  },
  /** The save is there and cannot be read. It is never written over, and there is always a button. */
  async restore() {
    const t = await open({ arg: { save0: 'unreadable bytes', good0: fixture('1.1.0') }, init: phone, wait: false }), p = t.page; await p.evaluate(() => { NO.read = ['save0']; }); await p.waitForSelector('.title [data-f]');
    const buttons = () => p.locator('.title .btn:visible').count(); await press(p, 'Load game'); await says(p, 'Save can’t be read'); await p.locator('.slotb').nth(0).click(); await says(p, 'earlier copy of'); await press(p, 'Open the earlier copy'); await says(p, 'couldn’t be put back'); need((await buttons()) >= 2, 'no way on');
    need(await p.evaluate(() => [...DISK.values()].filter((v) => v === 'unreadable bytes').length === 1 && !!MVX.G.slot(0).backup), 'something was lost'); await press(p, 'Try again'); await says(p, 'couldn’t be put back'); await press(p, 'Back'); await says(p, 'earlier copy of');
    await p.evaluate(() => { NO.read = []; }); await press(p, 'Open the earlier copy'); await playing(p); need(await p.evaluate(() => [...DISK.values()].includes('unreadable bytes') && MVX.G.slot(0).state === 'ok'), 'the unreadable file was not kept'); return t;
  },
  /** Two presses, one prologue. */
  async twice() {
    const t = await open(), p = t.page; await p.evaluate(() => { window.said = []; const f = MVX.ui.say; MVX.ui.say = (a, q) => { window.said.push(q); return f(a, q); }; const g = MVX.ui.picture; MVX.ui.picture = (...a) => { window.said.push(JSON.stringify(a)); return g(...a); }; }); await press(p, 'New game'); await p.getByRole('button', { name: 'Begin' }).dblclick(); await p.waitForFunction(() => MVX.G.map && MVX.G.save?.story.intro, null, { timeout: 12000 }); await p.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(p);
    const l = await p.evaluate(() => window.said); need(l.length > 2 && new Set(l).size === l.length, 'the prologue was told more than once: ' + JSON.stringify(l)); need(await p.evaluate(() => Object.keys(localStorage).filter((k) => /^mvx\.save/.test(k)).length === 1 && MVX.G.busy === 0), 'more than one game was started'); return t;
  },
  async picture() {
    const t = await open({ without: 'atlas2.png', wait: false }), p = t.page, note = p.locator('#boot [role=alert]'); await note.waitFor({ state: 'visible', timeout: 12000 }); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/picture.png' });
    need(t.errors.length && t.errors.every((e) => /atlas2|404/.test(e)), t.errors.join('\n')); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await note.waitFor({ state: 'visible', timeout: 5000 }); need(!(await p.$('.title [data-f]')), 'it started without its picture'); t.gone.file = ''; t.errors.length = 0; await note.getByRole('button').click(); await p.waitForSelector('.title [data-f]', { timeout: 15000 }); need(await p.evaluate(() => document.getElementById('boot').classList.contains('gone')), 'the notice is still up'); return t;
  },
};
for (const k of only.length ? only : Object.keys(cases)) try { const t = await cases[k](); need(!t.errors.length, t.errors.join('\n')); await t.close(); console.log('PASS recovery ' + k); } catch (e) { console.log(`FAIL recovery ${k}: ${e.stack}`); process.exitCode = 1; }
if (process.exitCode) process.exit(1);
