// The garden and the stove. Herbs finally have somewhere to go that isn’t a bandage.
import type { Biome } from '../world/profile.ts';

export interface Crop { id: string; name: string; icon: number; price: number; desc: string; days: number; from: Biome[] }
/** Grows wild in some countries, and in the yard if you ask it nicely. */
export const GROWN: Crop[] = [
  { id: 'chilli', name: 'Temper Chilli', icon: 225, price: 9, desc: 'Red all the way through, and cross about it.', days: 2, from: ['ash', 'glass', 'autumn', 'neon'] },
  { id: 'bulb', name: 'Lamp Bulb', icon: 226, price: 11, desc: 'Plant it pointed end up. It’s the end that glows.', days: 2, from: ['frost', 'crystal', 'sky', 'reef'] },
  { id: 'root', name: 'Honest Root', icon: 227, price: 6, desc: 'Yellow, plain and good for you. It’s been told.', days: 1, from: ['meadow', 'city', 'bone', 'drowned'] },
  { id: 'berry', name: 'Gossip Berry', icon: 228, price: 8, desc: 'Never grows alone.', days: 1, from: ['verdant', 'fungal', 'bloom', 'autumn'] },
  { id: 'flour', name: 'Flour', icon: 229, price: 4, desc: 'Somebody did the hard part.', days: 0, from: [] },
  { id: 'salt', name: 'Jar of Salt', icon: 230, price: 4, desc: 'It was a sea once. It’s over it.', days: 0, from: [] },
];
export const CROP: Record<string, Crop> = Object.fromEntries(GROWN.map((c) => [c.id, c]));
/** What can go in a bed. Flour doesn’t take. */
export const SOWN = [...GROWN.filter((c) => c.days), { id: 'herb', name: 'Healing Herb', icon: 7, price: 5, desc: '', days: 1, from: [] } as Crop];
export const PANTRY = ['herb', 'chilli', 'bulb', 'root', 'berry', 'flour', 'salt', 'fish', 'resin', 'gel'];

export type Meal = 'dine_soup' | 'dine_stew' | 'dine_fizz' | 'dine_pie' | 'dine_skewer' | 'dine_jelly' | 'dine_pancake' | 'dine_burnt' | 'dine_dumpling' | 'dine_cake' | 'dine_noodle' | 'dine_tea';
export interface Dish { id: Meal; name: string; icon: number; price: number; of: string[]; desc: string; does: string }
/** What goes in, in any order. Anything that isn’t on this list comes out black. */
export const DISHES: Dish[] = [
  { id: 'dine_soup', name: 'Green Soup', icon: 212, price: 18, of: ['herb', 'root', 'salt'], desc: 'It tastes of being looked after.', does: 'Wounds close by themselves, even in a fight.' },
  { id: 'dine_stew', name: 'Temper Stew', icon: 213, price: 24, of: ['chilli', 'fish', 'root'], desc: 'Two spoons and your ears go red.', does: 'Your blows sometimes start fires, and you don’t burn.' },
  { id: 'dine_fizz', name: 'Lamp Fizz', icon: 214, price: 24, of: ['bulb', 'berry', 'gel'], desc: 'It’s only drinking it that’s dangerous. Spilled, it’s decorative.', does: 'Energy comes back half as fast again.' },
  { id: 'dine_pie', name: 'Honest Pie', icon: 215, price: 24, of: ['flour', 'root', 'salt'], desc: 'You could stop a door with it.', does: 'Everything hurts a little less.' },
  { id: 'dine_skewer', name: 'Fish on a Stick', icon: 216, price: 20, of: ['fish', 'salt', 'chilli'], desc: 'Lunch and a weapon, in that order.', does: 'Specials come round sooner.' },
  { id: 'dine_jelly', name: 'Gossip Jelly', icon: 217, price: 22, of: ['berry', 'gel'], desc: 'It wobbles before you touch it.', does: 'Rolling takes half the effort.' },
  { id: 'dine_pancake', name: 'Amber Pancakes', icon: 218, price: 28, of: ['flour', 'resin', 'berry'], desc: 'Share these.', does: 'People warm to you faster.' },
  { id: 'dine_burnt', name: 'Black Loaf', icon: 219, price: 1, of: [], desc: 'You followed the instructions. There weren’t any.', does: 'It does nothing at all, for a very long time.' },
  { id: 'dine_dumpling', name: 'Dumplings', icon: 220, price: 28, of: ['flour', 'fish', 'herb'], desc: 'One each, and then an argument about the last one.', does: 'Whoever’s with you hits harder.' },
  { id: 'dine_cake', name: 'Four-Layer Cake', icon: 221, price: 32, of: ['flour', 'berry', 'bulb'], desc: 'There’s no fourth layer. It’s how you know somebody’s been at it.', does: 'More of everything turns up.' },
  { id: 'dine_noodle', name: 'Long Noodles', icon: 222, price: 26, of: ['flour', 'herb', 'gel'], desc: 'It’s one noodle. Start anywhere.', does: 'Poison and hush slide off you.' },
  { id: 'dine_tea', name: 'Bright Tea', icon: 223, price: 18, of: ['herb', 'bulb', 'berry'], desc: 'You can see your own hands through it.', does: 'You walk faster, and notice things from further off.' },
];
export const DISH: Record<string, Dish> = Object.fromEntries(DISHES.map((d) => [d.id, d]));
/** What you get for putting these in a pot. */
export function cook(of: string[]): Dish { const k = [...of].sort().join(); return DISHES.find((d) => d.of.length && [...d.of].sort().join() === k) ?? DISH.dine_burnt!; }
/** Hours by the clock on the wall before it wears off. */
export const MEAL_HOURS = 9;
