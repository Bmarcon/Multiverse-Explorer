import atlas from '../web/assets/atlas.json';
import { audio } from './engine/audio.ts';
import { image, loadAtlas, page, rect, spriteUrl, wear, wornUrl } from './engine/gfx.ts';
import { COAT, HAIR, type Shade, type Worn } from './content/wardrobe.ts';
import { input } from './engine/input.ts';
import { setKeys } from './engine/keys.ts';
import { platform, quitApp, setHaptics, store } from './engine/storage.ts';
import { ITEMS } from './content/items.ts';
import { NEWS } from './content/news.ts';
import { hurt, setPlayerDeath, useItem, updatePlayer, updateShots, playerState } from './game/combat.ts';
import { updateFoes, updateGroups, recordClear } from './game/foes.ts';
import { updateFolk } from './game/folk.ts';
import { G } from './game/game.ts';
import { dial, openGun, discover, findTarget, interact, updatePickups, useProp } from './game/interact.ts';
import { bandstand, initSights } from './game/sights.ts';
import * as yard from './game/yard.ts';
import { initYard } from './game/yard.ts';
import * as sealed from './game/sealed.ts';
import * as surveys from './game/surveys.ts';
import * as daily from './game/daily.ts';
import { sealsOf } from './world/sealed.ts';
import { wedgeOf } from './world/wedges.ts';
import { themeOf } from './world/themes.ts';
import { versionOf } from './world/variants.ts';
import { initDaily } from './game/daily.ts';
import { initVariants } from './game/variants.ts';
import { initSealed } from './game/sealed.ts';
import { initSurveys } from './game/surveys.ts';
import { initUnder } from './game/under.ts';
import { initEvents, startEvent } from './game/events.ts';
import { findSeed, matches, profile } from './world/profile.ts';
import { Rng } from './engine/rng.ts';
import { initRelight } from './game/relight.ts';
import { makeFoe } from './game/foes.ts';
import { talkTo } from './game/talk.ts';
import { crewOf } from './game/crew.ts';
import { favourOf, favourReady, initFavours } from './game/favours.ts';
import * as deeds from './game/deeds.ts';
import * as echoes from './game/echoes.ts';
import * as amb from './game/ambient.ts';
import { initAmbient } from './game/ambient.ts';
import * as home from './game/home.ts';
import * as ideas from './game/ideas.ts';
import * as idea from './world/ideas.ts';
import * as kickabout from './game/kickabout.ts';
import * as swept from './game/swept.ts';
import './story/echoes.ts';
import { initMysteries } from './story/mysteries/index.ts';
import * as secret from './story/secret/index.ts';
import * as hunts from './story/hunts/index.ts';
import * as square from './story/square/index.ts';
import * as lives from './story/lives/index.ts';
import * as evening from './story/evening.ts';
import { drawAir } from './ui/onair.ts';
import { initLines } from './game/lines.ts';
import * as myst from './story/mysteries/index.ts';
import { initSword } from './story/sword.ts';
import * as rare from './game/rare/index.ts';
import { initRare } from './game/rare/index.ts';
import { initGun } from './game/gun.ts';
import { flow, paceAt, world as slowly } from './game/pace.ts';
import * as wedge from './game/wedge.ts';
import * as routes from './game/route.ts';
import * as pocket from './game/pocket.ts';
import * as lodgers from './game/lodgers.ts';
import { initPets } from './game/pets.ts';
import * as aid from './game/aid.ts';
import * as co from './game/company.ts';
import { asks } from './game/company.ts';
import { edges, initEdges } from './game/edges.ts';
import { die, enterGarage, updateRecall, story, GARAGE } from './game/places.ts';
import * as places from './game/places.ts';
import * as quests from './game/quests.ts';
import { canOffer, local, onKill, refreshFetch, questOf } from './game/quests.ts';
import { bgUrl, initRender, render, resize, setIconOf, setMarker, viewNow } from './game/render.ts';
import { endSession, mend } from './game/session.ts';
import * as S from './game/state.ts';
import { initLessons } from './game/lessons.ts';
import { initStory, objective, newGame } from './game/story.ts';
import { initTrack } from './game/track.ts';
import { backOut, button, buildHud, h, panel, push, setObjective, sprite, ui, updateHud, updateModals, modal, redraw, resetHud, selfie } from './ui/core.ts';
import { HARD, optionsPane, setCrewChange, setLeave } from './ui/panels.ts';
import { buildTouch, layoutTouch, updateTouch } from './ui/touch.ts';

const base = ((globalThis as { MVX_BASE?: string }).MVX_BASE ??= 'assets/');
let running = false, titleOff: (() => void) | null = null;

function scaleUi(): void {
  const short = Math.min(window.innerWidth, window.innerHeight), r = document.documentElement.style, u = short < 420 ? 1.5 : short < 760 ? 2 : short < 1150 ? 2.5 : 3;
  const fs = Math.max(14, Math.min(24, 9.5 + short / 78)), k = Math.max(0.85, Math.min(1.35, G.set.text)), px = (n: number) => n.toFixed(1) + 'px';
  // What people say, and the menus, can be as big as you like. What sits over the game has other things to fit round.
  r.setProperty('--u', u + 'px'); r.setProperty('--fs', px(fs * k)); r.setProperty('--fh', px(fs * Math.min(1.08, k)));
}
let rz = 0;
function onResize(): void { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { scaleUi(); resize(); layoutTouch(); }); }

// ---- the loop ------------------------------------------------------------------------------------------------
let last = 0;
function step(dt: number): void {
  input.poll();
  updateModals(dt);
  const paused = modal() && !G.talking && !G.busy;
  if (running && G.save && G.map) {
    if (!modal() && !G.busy && !G.dead) {
      if (input.pressed('menu') || input.pressed('pause')) { void ui.open('menu', input.pressed('pause') ? 7 : 0).then(afterMenu); }
      else if (input.pressed('map')) void ui.open('menu', 2).then(afterMenu);
      else if (input.pressed('photo')) void ui.open('photo');
      else if (input.pressed('recall')) { if (G.recallT >= 0) places.closeDoor(); else void openGun(); }
    }
    for (let i = G.waits.length - 1; i >= 0; i--) { const w = G.waits[i]!; w.t -= dt; if (w.t <= 0) { G.waits.splice(i, 1); w.ok(); } }
    if (G.portal) { G.portal.t += dt; if (G.portal.closing && G.portal.t > 1.4) G.portal = null; }
    if (!paused) {
      flow(dt); G.time += dt * slowly();
      if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.06; }
      world(dt);
    }
    audio.setCombat(G.boss ? 1 : G.inCombat() ? 0.6 : 0);
    audio.guest(bandstand());
    updateHud(dt); drawAir();
  }
  audio.update();
  updateTouch();
}
function world(dt: number): void {
  const s = G.save, p = G.player;
  s.playtime += dt;
  if (!G.busy) s.clock += dt * 1.6 * slowly();
  if (G.busy === 0) p.t += dt;
  G.combatT = Math.max(0, G.combatT - dt);
  p.flash = Math.max(0, p.flash - dt);
  if (G.look && looking(dt)) return;
  if (!G.busy && !G.dead) updatePlayer(dt, interact);
  else { p.moving = false; if (p.script) scripted(dt); playerState.shield = false; }
  G.refreshFlow(dt);
  updateGroups();
  if (G.slow > 0) G.slow -= dt;
  if (!G.busy || G.liveScene) { updateFoes(G.slow > 0 ? dt * 0.35 : dt); }
  updateFolk(dt);
  updateShots(dt);
  updatePickups(dt);
  updateRecall(dt);
  if (!G.busy) { G.explore(); discover(); }
  for (const f of G.fx) { const d = dt * paceAt(f); f.t += d; f.x += f.vx * d; f.y += f.vy * d; f.vy += f.g * d; }
  G.fx = G.fx.filter((f) => f.t < f.dur);
  for (const t of G.texts) t.t += dt;
  G.texts = G.texts.filter((t) => t.t < (t.dur ?? 0.95));
  G.actors = G.actors.filter((a) => !a.gone);
  G.updateCam(dt);
  findTarget();
  story2(dt);
  for (const f of G.hooks.tick) f(dt);
  G.autosaveT += dt;
  if (G.autosaveT > 45 && !G.inCombat() && !G.busy) G.persist();
}
/** A moment to see what has just stood up. Any button gets on with it. */
function looking(dt: number): boolean {
  const l = G.look!, went = 1.25 - l.t; l.t -= dt;
  if (l.t <= 0 || l.a.gone || l.a.dead || G.busy || G.dead || went > 0.25 && (['light', 'heavy', 'special', 'dodge', 'shield', 'interact', 'rift', 'recall', 'item'] as const).some((b) => input.pressed(b))) { G.look = null; if (G.cam.focus === l.a) G.cam.focus = null; return false; }
  G.cam.focus = l.a; l.a.t += dt; G.updateCam(dt); for (const t of G.texts) t.t += dt; return true;
}
/** The player can be walked about by a scene too. */
function scripted(dt: number): void { const p = G.player, s = p.script!, d = Math.hypot(s.x - p.x, s.y - p.y); if (d < 5) { p.script = undefined; p.moving = false; s.done(); return; } p.face(s.x, s.y); p.x += ((s.x - p.x) / d) * s.speed * dt; p.y += ((s.y - p.y) / d) * s.speed * dt; p.moving = true; p.moveT += (dt * s.speed) / 100; }
let story2: (dt: number) => void = () => {};
function afterMenu(): void { if (!running) return; refreshFetch(); G.persist(); }
/** How many frames in a row have gone wrong. One is a hiccup nobody need notice; a second of them is a game that has stopped. */
let faults = 0, giving = false;
/** With Save battery on, there’s at least this long between one frame and the next. It comes to 30 a second on an ordinary screen and 40 on a fast one, and always an even beat. */
const LEAN = 20;
function loop(t: number): void {
  // Asked for first, so that a frame that goes wrong is never the last one.
  requestAnimationFrame(loop);
  if (G.set.lean && t - last < LEAN) return;
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  try { step(dt); if (running && G.map) render(G.lens ? 0 : dt); faults = 0; }
  catch (e) { faults++; if (faults === 1 || faults === 60) console.error(e); if (faults >= 60 && !giving) giveUp(); }
}
/** It has gone wrong for a whole second and is not going to come right. Says so, instead of leaving a still picture. */
function giveUp(): void {
  giving = true;
  document.body.append(h('div', { class: 'gaveup', role: 'alert' }, h('div', {}, h('h3', {}, 'Something went wrong'), h('p', {}, 'The game hit a problem it can’t get past on its own. Your last save is safe. Restarting usually fixes it, and you’ll carry on from that save.'), button('Restart the game', () => { left = true; location.reload(); }, { cls: 'lit' }))));
}

const news = (b: HTMLElement): void => b.replaceChildren(h('dl', { class: 'scroll news' }, ...NEWS.list.map(([t, d]) => h('div', {}, h('dt', {}, t), h('dd', {}, d)))));
const ENDINGS: Record<string, string> = { answered: 'The Answered', walk: 'The Long Walk Home', stay: 'Four Hundred and Thirteen' };
// ---- title --------------------------------------------------------------------------------------------------------
function title(say?: string): void {
  running = false;
  document.body.classList.add('title');
  endSession();
  audio.play('title');
  const inner = h('div', { class: 'inner' }), el = h('div', { class: 'title' }, h('div', { class: 'art', style: `background-image:url(${bgUrl('title')})` }), h('div', { class: 'shade' }), inner);
  const head = () => [h('h1', {}, 'Multiverse ', h('em', {}, 'Explorer')), h('p', { class: 'sub' }, 'Every number opens a world.')];
  type Row = ReturnType<typeof G.slot>;
  const list = () => [0, 1, 2].map((i) => G.slot(i));
  const BAD: Record<string, [string, string]> = { corrupt: ['Damaged save', 'This file can’t be opened'], newer: ['Save from a newer version', 'Update the game to open it'], failed: ['Save won’t open here', 'The file looks whole, but this device can’t run it'], missing: ['Save file missing', 'An earlier copy is still here'], unreadable: ['Save can’t be read', 'The file is there, but the device won’t open it'] };
  let back: (() => void) | undefined;
  const m = { el, get back() { return back; } };
  const show = (kids: (Node | null)[], b?: () => void, cls = '') => { back = b; inner.className = 'inner ' + cls; inner.replaceChildren(...head(), ...kids.filter((k): k is Node => !!k)); requestAnimationFrame(() => { if (input.source !== 'touch') inner.querySelector<HTMLElement>('[data-f]:not(:disabled)')?.focus(); }); };
  const slotRow = (q: Row, i: number, on: () => void) => { const s = q.save, bad = BAD[q.state]; return h('button', { class: 'slotb', 'data-f': 1, on: () => { audio.sfx('ui'); on(); } }, s ? selfie(s, 'sm') : sprite(bad ? 'icons_47' : 'icons_62', 1), h('div', {}, h('h4', {}, s ? s.name : bad ? bad[0] : `Empty save ${i + 1}`), h('p', {}, bad ? bad[1] : s ? `Day ${S.day(s) + 1} · ${s.story.ending ? `${ENDINGS[String(s.story.ending)] ?? 'Complete'} · ` : ''}Renown ${S.renown(s)} · ${S.visited(s)} worlds · ${Math.floor(s.playtime / 3600)}h ${Math.floor((s.playtime / 60) % 60)}m` : 'Start a story'))); };
  const main = () => {
    const L = list(), recent = L.map((q, i) => ({ s: q.save, i })).filter((q) => q.s).sort((a, b) => Number(store.read('at' + b.i) ?? 0) - Number(store.read('at' + a.i) ?? 0))[0];
    const hurt = !recent && L.some((q) => BAD[q.state]);
    show([recent ? button(`Continue as ${recent.s!.name}`, () => void play(recent.s!), { cls: 'lit' }) : null, button('New game', () => { const free = L.findIndex((q) => q.state === 'empty'); if (free >= 0) create(free); else choose('Choose a save to replace', (i) => confirm(i)); }, { cls: recent ? '' : 'lit' }), recent || hurt ? button('Load game', () => choose('Load game', (i) => { const q = G.slot(i); if (q.save) void play(q.save); else if (BAD[q.state]) broken(i); else create(i); }, true)) : null, button('Options', () => void panel('Options', (b) => optionsPane(b))), recent ? button(`What’s new in ${NEWS.v}`, () => { store.write('news', NEWS.v); void panel('What’s new', news).then(main); }, { cls: store.read('news') === NEWS.v ? '' : 'fresh' }) : null, say ? h('p', { class: 'fine' }, say) : null, store.lasting() ? null : h('p', { class: 'fine' }, 'This window can’t keep files. Your progress will last until you close it.')]);
  };
  const choose = (label: string, on: (i: number) => void, del = false) => show([h('h3', {}, label), ...list().map((q, i) => slotRow(q, i, () => on(i))), del ? button('Delete a save', () => choose('Choose a save to delete', (i) => { if (G.slot(i).state !== 'empty') confirm(i, true); })) : null, button('Back', main)], main);
  const confirm = (i: number, del = false) => { const s = G.slot(i).save; show([h('p', {}, `This will permanently erase ${s?.name ?? 'this save'} and all progress in this slot.`), button(del ? 'Delete save' : 'Replace save', () => { if (del) erase(i); else create(i); }), button('Keep save', main, { cls: 'lit' })], main); };
  const erase = (i: number) => {
    const how = G.erase(i), q = G.slot(i); if (how === 'gone') return main();
    const left = how === 'same' ? 'Nothing in it has changed.' : q.save ? 'It can still be opened, but any earlier copy of it is gone.' : q.backup ? `Part of it is gone. The earlier copy of ${q.backup.name}, from day ${S.day(q.backup) + 1}, is still here.` : 'Part of it is gone, and what’s left can’t be opened.';
    show([h('p', {}, `The save couldn’t be deleted. ${left}`), button('Try again', () => erase(i)), button('Back', main, { cls: 'lit' })], main);
  };
  /** A file that is there and will not open. Never treated as an empty slot. */
  const broken = (i: number) => {
    const q = G.slot(i), b = q.backup, retry = button('Try again', () => { const s = G.slot(i).save; if (s) void play(s); else broken(i); });
    if (q.state === 'newer') return show([h('h3', {}, BAD.newer![0]), h('p', {}, 'A later version of the game made this save. It’s been left exactly as it was. Update the game to carry on.'), button('Back', main, { cls: 'lit' })], main);
    show([h('h3', {}, BAD[q.state]?.[0] ?? 'Save'), h('p', {}, `${q.state === 'failed' ? 'The file looks whole, but this device couldn’t open it. Updating the game, or the browser, may help. ' : ''}${b ? `There’s an earlier copy of ${b.name}, from day ${S.day(b) + 1}.${q.state === 'missing' ? '' : ' The file that won’t open will be kept beside it.'}` : `There’s no earlier copy that can be opened. ${q.state === 'missing' ? 'What’s there' : 'The file'} has been left as it was.`}`),
      b ? button('Open the earlier copy', () => again(i), { cls: 'lit' }) : null, retry, button('Back', main, { cls: b ? '' : 'lit' })], main);
  };
  const again = (i: number) => {
    // Nothing starts until the file that was put back has been read again and opens.
    const s = G.slot(i).save ?? (G.restore(i) ? G.loadSlot(i) : null); if (s) return void play(s);
    show([h('p', {}, `The copy couldn’t be put back. ${G.slot(i).backup ? 'Nothing is lost: the earlier copy is still here, and so is the file that won’t open.' : 'The files have been left where they are.'} Check free storage and try again.`), button('Try again', () => again(i), { cls: 'lit' }), button('Back', () => broken(i))], main);
  };
  const create = (slot: number) => {
    const me: Worn = { look: 'hero', hair: HAIR[0]!.id, coat: COAT[0]!.id }, name = h('input', { type: 'text', maxLength: 14, placeholder: 'Your name', value: 'Ryan', 'data-f': 1, 'aria-label': 'Your name' });
    const who = h('div', { class: 'pickers' }), diff = h('div', { class: 'acts' }), means = h('p', { class: 'fine' });
    const chips = (part: 'hair' | 'coat', label: string, l: Shade[]) => h('div', { class: 'dye' }, h('span', {}, label), h('div', { class: 'swatches', role: 'group', 'aria-label': label }, ...l.map((q) => h('button', { 'data-f': 1, class: 'swatch' + (me[part] === q.id ? ' sel' : ''), style: `--c:${q.chip}`, title: q.name, 'aria-label': `${label}: ${q.name}`, 'aria-pressed': String(me[part] === q.id), on: () => { me[part] = q.id; audio.sfx('ui', 0.6); dressUp(); } }))));
    const dressUp = (): void => redraw(who, () => who.replaceChildren(h('h3', {}, 'Who are you?'),
      h('div', { class: 'looks' }, ...(['hero', 'herof'] as const).map((k) => h('button', { 'data-f': 1, class: k === me.look ? 'sel' : '', 'aria-label': k === 'hero' ? 'Short hair' : 'Long hair', on: () => { me.look = k; dressUp(); } }, selfie({ ...me, look: k }))), h('div', { class: 'mirror' }, h('img', { class: 'px', src: wornUrl('ch', me), alt: '', draggable: false }))),
      chips('hair', 'Hair', HAIR), chips('coat', 'Lab coat', COAT)));
    const paint = (): void => redraw(diff, () => { diff.replaceChildren(...(['story', 'normal', 'hard'] as const).map((d) => button(HARD[d][0], () => { G.set.difficulty = d; G.saveSettings(); paint(); }, { cls: 'mini' + (G.set.difficulty === d ? ' lit' : '') }))); means.textContent = HARD[G.set.difficulty][1]; });
    dressUp(); paint();
    show([who, h('div', { class: 'pickers' }, name, h('h3', {}, 'How hard should fights be?'), diff, means, h('div', { class: 'acts' }, button('Back', main), button('Begin', () => { const s = S.newSave(slot, name.value.trim() || 'Ryan', me.look, Date.now()); S.tint(s, me.hair, me.coat); void play(s, true); }, { cls: 'lit' })))], main, 'making');
  };
  titleOff?.(); titleOff = push(m);
  main();
  void ui.fade(false);
}
let starting = false;
async function play(s: S.Save, fresh = false): Promise<void> {
  // The button can still be pressed while the screen goes dark. One press opens one game.
  if (starting) return; starting = true;
  try {
    audio.unlock();
    await ui.fade(true);
    endSession();
    G.save = s; wear(s); S.retune(s); G.player = undefined as never;
    // A new game takes the old one's place, copy and all, once it has been written down. It opened, so any other is worth a second copy.
    G.fresh = fresh; if (!fresh) { mend(s); G.backUp(s.slot); }
  } catch (e) { console.error(e); G.fresh = false; return title('That save couldn’t be started. The file hasn’t been changed.'); } finally { starting = false; }
  titleOff?.(); titleOff = null;
  document.body.classList.remove('title');
  resetHud();
  running = true;
  if (fresh) { enterGarage(214, 236); await newGame(); if (G.persist()) G.backUp(s.slot); return; }
  if (s.where.kind === 'world' && !(s.act === 5 && s.where.seed === s.zero)) places.enterWorld(s.where.seed, undefined, true); else if (s.where.kind === 'citadel') places.enterCitadel(); else enterGarage();
  await ui.fade(false);
  G.ui.banner(G.kind === 'garage' ? 'The Garage' : G.kind === 'citadel' ? 'The Citadel' : G.prof!.name, `Day ${S.day(s) + 1}`);
  await story.entered();
}

let left = false, asking = false;
/** The save did not go through, and you are leaving. Stays until you choose. */
async function unsaved(go: () => void): Promise<void> {
  if (asking) return; asking = true;
  const how = await panel<'saved' | 'leave'>('Not saved', (b, close) => {
    const note = h('p', {}, 'Your latest progress couldn’t be saved. Your earlier save is still safe. Free some storage, then try again.');
    b.append(h('div', { class: 'scroll' }, note), h('div', { class: 'acts end' }, button('Try again', () => { if (G.persist(true, false)) close('saved'); else note.textContent = 'Still not saved. Free some storage, then try again.'; }, { cls: 'lit' }), button('Keep playing', () => close()), button('Leave without saving', () => close('leave'))));
  });
  asking = false; if (how) go();
}

/** Something went wrong before there was a game to say so in. Says it where the loading bar is, and waits to be told to try again. */
const stuck = (say: string): Promise<void> => new Promise((ok) => { const note = h('div', { class: 'stuck', role: 'alert' }, h('p', {}, say), button('Try again', () => { note.remove(); ok(); }, { cls: 'lit' })); document.getElementById('boot')!.append(note); note.querySelector<HTMLElement>('button')!.focus(); });
/** The game can’t be drawn without every one of its pictures. A second try only asks for the ones that are missing. */
async function art(bar: HTMLElement): Promise<void> {
  for (;;) try { return await loadAtlas(atlas as never, base, (a, b) => (bar.style.width = `${(a / b) * 80}%`)); } catch (e) { console.error(e); await stuck('Some of the game’s pictures didn’t load, so it can’t start yet. Your saves haven’t been touched.'); }
}
async function boot(): Promise<void> {
  const bar = document.querySelector<HTMLElement>('#boot u')!;
  G.loadSettings(); G.set.keys = setKeys(G.set.keys); setHaptics(G.set.haptics); scaleUi();
  await Promise.all([art(bar), document.fonts.load('16px "Jersey 15"', 'Ag 0123').catch(() => []), ...['title', 'garage'].map((n) => image(bgUrl(n)).catch(() => null))]);
  G.ui = ui;
  setIconOf((id) => ITEMS[id]?.icon ?? 0);
  setMarker((a) => { const p = a.person!, q = a.from && questOf(a.from); if (a.ally || a.tag === 'crew') { if (asks(a)) return 49; if (a.ally) return 0; const c = crewOf(a); return c && favourReady(c) ? 44 : 0; } if (q?.state === 'ready') return 53; if (story.mark?.(p)) return 47; if (local(a) && canOffer(p) && a.mem!.rel > -10) return 48; if (p.dispute && G.d && !G.d.disputes[p.dispute.id] && !G.d.flags['heard:' + p.dispute.id + p.dispute.side]) return 46; return 0; });
  G.hooks.kill.push(recordClear, onKill, (a) => { if (a.def && !a.person) { const c = G.save.codex; c.kills[a.def.id] = (c.kills[a.def.id] ?? 0) + 1; if (a.def.boss) c.bosses[a.def.id] = (c.bosses[a.def.id] ?? 0) + 1; if (c.kills[a.def.id] === 25 && !a.def.boss) G.toast(`${a.def.name} studied · +8% damage`, 60); } if (a.def && !a.person) G.fame(a.def.fame * (a.elite ? 2 : 1)); });
  G.hooks.pickup.push(() => refreshFetch());
  initSights(); initEvents(); initRelight(); initPets(); initFavours(); echoes.initEchoes(); initAmbient(); home.initHome(); initEdges(); initTrack(); aid.initAid(); co.initCompany(); initGun(); wedge.initWedge(); initMysteries(); initLines(); lives.initLives(); square.initSquare(); hunts.initHunts(); secret.initSecrets(); evening.initEvening(); initSword(); initRare(); initUnder(); initSurveys(); ideas.initIdeas(); initSealed(); initVariants(); initYard(); initDaily(); initLessons(); routes.initRoutes(); pocket.initPocket(); lodgers.initLodgers();
  G.known = (n) => !!rect(n);
  setPlayerDeath(() => void die());
  setObjective(objective as never);
  setCrewChange(places.refreshCrew);
  setLeave((exit) => {
    const go = () => { left = true; running = false; if (exit) quitApp(); else void ui.fade(true).then(() => { left = false; title(); }); };
    if (G.persist(true, false)) { G.backUp(G.save.slot); go(); } else void unsaved(go);
  });
  story2 = initStory();
  initRender(document.getElementById('game') as HTMLCanvasElement, page);
  buildHud(); buildTouch();
  input.attach(document.getElementById('stage')!);
  input.onSource = () => { document.body.classList.toggle('touching', input.source === 'touch'); };
  // The pointer gets out of the way of anybody who isn’t using it.
  let rest = 0; window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return; document.body.classList.remove('nomouse'); clearTimeout(rest); rest = window.setTimeout(() => document.body.classList.toggle('nomouse', !input.mouse.used), 2600); });
  if (matchMedia('(pointer: coarse)').matches) { input.source = 'touch'; document.body.classList.add('touching'); }
  audio.setVolumes(G.set.music, G.set.sfx);
  for (const e of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(e, () => audio.unlock(), { capture: true });
  window.addEventListener('resize', onResize); window.visualViewport?.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (running && !G.busy) G.persist(); audio.suspend(); } else audio.unlock(); });
  // Android's Back button. True means the game dealt with it; false lets the phone leave the app.
  (window as unknown as { mvxBack: () => boolean }).mvxBack = () => {
    if (!running) return backOut();
    if (modal()) { backOut(); return true; }
    if (!G.busy && !G.dead) void ui.open('menu', 7).then(afterMenu);
    return true;
  };
  window.addEventListener('pagehide', () => { if (running && !G.busy) G.persist(); });
  // Closing the window is held back only when the last save did not go through.
  window.addEventListener('beforeunload', (e) => { if (!running || left) return; if (!G.busy) G.persist(); if (!G.unsaved) return; e.preventDefault(); if (platform() === 'desktop') void unsaved(() => { left = true; running = false; quitApp(); }); });
  document.getElementById('boot')!.classList.add('gone');
  Object.assign(globalThis, { MVX: { G, S, routes, lives, rare, secret, hurt, input, places, quests, ui, talkTo, step, render, dial, view: viewNow, spriteUrl, audio, GARAGE, startEvent, favour: favourOf, foe: makeFoe, item: useItem, find: (q: Parameters<typeof matches>[1], n = 1) => findSeed(new Rng(n), q), profile, deeds, echoes, home, aid, co, amb, edges, myst, hunts, evening, yard, sealed, surveys, daily, wedge, pocket, lodgers, ideas, kickabout, swept, idea, wedgeOf, useProp, sealsOf, themeOf, versionOf } });
  title();
  requestAnimationFrame(loop);
}
void boot().catch(async (e) => { console.error(e); await stuck('The game couldn’t start. Your saves haven’t been touched.'); location.reload(); });
