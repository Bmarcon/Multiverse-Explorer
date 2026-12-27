// What you can choose about yourself at the start. The first of each is how the pictures were drawn.
export type Rgb = readonly [r: number, g: number, b: number];
export interface Shade { id: string; name: string; /** What the button shows. */ chip: string; /** What it’s painted with. Nothing means leave it as it is. */ to?: Rgb }
const shade = (id: string, name: string, chip: string): Shade => ({ id, name, chip, to: [1, 3, 5].map((i) => parseInt(chip.slice(i, i + 2), 16)) as unknown as Rgb });
export const HAIR: Shade[] = [
  { id: 'brown', name: 'Brown', chip: '#7a4424' },
  shade('black', 'Black', '#3c3846'), shade('blond', 'Blond', '#dcae58'), shade('ginger', 'Ginger', '#cc5c24'), shade('silver', 'Silver', '#a9afbd'),
  shade('pink', 'Pink', '#dc6a9c'), shade('blue', 'Blue', '#3f78cc'), shade('green', 'Green', '#4c9a58'),
];
export const COAT: Shade[] = [
  { id: 'white', name: 'White', chip: '#f4ebe1' },
  shade('black', 'Black', '#53505f'), shade('navy', 'Navy', '#44609c'), shade('red', 'Red', '#c04a48'), shade('green', 'Green', '#5d9560'),
  shade('yellow', 'Yellow', '#e6b94e'), shade('purple', 'Purple', '#8c62b4'), shade('pink', 'Pink', '#ec9ebc'),
];
export interface Worn { look: 'hero' | 'herof'; hair?: string; coat?: string }
const find = (l: Shade[], id: unknown): Shade => l.find((q) => q.id === id) ?? l[0]!;
/** The two colours somebody’s painted with. */
export const paints = (w: Worn): { hair?: Rgb; coat?: Rgb } => ({ hair: find(HAIR, w.hair).to, coat: find(COAT, w.coat).to });
/** An id worth writing in a save: one there is, and not the one you’d have anyway. */
export const chosen = (l: Shade[], id: unknown): string | undefined => { const q = find(l, id); return q === l[0] ? undefined : q.id; };
