// Controllers. The buttons do the same thing on all of them, by where they are. What’s written on them is different.
import type { Btn } from './input.ts';

/** In the order a browser counts them, by where they’d be: four under the thumb (bottom, right, left, top), the shoulders, the triggers, the two in the middle, the sticks, and the cross. */
export const PAD: Btn[][] = [
  ['interact', 'ok'], ['dodge', 'back'], ['light'], ['heavy'], ['swap', 'tabL'], ['special', 'tabR'], ['shield'], ['item'],
  ['map'], ['pause'], ['recall'], ['menu'],
  // Any way you press it. In play the cross has nothing else to do, and a thumb that has left the stick is in a hurry.
  ['up', 'aid'], ['down', 'aid'], ['left', 'aid'], ['right', 'aid'],
];
export type Make = 'xbox' | 'sony' | 'nintendo';
const NAMES: Record<Make, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3'],
  sony: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'L3', 'R3'],
};
/** Whose it is, from what it says it’s called. Anything nobody’s heard of is laid out and lettered like an Xbox one. */
export const makeOf = (id: string): Make => (/054c|sony|playstation|dual ?(shock|sense)|^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|joy-?con|^pro controller/i.test(id) ? 'nintendo' : 'xbox');
/** What to press for something on this make of controller. The portal gun is two at once. */
export function padName(b: Btn, make: Make, and = ' and '): string {
  if (b === 'rift') return padName('shield', make) + and + padName('light', make);
  return NAMES[make][PAD.findIndex((l) => l[0] === b)] ?? '';
}
