// How somebody would say “three of those”. Everything is named as one of itself; this makes it several.

/** You can’t have two of these. You have lots of them. */
const MASS = new Set(['Copper Wire', 'Cloth', 'Amber Resin', 'Ichor', 'Slime Gel', 'Venom', 'Chitin', 'Bright Alloy', 'Void Ink', 'Flour', 'Black Glass', 'Royal Honey']);
const ODD: Record<string, string> = {
  Screws: 'Screws', 'Tin of Tea': 'Tins of Tea', 'Jar of Salt': 'Jars of Salt', Whisky: 'Bottles of Whisky', 'Fresh Bread': 'Fresh Loaves', 'Hot Stew': 'Bowls of Hot Stew', 'Woollen Scarf': 'Woollen Scarves', 'Temper Chilli': 'Temper Chillies',
  'Silver Fish': 'Silver Fish', 'Golden Fish': 'Golden Fish', 'Ghost Fish': 'Ghost Fish', Lookfish: 'Lookfish', 'Scorpion in Amber': 'Scorpions in Amber', 'Corn Doll': 'Corn Dolls', 'Fish on a Stick': 'Fish on Sticks', Dumplings: 'Dumplings', 'Amber Pancakes': 'Amber Pancakes', 'Long Noodles': 'Long Noodles',
  'Snow Wolf': 'Snow Wolves', 'Cartel Gunman': 'Cartel Gunmen', 'The Hollowed': 'Hollowed', 'Black Loaf': 'Black Loaves', 'Carved Tooth': 'Carved Teeth', 'Last Leaf': 'Last Leaves', 'Eel in a Jar': 'Eels in Jars', 'Somebody’s Boot': 'Somebody’s Boots',
};
export function plural(name: string): string {
  if (MASS.has(name)) return name; const odd = ODD[name]; if (odd) return odd;
  return /(s|x|z|ch|sh)$/.test(name) ? name + 'es' : /[^aeiou]y$/.test(name) ? name.slice(0, -1) + 'ies' : name + 's';
}
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const inWords = (n: number): string => NUM[n] ?? String(n);
/** For a list or a price: “2 glass lenses”, “3 lots of cloth”. */
export const amount = (name: string, n: number): string => `${n} ${MASS.has(name) ? (n === 1 ? 'lot of ' : 'lots of ') : ''}${(n === 1 ? name : plural(name)).toLowerCase()}`;
/** Out loud: “two glass lenses”, “three lots of cloth”, “an ember crystal”, “some cloth”. */
export function spoken(name: string, n: number): string {
  const low = name.toLowerCase(); if (n === 1) return MASS.has(name) || ODD[name] === name ? `some ${low}` : `${/^[aeiou]/.test(low) ? 'an' : 'a'} ${low}`;
  return `${inWords(n)} ${MASS.has(name) ? 'lots of ' : ''}${plural(name).toLowerCase()}`;
}
/** Just the number of them: “three”, or “three lots”. */
export const howMany = (name: string, n: number): string => inWords(n) + (MASS.has(name) ? (n === 1 ? ' lot' : ' lots') : '');
export const isMass = (name: string): boolean => MASS.has(name);
