import atlas from '../web/assets/atlas.json';
import { audio } from './engine/audio.ts';
import { image, loadAtlas, page, rect, spriteUrl } from './engine/gfx.ts';
import { input } from './engine/input.ts';
import { setHaptics, store } from './engine/storage.ts';
import { ITEMS } from './content/items.ts';
import { hurt, setPlayerDeath, useItem, updatePlayer, updateShots, playerState, clearTimers } from './game/combat.ts';
import { updateFoes, updateGroups, groupCleared } from './game/foes.ts';
import { updateFolk } from './game/folk.ts';
import { G } from './game/game.ts';
import { dial, openGun, discover, findTarget, interact, updatePickups } from './game/interact.ts';
import { initSights } from './game/sights.ts';
import { initEvents, startEvent } from './game/events.ts';
import { findSeed, matches, profile } from './world/profile.ts';
import { Rng } from './engine/rng.ts';
import { initRelight } from './game/relight.ts';
import { makeFoe } from './game/foes.ts';
import { talkTo } from './game/talk.ts';
import { crewOf, favourOf, favourReady, initFavours } from './game/favours.ts';
import { initPets } from './game/pets.ts';
import { die, enterGarage, updateRecall, story, GARAGE } from './game/places.ts';
import * as places from './game/places.ts';
import * as quests from './game/quests.ts';
import { canOffer, local, onKill, refreshFetch, questOf } from './game/quests.ts';
import { bgUrl, initRender, render, resize, setIconOf, setMarker, viewNow } from './game/render.ts';
import * as S from './game/state.ts';
import { initStory, objective, newGame } from './game/story.ts';
import { backOut, button, buildHud, h, panel, push, setObjective, sprite, ui, updateHud, updateModals, modal, resetHud, portrait } from './ui/core.ts';
import { optionsPane, setCrewChange, setToTitle } from './ui/panels.ts';
import { buildTouch, layoutTouch, updateTouch } from './ui/touch.ts';

const base = ((globalThis as { MVX_BASE?: string }).MVX_BASE ??= 'assets/');
let running = false, titleOff: (() => void) | null = null;

function scaleUi(): void {
  const short = Math.min(window.innerWidth, window.innerHeight), r = document.documentElement.style, u = short < 420 ? 1.5 : short < 760 ? 2 : short < 1150 ? 2.5 : 3;
  r.setProperty('--u', u + 'px'); r.setProperty('--fs', Math.max(14, Math.min(24, 9.5 + short / 78)).toFixed(1) + 'px');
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
      else if (input.pressed('recall')) { if (G.recallT >= 0) G.recallT = -1; else void openGun(); }
    }
    for (let i = G.waits.length - 1; i >= 0; i--) { const w = G.waits[i]!; w.t -= dt; if (w.t <= 0) { G.waits.splice(i, 1); w.ok(); } }
    if (G.portal) { G.portal.t += dt; if (G.portal.closing && G.portal.t > 1.4) G.portal = null; }
    if (!paused) {
      G.time += dt;
      if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.06; }
      world(dt);
    }
    audio.setCombat(G.boss ? 1 : G.inCombat() ? 0.6 : 0);
    updateHud(dt);
  }
  audio.update();
  updateTouch();
}
function world(dt: number): void {
  const s = G.save, p = G.player;
  s.playtime += dt;
  if (!G.busy) s.clock += dt * 1.6;
  if (G.busy === 0) p.t += dt;
  G.combatT = Math.max(0, G.combatT - dt);
  p.flash = Math.max(0, p.flash - dt);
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
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; }
  G.fx = G.fx.filter((f) => f.t < f.dur);
  for (const t of G.texts) t.t += dt;
  G.texts = G.texts.filter((t) => t.t < 0.95);
  G.actors = G.actors.filter((a) => !a.gone);
  G.updateCam(dt);
  findTarget();
  story2(dt);
  for (const f of G.hooks.tick) f(dt);
  G.autosaveT += dt;
  if (G.autosaveT > 45 && !G.inCombat() && !G.busy) G.persist();
}
/** The player can be walked about by a scene too. */
function scripted(dt: number): void { const p = G.player, s = p.script!, d = Math.hypot(s.x - p.x, s.y - p.y); if (d < 5) { p.script = undefined; p.moving = false; s.done(); return; } p.face(s.x, s.y); p.x += ((s.x - p.x) / d) * s.speed * dt; p.y += ((s.y - p.y) / d) * s.speed * dt; p.moving = true; p.moveT += (dt * s.speed) / 100; }
let story2: (dt: number) => void = () => {};
function afterMenu(): void { refreshFetch(); G.persist(); }
function loop(t: number): void {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  step(dt);
  if (running && G.map) render(dt);
  requestAnimationFrame(loop);
}

const ENDINGS: Record<string, string> = { answered: 'The Answered', walk: 'The Long Walk Home', stay: 'Four Hundred and Thirteen' };
// ---- title --------------------------------------------------------------------------------------------------------
function title(): void {
  running = false;
  document.body.classList.add('title');
  G.busy = 0; G.waits = []; clearTimers();
  audio.play('title');
  const inner = h('div', { class: 'inner' }), el = h('div', { class: 'title' }, h('div', { class: 'art', style: `background-image:url(${bgUrl('title')})` }), h('div', { class: 'shade' }), inner);
  const head = () => [h('h1', {}, 'Multiverse ', h('em', {}, 'Explorer')), h('p', { class: 'sub' }, 'Every number opens a world.')];
  const list = () => [0, 1, 2].map((i) => G.loadSlot(i));
  let back: (() => void) | undefined;
  const m = { el, get back() { return back; } };
  const show = (kids: (Node | null)[], b?: () => void) => { back = b; inner.replaceChildren(...head(), ...kids.filter((k): k is Node => !!k)); requestAnimationFrame(() => { if (input.source !== 'touch') inner.querySelector<HTMLElement>('[data-f]:not(:disabled)')?.focus(); }); };
  const slotRow = (s: S.Save | null, i: number, on: () => void) => h('button', { class: 'slotb', 'data-f': 1, on: () => { audio.sfx('ui'); on(); } }, s ? portrait(s.look, 'sm') : sprite('icons_62', 1), h('div', {}, h('h4', {}, s ? s.name : `Empty save ${i + 1}`), h('p', {}, s ? `Day ${S.day(s) + 1} · ${s.story.ending ? `${ENDINGS[String(s.story.ending)] ?? 'Complete'} · ` : ''}Renown ${S.renown(s)} · ${Object.keys(s.worlds).filter((k) => Number(k) >= 0).length} worlds · ${Math.floor(s.playtime / 3600)}h ${Math.floor((s.playtime / 60) % 60)}m` : 'Start a story')));
  const main = () => {
    const L = list(), recent = L.map((s, i) => ({ s, i })).filter((q) => q.s).sort((a, b) => Number(store.read('at' + b.i) ?? 0) - Number(store.read('at' + a.i) ?? 0))[0];
    show([recent ? button(`Continue as ${recent.s!.name}`, () => play(recent.s!), { cls: 'lit' }) : null, button('New game', () => { const free = L.findIndex((s) => !s); if (free >= 0) create(free); else choose('Choose a save to replace', (i) => confirm(i)); }, { cls: recent ? '' : 'lit' }), recent ? button('Load game', () => choose('Load game', (i) => { const s = G.loadSlot(i); if (s) play(s); else create(i); }, true)) : null, button('Options', () => void panel('Options', (b) => optionsPane(b)))]);
  };
  const choose = (label: string, on: (i: number) => void, del = false) => show([h('h3', {}, label), ...list().map((s, i) => slotRow(s, i, () => on(i))), del ? button('Delete a save', () => choose('Choose a save to delete', (i) => { if (G.loadSlot(i)) confirm(i, true); })) : null, button('Back', main)], main);
  const confirm = (i: number, del = false) => { const s = G.loadSlot(i); show([h('p', {}, `This will permanently erase ${s?.name ?? 'this save'} and all progress in this slot.`), button(del ? 'Delete save' : 'Replace save', () => { if (del) { store.remove('save' + i); main(); } else create(i); }), button('Keep save', main, { cls: 'lit' })], main); };
  const create = (slot: number) => {
    let look: S.Save['look'] = 'hero'; const name = h('input', { type: 'text', maxLength: 14, placeholder: 'Your name', value: 'Ryan', 'data-f': 1, 'aria-label': 'Your name' }), looks = h('div', { class: 'looks' }), diff = h('div', { class: 'acts' });
    const paint = () => { looks.replaceChildren(...(['hero', 'herof'] as const).map((k) => h('button', { 'data-f': 1, class: k === look ? 'sel' : '', 'aria-label': k === 'hero' ? 'Short hair' : 'Long hair', on: () => { look = k; paint(); } }, portrait(k)))); diff.replaceChildren(...(['story', 'normal', 'hard'] as const).map((d) => button({ story: 'Story', normal: 'Normal', hard: 'Hard' }[d], () => { G.set.difficulty = d; G.saveSettings(); paint(); }, { cls: 'mini' + (G.set.difficulty === d ? ' lit' : '') }))); };
    paint();
    show([h('h3', {}, 'Choose your explorer'), looks, name, h('h3', {}, 'Difficulty'), diff, button('Begin', () => { const s = S.newSave(slot, name.value.trim() || 'Ryan', look, Date.now()); play(s, true); }, { cls: 'lit' }), button('Back', main)], main);
  };
  titleOff?.(); titleOff = push(m);
  main();
  void ui.fade(false);
}
async function play(s: S.Save, fresh = false): Promise<void> {
  audio.unlock();
  await ui.fade(true);
  titleOff?.(); titleOff = null;
  document.body.classList.remove('title');
  G.save = s; S.retune(s); G.dead = false; G.busy = 0; G.talking = null; G.waits = []; G.player = undefined as never; G.outside = null; G.inside = null;
  store.write('at' + s.slot, String(Date.now()));
  resetHud();
  running = true;
  if (fresh) { enterGarage(214, 236); await newGame(); G.persist(); return; }
  if (s.where.kind === 'world' && !(s.act === 5 && s.where.seed === s.zero)) places.enterWorld(s.where.seed); else if (s.where.kind === 'citadel') places.enterCitadel(); else enterGarage();
  await ui.fade(false);
  G.ui.banner(G.kind === 'garage' ? 'The Garage' : G.kind === 'citadel' ? 'The Citadel' : G.prof!.name, `Day ${S.day(s) + 1}`);
  await story.entered();
}

async function boot(): Promise<void> {
  const bar = document.querySelector<HTMLElement>('#boot u')!;
  scaleUi();
  G.loadSettings(); setHaptics(G.set.haptics);
  await Promise.all([loadAtlas(atlas as never, base, (a, b) => (bar.style.width = `${(a / b) * 80}%`)), ...['8px Silkscreen', '16px "Pixelify Sans"'].map((f) => document.fonts.load(f, 'Ag 0123').catch(() => [])), ...['title', 'garage'].map((n) => image(bgUrl(n)).catch(() => null))]);
  G.ui = ui;
  setIconOf((id) => ITEMS[id]?.icon ?? 0);
  setMarker((a) => { const p = a.person!, q = local(a) ? questOf(p) : undefined; if (a.tag === 'crew') { const c = crewOf(a); return c && favourReady(c) ? 44 : 0; } if (q?.state === 'ready') return 53; if (story.mark?.(p)) return 47; if (canOffer(p) && a.mem!.rel > -10) return 48; if (p.dispute && G.d && !G.d.disputes[p.dispute.id] && !G.d.flags['heard:' + p.dispute.id + p.dispute.side]) return 46; return 0; });
  G.hooks.kill.push(onKill, (a) => { if (a.def && !a.person) { const c = G.save.codex; c.kills[a.def.id] = (c.kills[a.def.id] ?? 0) + 1; if (a.def.boss) c.bosses[a.def.id] = (c.bosses[a.def.id] ?? 0) + 1; if (c.kills[a.def.id] === 25 && !a.def.boss) G.toast(`${a.def.name} studied · +8% damage`, 60); } if (a.group !== undefined && G.kind === 'world' && groupCleared(a.group)) G.d!.cleared[a.group] = a.tag === 'apex' || a.tag === 'relay' || a.tag === 'camp' ? -1 : S.day(G.save) + 2; if (a.def && !a.person) G.fame(a.def.fame * (a.elite ? 2 : 1)); });
  G.hooks.pickup.push(() => refreshFetch());
  initSights(); initEvents(); initRelight(); initPets(); initFavours();
  G.known = (n) => !!rect(n);
  setPlayerDeath(() => void die());
  setObjective(objective as never);
  setCrewChange(places.refreshCrew);
  setToTitle(() => { void ui.fade(true).then(title); });
  story2 = initStory();
  initRender(document.getElementById('game') as HTMLCanvasElement, page);
  buildHud(); buildTouch();
  input.attach(document.getElementById('stage')!);
  input.onSource = () => { document.body.classList.toggle('touching', input.source === 'touch'); };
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
  document.getElementById('boot')!.classList.add('gone');
  Object.assign(globalThis, { MVX: { G, S, hurt, input, places, quests, ui, talkTo, step, dial, view: viewNow, spriteUrl, audio, GARAGE, startEvent, favour: favourOf, foe: makeFoe, item: useItem, find: (q: Parameters<typeof matches>[1], n = 1) => findSeed(new Rng(n), q), profile } });
  title();
  requestAnimationFrame(loop);
}
void boot();
