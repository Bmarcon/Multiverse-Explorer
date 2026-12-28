// What a town knows. Six of the ways a world can have gone are catching: tell somebody about one and a few days later they’ve taken to it, and so has their number.
// Nothing here remembers anything. It’s what each idea does to a place, what it does to a door left ajar on that place, and which two make a third.
import { DIVERGENCES, type WorldProfile } from './profile.ts';
import { SAYS, type Does, type Own, type Wedge } from './wedges.ts';

export type Idea = 'wake' | 'level' | 'winter' | 'sorry' | 'song' | 'cake';
export type Third = 'party' | 'snowball' | 'shanty';
/** `short` is what the world’s called when it’s always been like that. `word` is for a list, `town` is what you can do there, and `ring` is what comes through the door. */
export interface Catching { short: string; icon: number; word: string; town: string; ring: string; does: Does[] }
export const IDEAS: Record<Idea, Catching> = {
  wake: { short: 'A cure for sleep', icon: 82, word: 'late nights', town: 'Nobody goes to bed, so nothing ever shuts.', ring: 'It stays open half as long again.', does: ['late'] },
  level: { short: 'Every war ended level', icon: 84, word: 'half-time', town: 'Raiders turn up, play a match and go home.', ring: 'Human enemies stop for a rest in there. Hit one and it’s off.', does: ['half'] },
  winter: { short: 'Winter sold by the day', icon: 100, word: 'snow', town: 'You can buy a day of snow, and the water freezes over.', ring: 'Water freezes hard enough to walk on, and everybody slides.', does: ['ice'] },
  sorry: { short: 'The sea awaits an apology', icon: 110, word: 'low water', town: 'The shore goes out, and leaves things lying about.', ring: 'The water draws back, and you can walk on the bottom.', does: ['ebb'] },
  song: { short: 'Music holds up buildings', icon: 51, word: 'singing', town: 'They sing when there’s trouble, and the doors hold.', ring: 'You and your friends are harder to hurt, and nobody can knock you about.', does: ['song'] },
  cake: { short: 'One birthday for everyone', icon: 221, word: 'cake', town: 'Every five days it’s everybody’s birthday.', ring: 'Whatever follows it through is on your side.', does: ['cheer'] },
};
export const IDEA_LIST = Object.keys(IDEAS) as Idea[];
/** Two ideas in one town that turn out to be the same idea. */
export const THIRDS: Record<Third, Catching & { of: [Idea, Idea]; life: number }> = {
  party: { of: ['wake', 'cake'], life: 1.75, short: 'A party that won’t end', icon: 146, word: 'a party', town: 'There’s a party every night, and you’re always invited.', ring: 'It stays open longest of all, whatever follows it through is on your side, and now and then they all have to dance.', does: ['party'] },
  snowball: { of: ['winter', 'level'], life: 1, short: 'A snowball fight', icon: 197, word: 'snowballs', town: 'Snow’s free, because nobody can remember who’s meant to pay.', ring: 'Water freezes, everybody slides, and whoever’s after you starts throwing snowballs at each other.', does: ['ice', 'snowballs'] },
  shanty: { of: ['sorry', 'song'], life: 1, short: 'A shanty', icon: 207, word: 'a shanty', town: 'The sea joins in, and leaves you a crate every morning.', ring: 'You can walk on the bottom, and a wave comes round with the chorus and carries them off. It goes round you.', does: ['ebb', 'shanty'] },
};
export const THIRD_LIST = Object.keys(THIRDS) as Third[];
export const mixed = (l: readonly Idea[]): Third | undefined => THIRD_LIST.find((k) => THIRDS[k].of.every((i) => l.includes(i)));
/** Somewhere with people in it who could be told something. The places with a story of their own have got enough on. */
export const sociable = (p: WorldProfile): boolean => p.people > 1 && !p.authored && !p.secret && !p.calm && !p.rare;
/** The idea a place has always had, if it’s one of these. */
export const bornWith = (p: WorldProfile): Idea | undefined => { if (!sociable(p)) return undefined; const t = DIVERGENCES[p.divergence]!.short; return IDEA_LIST.find((k) => IDEAS[k].short === t); };
/** What’s under the water, if there’s water to speak of. You can’t say sorry to a volcano. */
export const sea = (p: WorldProfile): boolean => !['frost', 'glass', 'ash', 'sky', 'bone'].includes(p.biome) && !p.second;

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** A door on a town that knows something. The country’s first rule still comes through, and what they know comes with it. */
export function carry(w: Wedge, l: readonly Idea[]): Wedge {
  const third = mixed(l), on: Catching[] = third ? [THIRDS[third]] : l.map((k) => IDEAS[k]), fresh = on.filter((q) => !q.does.every((d) => w.does.includes(d))); if (!fresh.length) return w;
  const { other, ...one } = w, adds = fresh.flatMap((q) => q.does), snow = adds.includes('ice'), side = (d: Does[]): Does[] => [...new Set([d[0]!, ...adds])], own = SAYS[w.does[0] as Own];
  // Snow covers the seam, if there was one.
  const seam = other && !snow, words = fresh.map((q) => q.word), start = seam ? `${w.name}, ` : w.does.length > 1 || !own ? `${w.name}, ` : `${cap(own.word)}${words.length > 1 ? ', ' : ' '}`;
  return { ...one, does: side(w.does), ...(snow ? { biome: 'frost' as const, air: 'snow' as const } : seam ? { other: { ...other, does: side(other.does) } } : {}), life: Math.round(w.life * (third ? THIRDS[third].life : l.includes('wake') ? 1.5 : 1)),
    name: `${start}${words.slice(0, -1).join(', ')}${words.length > 1 ? ' ' : ''}and ${words[words.length - 1]}`, line: `${seam ? w.line : `${cap(own?.bit ?? w.line)}.`} ${fresh.map((q) => q.ring).join(' ')}` };
}
