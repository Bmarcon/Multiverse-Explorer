// Which key does what. Everything that listens for a key, or says the name of one, asks here, so that any of them can be changed.
import type { Btn } from './input.ts';

/** What can be put on another key, and the key it starts on. They’re places on the keyboard, not letters, so a French one has them under the same fingers. */
export const FIRST = {
  up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', light: 'KeyJ', heavy: 'KeyK', special: 'KeyQ', dodge: 'Space', shield: 'ShiftLeft', item: 'KeyF', swap: 'KeyX',
  interact: 'KeyE', recall: 'KeyR', rift: 'KeyV', aid: 'KeyC', menu: 'Tab', map: 'KeyM', photo: 'KeyP',
} as const satisfies Partial<Record<Btn, string>>;
export type Movable = keyof typeof FIRST;
/** Only the ones that have been moved. */
export type Keys = Partial<Record<Movable, string>>;
const ALL = Object.keys(FIRST) as Movable[];
/** A second key for a few of them. It gives way to anything you put there. */
const SPARE: Record<string, Btn> = { KeyL: 'special', KeyI: 'menu', ShiftRight: 'shield' };
/** These stay where they are, so there’s always a way round a menu, and out of it. */
const FIXED: Record<string, Btn[]> = {
  Enter: ['interact', 'ok'], Escape: ['pause', 'back'], Backspace: ['back'], ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'],
  BracketLeft: ['tabL'], BracketRight: ['tabR'], PageUp: ['tabL'], PageDown: ['tabR'],
};
/** Letters, numbers and the keys round them. Not the ones above, and not the ones a computer keeps for itself. */
export const can = (code: string): boolean => /^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal)|Space|Tab|CapsLock|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Quote|Minus|Equal)$/.test(code);

function build(k: Keys): Record<string, Btn[]> {
  const m: Record<string, Btn[]> = {}, add = (c: string, ...b: Btn[]) => { (m[c] ??= []).push(...b); };
  for (const [c, b] of Object.entries(FIXED)) add(c, ...b);
  for (const b of ALL) add(k[b] ?? FIRST[b], b);
  for (const [c, b] of Object.entries(SPARE)) if (!m[c]) add(c, b);
  // In a menu the space bar means yes, and so does whatever you talk to people with. Tab never wanders off round the page, even with nothing on it.
  add('Space', 'ok'); add(k.interact ?? FIRST.interact, 'ok'); add('Tab');
  return m;
}
let mine: Keys = {};
/** What each key does just now. */
export let KEYS: Record<string, Btn[]> = build(mine);

/** Whatever was written down last time, less anything that makes no sense. Two things on one key makes none at all. */
export function tidy(k: unknown): Keys {
  const q = (k && typeof k === 'object' ? k : {}) as Record<string, unknown>, out: Keys = {};
  for (const b of ALL) { const c = q[b]; if (typeof c === 'string' && can(c) && c !== FIRST[b]) out[b] = c; }
  return new Set(ALL.map((b) => out[b] ?? FIRST[b])).size === ALL.length ? out : {};
}
export function setKeys(k: unknown): Keys { mine = tidy(k); KEYS = build(mine); return mine; }
/** Puts something on another key. If there was already something there, the two change places. */
export function moveKey(k: Keys, b: Movable, code: string): Keys {
  const at = (x: Movable) => k[x] ?? FIRST[x], other = ALL.find((x) => x !== b && at(x) === code);
  return tidy({ ...k, [b]: code, ...(other ? { [other]: at(b) } : {}) });
}

const SAID: Record<string, string> = { ShiftLeft: 'Shift', ShiftRight: 'Right shift', CapsLock: 'Caps', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '’', Minus: '-', Equal: '=', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .' };
/** What’s printed on it. */
export const keyName = (b: Btn): string => { const c = mine[b as Movable] ?? FIRST[b as Movable] ?? ''; return SAID[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); };
/** The four you walk with, said together. */
export const walkName = (): string => { const l = (['up', 'left', 'down', 'right'] as const).map(keyName); return l.join(l.every((x) => x.length === 1) ? '' : ', '); };
