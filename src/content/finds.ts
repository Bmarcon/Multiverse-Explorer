// One thing from each country that isn’t kept anywhere you could simply walk to. Fit it to a weapon, or give it to the Exchange.
import type { Biome } from '../world/profile.ts';

export interface Find { id: string; biome: Biome; name: string; desc: string; icon: number; mod: string; does: string }
const F: [Biome, string, string, string, string][] = [
  // country, name, what it is, what it is called once it is bolted to something, what it does there
  ['frost', 'Unmelting Flake', 'Six points. You’ve checked each of them with your tongue.', 'Rimed', 'One blow in four chills.'],
  ['ash', 'Slag Heart', 'It beats about twice a day. You find yourself waiting for it.', 'Banked', 'One blow in four sets light to what it hits.'],
  ['verdant', 'Ironwood Knuckle', 'It’s broken every saw it’s met. It doesn’t brag.', 'Knuckled', 'Heavy blows hit armour a third harder.'],
  ['fungal', 'Patient Spore', 'It’s been about to burst for eighty years.', 'Seeded', 'Whatever dies poisoned leaves a cloud behind.'],
  ['glass', 'Noon Lens', 'Hold it up at midnight. Somewhere else, it’s lunchtime.', 'Focused', 'Every fifth blow lands twice as hard.'],
  ['drowned', 'Eel in a Jar', 'It lights the whole hold when it’s cross.', 'Wired', 'One blow in four shocks.'],
  ['meadow', 'Lucky Stone', 'Somebody’s carried this so long their thumb is in it.', 'Lucky', 'Creatures drop more of what they’re carrying.'],
  ['crystal', 'Singing Splinter', 'It holds one note. It’s slightly flat, and knows it.', 'Ringing', 'Anything you shatter shatters wider.'],
  ['city', 'Governor', 'Two brass balls that stop a machine getting above itself.', 'Governed', 'Your special is ready a third sooner.'],
  ['neon', 'Loose Letter', 'The one that made the sign say something rude.', 'Lit', 'Lucky blows throw a spark at the next enemy along.'],
  ['reef', 'Sea Valve', 'Turn it left and you can hear the tide think again.', 'Pressurised', 'Heavy blows push twice as hard, and hurt whoever’s run into.'],
  ['autumn', 'Last Leaf', 'It was asked to come down with the others.', 'Turned', 'Get a little health back for each kill.'],
  ['sky', 'Counterweight', 'A feather and a brass weight, in perfect agreement.', 'Balanced', 'Attack about an eighth faster.'],
  ['bloom', 'Crown Wax', 'Sealed by a queen who meant it.', 'Sweetened', 'Every hit gives you back a little energy.'],
  ['bone', 'Warm Marrow', 'It’s still sure the rest is coming back for it.', 'Hungry', 'Hits much harder once they’re nearly finished.'],
];
export const FINDS: Find[] = F.map(([biome, name, desc, mod, does], i) => ({ id: 'fd_' + biome, biome, name, desc, icon: 197 + i, mod, does }));
export const FIND: Record<string, Find> = Object.fromEntries(FINDS.map((f) => [f.id, f]));
export const findOf = (b: Biome): Find => FIND['fd_' + b]!;
/** What it takes to bolt one on. Taking it off again costs nothing and breaks nothing. */
export const FIT_COST = { alloy: 2, rift: 1, screws: 8 };
export const MAX_SLOTS = 3;
/** One place to put something. A good weapon has two, and the long line finds room for a third. */
export const slotsAt = (mk: number, long = false): number => (mk >= 4 ? 2 : 1) + (long ? 1 : 0);
