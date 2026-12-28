// A world profile is everything the seed decides at a glance. It is cheap to compute, so the
// scanner can preview it and the game can search real seeds when someone gives you a tip.
import { MORE_DIVERGENCES } from '../content/talk.ts';
import { Rng, hash32 } from '../engine/rng.ts';

export type Biome = 'frost' | 'ash' | 'verdant' | 'fungal' | 'glass' | 'drowned' | 'meadow' | 'crystal' | 'city' | 'neon' | 'reef' | 'autumn' | 'sky' | 'bloom' | 'bone';
export const BIOMES: Biome[] = ['frost', 'ash', 'verdant', 'fungal', 'glass', 'drowned', 'meadow', 'crystal', 'city', 'neon', 'reef', 'autumn', 'sky', 'bloom', 'bone'];
export type Landform = 'island' | 'valley' | 'river' | 'ring' | 'archipelago' | 'plain' | 'spiral' | 'delta' | 'lakes' | 'causeway';
/** Local physics. Most worlds have none. The ones that do are remembered for it. */
export type Law = 'lowgrav' | 'night' | 'noon' | 'giants' | 'tiny' | 'storm' | 'bounty' | 'gentle' | 'swift' | 'doubles' | 'brittle' | 'garden';
export type WorldState = 'thriving' | 'village' | 'outpost' | 'cartel' | 'feud' | 'hermit' | 'lonely';
export type Echo = 'unborn' | 'loved' | 'wanted' | 'buried' | 'ordinary';
export type Weather = 'clear' | 'snow' | 'ashfall' | 'rain' | 'spores' | 'dust' | 'fog' | 'motes' | 'petals' | 'leaves' | 'bubbles' | 'neonrain' | 'embers';
export type Species = 'human' | 'oculi' | 'verdan' | 'blip' | 'saurian' | 'mothkin' | 'myconid' | 'automaton' | 'tidefolk' | 'corvid' | 'lithic' | 'reefkin' | 'vulpin' | 'skyfolk' | 'floran' | 'ossian';
export type PoiKind =
  | 'crash' | 'grotto' | 'camp' | 'den' | 'shrine' | 'vault' | 'monolith' | 'mast' | 'coldcamp' | 'grave' | 'caravan' | 'well' | 'garage' | 'relay'
  | 'ruins' | 'arena' | 'balloon' | 'statue' | 'skull' | 'wreck' | 'train' | 'circus' | 'observatory' | 'clock' | 'treehouse' | 'dish' | 'arch' | 'fireside' | 'market' | 'hand';

export interface WorldProfile {
  seed: number;
  name: string;
  biome: Biome;
  landform: Landform;
  state: WorldState;
  arch: Biome;                      // building set; usually the biome, sometimes borrowed
  species: [Species, number][];
  danger: number;
  weather: Weather;
  richness: number;                 // 0.6 to 2
  res: string[];                    // most common special materials
  divergence: number;               // index into DIVERGENCES
  echo: Echo;
  pois: PoiKind[];
  people: number;
  night: number;                    // starting hour
  tint: number;                     // hue shift in degrees, so equal biomes still differ
  second?: Biome;                   // two worlds stitched together along a seam
  law?: Law;
  size: number;                     // tiles along each side
  authored?: string;
  hush?: boolean;                   // the Quiet has been here
  rare?: Rare;                      // something is wrong here: laid over the world this number always had
  secret?: Secret;                  // one of the numbers people tell each other: a place of its own, laid over the old one
  bare?: boolean;                   // no houses drawn: whoever lives here puts up their own
  calm?: boolean;                   // nothing here will hurt you
  folk?: string;                    // what the scanner makes of the people
  drawn?: 'hush';                   // laid out before anybody lived here: the map keeps its shape and its numbering
}

export const BIOME_INFO: Record<Biome, { label: string; weather: [Weather, number][]; res: string[]; wild: string[]; song: string }> = {
  frost: { label: 'Frozen', weather: [['snow', 6], ['clear', 3], ['fog', 1]], res: ['frost', 'herb', 'bone'], wild: ['frostcrab', 'wolf', 'wisp'], song: 'frost' },
  ash: { label: 'Ash', weather: [['ashfall', 7], ['clear', 2], ['fog', 1]], res: ['ember', 'alloy', 'scrap'], wild: ['slagbeetle', 'cinderhound', 'ashbat'], song: 'ash' },
  verdant: { label: 'Verdant', weather: [['clear', 5], ['rain', 4], ['fog', 1]], res: ['resin', 'herb', 'venom'], wild: ['lurker', 'golem', 'boar'], song: 'verdant' },
  fungal: { label: 'Fungal', weather: [['spores', 7], ['fog', 3]], res: ['gel', 'herb', 'ichor'], wild: ['puffer', 'slime', 'lurker'], song: 'fungal' },
  glass: { label: 'Glass desert', weather: [['dust', 5], ['clear', 5]], res: ['lens', 'venom', 'ember'], wild: ['scorpion', 'skimmer', 'slagbeetle'], song: 'glass' },
  drowned: { label: 'Drowned', weather: [['rain', 6], ['fog', 4]], res: ['gel', 'chitin', 'battery'], wild: ['tidecrab', 'eel', 'slime'], song: 'drowned' },
  meadow: { label: 'Temperate', weather: [['clear', 7], ['rain', 3]], res: ['herb', 'cloth', 'resin'], wild: ['boar', 'wolf', 'slime'], song: 'meadow' },
  crystal: { label: 'Crystal waste', weather: [['motes', 7], ['clear', 3]], res: ['rift', 'lens', 'alloy'], wild: ['sentinel', 'wisp', 'ashbat'], song: 'crystal' },
  city: { label: 'Ruined city', weather: [['fog', 4], ['rain', 3], ['clear', 3]], res: ['circuit', 'battery', 'copper'], wild: ['drone', 'slime', 'ashbat'], song: 'city' },
  neon: { label: 'Neon district', weather: [['neonrain', 7], ['clear', 2], ['fog', 1]], res: ['circuit', 'copper', 'battery'], wild: ['hounder', 'adbot', 'drone'], song: 'neon' },
  reef: { label: 'Sunken reef', weather: [['bubbles', 9], ['motes', 1]], res: ['chitin', 'lens', 'gel'], wild: ['angler', 'urchin', 'jelly'], song: 'reef' },
  autumn: { label: 'Long autumn', weather: [['leaves', 8], ['clear', 1], ['rain', 1]], res: ['resin', 'cloth', 'ember'], wild: ['kitsune', 'chochin', 'boar'], song: 'autumn' },
  sky: { label: 'Sky islands', weather: [['clear', 5], ['motes', 2], ['petals', 2]], res: ['cloth', 'rift', 'lens'], wild: ['griffling', 'cloudram', 'wisp'], song: 'sky' },
  bloom: { label: 'Giant garden', weather: [['petals', 7], ['clear', 2], ['spores', 1]], res: ['herb', 'resin', 'venom'], wild: ['beeknight', 'flytrap', 'slime'], song: 'bloom' },
  bone: { label: 'Bone country', weather: [['embers', 5], ['fog', 3], ['clear', 2]], res: ['bone', 'ichor', 'ember'], wild: ['skelhound', 'ribspider', 'ashbat'], song: 'bone' },
};

export const LAWS: Record<Law, { label: string; scan: string; arrive: string }> = {
  lowgrav: { label: 'Low gravity', scan: 'Weak gravity', arrive: 'Low gravity. Your rolls float, and anything you hit flies twice as far.' },
  night: { label: 'Endless night', scan: 'No sunrise detected', arrive: 'The sun never comes up here. Every lamp has a spare hanging beside it.' },
  noon: { label: 'Endless noon', scan: 'Sun fixed overhead', arrive: 'It’s always midday here. Everybody’s crowded into the same strip of shade.' },
  giants: { label: 'Giants', scan: 'Oversized wildlife', arrive: 'The creatures here are enormous. You’re standing in a footprint, and that’s only the heel.' },
  tiny: { label: 'Small things', scan: 'Small, numerous wildlife', arrive: 'The creatures here are tiny, and there are twice as many. One’s barking at your ankle.' },
  storm: { label: 'Loaded sky', scan: 'Electrical storms', arrive: 'Lightning strikes all the time here. When the ground’s marked, don’t be standing on it.' },
  bounty: { label: 'Rich seam', scan: 'Double drops', arrive: 'This world’s rich. There’s more in the ground, and whatever you beat drops twice as much.' },
  gentle: { label: 'Peaceable', scan: 'Wildlife won’t attack first', arrive: 'The animals are peaceful here. They’ll leave you alone if you leave them alone.' },
  swift: { label: 'Quick time', scan: 'Everything moves faster', arrive: 'Time runs fast here. You’re quicker on your feet, and so is everything else.' },
  doubles: { label: 'Everything twice', scan: 'People come in pairs', arrive: 'Everything comes in twos here. Don’t be surprised to meet somebody twice.' },
  brittle: { label: 'Brittle', scan: 'Every hit hurts more', arrive: 'Things break easily here. Every hit does more harm, yours and theirs.' },
  garden: { label: 'Overgrown', scan: 'Healing herbs everywhere', arrive: 'Everything grows here. There’s mint underfoot, and healing herbs wherever you look.' },
};

/** What went differently. Shown by the Echo Reader and spoken about by locals. */
export const DIVERGENCES: { short: string; local: string }[] = [
  { short: 'Earth never caught a moon', local: 'You can tell a children’s story by the bit about the great lamp in the sky.' },
  { short: 'Private electricity banned in 1911', local: 'Put a hand over that glow. Public supply only.' },
  { short: 'Money stayed foreign', local: 'Those little metal discs? We take them from travellers. They make good weights.' },
  { short: 'The bees took office', local: 'A third of the harvest goes straight to the hives. They’re very good on roads.' },
  { short: 'A cure for sleep', local: 'Gran said you used to get a second life for free when you shut your eyes.' },
  { short: 'The sea rose overnight', local: 'My old front step’s about forty metres down.' },
  { short: 'First contact in a blackout', local: 'They landed. Nobody saw. Eventually they came round knocking on doors.' },
  { short: 'Winter sold by the day', local: 'We used to get winter on Tuesdays. Someone’s bought a whole season this year.' },
  { short: 'Every war ended level', local: 'We change ends halfway through and usually decide to go home.' },
  { short: 'Music holds up buildings', local: 'Keep time when you cross a bridge. You’ll feel it under your feet.' },
  { short: 'The sun runs eleven minutes late', local: 'My father refuses to set his watch by something so unreliable.' },
  { short: 'Dogs stayed wild', local: 'You kept a dog indoors? And it could leave whenever it liked?' },
  { short: 'One birthday for everyone', local: 'We bake for a week. Then nobody wants to look at cake.' },
  { short: 'The great library survived', local: 'We know the name of the first person to sneeze in a play. We don’t know why anybody wrote it down.' },
  { short: 'Mirrors run a day behind', local: 'I’ve got a cut on my chin. I’ll see how bad it is tomorrow.' },
  { short: 'A single vote turned the result', local: 'Dad stayed home that day. He’s been first in the queue ever since.' },
  { short: 'The first rocket flew on', local: 'We put the old set on at supper. Sometimes we get a weather report from very far away.' },
  { short: 'Names pass down like houses', local: 'I’m the ninth. Still getting invoices for the sixth.' },
  { short: 'Rain rises at the equator', local: 'Folks down there wear their waterproofs from the knee down.' },
  { short: 'The last question got an answer', local: 'It was yes. In the excitement nobody kept the question.' },
  ...MORE_DIVERGENCES,
];

const NAME_A = ['Hollow', 'Bright', 'Under', 'Cinder', 'Pale', 'Long', 'Amber', 'Salt', 'Iron', 'Thistle', 'Low', 'Glass', 'Wren', 'Ember', 'Dusk', 'Quill', 'Marrow', 'Fen', 'Copper', 'Saint', 'Lark', 'Rime', 'Moss', 'Tallow', 'Crow', 'Stil', 'Vesper', 'Oxide'];
const NAME_B = ['mere', 'field', 'ford', 'haven', 'reach', 'hollow', 'gate', 'rest', 'wick', 'fall', 'stead', 'light', 'barrow', 'watch', 'tide', 'moor', 'row', 'end', 'spire', 'well', 'den', 'march', 'landing', 'shelf'];

/** Species that belong to a biome more often than not. */
export const NATIVE: Partial<Record<Biome, Species>> = { reef: 'reefkin', autumn: 'vulpin', sky: 'skyfolk', bloom: 'floran', bone: 'ossian', fungal: 'myconid', drowned: 'tidefolk', crystal: 'lithic', city: 'automaton' };

export const MAX_SEED = 999_999_999;

/** Authored worlds and small secrets. Everything not listed here falls through to the generator. */
const AUTHORED: Record<number, Partial<WorldProfile>> = {
  3: { name: 'Hollowmere', authored: 'hollowmere', biome: 'frost', arch: 'frost', landform: 'valley', state: 'village', danger: 2, weather: 'snow', species: [['human', 1]], echo: 'unborn', pois: ['den', 'coldcamp', 'grotto', 'shrine'], people: 7, night: 9, tint: 0, richness: 1.1, divergence: 7 },
  47: { name: 'Cinder Key', authored: 'cinderkey', biome: 'ash', arch: 'ash', landform: 'island', state: 'cartel', danger: 5, weather: 'ashfall', species: [['human', 3], ['saurian', 1]], echo: 'wanted', pois: ['camp', 'crash', 'vault', 'caravan'], people: 7, night: 16, tint: 0, richness: 1.2, divergence: 15 },
  112: { name: 'Moss Choir', authored: 'mosschoir', biome: 'fungal', arch: 'fungal', landform: 'ring', state: 'feud', danger: 4, weather: 'spores', species: [['myconid', 3], ['mothkin', 2]], echo: 'loved', pois: ['shrine', 'grotto', 'den', 'monolith'], people: 8, night: 19, tint: 0, richness: 1.2, divergence: 9 },
  808: { name: 'Halden', authored: 'halden', biome: 'city', arch: 'city', landform: 'river', state: 'lonely', danger: 5, weather: 'fog', species: [['human', 1]], echo: 'buried', pois: ['garage', 'mast', 'relay', 'grave', 'vault'], people: 0, night: 18, tint: 0, richness: 1.3, divergence: 11, hush: true },
  2600: { name: 'The Long Archive', authored: 'archive', biome: 'glass', arch: 'glass', landform: 'plain', state: 'hermit', danger: 7, weather: 'dust', species: [['human', 1], ['automaton', 1]], echo: 'wanted', pois: ['den', 'monolith', 'crash', 'vault'], people: 3, night: 15, tint: 0, richness: 1.4, divergence: 13 },
  0: { name: 'No Such Place', state: 'lonely', biome: 'crystal', people: 0, danger: 8, hush: true, landform: 'island', echo: 'buried', divergence: 19, pois: ['monolith', 'monolith', 'coldcamp', 'vault'] },
  42: { name: 'Answer', state: 'thriving', biome: 'meadow', echo: 'loved', danger: 1, divergence: 19, pois: ['monolith', 'caravan', 'well', 'shrine'] },
  404: { name: 'World Not Found', state: 'lonely', biome: 'city', people: 0, danger: 4, landform: 'archipelago', divergence: 16, pois: ['mast', 'vault', 'crash', 'crash'] },
  777: { name: 'Lucky Strike', state: 'outpost', biome: 'glass', richness: 2, danger: 6, pois: ['vault', 'vault', 'caravan', 'camp'] },
  1337: { name: 'Elsewhere', state: 'outpost', people: 3, hush: false, drawn: 'hush', biome: 'city', danger: 7, species: [['automaton', 1]], pois: ['vault', 'relay', 'mast', 'camp'] },
  7: { name: 'Lantern Row', state: 'thriving', biome: 'autumn', echo: 'loved', danger: 2, size: 108, divergence: 12, species: [['vulpin', 1]], pois: ['circus', 'market', 'treehouse', 'balloon', 'fireside', 'ruins'] },
  88: { name: 'Two Eighty-Eights', state: 'thriving', biome: 'neon', second: 'reef', echo: 'loved', danger: 4, size: 128, pois: ['arena', 'market', 'circus', 'clock', 'ruins', 'dish', 'train'] },
  100: { name: 'The Hundredth', state: 'thriving', biome: 'sky', law: 'lowgrav', danger: 3, size: 128, landform: 'archipelago', pois: ['balloon', 'observatory', 'arch', 'treehouse', 'ruins', 'market'] },
  314: { name: 'Roundabout', state: 'village', biome: 'bloom', landform: 'ring', danger: 3, law: 'garden', size: 108, pois: ['clock', 'arch', 'grotto', 'well', 'hand', 'ruins'] },
  365: { name: 'Calendar', state: 'village', biome: 'autumn', second: 'frost', danger: 3, size: 128, pois: ['clock', 'fireside', 'shrine', 'balloon', 'ruins', 'market'] },
  666: { name: 'Merrily', state: 'thriving', biome: 'bone', echo: 'loved', danger: 2, size: 108, species: [['ossian', 1]], divergence: 12, pois: ['circus', 'fireside', 'market', 'grave', 'skull', 'treehouse'] },
  999: { name: 'Last Orders', state: 'cartel', biome: 'neon', danger: 9, law: 'night', size: 128, richness: 1.7, pois: ['arena', 'camp', 'camp', 'vault', 'ruins', 'train'] },
  1000: { name: 'Thousandfold', state: 'feud', biome: 'verdant', second: 'crystal', law: 'giants', danger: 7, size: 148, pois: ['skull', 'den', 'ruins', 'hand', 'observatory', 'arch', 'grotto', 'vault'] },
  2001: { name: 'Something Wonderful', state: 'lonely', biome: 'crystal', people: 0, danger: 6, law: 'lowgrav', size: 108, pois: ['monolith', 'dish', 'observatory', 'crash', 'arch', 'ruins'], hush: false },
  9999: { name: 'Nearly', state: 'outpost', biome: 'sky', second: 'ash', danger: 10, law: 'storm', size: 148, richness: 1.9, pois: ['ruins', 'ruins', 'vault', 'den', 'arena', 'arch', 'monolith', 'observatory'] },
  12345: { name: 'Everybody\'s First Guess', state: 'thriving', people: 9, hush: false, drawn: 'hush', biome: 'meadow', danger: 2, pois: ['caravan', 'caravan', 'well', 'camp'] },
};

export const cache = new Map<string, WorldProfile>();

export function profile(seed: number, zeroSeed = -1): WorldProfile {
  const key = seed + ':' + (seed === zeroSeed ? 'z' : '');
  const hit = cache.get(key);
  if (hit) return hit;
  const r = new Rng(hash32(seed, 0xa11ce));
  const g = r.fork('geo'), s = r.fork('soc'), m = r.fork('misc');
  const x = r.fork('extra'), biome = g.pick(BIOMES);
  const info = BIOME_INFO[biome];
  const state = s.weighted<WorldState>([['thriving', 14], ['village', 26], ['outpost', 16], ['cartel', 10], ['feud', 14], ['hermit', 6], ['lonely', biome === 'city' ? 26 : 14]]);
  // Danger skews low so blind dialling is a gamble, not a death sentence.
  let danger = Math.max(1, Math.min(10, Math.round(1 + m.next() ** 1.35 * 9)));
  if (state === 'cartel') danger = Math.max(4, danger);
  if (state === 'thriving') danger = Math.min(6, danger);
  const alien = s.sample<Species>(['oculi', 'verdan', 'blip', 'saurian', 'mothkin', 'myconid', 'automaton', 'tidefolk', 'corvid', 'lithic', 'reefkin', 'vulpin', 'skyfolk', 'floran', 'ossian'], 2);
  // Some places have their own people, who are usually, though not always, at home.
  const native = NATIVE[biome];
  if (native && s.chance(0.68)) { if (alien[1] === native) alien[1] = alien[0]!; alien[0] = native; }
  const mix = s.weighted<'human' | 'mixed' | 'alien'>([['human', 3], ['mixed', 5], ['alien', 4]]);
  const species: [Species, number][] = mix === 'human' ? [['human', 1]] : mix === 'mixed' ? [['human', 3], [alien[0]!, 2]] : [[alien[0]!, 4], [alien[1]!, 1]];
  const people = { thriving: s.int(9, 12), village: s.int(6, 9), outpost: s.int(4, 6), cartel: s.int(5, 8), feud: s.int(7, 9), hermit: s.int(1, 2), lonely: 0 }[state];
  const pool: [PoiKind, number][] = [['crash', 3], ['grotto', 4], ['camp', state === 'cartel' ? 7 : 4], ['den', 5], ['shrine', 3], ['vault', 2], ['monolith', 2], ['mast', 2], ['coldcamp', 2], ['grave', state === 'lonely' ? 5 : 1], ['caravan', state === 'lonely' ? 0 : 2], ['well', 2],
    ['ruins', 4], ['arena', state === 'lonely' ? 0 : 2], ['balloon', 2], ['skull', 1.5], ['wreck', ['drowned', 'reef', 'glass', 'sky'].includes(biome) ? 4 : 1], ['train', 1.5], ['circus', state === 'lonely' ? 0.8 : 1.8], ['observatory', 2], ['clock', 1.5], ['treehouse', 1.8], ['dish', 1.6], ['arch', 2.4], ['fireside', 2], ['market', state === 'lonely' ? 0 : 1.6], ['hand', 1.6]];
  const pois: PoiKind[] = [];
  const size = x.weighted<number>([[88, 2], [108, 4], [128, 4], [148, 2]]), n = Math.round(size / 17) + m.int(-1, 1);
  while (pois.length < n) {
    const k = m.weighted(pool);
    if (pois.filter((x) => x === k).length < (k === 'camp' || k === 'grotto' ? 2 : 1)) pois.push(k);
  }
  const base: WorldProfile = {
    seed,
    name: m.pick(NAME_A) + m.pick(NAME_B),
    biome,
    landform: g.pick<Landform>(biome === 'sky' ? ['island', 'ring', 'archipelago', 'causeway', 'spiral', 'archipelago'] : ['island', 'valley', 'river', 'ring', 'archipelago', 'plain', 'spiral', 'delta', 'lakes', 'causeway']),
    state,
    arch: s.chance(0.14) ? s.pick(BIOMES) : biome,
    species,
    danger,
    weather: g.weighted(info.weather),
    richness: 0.6 + m.next() * 1.2,
    res: m.sample(info.res, 2).concat(m.chance(0.25) ? ['rift'] : []),
    divergence: m.int(0, DIVERGENCES.length - 1),
    echo: s.weighted<Echo>([['ordinary', 5], ['unborn', 3], ['loved', 2], ['wanted', 2], ['buried', 2]]),
    pois,
    people,
    night: m.int(7, 20),
    // Most worlds keep nearly natural colours. A few took a very different turn.
    tint: g.chance(0.62) ? g.int(-14, 14) : g.chance(0.7) ? g.int(-40, 40) : g.int(60, 300),
    second: x.chance(0.24) ? x.pick(BIOMES.filter((q) => q !== biome)) : undefined,
    law: x.chance(0.42) ? x.pick(Object.keys(LAWS) as Law[]) : undefined,
    size,
    hush: state === 'lonely' && m.chance(0.7),
  };
  if (people > 2 && x.chance({ ordinary: 0.16, unborn: 0.16, loved: 0.85, wanted: 0.4, buried: 0.6 }[base.echo])) pois.push('statue');
  let out = base;
  const a = AUTHORED[seed];
  if (a) out = { ...base, second: undefined, law: undefined, size: 96, tint: 0, ...a, seed, res: BIOME_INFO[a.biome ?? biome].res.slice(0, 2) };
  if (a && a.biome && !a.arch) out.arch = a.biome;
  if (seed === zeroSeed) {
    out = { ...base, name: 'Home, Before', authored: 'zero', biome: 'meadow', arch: 'meadow', landform: 'island', state: 'lonely', people: 0, danger: 7, weather: 'fog', echo: 'buried', pois: ['garage', 'grave', 'monolith'], hush: true, tint: 0, night: 22, divergence: 11, second: undefined, law: undefined, size: 96 };
  }
  cache.set(key, out);
  return out;
}

export interface TipQuery { biome?: Biome; law?: Law; seam?: boolean; state?: WorldState; poi?: PoiKind; res?: string; minRich?: number; maxDanger?: number; minDanger?: number; echo?: Echo; hush?: boolean }
export function matches(p: WorldProfile, q: TipQuery): boolean {
  return (!q.biome || p.biome === q.biome) && (!q.law || p.law === q.law) && (!q.seam || !!p.second) && (!q.state || p.state === q.state) && (!q.poi || p.pois.includes(q.poi)) && (!q.res || p.res.includes(q.res)) &&
    (!q.minRich || p.richness >= q.minRich) && (!q.maxDanger || p.danger <= q.maxDanger) && (!q.minDanger || p.danger >= q.minDanger) && (!q.echo || p.echo === q.echo) && (q.hush === undefined || !!p.hush === q.hush);
}
// ---- the needle won't settle --------------------------------------------------------------------------
export type Rare = 'midnight' | 'mirror' | 'sleeping' | 'still' | 'backwards' | 'flooded' | 'endless';
/** The first of them were drawn from this list, so it can never get any longer: a longer one would move the ones that are already out there. */
const FIRST: readonly Rare[] = ['midnight', 'mirror', 'sleeping'];
/** The ones that came later. Each has dice of its own and only ever takes a number that was ordinary. Another would go on the end, and nothing above it would move. */
const LATER: { id: Rare; salt: number; one: number; fits: (p: WorldProfile) => boolean }[] = [
  { id: 'still', salt: 0x571c, one: 1 / 380, fits: (p) => lived(p) && !p.law },
  { id: 'backwards', salt: 0xbac4, one: 1 / 530, fits: (p) => lived(p) && p.danger >= 2 && p.law !== 'gentle' && p.law !== 'garden' && p.law !== 'giants' && p.law !== 'tiny' },
  { id: 'flooded', salt: 0xf100, one: 1 / 88, fits: (p) => lived(p) && !p.law && !p.second && COAST.includes(p.landform) && SEAS.includes(p.biome) },
  { id: 'endless', salt: 0xe4d1, one: 1 / 380, fits: (p) => lived(p) && !p.law },
];
/** Where there’s enough of a shore for it to matter, and water that’s water. */
const COAST: readonly Landform[] = ['lakes', 'archipelago', 'causeway', 'spiral', 'island', 'valley'], SEAS: readonly Biome[] = ['meadow', 'verdant', 'autumn', 'drowned', 'reef', 'bloom', 'crystal', 'city'];
const lived = (p: WorldProfile): boolean => p.people >= 4 && !p.hush && p.state !== 'lonely' && p.state !== 'cartel' && p.state !== 'feud';
export const RARES: readonly Rare[] = [...FIRST, ...LATER.map((k) => k.id)];
/** Numbers that a mystery needs to be exactly what they are. */
export const KEPT = new Set<number>([6107]);
/** About one number in a hundred, settled by the number alone and on dice of its own. The world underneath is the one it always was. */
export function rareOf(seed: number): Rare | undefined {
  if (seed < 100 || AUTHORED[seed] || KEPT.has(seed)) return undefined;
  const was = firstOf(seed); if (was || SECRETS[seed]) return was;
  for (const k of LATER) if (new Rng(hash32(seed, k.salt)).chance(k.one) && k.fits(profile(seed))) return k.id;
  return undefined;
}
function firstOf(seed: number): Rare | undefined {
  const r = new Rng(hash32(seed, 0x4a7e)); if (!r.chance(1 / 118)) return undefined;
  const p = profile(seed);
  if (p.state === 'lonely') return p.hush ? undefined : 'mirror';
  if (p.people < 4 || p.state === 'cartel') return r.chance(0.55) ? 'mirror' : undefined;
  if (p.law === 'noon' || p.law === 'night') return 'sleeping';
  return r.pick(FIRST);
}
// ---- numbers people tell each other ----------------------------------------------------------------------
export type Secret = 'one' | 'dogs' | 'street' | 'god' | 'after' | 'feast';
const PLACE = { authored: 'secret', second: undefined, law: undefined, tint: 0, hush: false, pois: [], divergence: 19, richness: 0.7, echo: 'ordinary', weather: 'clear' } as const;
/** The same for everybody, and in nobody's list. A save that knew one of these numbers already keeps what was there. */
const SECRETS: Record<number, [Secret, Partial<WorldProfile>]> = {
  111111: ['one', { name: 'Hill', biome: 'meadow', landform: 'plain', state: 'lonely', people: 0, danger: 1, size: 108, night: 9, bare: true, calm: true, folk: 'one' }],
  1234321: ['dogs', { name: 'Barking', biome: 'meadow', landform: 'river', state: 'thriving', people: 0, danger: 1, size: 96, night: 9, echo: 'loved', bare: true, calm: true, folk: 'about 12. The needle’s wagging' }],
  2468: ['street', { name: 'Larch Close', biome: 'meadow', landform: 'plain', state: 'village', people: 5, danger: 1, size: 88, night: 10, bare: true, calm: true, species: [['human', 1]] }],
  1000000: ['god', { name: 'Minute', biome: 'autumn', landform: 'valley', state: 'village', people: 7, danger: 3, size: 108, night: 10, echo: 'loved', weather: 'leaves', species: [['human', 2], ['vulpin', 3]], pois: ['shrine', 'arch', 'fireside'] }],
  412412: ['after', { name: 'After', biome: 'verdant', landform: 'lakes', state: 'lonely', people: 0, danger: 1, size: 96, law: 'night', night: 21, echo: 'buried', weather: 'motes', bare: true, calm: true }],
  366: ['feast', { name: 'Nearly Morrow', biome: 'bloom', landform: 'island', state: 'thriving', people: 9, danger: 2, size: 108, night: 10, echo: 'loved', weather: 'petals', pois: ['balloon', 'clock', 'market', 'grotto'] }],
};
export const SECRET_SEEDS = Object.keys(SECRETS).map(Number);
export const secretOf = (seed: number): Secret | undefined => SECRETS[seed]?.[0];
export const seedOf = (id: Secret): number => SECRET_SEEDS.find((n) => SECRETS[n]![0] === id)!;
const places = new Map<number, WorldProfile>();
export function secretly(seed: number): WorldProfile { let p = places.get(seed); if (!p) { const [id, o] = SECRETS[seed]!, biome = o.biome!; places.set(seed, (p = { ...profile(seed), ...PLACE, arch: biome, res: BIOME_INFO[biome].res.slice(0, 2), ...o, secret: id } as WorldProfile)); } return p; }
/** Not a place to send anybody without telling them. */
export const odd = (seed: number): boolean => !!rareOf(seed) || !!SECRETS[seed];
/** Finds a real seed with the promised property, so tips from people are always true. Never a rare one: those are a surprise, or they are asked for. */
export function findSeed(r: Rng, q: TipQuery, lo = 1000, hi = 99999): number {
  let s = findRaw(r, q, lo, hi);
  // The search goes on with dice of its own, so that whatever the caller draws next is what it always was.
  for (let i = 0; i < 8 && odd(s); i++) s = findRaw(new Rng(hash32(s, 0x5a17)), q, lo, hi);
  return s;
}
/** Asks for a rare one on purpose. */
export const findRare = (r: Rng, kind: Rare, want: (p: WorldProfile) => boolean = () => true, lo = 1000, hi = 99999): number => { for (let i = 0; i < 200000; i++) { const s = r.int(lo, hi); if (rareOf(s) === kind && want(profile(s))) return s; } return lo; };
/** As it was before there were any rare worlds. Only for things made while a world is, which may not change. */
export function findRaw(r: Rng, q: TipQuery, lo = 1000, hi = 99999): number {
  let best = r.int(lo, hi);
  for (let i = 0; i < 4000; i++) {
    const s = r.int(lo, hi);
    if (AUTHORED[s]) continue;
    if (matches(profile(s), q)) return s;
    best = s;
  }
  return best;
}
/** The same search for anything that can be asked of a profile, for things that are not made while a world is. */
export function seek(r: Rng, want: (p: WorldProfile) => boolean, lo = 1000, hi = 99999): number {
  let best = r.int(lo, hi);
  for (let i = 0; i < 12000; i++) { const s = r.int(lo, hi); if (AUTHORED[s] || odd(s)) continue; best = s; if (want(profile(s))) return s; }
  return best;
}
/** Any number with a hand-written line of its own, story or not. */
export const AUTHORED_SEEDS = Object.keys(AUTHORED).map(Number);
export const isListed = (seed: number) => !!AUTHORED[seed];
export const isAuthored = (seed: number) => !!AUTHORED[seed]?.authored;
