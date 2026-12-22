export type ItemKind = 'mat' | 'use' | 'gift' | 'key';
export interface ItemDef { id: string; name: string; kind: ItemKind; icon: number; stack: number; price: number; desc: string }

const D: [string, string, ItemKind, number, number, number, string][] = [
  // id, name, kind, icon, stack, price, description
  ['screws', 'Screws', 'mat', 0, 50, 2, 'Every world has them. No world has enough.'],
  ['scrap', 'Scrap Plate', 'mat', 1, 30, 4, 'Bent, but honest metal.'],
  ['copper', 'Copper Wire', 'mat', 2, 30, 5, 'Carries current and bad ideas.'],
  ['circuit', 'Circuit', 'mat', 3, 20, 14, 'Someone else\'s thinking, printed small.'],
  ['battery', 'Battery Cell', 'mat', 4, 20, 12, 'Still warm.'],
  ['lens', 'Glass Lens', 'mat', 5, 20, 13, 'Ground from desert glass.'],
  ['cloth', 'Cloth', 'mat', 6, 30, 4, 'Bandage, filter, flag.'],
  ['herb', 'Healing Herb', 'mat', 7, 30, 5, 'Bitter everywhere it grows.'],
  ['ember', 'Ember Crystal', 'mat', 8, 20, 18, 'Holds a day of summer.'],
  ['frost', 'Frost Crystal', 'mat', 9, 20, 18, 'Never melts, only sulks.'],
  ['rift', 'Rift Crystal', 'mat', 10, 20, 30, 'It hums on the same note as the gun.'],
  ['resin', 'Amber Resin', 'mat', 11, 30, 7, 'Glue with a long memory.'],
  ['ichor', 'Ichor', 'mat', 12, 20, 10, 'What bleeds out of things that should not bleed.'],
  ['gel', 'Slime Gel', 'mat', 13, 30, 6, 'Conductive. Do not taste it again.'],
  ['venom', 'Venom', 'mat', 14, 20, 12, 'One drop is a warning.'],
  ['chitin', 'Chitin', 'mat', 15, 30, 7, 'Shell plate, light and stubborn.'],
  ['bone', 'Bone', 'mat', 16, 30, 4, 'Biscuit would have liked this one.'],
  ['alloy', 'Bright Alloy', 'mat', 17, 20, 22, 'Metal from somewhere better funded.'],
  ['ink', 'Void Ink', 'mat', 18, 20, 26, 'Left behind when a shade goes out.'],
  ['null', 'Null Shard', 'mat', 19, 10, 90, 'A piece of nothing. It is heavier than it looks.'],
  ['medgel', 'Medgel', 'use', 20, 10, 24, 'Restores 45 health.'],
  ['stim', 'Stim Soda', 'use', 21, 10, 20, 'Refills energy and quickens you for 8 seconds.'],
  ['cell', 'Shield Cell', 'use', 22, 10, 26, 'Your forcefield costs nothing for 8 seconds.'],
  ['smoke', 'Smoke Flask', 'use', 23, 10, 18, 'Everything hunting you loses you.'],
  ['bang', 'Bang Jar', 'use', 24, 10, 22, 'Throws forward. Loud.'],
  ['lure', 'Lure', 'use', 25, 10, 14, 'Beasts would rather have this than you.'],
  ['antitoxin', 'Antitoxin', 'use', 26, 10, 16, 'Clears poison, burn, chill, shock and hush.'],
  ['stew', 'Hot Stew', 'use', 27, 10, 20, 'Restores 25 health, then more over time.'],
  ['tea', 'Tin of Tea', 'gift', 28, 10, 12, 'Civilisation, dried.'],
  ['record', 'Vinyl Record', 'gift', 29, 5, 22, 'A song from a world that had time for songs.'],
  ['toy', 'Wind-up Toy', 'gift', 30, 5, 16, 'It walks four steps and gives up.'],
  ['book', 'Old Book', 'gift', 31, 5, 18, 'The last page is missing in every copy.'],
  ['whisky', 'Whisky', 'gift', 32, 5, 24, 'Aged in a universe with more patience.'],
  ['bread', 'Fresh Bread', 'gift', 33, 10, 8, 'Warm enough to change a mind.'],
  ['scarf', 'Woollen Scarf', 'gift', 34, 5, 18, 'Somebody made this for somebody.'],
  ['watch', 'Pocket Watch', 'gift', 35, 5, 34, 'It is eleven minutes late.'],
  ['key', 'Brass Key', 'key', 37, 5, 0, 'Fits something locked.'],
  ['letter', 'Sealed Letter', 'key', 38, 5, 0, 'Not addressed to you.'],
  ['collar', 'Red Collar', 'key', 39, 1, 0, 'The tag says BISCUIT.'],
  ['vial', 'Blood Vial', 'key', 40, 1, 0, 'Labelled in Dr. Maren\'s neat hand.'],
  ['tape', 'Tape', 'key', 41, 5, 0, 'A voice you know.'],
  ['card', 'Teal Keycard', 'key', 42, 5, 0, 'Still active.'],
  ['parcel', 'Parcel', 'key', 38, 5, 0, 'Carry it carefully.'],
  ['keepsake', 'Keepsake', 'key', 35, 5, 0, 'Somebody will be glad to see this.'],
];
export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  D.map(([id, name, kind, icon, stack, price, desc]) => [id, { id, name, kind, icon, stack, price, desc }]),
);
export const GIFTS = D.filter((d) => d[2] === 'gift').map((d) => d[0]);
export const UI_ICON = { coin: 36, heart: 44, broken: 45, angry: 46, alert: 47, ask: 48, dots: 49, sweat: 50, note: 51, skull: 52, star: 53, shake: 54, shield: 55, bolt: 56, burn: 57, chill: 58, poison: 59, eye: 60, crown: 61, portal: 62, paw: 63, map: 43 } as const;
export type Cost = Record<string, number>;

export interface Recipe { out: string; n: number; cost: Cost; bench: number }
export const RECIPES: Recipe[] = [
  { out: 'medgel', n: 2, cost: { herb: 2, cloth: 1 }, bench: 0 },
  { out: 'stim', n: 2, cost: { herb: 1, battery: 1 }, bench: 0 },
  { out: 'smoke', n: 2, cost: { cloth: 1, resin: 1 }, bench: 0 },
  { out: 'bang', n: 2, cost: { scrap: 1, ember: 1 }, bench: 0 },
  { out: 'antitoxin', n: 2, cost: { herb: 1, venom: 1 }, bench: 0 },
  { out: 'cell', n: 2, cost: { battery: 1, copper: 2 }, bench: 1 },
  { out: 'lure', n: 2, cost: { bone: 2, resin: 1 }, bench: 0 },
  { out: 'stew', n: 2, cost: { herb: 2, bone: 1 }, bench: 0 },
  { out: 'circuit', n: 1, cost: { copper: 2, screws: 4, gel: 1 }, bench: 1 },
  { out: 'alloy', n: 1, cost: { scrap: 4, ember: 1 }, bench: 1 },
  { out: 'rift', n: 1, cost: { ember: 1, frost: 1, lens: 1 }, bench: 2 },
];
