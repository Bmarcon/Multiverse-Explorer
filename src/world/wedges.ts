// What a world is good for when its door’s left ajar. Worked out from what the world is like and nothing else, so a number that’s any use to you is the same use to everybody.
// A whole world’s leaning on one small gap, so what comes through is stronger than it ever was over there. That’s how somewhere with no law of its own can still do something.
import type { Biome, Law, Rare, Weather, WorldProfile } from './profile.ts';

/** One thing a circle of ground can go by: a law, or something about the country. Mint underfoot and long grass come to the same. */
export type Own = Exclude<Law, 'garden'> | 'ice' | 'embers' | 'spores' | 'roots' | 'wet' | 'fog' | 'mend' | 'split' | 'live' | 'thick' | 'loose' | 'wind' | 'thirst' | 'finish' | 'still' | 'back' | 'tide' | 'loop';
/** And what a town’s taken to can bring along as well. ideas.ts knows which does what. */
export type Does = Own | 'late' | 'half' | 'ebb' | 'song' | 'cheer' | 'party' | 'snowballs' | 'shanty';
export interface Side { does: Does[]; /** The country whose ground shows through. */ biome: Biome; /** What’s in the air. */ air: Weather }
export interface Wedge extends Side {
  /** A world stitched out of two comes through with the seam still in it. This is what’s on the other side of that. */
  other?: Side;
  /** How far it is from the middle to the edge, and how many seconds it holds. */
  r: number; life: number;
  /** From nothing to one: how hard the other side pushes. */
  hard: number;
  /** Two words for a list, and the one sentence the dial says before you fire. */
  name: string; line: string; icon: number;
}

/** What each one’s called, the sentence for it, and the same thing said in the middle of somebody else’s sentence. `sort` is as much as a cheap scanner can tell. */
interface Says { name: string; word: string; line: string; bit: string; icon: number; sort: 'ground' | 'air' | 'light' | 'size' | 'fight' }
export const SAYS: Record<Own, Says> = {
  ice: { name: 'Ice underfoot', word: 'ice', line: 'Water freezes hard enough to walk on, and everybody slides.', bit: 'water freezes and everybody slides', icon: 58, sort: 'ground' },
  storm: { name: 'Loaded sky', word: 'lightning', line: 'Lightning comes down in there, on them and on you. The ground’s marked first.', bit: 'lightning comes down on everybody', icon: 56, sort: 'air' },
  lowgrav: { name: 'Low gravity', word: 'low gravity', line: 'Hit anybody in there and they fly a very long way. So do you.', bit: 'anybody who’s hit flies a long way', icon: 134, sort: 'size' },
  brittle: { name: 'Brittle', word: 'breakages', line: 'Every blow in there does more harm, yours and theirs.', bit: 'every blow does more harm', icon: 45, sort: 'fight' },
  gentle: { name: 'A truce', word: 'a truce', line: 'Wild animals leave you alone in there, even the ones already after you. Hit one and it’s off.', bit: 'wild animals leave you alone', icon: 54, sort: 'fight' },
  bounty: { name: 'Rich seam', word: 'plenty', line: 'Whatever you beat in there drops twice as much.', bit: 'whatever you beat drops twice as much', icon: 169, sort: 'fight' },
  night: { name: 'Endless night', word: 'dark', line: 'It’s so dark in there that they lose you at a few steps, and don’t see the first blow coming.', bit: 'it’s too dark for them to see you', icon: 128, sort: 'light' },
  noon: { name: 'Endless noon', word: 'sun', line: 'Midday sun. Shadows burn up in it and your energy comes back faster, but there’s nowhere to hide.', bit: 'the sun burns shadows away and fills you up', icon: 201, sort: 'light' },
  giants: { name: 'Giants', word: 'giants', line: 'Everybody in there’s enormous, you included. Big things hit harder, take less harm and walk slower.', bit: 'everybody’s enormous', icon: 189, sort: 'size' },
  tiny: { name: 'Small things', word: 'small things', line: 'Everybody in there shrinks, you included. Small things hit softly and hurt easily.', bit: 'everybody shrinks', icon: 94, sort: 'size' },
  swift: { name: 'Quick time', word: 'hurry', line: 'Time runs fast in there. Everybody’s quicker, and so are the shots.', bit: 'everybody’s quicker', icon: 35, sort: 'size' },
  doubles: { name: 'Everything twice', word: 'echoes', line: 'Every blow in there lands again a moment later, softer. That’s theirs as well as yours.', bit: 'every blow lands twice', icon: 148, sort: 'fight' },
  embers: { name: 'Falling embers', word: 'embers', line: 'Embers fall in there, and the ground burns where they land.', bit: 'embers fall and the ground burns', icon: 57, sort: 'air' },
  spores: { name: 'Bad air', word: 'spores', line: 'The air’s thick with spores. Anything that breathes it for long is poisoned, and that means you too.', bit: 'the air’s poison if you stay', icon: 200, sort: 'air' },
  roots: { name: 'Grabbing roots', word: 'roots', line: 'Roots catch at everybody’s feet. Nothing can charge you in there, and you can’t run.', bit: 'roots catch at everybody’s feet', icon: 199, sort: 'ground' },
  wet: { name: 'Soaked through', word: 'rain', line: 'Everything in there’s soaking. Shocks jump from one to the next, and nothing stays alight.', bit: 'everything’s soaked, so shocks jump', icon: 50, sort: 'air' },
  fog: { name: 'Thick fog', word: 'fog', line: 'The fog’s so thick that they lose you at a few steps, and don’t see the first blow coming.', bit: 'it’s too foggy for them to see you', icon: 122, sort: 'air' },
  mend: { name: 'Long grass', word: 'grass', line: 'Everybody in there mends, a bit at a time. Them as well as you.', bit: 'everybody mends a bit at a time', icon: 187, sort: 'ground' },
  split: { name: 'Split light', word: 'crystal', line: 'Any shot that goes in there comes apart into three, whoever fired it.', bit: 'every shot comes apart into three', icon: 182, sort: 'light' },
  live: { name: 'Live ground', word: 'sparks', line: 'The ground’s live. Any blow in there can leave somebody twitching, and it might be you.', bit: 'any blow can leave somebody twitching', icon: 243, sort: 'ground' },
  thick: { name: 'Thick as water', word: 'bubbles', line: 'The air’s like water in there. Shots slow to a crawl, and everybody’s wet through.', bit: 'shots slow to a crawl', icon: 110, sort: 'air' },
  loose: { name: 'Letting go', word: 'leaves', line: 'Everything lets go in there. One heavy blow and they forget what they were doing. So might you.', bit: 'a heavy blow makes anybody forget what they were doing', icon: 208, sort: 'fight' },
  wind: { name: 'High wind', word: 'wind', line: 'There’s a gale in there. It blows the way you fired, and takes everybody and every shot along with it.', bit: 'a gale blows everybody the way you fired', icon: 91, sort: 'air' },
  thirst: { name: 'Thirsty flowers', word: 'flowers', line: 'Whoever lands a blow in there gets a bit of life back. That’s them as well.', bit: 'whoever lands a blow gets a bit of life back', icon: 226, sort: 'fight' },
  finish: { name: 'Close to the bone', word: 'bones', line: 'Anybody in there who’s nearly finished is hurt far worse. Keep an eye on your own health.', bit: 'anybody who’s nearly finished is hurt far worse', icon: 211, sort: 'fight' },
  still: { name: 'Nothing moves', word: 'stillness', line: 'Nobody in there moves unless you do, and nor does anything they’ve thrown. Stand still and have a think. Swinging counts as moving.', bit: 'nobody moves unless you do', icon: 89, sort: 'fight' },
  tide: { name: 'In and out', word: 'tide', line: 'The water goes right out in there, and then it comes right in. Cross while it’s out. Whoever’s in the middle when it turns gets washed to the edge.', bit: 'the tide goes out and comes back in', icon: 122, sort: 'ground' },
  loop: { name: 'Round again', word: 'the road', line: 'Walk out of one side and you come in at the other. So does everybody else, and so do the shots. Stand still at the edge and it lets you go.', bit: 'whoever walks out of one side comes in at the other', icon: 240, sort: 'ground' },
  back: { name: 'The wrong way round', word: 'backwards', line: 'Whatever’s hurt in there mends when it’s hit, and fades when it’s left alone. Land one blow, then get well away.', bit: 'whatever’s hurt mends when it’s hit', icon: 75, sort: 'fight' },
};
/** What a strange number does, once you’ve been all the way through it. Until then it only does what the ordinary country underneath would. */
export const BEYOND: Partial<Record<Rare, Own>> = { still: 'still', backwards: 'back', flooded: 'tide', endless: 'loop' };
export function strange(p: WorldProfile, d: Own): Wedge { const w = wedgeOf(p), q = SAYS[d]; return { r: w.r + 8, life: w.life + 6, hard: w.hard, does: [d], biome: p.biome, air: w.air === 'clear' ? AIR[d] ?? 'motes' : w.air, name: q.name, line: q.line, icon: q.icon }; }
/** What a country does when nobody’s passed a law about it. Rain comes first: a wet world’s a wet world. */
function land(b: Biome, w: Weather): Own {
  if (b === 'frost' || b === 'glass') return 'ice';
  if (b === 'reef') return 'thick';
  if (w === 'rain' || w === 'neonrain') return 'wet';
  if (w === 'fog' && (b === 'drowned' || b === 'city' || b === 'neon' || b === 'verdant')) return 'fog';
  return ({ ash: 'embers', verdant: 'roots', fungal: 'spores', drowned: 'wet', meadow: 'mend', crystal: 'split', city: 'live', neon: 'live', autumn: 'loose', sky: 'wind', bloom: 'thirst', bone: 'finish' } as const)[b];
}
/** The countries that are still there when there’s a law as well. The others are quiet about it. */
const LOUD: Does[] = ['ice', 'embers', 'spores', 'thick'];
/** What’s in the air when that’s going on, whatever it says on the weather line. */
const AIR: Partial<Record<Does, Weather>> = { embers: 'embers', spores: 'spores', storm: 'rain', thick: 'bubbles', fog: 'fog', thirst: 'petals', loose: 'leaves', split: 'motes', still: 'motes', back: 'rain' };
const air = (does: Does[], b: Biome, w: Weather): Weather => {
  for (const d of does) if (d === 'wet') return b === 'neon' || w === 'neonrain' ? 'neonrain' : 'rain'; else if (AIR[d]) return AIR[d]!;
  return does.includes('ice') ? (b === 'glass' ? 'dust' : 'snow') : w;
};
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Every world does something. */
export function wedgeOf(p: WorldProfile): Wedge {
  const d = Math.max(1, Math.min(10, p.danger)), hard = (d - 1) / 9, a = land(p.biome, p.weather), b = p.second ? land(p.second, p.weather) : a, law: Own | undefined = p.law === 'garden' ? 'mend' : p.law;
  const size = { r: 108 + Math.round(hard * 26), life: 38 + Math.round(hard * 14), hard };
  if (law) {
    // A law, and the ground as well if it’s ground you’d notice. With two countries it’s the louder one that gets through.
    const swap = !LOUD.includes(a) && LOUD.includes(b), biome = swap ? p.second! : p.biome, on = swap ? b : a, does: Own[] = LOUD.includes(on) && on !== law ? [law, on] : [law], q = SAYS[law], o = does[1] && SAYS[does[1]];
    return { ...size, does, biome, air: air(does, biome, p.weather), icon: p.law === 'garden' ? 7 : q.icon, name: o ? `${cap(o.word)} and ${q.word}` : p.law === 'garden' ? 'Mint underfoot' : q.name, line: o ? `${cap(o.bit)}, and ${q.bit}.` : q.line };
  }
  const one: Side = { does: [a], biome: p.biome, air: air([a], p.biome, p.weather) };
  if (p.second && b !== a) { const A = SAYS[a], B = SAYS[b]; return { ...size, ...one, other: { does: [b], biome: p.second, air: air([b], p.second, p.weather) }, icon: A.icon, name: `Half ${A.word}, half ${B.word}`, line: `Stitched down the middle: on the left ${A.bit}, and on the right ${B.bit}.` }; }
  const glass = a === 'ice' && p.biome === 'glass', bitter = a === 'ice' && d >= 7, q = SAYS[a];
  return { ...size, ...one, ...(p.second ? { other: { does: [b], biome: p.second, air: air([b], p.second, p.weather) } } : {}), icon: glass ? 5 : q.icon, name: glass ? 'Glass underfoot' : bitter ? 'Bitter ice' : q.name,
    line: (glass ? 'Water sets like glass, and everybody slides.' : q.line) + (bitter ? ' It’s cold enough in there to slow anybody down, you included.' : '') };
}
/** What a scanner can make of a number nobody’s been to: roughly what sort of thing it’d be, or with a better one, what it’s called. */
export function hintOf(p: WorldProfile, lv: number): string {
  const w = wedgeOf(p); if (lv >= 3) return w.name;
  return { ground: 'Something about the ground', air: 'Something in the air', light: 'Something about the light', size: 'Something about size and speed', fight: 'Something about how blows land' }[SAYS[w.does[0]! as Own].sort];
}
