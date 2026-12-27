// Keys can be moved, and wherever they end up there’s always a way to play, a way into the menus and a way out of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Btn } from '../src/engine/input.ts';
import { can, FIRST, KEYS, keyName, moveKey, setKeys, tidy, walkName, type Keys, type Movable } from '../src/engine/keys.ts';
import { makeOf, padName } from '../src/engine/pads.ts';

const ALL = Object.keys(FIRST) as Movable[], does = (code: string): Btn[] => [...new Set(KEYS[code] ?? [])].sort();
const whole = (why: string): void => { for (const b of [...ALL, 'ok', 'back', 'pause', 'tabL', 'tabR'] as Btn[]) assert.ok(Object.values(KEYS).some((l) => l.includes(b)), `${why}: nothing does ${b}`); };

test('to start with, everything is where it’s always been', () => {
  setKeys({}); const was: Record<string, Btn[]> = {
    KeyJ: ['light'], KeyK: ['heavy'], KeyL: ['special'], KeyQ: ['special'], Space: ['dodge', 'ok'], ShiftLeft: ['shield'], ShiftRight: ['shield'], KeyE: ['interact', 'ok'], Enter: ['interact', 'ok'], KeyF: ['item'], KeyX: ['swap'], KeyR: ['recall'], KeyV: ['rift'], KeyC: ['aid'],
    Tab: ['menu'], KeyI: ['menu'], KeyM: ['map'], KeyP: ['photo'], Escape: ['pause', 'back'], Backspace: ['back'], ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'], KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], BracketLeft: ['tabL'], BracketRight: ['tabR'], PageUp: ['tabL'], PageDown: ['tabR'],
  };
  assert.deepEqual(Object.fromEntries(Object.keys(KEYS).sort().map((k) => [k, does(k)])), Object.fromEntries(Object.keys(was).sort().map((k) => [k, was[k]!.sort()])));
  assert.equal(keyName('interact'), 'E'); assert.equal(keyName('shield'), 'Shift'); assert.equal(keyName('dodge'), 'Space'); assert.equal(walkName(), 'WASD');
});
test('a key you move goes where you put it, and whatever was there takes its place', () => {
  setKeys(moveKey({}, 'dodge', 'KeyG')); assert.deepEqual(does('KeyG'), ['dodge']); assert.deepEqual(does('Space'), ['ok'], 'the space bar still says yes in a menu'); assert.equal(keyName('dodge'), 'G'); whole('roll on G');
  let k = setKeys(moveKey({}, 'light', 'KeyF')); assert.deepEqual(does('KeyF'), ['light']); assert.deepEqual(does('KeyJ'), ['item']); assert.deepEqual(k, { light: 'KeyF', item: 'KeyJ' }); whole('swapped');
  k = setKeys(moveKey(k, 'light', 'KeyJ')); assert.deepEqual(k, {}, 'and back again leaves nothing to remember');
  setKeys(moveKey({}, 'item', 'KeyL')); assert.deepEqual(does('KeyL'), ['item'], 'a spare gives way'); assert.deepEqual(does('KeyQ'), ['special']);
  setKeys(moveKey({}, 'interact', 'Space')); assert.deepEqual(does('Space'), ['interact', 'ok']); assert.deepEqual(does('KeyE'), ['dodge']); whole('talk on the space bar');
  let w: Keys = {}; for (const [b, c] of [['up', 'KeyI'], ['left', 'KeyJ'], ['down', 'KeyK'], ['right', 'KeyL']] as [Movable, string][]) w = moveKey(w, b, c); setKeys(w); assert.equal(walkName(), 'IJKL'); assert.equal(keyName('light'), 'A'); assert.equal(keyName('heavy'), 'S'); whole('the other hand');
  setKeys(moveKey({}, 'up', 'Numpad8')); assert.equal(walkName(), 'Num 8, A, S, D');
});
test('however many times they’re moved, nothing is lost and nothing shares', () => {
  const codes = [...ALL.map((b) => FIRST[b]), 'KeyG', 'KeyH', 'KeyL', 'Digit1', 'Comma', 'Numpad0', 'ShiftRight', 'KeyI']; let k: Keys = {}, x = 7; const r = (n: number) => (x = (x * 48271) % 2147483647) % n;
  for (let i = 0; i < 4000; i++) { k = setKeys(moveKey(k, ALL[r(ALL.length)]!, codes[r(codes.length)]!)); const at = ALL.map((b) => k[b] ?? FIRST[b]); assert.equal(new Set(at).size, ALL.length); if (i % 97 === 0) whole(JSON.stringify(k)); }
});
test('what was written down can be nonsense, and the keys still work', () => {
  for (const bad of [null, undefined, 4, 'x', [], { light: 5 }, { light: 'Escape' }, { light: 'F5' }, { nobody: 'KeyG' }, { light: 'KeyK' }, { light: 'KeyG', heavy: 'KeyG' }]) { assert.deepEqual(tidy(bad), {}, JSON.stringify(bad)); setKeys(bad); whole(JSON.stringify(bad) ?? 'nothing'); }
  assert.deepEqual(tidy({ light: 'KeyG', heavy: 'Enter' }), { light: 'KeyG' });
  for (const c of ['Escape', 'Enter', 'Backspace', 'ArrowUp', 'ControlLeft', 'AltLeft', 'MetaLeft', 'F5', 'F12', 'ContextMenu', 'BracketLeft']) assert.ok(!can(c), c);
  setKeys({});
});
test('a controller’s buttons are called what’s written on them', () => {
  for (const [id, make] of [['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'xbox'], ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'], ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'sony'], ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'sony'], ['Sony Interactive Entertainment Wireless Controller', 'sony'], ['Wireless Controller', 'sony'], ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'nintendo'], ['Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)', 'nintendo'], ['8BitDo SN30 Pro', 'xbox'], ['', 'xbox']] as const) assert.equal(makeOf(id), make, id);
  const all = (m: 'xbox' | 'sony' | 'nintendo') => (['interact', 'dodge', 'light', 'heavy', 'swap', 'special', 'shield', 'item', 'map', 'pause', 'recall', 'menu', 'rift'] as Btn[]).map((b) => padName(b, m)).join(', ');
  assert.equal(all('xbox'), 'A, B, X, Y, LB, RB, LT, RT, Back, Start, L3, R3, LT and X'); assert.equal(all('sony'), 'Cross, Circle, Square, Triangle, L1, R1, L2, R2, Share, Options, L3, R3, L2 and Square'); assert.equal(all('nintendo'), 'B, A, Y, X, L, R, ZL, ZR, Minus, Plus, L3, R3, ZL and Y');
});
test('nothing else in the game takes it for granted which key is which', () => {
  for (const f of ['ui/core', 'ui/panels', 'ui/games', 'ui/photo', 'story/lib', 'story/garage', 'game/aid', 'game/render', 'engine/input']) { const s = readFileSync(new URL(`../src/${f}.ts`, import.meta.url), 'utf8'); assert.ok(!/'Key[A-Z]'|'WASD|: '[A-Z]'[,;) ]/.test(s), `${f}: ${/.{40}(?:'Key[A-Z]'|'WASD|: '[A-Z]'[,;) ])/.exec(s)?.[0]}`); }
});
