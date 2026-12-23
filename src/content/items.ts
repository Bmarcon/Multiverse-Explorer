import { FINDS } from './finds.ts';
import { DISHES, GROWN } from './kitchen.ts';
export type ItemKind = 'mat' | 'use' | 'gift' | 'key';
export interface ItemDef { id: string; name: string; kind: ItemKind; icon: number; stack: number; price: number; desc: string }

const D: [string, string, ItemKind, number, number, number, string][] = [
  // id, name, kind, icon, stack, price, description
  ['screws', 'Screws', 'mat', 0, 50, 2, 'At least two of these came out of the shelf.'],
  ['scrap', 'Scrap Plate', 'mat', 1, 30, 4, 'Hammer flat. Turn the rust to the inside.'],
  ['copper', 'Copper Wire', 'mat', 2, 30, 5, 'Twin dents in the insulation. You keep that end.'],
  ['circuit', 'Circuit', 'mat', 3, 20, 14, 'A little map of all the ways a thing can go wrong.'],
  ['battery', 'Battery Cell', 'mat', 4, 20, 12, 'A small, steady warmth in your palm.'],
  ['lens', 'Glass Lens', 'mat', 5, 20, 13, 'Hold it to the light. Mind where the spot lands.'],
  ['cloth', 'Cloth', 'mat', 6, 30, 4, 'Enough for a dressing or a very small flag.'],
  ['herb', 'Healing Herb', 'mat', 7, 30, 5, 'Bitter on the tongue. Useful at the bench.'],
  ['ember', 'Ember Crystal', 'mat', 8, 20, 18, 'A day’s heat caught in a red stone.'],
  ['frost', 'Frost Crystal', 'mat', 9, 20, 18, 'A bead of winter that won’t thaw.'],
  ['rift', 'Rift Crystal', 'mat', 10, 20, 30, 'Hums a fraction behind the gun.'],
  ['resin', 'Amber Resin', 'mat', 11, 30, 7, 'Still sticky after a lifetime in the dark.'],
  ['ichor', 'Ichor', 'mat', 12, 20, 10, 'The jar wants to be kept upright.'],
  ['gel', 'Slime Gel', 'mat', 13, 30, 6, 'Conducts a current. Also conducts a smell.'],
  ['venom', 'Venom', 'mat', 14, 20, 12, 'Mark the bottle on every side.'],
  ['chitin', 'Chitin', 'mat', 15, 30, 7, 'Light enough to wear. Hard enough to work in.'],
  ['bone', 'Bone', 'mat', 16, 30, 4, 'You put it in the pocket you used for treats.'],
  ['alloy', 'Bright Alloy', 'mat', 17, 20, 22, 'The file skates over it without a mark.'],
  ['ink', 'Void Ink', 'mat', 18, 20, 26, 'A stain shaped like the thing that left it.'],
  ['null', 'Null Shard', 'mat', 19, 10, 90, 'A small missing piece of whatever’s behind it.'],
  ['medgel', 'Medgel', 'use', 20, 10, 24, 'Restore 45 health. Stings less if you swear.'],
  ['stim', 'Stim Soda', 'use', 21, 10, 20, 'Refill energy. Move and attack faster for 8 seconds.'],
  ['cell', 'Shield Cell', 'use', 22, 10, 26, 'Gain 30 energy. Free field upkeep for 8 seconds.'],
  ['smoke', 'Smoke Flask', 'use', 23, 10, 18, 'Lose ordinary pursuers. Buys a moment against bosses.'],
  ['bang', 'Bang Jar', 'use', 24, 10, 22, 'Throw forward. Explodes on impact or at range.'],
  ['lure', 'Lure', 'use', 25, 10, 14, 'Distract nearby beasts for 7 seconds. Bosses ignore it.'],
  ['antitoxin', 'Antitoxin', 'use', 26, 10, 16, 'Clear status ailments and restore 8 health.'],
  ['stew', 'Hot Stew', 'use', 27, 10, 20, 'Restore 25 health, then 35 more over 10 seconds.'],
  ['tea', 'Tin of Tea', 'gift', 28, 10, 12, 'The lid doubles as a cup if you’re careful.'],
  ['record', 'Vinyl Record', 'gift', 29, 5, 22, 'A thumbprint in the quiet before the first song.'],
  ['toy', 'Wind-up Toy', 'gift', 30, 5, 16, 'Walks four steps. Bows to the floor.'],
  ['book', 'Old Book', 'gift', 31, 5, 18, 'A shopping list marks somebody’s favourite page.'],
  ['whisky', 'Whisky', 'gift', 32, 5, 24, 'The label boasts a very slow century.'],
  ['bread', 'Fresh Bread', 'gift', 33, 10, 8, 'Still warm in the fold of the paper.'],
  ['scarf', 'Woollen Scarf', 'gift', 34, 5, 18, 'One end a little longer than planned.'],
  ['watch', 'Pocket Watch', 'gift', 35, 5, 34, 'Eleven minutes behind. Someone likes it that way.'],
  // One keepsake per kind of country. Worth little at home and a great deal far away.
  ['sv_frost', 'Ice Flower', 'gift', 100, 10, 26, 'Perfect petals. Cold stem. Worth more away from home.'],
  ['sv_ash', 'Black Glass', 'gift', 101, 10, 26, 'A mountain seen edge on. Worth more away from home.'],
  ['sv_verdant', 'Little Totem', 'gift', 102, 10, 24, 'Frowns when you face it north. Worth more away from home.'],
  ['sv_fungal', 'Spore Lantern', 'gift', 103, 10, 28, 'Keeps its own hours. Worth more away from home.'],
  ['sv_glass', 'Scorpion in Amber', 'gift', 104, 10, 28, 'The tail moved. You’re almost certain. Worth more away from home.'],
  ['sv_drowned', 'Ship\'s Bell', 'gift', 105, 10, 26, 'A salt crust inside the rim. Worth more away from home.'],
  ['sv_meadow', 'Corn Doll', 'gift', 106, 10, 22, 'Two knots for feet. One for luck. Worth more away from home.'],
  ['sv_crystal', 'Tuning Fork', 'gift', 107, 10, 32, 'Pitched to a note you feel in your teeth. Worth more away from home.'],
  ['sv_city', 'Subway Token', 'gift', 108, 10, 22, 'One journey on a line missing from every map. Worth more away from home.'],
  ['sv_neon', 'Bent Neon', 'gift', 109, 10, 28, 'The last syllable of an advert. Worth more away from home.'],
  ['sv_reef', 'Great Pearl', 'gift', 110, 10, 34, 'A whole room reflected in miniature. Worth more away from home.'],
  ['sv_autumn', 'Fox Mask', 'gift', 111, 10, 30, 'Smiles a little wider from the side. Worth more away from home.'],
  ['sv_sky', 'Jarred Cloud', 'gift', 112, 10, 30, 'A chance of showers if opened. Worth more away from home.'],
  ['sv_bloom', 'Royal Honey', 'gift', 113, 10, 32, 'A tiny wax seal of approval. Worth more away from home.'],
  ['sv_bone', 'Carved Tooth', 'gift', 114, 10, 26, 'Three generations in a spiral. Worth more away from home.'],
  ['fish', 'Silver Fish', 'use', 116, 10, 9, 'Restore 20 health. Best eaten facing away.'],
  ['oddfish', 'Lookfish', 'gift', 117, 10, 26, 'Knows exactly how you caught it.'],
  ['goldfish', 'Golden Fish', 'gift', 118, 5, 90, 'The only wish it grants is its own.'],
  ['boot', 'Somebody\'s Boot', 'gift', 119, 5, 2, 'Left foot. Still tied.'],
  ['eel', 'Battery Eel', 'use', 120, 10, 18, 'Refills energy. Hold by the insulated end.'],
  ['ghostfish', 'Ghost Fish', 'gift', 121, 5, 60, 'A faint tug on a line you’ve already reeled in.'],
  ['anchor', 'Anchor Kit', 'use', 122, 5, 120, 'Use outside in a silent town centre. Guard the light.'],
  ['egg', 'Speckled Egg', 'key', 123, 1, 0, 'Bring it home in your bag. Check by the heater tomorrow.'],
  ['key', 'Brass Key', 'key', 37, 5, 0, 'Worn smooth from one very particular lock.'],
  ['letter', 'Sealed Letter', 'key', 38, 5, 0, 'The address includes a whole other world.'],
  ['collar', 'Red Collar', 'key', 39, 1, 0, 'BISCUIT. Your thumb fits the worn part of the tag.'],
  ['vial', 'Blood Vial', 'key', 40, 1, 0, 'Dr. Maren’s label. Right forearm, twenty-two stitches.'],
  ['tape', 'Tape', 'key', 41, 5, 0, 'Halden, day nine. Let it run to the end.'],
  ['card', 'Teal Keycard', 'key', 42, 5, 0, 'A channel between numbers. The Citadel.'],
  ['parcel', 'Parcel', 'key', 38, 5, 0, 'Knotted twice for the journey.'],
  ['keepsake', 'Keepsake', 'key', 35, 5, 0, 'A small thing worn smooth on one side.'],
  // What grows, what it turns into, and what is only ever found behind something.
  ...GROWN.map((g) => [g.id, g.name, 'mat', g.icon, 30, g.price, g.desc] as [string, string, ItemKind, number, number, number, string]),
  ...DISHES.map((q) => [q.id, q.name, 'use', q.icon, 5, q.price, `${q.desc} ${q.does}`] as [string, string, ItemKind, number, number, number, string]),
  ...FINDS.map((f) => [f.id, f.name, 'key', f.icon, 9, 0, f.desc] as [string, string, ItemKind, number, number, number, string]),
];
export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  D.map(([id, name, kind, icon, stack, price, desc]) => [id, { id, name, kind, icon, stack, price, desc }]),
);
export const GIFTS = D.filter((d) => d[2] === 'gift' && d[3] < 64).map((d) => d[0]);
export const SOUVENIRS = D.filter((d) => d[0].startsWith('sv_')).map((d) => d[0]);
export const UI_ICON = { coin: 36, heart: 44, broken: 45, angry: 46, alert: 47, ask: 48, dots: 49, sweat: 50, note: 51, skull: 52, star: 53, shake: 54, shield: 55, bolt: 56, burn: 57, chill: 58, poison: 59, eye: 60, crown: 61, portal: 62, paw: 63, map: 43 } as const;
export type Cost = Record<string, number>;

export interface Recipe { out: string; n: number; cost: Cost; bench: number; story?: string }
export const RECIPES: Recipe[] = [
  { out: 'medgel', n: 2, cost: { herb: 2, cloth: 1 }, bench: 0 },
  { out: 'stim', n: 2, cost: { herb: 1, battery: 1 }, bench: 0 },
  { out: 'smoke', n: 2, cost: { cloth: 1, resin: 1 }, bench: 0 },
  { out: 'bang', n: 2, cost: { scrap: 1, ember: 1 }, bench: 0 },
  { out: 'antitoxin', n: 2, cost: { herb: 1, venom: 1 }, bench: 0 },
  { out: 'cell', n: 2, cost: { battery: 1, copper: 2 }, bench: 1 },
  { out: 'lure', n: 2, cost: { bone: 2, resin: 1 }, bench: 0 },
  { out: 'stew', n: 2, cost: { herb: 2, bone: 1 }, bench: 0 },
  { out: 'stew', n: 3, cost: { fish: 2, herb: 1 }, bench: 0 },
  { out: 'anchor', n: 1, cost: { rift: 2, alloy: 1, battery: 2, copper: 3 }, bench: 1, story: 'relight' },
  { out: 'circuit', n: 1, cost: { copper: 2, screws: 4, gel: 1 }, bench: 1 },
  { out: 'alloy', n: 1, cost: { scrap: 4, ember: 1 }, bench: 1 },
  { out: 'rift', n: 1, cost: { ember: 1, frost: 1, lens: 1 }, bench: 2 },
];
