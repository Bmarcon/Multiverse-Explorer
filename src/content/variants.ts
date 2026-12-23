// The same thirty landmarks, ninety ways. Which one you get depends on what kind of place it is: its law, its country, what it did with you.
import type { Biome, Echo, Law, PoiKind, WorldProfile } from '../world/profile.ts';

export interface Variant { id: string; kind: PoiKind; name: string; label: string; light?: [number, string, number]; /** Where it belongs. Anything that fits makes it far more likely. */ biome?: Biome[]; law?: Law[]; echo?: Echo[]; state?: string[]; hush?: boolean }
const v = (kind: PoiKind, id: string, name: string, label: string, o: Partial<Variant> = {}): Variant => ({ kind, id, name, label, ...o });
export const VARIANTS: Variant[] = [
  v('crash', 'pod', 'escape pod', 'Escape pod', { light: [80, '#7fdfff', -30], law: ['lowgrav', 'storm'], biome: ['sky', 'crystal', 'frost'] }),
  v('crash', 'cargo', 'cargo drop', 'Cargo drop', { law: ['bounty', 'swift'], biome: ['verdant', 'bloom', 'glass'] }),
  v('grotto', 'geode', 'singing geode', 'Strike a crystal', { light: [130, '#c79bff', -30], biome: ['crystal', 'glass', 'bone'], law: ['brittle'] }),
  v('grotto', 'spring', 'hot spring', 'Hot spring', { light: [120, '#7ff0ff', -10], biome: ['frost', 'verdant', 'autumn', 'meadow'], law: ['gentle', 'garden'] }),
  v('camp', 'cards', 'card table', 'Card table', { light: [120, '#ffb45e', -40], biome: ['city', 'neon', 'autumn', 'glass'], state: ['cartel', 'outpost'] }),
  v('camp', 'cage', 'prison cart', 'Prison cart', { biome: ['ash', 'bone', 'verdant'], echo: ['wanted'], state: ['cartel'] }),
  v('den', 'nest', 'giant nest', 'Giant nest', { biome: ['sky', 'verdant', 'bloom', 'reef'], law: ['giants', 'gentle'] }),
  v('den', 'hoard', 'collector’s heap', 'Collector’s heap', { light: [100, '#ffd36b', -20], biome: ['neon', 'glass', 'drowned', 'bone'], law: ['bounty', 'doubles'] }),
  v('shrine', 'debts', 'shrine of small debts', 'Shrine of small debts', { light: [80, '#ffc36b', -30], biome: ['city', 'neon', 'autumn'], law: ['doubles'], state: ['cartel', 'thriving'] }),
  v('shrine', 'three', 'three saints', 'Three saints', { light: [110, '#ffd98a', -26], biome: ['ash', 'bone', 'reef', 'bloom'], law: ['noon', 'night'] }),
  v('vault', 'codevault', 'numbered vault', 'Numbered vault', { light: [80, '#ffc36b', -30], biome: ['city', 'crystal', 'frost'], law: ['noon', 'brittle'] }),
  v('vault', 'ajar', 'vault, slightly open', 'Vault, slightly open', { light: [90, '#ff6a4a', -60], biome: ['neon', 'glass', 'ash'], law: ['bounty'], state: ['lonely', 'cartel'] }),
  v('monolith', 'asker', 'asking stone', 'Asking stone', { light: [110, '#4fe8d0', -50], hush: true, biome: ['fungal', 'crystal', 'reef'], echo: ['loved', 'buried'] }),
  v('monolith', 'blank', 'blank stone', 'Blank stone', { biome: ['meadow', 'sky', 'frost'], echo: ['unborn', 'ordinary'], law: ['swift'] }),
  v('mast', 'weather', 'weather station', 'Weather station', { biome: ['sky', 'drowned', 'glass', 'frost'], law: ['storm', 'swift'] }),
  v('mast', 'numbers', 'numbers station', 'Numbers station', { light: [80, '#ffd36b', -30], biome: ['city', 'neon', 'ash'], hush: true, state: ['lonely', 'hermit'] }),
  v('coldcamp', 'warmcamp', 'warm camp', 'Warm ashes', { light: [120, '#ff9a4a', -14], biome: ['autumn', 'meadow', 'verdant'], echo: ['loved', 'wanted'] }),
  v('coldcamp', 'twocup', 'table for two', 'Table for two', { biome: ['bloom', 'frost', 'sky'], echo: ['buried'], state: ['lonely', 'hermit'] }),
  v('grave', 'rowgraves', 'row of small graves', 'Small graves', { biome: ['meadow', 'autumn', 'bloom'], law: ['tiny', 'gentle'] }),
  v('grave', 'opengrave', 'unfinished grave', 'Unfinished grave', { biome: ['bone', 'ash', 'fungal'], law: ['night'], echo: ['wanted'] }),
  v('caravan', 'wheel', 'broken wagon', 'Broken wagon', { biome: ['ash', 'glass', 'bone', 'frost'], law: ['brittle', 'giants'] }),
  v('caravan', 'library', 'library cart', 'Library cart', { light: [90, '#ffc36b', -40], biome: ['meadow', 'city', 'autumn', 'fungal'], state: ['hermit', 'village'] }),
  v('well', 'echowell', 'listening well', 'Listening well', { biome: ['sky', 'crystal', 'bone'], hush: true, law: ['doubles'] }),
  v('well', 'drywell', 'dry well', 'Dry well', { light: [60, '#ffb45e', -10], biome: ['glass', 'ash', 'city'], law: ['noon'] }),
  v('arena', 'pit', 'wager pit', 'Wager pit', { light: [120, '#ffb45e', -40], biome: ['neon', 'city', 'glass'], state: ['cartel', 'thriving'] }),
  v('arena', 'duel', 'duelling ground', 'Duelling ground', { biome: ['autumn', 'frost', 'bone', 'sky'], echo: ['wanted', 'loved'] }),
  v('balloon', 'kites', 'kite post', 'Kite post', { biome: ['meadow', 'sky', 'autumn'], law: ['storm', 'gentle', 'swift'] }),
  v('balloon', 'airship', 'moored airship', 'Moored airship', { light: [120, '#ffd98a', -50], biome: ['city', 'drowned', 'glass'], law: ['lowgrav'], state: ['thriving'] }),
  v('statue', 'pulled', 'statue on its way down', 'Statue on its way down', { echo: ['wanted'], state: ['feud', 'cartel'], biome: ['ash', 'city'] }),
  v('statue', 'faceless', 'statue without a face', 'Statue without a face', { echo: ['unborn', 'ordinary'], biome: ['crystal', 'reef', 'bloom'], hush: true }),
  v('skull', 'lanternskull', 'skull with the lights on', 'Knock on the skull', { light: [150, '#ffb45e', -40], biome: ['meadow', 'autumn', 'bone', 'fungal'], law: ['gentle', 'night'] }),
  v('skull', 'ribs', 'rib harp', 'Rib harp', { light: [80, '#dff2ff', -40], biome: ['sky', 'glass', 'crystal'], law: ['giants'] }),
  v('wreck', 'sub', 'stranded submarine', 'Stranded submarine', { light: [70, '#7fffb0', -20], biome: ['drowned', 'glass', 'frost'], law: ['noon'] }),
  v('wreck', 'bottle', 'ship in a bottle', 'Ship in a bottle', { light: [90, '#9fd8ff', -24], law: ['tiny', 'giants', 'lowgrav'], biome: ['bloom', 'meadow', 'sky'] }),
  v('train', 'tram', 'tram, still running', 'Board the tram', { light: [130, '#d8ffb0', -30], biome: ['city', 'neon', 'verdant'], law: ['swift'] }),
  v('train', 'dining', 'dining car', 'Dining car', { light: [140, '#ffd98a', -30], biome: ['autumn', 'frost', 'glass'], law: ['noon', 'night'], echo: ['loved'] }),
  v('circus', 'puppets', 'puppet theatre', 'Puppet theatre', { light: [130, '#ff8a7a', -40], biome: ['fungal', 'autumn', 'bone'], law: ['tiny', 'doubles'] }),
  v('circus', 'carousel', 'carousel', 'Carousel', { light: [150, '#ffd36b', -40], biome: ['meadow', 'neon', 'bloom', 'reef'], law: ['swift', 'gentle'] }),
  v('observatory', 'orrery', 'orrery', 'Orrery', { light: [120, '#ffd36b', -40], biome: ['crystal', 'city', 'sky'], law: ['doubles', 'swift'] }),
  v('observatory', 'upside', 'telescope, pointing down', 'Telescope, pointing down', { light: [70, '#c79bff', -20], biome: ['bone', 'fungal', 'drowned', 'verdant'], hush: true }),
  v('clock', 'waterclock', 'water clock', 'Water clock', { biome: ['drowned', 'reef', 'verdant', 'frost'], law: ['storm', 'garden'] }),
  v('clock', 'sundial', 'sundial', 'Sundial', { biome: ['glass', 'meadow', 'bloom', 'ash'], law: ['noon', 'night'] }),
  v('treehouse', 'birdlib', 'birds’ library', 'Birds’ library', { biome: ['sky', 'verdant', 'autumn'], law: ['gentle', 'garden'] }),
  v('treehouse', 'cellar', 'root cellar', 'Root cellar', { light: [50, '#ffb45e', -10], biome: ['meadow', 'frost', 'fungal', 'bone'], law: ['garden', 'night'] }),
  v('dish', 'horns', 'ear horns', 'Ear horns', { biome: ['bone', 'autumn', 'glass', 'bloom'], law: ['storm'] }),
  v('dish', 'birdbath', 'bird bath', 'Bird bath', { biome: ['meadow', 'reef', 'sky', 'verdant'], law: ['gentle', 'garden'] }),
  v('arch', 'lonedoor', 'door on its own', 'Door on its own', { light: [90, '#9fd8ff', -10], biome: ['city', 'neon', 'meadow', 'autumn'], echo: ['ordinary', 'loved'] }),
  v('arch', 'henge', 'ring of stones', 'Ring of stones', { light: [140, '#7fb8ff', -20], biome: ['frost', 'verdant', 'bone', 'fungal'], law: ['night', 'giants'] }),
  v('fireside', 'bathhouse', 'bathhouse', 'Bathhouse', { light: [150, '#ffb45e', -30], biome: ['frost', 'autumn', 'reef', 'neon'], state: ['thriving', 'village'] }),
  v('fireside', 'bluefire', 'blue fire', 'Blue fire', { light: [180, '#6fb8ff', -24], biome: ['bone', 'crystal', 'fungal', 'ash'], hush: true, echo: ['buried'] }),
  v('market', 'auction', 'night auction', 'Night auction', { light: [150, '#ffd36b', -40], biome: ['neon', 'reef', 'glass'], law: ['night', 'bounty'] }),
  v('market', 'honesty', 'honesty stall', 'Honesty stall', { biome: ['meadow', 'bloom', 'frost', 'verdant'], law: ['gentle', 'garden'], state: ['village', 'lonely', 'hermit'] }),
  v('hand', 'ear', 'stone ear', 'Stone ear', { biome: ['verdant', 'fungal', 'meadow'], hush: true, law: ['giants'] }),
  v('hand', 'face', 'stone face', 'Stone face', { biome: ['glass', 'bloom', 'frost', 'sky'], law: ['night', 'noon'] }),
];
export const VARIANT: Record<string, Variant> = Object.fromEntries(VARIANTS.map((q) => [q.id, q]));
export const VERSIONS: Partial<Record<PoiKind, Variant[]>> = {};
for (const q of VARIANTS) (VERSIONS[q.kind] ??= []).push(q);
/** How at home a version is somewhere. The usual one is at home everywhere, a little. */
export function lean(q: Variant, p: WorldProfile): number {
  return 2 + (q.biome?.includes(p.biome) ? 4 : 0) + (p.law && q.law?.includes(p.law) ? 6 : 0) + (q.echo?.includes(p.echo) ? 2 : 0) + (q.state?.includes(p.state) ? 2 : 0) + (q.hush && p.hush ? 4 : 0);
}
