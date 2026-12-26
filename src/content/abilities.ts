// The one thing each of them can do for you when you ask. It gets better once, after you have done something for them.
export interface Ability {
  /** What the button says. */
  name: string;
  does: string; better: string;
  /** Seconds before they can do it again. */
  cd: number;
  /** Said as they do it, and said when nobody asked them to. */
  lines: string[]; unasked: string[];
}
export const ABILITY: Record<string, Ability> = {
  runa: { name: 'Pin', cd: 14, does: 'Runa can pin one enemy to the spot, and get the rest to come after her instead of you', better: 'Runa can pin two enemies at once now',
    lines: ['That one’s going nowhere.', 'Over here! I’m the one making the noise!', 'Stand there and think about it.', 'Heel down. Got you.'], unasked: ['Leave off! Here! HERE!', 'Get behind me. I’ve got this lot.'] },
  sable: { name: 'Decoy', cd: 16, does: 'Sable can throw a wind-up crab for enemies to chase, while you slip past or hit them from behind', better: 'Sable’s wind-up crab runs for longer now, and blows up at the end',
    lines: ['Free crab!', 'Mind your ankles.', 'Go on. Fetch.', 'Look at that. Isn’t that interesting.'], unasked: ['Crab! Now move!', 'They’re watching the crab. Don’t you watch the crab.'] },
  thessaly: { name: 'Pulse', cd: 15, does: 'Thessaly can sing a note that stops every attack near you before it lands', better: 'Thessaly’s note sends enemy shots back at them now',
    lines: ['And rest.', 'Not on my beat.', 'You came in early. All of you.', 'From the top, please.'], unasked: ['Enough!', 'Breathe. I’ve got the next bar.'] },
  juno: { name: 'Expose', cd: 12, does: 'Juno can find an enemy’s weak spot, so you hit it harder for a few seconds', better: 'Juno finds everybody’s weak spot at once now',
    lines: ['There. Hit it there.', 'It leads from the same side every time.', 'Three seconds after it swings. Watch.', 'Weak spot. I’ve underlined it.'], unasked: ['Head up. That one, just there.', 'You’re guessing. Don’t guess. There!'] },
};
export const NOSE = { name: 'Follow Crumb', does: 'Crumb’s smelled something buried', better: 'Crumb’s nose is getting good. She can smell things from further off now', first: 'Crumb’s growling. There’s something dangerous that way' };
/** What was in the ground. One a world, and nobody but Crumb would ever have known. */
export const CACHES = [
  'A biscuit tin with a wet lid. No biscuits. Somebody’s savings, and a list of who not to tell.',
  'A lunchbox. There’s a name on it that’s been crossed out and a better name written under.',
  'Three jars, buried upright, with the lids greased. Whoever it was meant to come back.',
  'A boot with a sock in it. The sock’s got something in it.',
  'An oilcloth parcel tied with about nine kinds of knot. Somebody only knew the one and kept trying.',
  'A tin box. On the lid, in nail varnish, “NOT THIS ONE”.',
  'A coat, folded small. There’s a good deal sewn into the lining.',
  'A sweet jar. Somebody’s kept every button they ever lost, and some they didn’t.',
  'A pan with a plate on top and a stone on the plate. It’s all still dry.',
  'A box of odds and ends and a map of how to find the box.',
  'A satchel. The strap’s been chewed. Crumb looks at the strap, then at you, as though to say it wasn’t her.',
  'A bundle in a pillowcase. The pillowcase has been ironed.',
];
/** Her own street. She knew where this one was. */
export const CACHE_HOME = 'A tennis ball, gone grey. Under it, everything the street ever dropped. She’s known where it was the whole time. She was waiting for somebody to ask.';
