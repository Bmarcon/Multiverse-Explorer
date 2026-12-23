// Relics: old, odd things from under the ruins. Wear three at a time.
/** `legend`: made once, by one person, and got in one way. Never dug up, never sold. */
export interface RelicDef { id: string; name: string; icon: number; desc: string; lore: string; legend?: true }
const R: [string, string, string, string][] = [
  ['tooth', 'Wolf Tooth', '+12% melee damage.', 'Biscuit once buried one just like it in your best shoe.'],
  ['eye', 'Glass Eye', 'Player critical chance rises from 8% to 17%.', 'It turns to the door just before a knock.'],
  ['second', 'Second Heart', 'Survive a lethal hit once per world visit.', 'Always half a beat behind. You find yourself waiting for it.'],
  ['halo', 'Tin Halo', 'Reduce forcefield drain by a third.', 'A child has scratched GOOD TRY around the inside.'],
  ['fork', 'Bent Fork', 'Recover 3 health per enemy defeated.', 'A place setting for someone with a very strong grip.'],
  ['static', 'Static Ring', 'Shock nearby enemies when you roll.', 'Best removed before shaking hands.'],
  ['washer', 'Lucky Washer', 'Gain 25% more credits.', 'It landed on its edge in 1987. No one’s won the toss yet.'],
  ['moth', 'Moth in Amber', 'Ordinary enemies spot you at shorter range.', 'Even the shadow of its wings is still.'],
  ['boots', 'Borrowed Boots', 'Move 12% faster.', 'Your size. Your handwriting on the label. Somebody else’s mud.'],
  ['coin', 'Honest Coin', 'Better prices and faster friendships.', 'Two heads. One has the grace to look embarrassed.'],
  ['gavel', 'Gavel', '+20% heavy attack damage.', 'A dozen little dents in the word ORDER.'],
  ['locket', 'Frost Locket', 'Perfect blocks freeze nearby foes.', 'Two tiny figures skating inside the clasp.'],
  ['cinder', 'Cinder Heart', 'Resist burn. Light hits can ignite foes.', 'It warms up when you wrap both hands around it.'],
  ['gill', 'Gill Charm', 'Poison immunity. Items heal a third more.', 'Hold it to your neck and hear the tide turn.'],
  ['magnet', 'Red Magnet', 'Draw pickups from further away.', 'There’s still half a teaspoon stuck to the back.'],
  ['pin', 'Map Pin', 'Mark up to three landmarks on arrival.', 'The point’s been worn blunt looking for home.'],
  ['whet', 'Nobody\'s Whetstone', 'Cut special cooldowns by 25%.', 'The hollow fits a thumb you can’t quite see.'],
  ['cube', 'Crumb of Nothing', '+25% damage against foes touched by the Quiet.', 'It leaves a little hole in the weight of your pocket.'],
  ['cap', 'Night Cap', '+18% damage outdoors at night.', 'A moon embroidered on the side that faces the pillow.'],
  ['crown', 'Paper Crown', '+15% damage against bosses.', 'A feast, a paper hat and one very brief reign.'],
  ['whistle', 'Silver Whistle', 'Triple your dog’s bite damage.', 'You blow. Somewhere an ear goes up.'],
  ['knot', 'Friendship Knot', 'Companion damage +40%. Faster recovery.', 'You can’t find either end of the string.'],
  ['fuse', 'Spare Fuse', '+25 maximum energy.', 'The last one in a tin marked DO NOT USE THE LAST ONE.'],
  ['stone', 'Warm Stone', 'Recover health out of combat.', 'It’s kept a particular afternoon for a very long time.'],
  ['clover', 'Pressed Clover', 'Improve drops from defeated enemies.', 'Four leaves and the imprint of a fifth.'],
  ['glass', 'Cracked Hourglass', 'Perfect blocks briefly slow time.', 'For a second you see a grain choose which way to fall.'],
  ['bell', 'Silent Bell', 'Resist the Quiet’s slow and energy drain.', 'It’s the shape your palm makes around an ear.'],
  ['feather', 'Black Feather', 'Roll further for half the energy.', 'Left in payment for a stolen piece of silver.'],
  ['card', 'Red Card', 'Staggered enemies take 30% more damage.', 'On the back, a referee’s very small apology.'],
  ['globe', 'Snow Globe', '+30 maximum health.', 'A garage under glass. Shake it and the bulb swings.'],
  ['brooch', 'Spider Brooch', 'Give status effects a better chance to take hold.', 'Eight little legs on the inside of your coat.'],
  ['medal', 'Someone\'s Medal', 'Gain renown 25% faster.', 'The ribbon’s been lengthened to fit over a bandage.'],
  ['mask', 'Half a Smile', 'Frighten targets one danger above your renown.', 'You catch yourself making the other half.'],
  ['frog', 'Jade Frog', 'Get faster bites and better odds of rare fish.', 'A little round god of long afternoons.'],
  ['cork', 'Cork and Pin', 'A chance to keep an item after using it.', 'The label says there’s at least one more dose.'],
  ['compass', 'Little Compass', 'Points towards an undiscovered landmark.', 'The needle’s worn a circle through the word NORTH.'],
];
export const RELICS: RelicDef[] = R.map(([id, name, desc, lore], icon) => ({ id, name, desc, lore, icon }));
/** Only ever given to you by somebody. Their pictures come after the ordinary ones. */
export const GIVEN: RelicDef[] = [
  { id: 'lantern', name: 'The Other Lantern', icon: 64, desc: 'A wider light after dark and underground. Small creatures won’t step into it until you raise a hand.', lore: 'P.L. on the base, and under that, smaller, “not the good one”.' },
  { id: 'fourway', name: 'Four-Way Key', icon: 67, desc: 'Your portals open in half the time, and Blink costs a third less.', lore: 'Four teeth. It’s been round four times, and it was somewhere else every time.' },
  { id: 'spyglass', name: 'Captain’s Glass', icon: 68, desc: 'Your shots carry a third further, and hit a little harder the further they’ve come.', lore: 'There’s a ring worn round the eyepiece. It’s from thirty-one years of not seeing anything.' },
  { id: 'coward', name: 'The Coward’s Shield', icon: 66, desc: 'Your forcefield costs more while you’re well and far less when you’re badly hurt. Below half health, you can run with it up.', lore: 'It’s only dented on the back.', legend: true },
  { id: 'minute', name: 'The Borrowed Minute', icon: 65, desc: 'A killing blow gives you five more seconds. Defeat an enemy in them, or badly hurt a guardian, and you live. Once per world visit.', lore: 'The red hand’s the only one that still moves. It’s in no hurry.', legend: true },
];
export const RELIC: Record<string, RelicDef> = Object.fromEntries([...RELICS, ...GIVEN].map((r) => [r.id, r]));
export const WORN = 3;
