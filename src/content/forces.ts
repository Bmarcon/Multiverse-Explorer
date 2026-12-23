// What a weapon does to what it hits. Creatures were always made of something; now it matters what you bring.
import type { Material } from './enemies.ts';

export type Force = 'blunt' | 'edge' | 'pierce' | 'spark' | 'cold' | 'heat' | 'acid' | 'sound' | 'null';
export const FORCES: Record<Force, { name: string; icon: number; line: string }> = {
  blunt: { name: 'Blunt', icon: 232, line: 'Dents plate. Does very little to a shadow.' },
  edge: { name: 'Edge', icon: 233, line: 'Opens hide. Skids off a shell.' },
  pierce: { name: 'Piercing', icon: 234, line: 'Finds the gap in most things. Machines have spare parts behind the gap.' },
  spark: { name: 'Current', icon: 235, line: 'Whatever runs on it can be stopped with it.' },
  cold: { name: 'Cold', icon: 236, line: 'Slow blood and stiff joints. Shadows don’t feel it.' },
  heat: { name: 'Heat', icon: 237, line: 'Hide burns. So does silence, if you’re quick.' },
  acid: { name: 'Acid', icon: 238, line: 'Gets in where a hammer can’t.' },
  sound: { name: 'Sound', icon: 239, line: 'The Quiet can’t stand it.' },
  null: { name: 'Absence', icon: 240, line: 'Takes a piece out of anything, and more out of nothing.' },
};
/** What each blow is worth against each kind of body. Never so low that a favourite weapon is useless. */
export const MATCH: Record<Force, Record<Material, number>> = {
  blunt: { flesh: 1, armour: 1.35, machine: 1, quiet: 0.85 },
  edge: { flesh: 1.25, armour: 0.75, machine: 0.95, quiet: 1 },
  pierce: { flesh: 1.1, armour: 1, machine: 0.85, quiet: 0.95 },
  spark: { flesh: 1, armour: 0.95, machine: 1.45, quiet: 0.9 },
  cold: { flesh: 1.15, armour: 1, machine: 1.1, quiet: 0.75 },
  heat: { flesh: 1.2, armour: 0.85, machine: 0.9, quiet: 1.15 },
  acid: { flesh: 1, armour: 1.35, machine: 1.15, quiet: 0.75 },
  sound: { flesh: 0.9, armour: 1.1, machine: 1, quiet: 1.45 },
  null: { flesh: 1, armour: 1.1, machine: 1, quiet: 1.3 },
};
const BY: Record<Force, string> = {
  blunt: 'wrench hammer fists rang parasol honey mooring yesterday', edge: 'blade disc whip katana scythe unfinished', pierce: 'nailer rail hive spear scatter xbow argument',
  spark: 'baton tesla', cold: 'saw bubble', heat: 'ember', acid: 'acid paint', sound: 'horn', null: 'cleaver',
};
export const FORCE_OF: Record<string, Force> = Object.fromEntries((Object.entries(BY) as [Force, string][]).flatMap(([f, l]) => l.split(' ').map((id) => [id, f])));
export const forceOf = (weapon: string): Force => FORCE_OF[weapon] ?? 'blunt';
/** Guardians are made of the same things, only more so. Half the difference reaches them. */
export const match = (f: Force, m: Material, boss = false): number => { const k = MATCH[f][m]; return boss ? 1 + (k - 1) / 2 : k; };
export const MADE_NAME: Record<Material, string> = { flesh: 'Flesh', armour: 'Armour', machine: 'Machine', quiet: 'The Quiet' };
export const strongVs = (f: Force): Material[] => (Object.keys(MADE_NAME) as Material[]).filter((m) => MATCH[f][m] >= 1.2);
export const weakVs = (f: Force): Material[] => (Object.keys(MADE_NAME) as Material[]).filter((m) => MATCH[f][m] <= 0.85);

/** What two things do together. The first time each one happens it is written down. */
export type Combo = 'shatter' | 'arc' | 'flare' | 'steam' | 'crack';
export const COMBOS: Record<Combo, { name: string; line: string; icon: number }> = {
  shatter: { name: 'Shatter', line: 'Chill something, then hit it with a heavy blow. The pieces hurt whoever’s standing near.', icon: 236 },
  arc: { name: 'Carry', line: 'Shock jumps to the next one along if they’re wet. Rain will do it. So will a bubble.', icon: 235 },
  flare: { name: 'Flare', line: 'Set light to something that’s been poisoned.', icon: 237 },
  steam: { name: 'Steam', line: 'Fire on something chilled. It can’t see you for a second, and neither can its friends.', icon: 13 },
  crack: { name: 'Crack', line: 'Shock, then a heavy blow, on anything in plate. It stays open for a while.', icon: 232 },
};
export const COMBO_LIST = Object.keys(COMBOS) as Combo[];
