// Every place you can stand: garage, Citadel, numbered worlds, and the rooms inside their buildings.
import { audio } from '../engine/audio.ts';
import { TAU, dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { FlowField, GameMap, TILE, T_GROUND, T_LIQUID, T_PATH, type Building, type Prop } from '../world/map.ts';
import { generate, carve } from '../world/gen.ts';
import { street } from '../world/road.ts';
import { dungeon } from '../world/dungeon.ts';
import { profile, type WorldProfile } from '../world/profile.ts';
import { chamber, type Chamber } from '../world/chamber.ts';
import { sealsOf } from '../world/sealed.ts';
import { THEMES, themeOf } from '../world/themes.ts';
import { addPet, dressEgg } from './pets.ts';
import type { Person } from '../world/people.ts';
import { ITEMS } from '../content/items.ts';
import { Actor } from './actor.ts';
import { guilty } from './deeds.ts';
import { clearTimers, later, resetCombat } from './combat.ts';
import { makeCompanion, makeDog, makeFolk, dog, townsfolk } from './folk.ts';
import { makeFoe } from './foes.ts';
import { G } from './game.ts';
import { DOOR, doorSpot } from './gun.ts';
import { hint } from '../story/lib.ts';
import { checkClears, setRoster, placeQuestProps, refreshFetch } from './quests.ts';
import * as S from './state.ts';
import { plainRules, strangeSong } from './rare/rules.ts';
import { setSwap } from './talk.ts';
import { ashore, linked, shutAll } from './wedge.ts';

export const GARAGE = -1, CITADEL = -2;
/** What is laid over an ordinary world once it has been made, and what is waiting in a room that was shut. sealed.ts knows. */
export const overlay = { f: (_m: GameMap, _p: WorldProfile, _d: S.WorldDelta): void => {}, room: (_c: Chamber): void => {} };
/** The story module fills these in, so that places do not depend on the plot. */
export const story = {
  people: (_seed: number, _m: GameMap): Person[] => [],
  dress: (_seed: number, _m: GameMap): void => {},
  entered: async (): Promise<void> => {},
  room: (_b: Building, _m: GameMap): void => {},
  mark: undefined as ((p: Person) => boolean) | undefined,
  /** A reason the gun will not open on this number yet. */
  block: (_seed: number): string | undefined => undefined,
  /** One of the numbers people tell each other: finishes the ground, and says who lives there. */
  secret: (_p: WorldProfile, _m: GameMap): Person[] => [],
  /** Home again: whatever tune was left on, and the weather. */
  settle: (): void => {},
  /** Ground the Citadel has gained since. Whatever it hands back puts the furniture on it, after everything that was there before. */
  grow: (_m: GameMap, _disc: (x: number, y: number, r: number) => void, _path: (a: [number, number], b: [number, number]) => void): ((at: Put) => void) => () => {},
  /** A door that won’t open yet, and what it has to say about it. */
  shut: (_b: Building): string | undefined => undefined,
  /** Who is not to be sent anywhere today, because somebody needs them at home. */
  needed: (_seed: number, _id: string): boolean => false,
};
type Put = (sprite: string, tx: number, ty: number, bw: number, bh: number, o?: Partial<Prop>) => Prop;

type Box = [x0: number, y0: number, x1: number, y1: number];
interface Room { w: number; h: number; solid: Box[]; exit: { x: number; y: number }; spots: [number, number][]; search: [number, number, string][]; dark: number; lights: [number, number, number, string][] }
const room = (door: [number, number], exitY: number, top: number, solid: Box[], search: Room['search'], spots: Room['spots'], lights: Room['lights'], dark = 0.3): Room => ({ w: 300, h: 224, solid: [[0, 0, 300, top], [0, 0, 18, 224], [284, 0, 300, 224], [0, 206, door[0], 224], [door[1], 206, 300, 224], ...solid], exit: { x: (door[0] + door[1]) / 2, y: exitY }, spots, search, dark, lights });
export const ROOMS: Record<string, Room> = {
  timber: room([126, 182], 196, 98, [[18, 90, 128, 154], [212, 118, 290, 162], [16, 160, 60, 210], [58, 186, 98, 210], [246, 176, 290, 210]], [[66, 166, 'Shelf'], [142, 104, 'Trunk']], [[164, 142], [198, 126], [112, 178], [214, 180]], [[216, 76, 120, '#ff9a4a'], [80, 40, 60, '#ffb45e']]),
  clinic: room([128, 176], 206, 96, [[18, 100, 100, 158], [100, 128, 122, 146], [18, 160, 48, 194], [208, 60, 290, 200]], [[52, 104, 'Medicine cabinet']], [[142, 132], [182, 150], [96, 180], [166, 172]], [[150, 40, 130, '#ffd9a0'], [118, 76, 60, '#ff9a4a']]),
  warehouse: room([134, 170], 206, 98, [[16, 60, 110, 112], [16, 118, 92, 214], [188, 78, 274, 134], [246, 132, 290, 214], [198, 188, 250, 214]], [[124, 106, 'Crate'], [104, 160, 'Crate']], [[230, 150], [150, 132], [120, 172], [182, 176]], [[70, 24, 80, '#ff6a4a'], [162, 24, 80, '#ffb45e'], [232, 24, 80, '#ff6a4a']], 0.42),
  fungal: room([126, 168], 206, 76, [[0, 0, 32, 224], [268, 0, 300, 224], [48, 56, 120, 106], [42, 134, 100, 176], [16, 178, 100, 224], [192, 182, 300, 224], [228, 112, 270, 160]], [[178, 84, 'Shelf']], [[152, 124], [196, 132], [128, 160], [174, 168]], [[132, 50, 90, '#7fdfff'], [40, 160, 70, '#58b0ff'], [262, 180, 60, '#ffcf75']]),
  stone: room([128, 174], 204, 88, [[188, 60, 262, 108], [16, 116, 80, 162], [250, 80, 300, 142], [30, 184, 118, 212], [256, 160, 300, 208]], [[130, 96, 'Archive drawer'], [58, 96, 'Archive drawer']], [[150, 130], [204, 140], [112, 160], [186, 172]], [[222, 50, 110, '#ffc36b'], [90, 20, 90, '#ffc36b']]),
  ruin: room([130, 172], 206, 86, [[16, 76, 80, 176], [208, 50, 272, 112], [168, 118, 270, 170], [226, 160, 262, 202], [58, 170, 100, 204]], [[196, 108, 'Old television'], [96, 150, 'Under the sofa']], [[124, 132], [148, 172], [112, 186], [140, 108]], [[150, 50, 120, '#ffe9b8']], 0.46),
  tech: room([134, 168], 206, 92, [[84, 60, 124, 114], [18, 90, 54, 202], [154, 60, 230, 100], [256, 90, 300, 214], [18, 180, 120, 214], [186, 176, 258, 214]], [[68, 100, 'Locker']], [[150, 132], [204, 142], [92, 150], [160, 172]], [[106, 80, 90, '#66ffe3'], [190, 50, 100, '#66ffe3']], 0.18),
  neon: room([124, 176], 204, 96, [[18, 40, 122, 166], [188, 60, 290, 178], [196, 178, 300, 214], [16, 178, 60, 214]], [[180, 112, 'Crate'], [70, 172, 'Behind the bar']], [[150, 124], [158, 148], [86, 180], [106, 192]], [[105, 44, 100, '#ff5fd0'], [190, 30, 110, '#5ff0ff'], [200, 80, 80, '#5ff0ff'], [280, 146, 70, '#ffcf75']], 0.34),
  reef: room([134, 172], 204, 100, [[18, 60, 88, 104], [18, 114, 126, 160], [200, 38, 286, 136], [190, 174, 300, 214], [18, 154, 72, 214], [172, 174, 184, 214], [120, 174, 132, 214]], [[54, 110, 'Shell shelf'], [156, 106, 'Cabinet']], [[152, 130], [184, 124], [142, 160], [226, 158]], [[98, 80, 80, '#7ff0ff'], [190, 72, 70, '#ffcf90'], [270, 130, 70, '#ffcf90'], [30, 165, 60, '#7ff0ff'], [272, 170, 60, '#7fffb0']], 0.14),
  autumn: room([127, 174], 200, 98, [[18, 98, 62, 130], [18, 130, 36, 204], [72, 120, 116, 152], [184, 122, 236, 158], [264, 98, 298, 172], [116, 146, 127, 214], [174, 146, 186, 214], [18, 160, 80, 196], [248, 168, 300, 200], [0, 196, 116, 214], [186, 196, 300, 214]], [[62, 134, 'Cupboard'], [176, 130, 'Tea box']], [[150, 122], [140, 136], [208, 176], [248, 146]], [[35, 38, 60, '#ff7a4a'], [107, 38, 60, '#ff7a4a'], [192, 38, 60, '#ff7a4a'], [264, 38, 60, '#ff7a4a'], [210, 140, 110, '#ff9a4a']], 0.28),
  sky: room([128, 170], 206, 98, [[18, 98, 60, 126], [18, 100, 90, 162], [98, 90, 186, 124], [188, 70, 214, 122], [212, 100, 250, 160], [262, 130, 300, 214], [14, 176, 98, 214], [190, 176, 262, 214], [102, 142, 112, 214]], [[106, 130, 'Map case'], [200, 128, 'Bookshelf']], [[122, 142], [150, 136], [190, 150], [170, 162]], [[152, 48, 110, '#dff2ff'], [192, 28, 60, '#ffd98a'], [262, 80, 90, '#dff2ff']], 0.08),
  bloom: room([139, 178], 206, 96, [[84, 60, 146, 114], [146, 90, 170, 110], [186, 84, 250, 118], [30, 98, 122, 164], [18, 164, 80, 214], [262, 118, 300, 168], [245, 166, 276, 206], [110, 162, 137, 214], [180, 166, 190, 214]], [[116, 120, 'Shelf'], [84, 172, 'Crate']], [[150, 130], [168, 150], [212, 152], [134, 150]], [[72, 88, 60, '#ffcf75'], [230, 48, 70, '#ffcf75'], [250, 64, 70, '#ffcf75'], [205, 180, 60, '#ffb45e'], [98, 190, 60, '#ffb45e'], [262, 104, 50, '#ffcf75']], 0.28),
  bone: room([130, 168], 204, 138, [[0, 0, 46, 224], [18, 138, 58, 170], [262, 90, 300, 214], [206, 130, 268, 172], [30, 176, 116, 214], [206, 186, 272, 214]], [[66, 150, 'Wardrobe'], [100, 146, 'Candle table']], [[150, 160], [182, 166], [122, 164], [190, 186]], [[100, 112, 90, '#ffb45e'], [212, 112, 90, '#ffb45e'], [74, 192, 70, '#ffb45e'], [224, 196, 70, '#ffb45e'], [118, 62, 60, '#6f9cff'], [198, 62, 60, '#6f9cff']], 0.3),
  garage7: room([128, 172], 212, 104, [[0, 0, 40, 224], [260, 0, 300, 224], [40, 84, 72, 196], [86, 50, 126, 118], [172, 78, 260, 118], [0, 196, 128, 224], [172, 196, 300, 224], [206, 130, 260, 158]], [], [[150, 150]], [[150, 44, 150, '#ffe0a0']], 0.12),
  garage0: room([130, 182], 206, 86, [[104, 60, 212, 122], [208, 30, 296, 132], [16, 120, 74, 214], [16, 84, 102, 112]], [[88, 126, 'Broken crates']], [[150, 160], [122, 152], [222, 160], [100, 184]], [[156, 190, 90, '#dfe9ff'], [150, 20, 80, '#aebfd8']], 0.55),
};

function boxes(m: GameMap, list: Box[]): void { for (const [x0, y0, x1, y1] of list) for (let y = Math.floor(y0 / 16); y < Math.ceil(y1 / 16); y++) for (let x = Math.floor(x0 / 16); x < Math.ceil(x1 / 16); x++) { const cx = x * 16 + 8, cy = y * 16 + 8; if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1 && x < m.w * 2 && y < m.h * 2) m.solid[y * m.w * 2 + x] = 1; } }
const hot = (m: GameMap, tag: string, x: number, y: number, label: string, o: Partial<Prop> = {}) => m.add({ sprite: '', x, y, bw: 0, bh: 0, kind: 'use', tag, label, ...o });

function garageMap(): GameMap {
  const m = new GameMap('garage', 16, 12, ''), s = G.save;
  m.bg = 'garage';
  m.dark = 0.16;
  m.solid.fill(0);
  boxes(m, [[0, 0, 512, 104], [106, 60, 284, 120], [160, 104, 186, 140], [308, 30, 410, 138], [296, 116, 320, 142], [420, 60, 512, 128], [0, 104, 50, 240], [46, 170, 82, 212], [0, 224, 74, 286], [70, 228, 196, 284], [0, 272, 40, 352], [434, 150, 512, 244], [416, 186, 450, 234], [464, 230, 512, 296], [478, 296, 512, 344], [404, 316, 470, 350], [0, 366, 512, 384], [0, 0, 10, 384], [502, 0, 512, 384]]);
  m.spawn = { x: 359, y: 164 };
  hot(m, 'bench', 230, 130, 'Workbench', { light: { r: 90, c: '#ffc36b', dy: -60 } });
  hot(m, 'ring', 359, 146, 'Portal ring', { light: s.story.gun ? { r: 120, c: '#4fe8d0', dy: -58 } : undefined });
  hot(m, 'locker', 62, 118, 'Shelves');
  hot(m, 'case', 434, 138, 'Weapon case');
  hot(m, 'sofa', 132, 296, 'Sofa');
  hot(m, 'bed', 396, 334, s.dog ? 'Crumb’s bed' : s.story.dead ? 'Empty bed' : 'Biscuit’s bed');
  hot(m, 'machine', 52, 304, 'Answering machine', { light: s.story.message ? { r: 26, c: '#ff5a4a', dy: -20, flicker: true } : undefined });
  hot(m, 'door', 252, 356, 'Side door');
  m.add({ sprite: '', x: 26, y: 124, bw: 0, bh: 0, kind: 'light', light: { r: 86, c: '#ffc36b' } });
  m.add({ sprite: '', x: 256, y: 26, bw: 0, bh: 0, kind: 'light', light: { r: 210, c: '#ffb45e' } });
  return m;
}

/** What a market has lying about. Each stall spills its trade on to the floor, and there’s somewhere to sit by the water. [sprite, across, down, how wide it is underfoot] */
const CLUTTER: [string, number, number, number][] = [
  ['pr_fire_10', 13.1, 20.9, 40], ['pr_neon_13', 6.9, 20.7, 40], ['pr_works_10', 14.6, 22.4, 34], ['pr_works_6', 7.6, 22.7, 38],   // Skiv: gears, crates, a motor, a length of pipe
  ['pr_echo_0', 9.6, 29.9, 44], ['pr_echo_0', 14.4, 31, 44], ['pr_drowned_13', 15.6, 27.6, 40], ['pr_verdant_13', 15.6, 29.4, 36],  // Ladle: tables, barrels, fruit
  ['pr_autumn_10', 45.7, 21, 40], ['pr_extra_9', 52.5, 20.6, 26], ['pr_myst_2', 46, 23.6, 44],                                      // Magda: armour, a target, a forge
  ['pr_loft_4', 43.6, 28.2, 36], ['pr_home_8', 50.4, 28.4, 38], ['pr_myst_11', 49.6, 30, 22],                                       // Kesh: vases, a trunk, a mirror
  ['pr_works_5', 26.3, 7.6, 36], ['pr_works_9', 33.7, 7.5, 38], ['pr_neon_15', 34.6, 5.6, 34],                                      // Ixi: coils, cells, a machine that sells drinks
  ['pr_common_13', 25.4, 15.5, 38], ['pr_life_12', 20.2, 18.2, 36], ['pr_life_12', 24.8, 18.2, 36],                                // Nine: a stack of books, and rope to queue behind
  ['pr_sky_14', 24.9, 21.2, 40], ['pr_sky_14', 35.1, 21.2, 40], ['pr_echo_13', 27.9, 16.6, 32], ['pr_echo_13', 32.5, 16.6, 32],     // benches by the fountain, and flowers up the path
  ['pr_common_5', 26.4, 43.3, 28], ['pr_echo_15', 34.2, 43.2, 42], ['pr_myst_19', 27.2, 39.3, 12],                                 // where people arrive: bags, crates, a signpost
];
function clutter(m: GameMap, at: (sprite: string, tx: number, ty: number, bw: number, bh: number, o?: Partial<Prop>) => Prop): void {
  const free = (x: number, y: number) => [[-1.1, 0], [1.1, 0], [0, -0.5], [0, 0.5]].every(([i, j]) => { const v = m.c(Math.round(x + i!), Math.round(y + j!)); return v === T_GROUND || v === T_PATH; });
  for (const [s, x, y, w] of CLUTTER) if (free(x, y) && !m.props.some((q) => q.sprite && !q.gone && Math.abs(q.x - x * TILE) < 30 + q.bw / 2 && Math.abs(q.y - y * TILE) < 22)) at(s, x, y, w, w ? 12 : 0, { kind: 'deco' });
}
function citadelMap(): GameMap {
  const m = new GameMap('citadel', 60, 50, 'citadel'), r = new Rng(0xc17ade1);
  m.terr.fill(T_LIQUID);
  const disc = (cx: number, cy: number, rad: number, v: number) => { for (let y = 0; y <= m.h; y++) for (let x = 0; x <= m.w; x++) if (Math.hypot(x - cx, (y - cy) * 1.08) <= rad) m.setC(x, y, v); };
  disc(30, 23, 14.5, T_GROUND); disc(13, 24, 8, T_GROUND); disc(47, 24, 8, T_GROUND); disc(30, 41, 6.4, T_GROUND); disc(30, 9, 7, T_GROUND);
  for (const [a, b] of [[[30, 38], [30, 28]], [[16, 24], [26, 23]], [[44, 24], [34, 23]], [[30, 12], [30, 20]]] as const) carve(m, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, r, 1);
  // The Citadel grows as worlds start to answer: first a garden, then a gallery to see the lights from.
  const lit = G.save.lit, garden = lit.length >= 2, gallery = lit.length >= 6;
  if (garden) { disc(46, 38, 6.6, T_GROUND); carve(m, { x: 34, y: 31 }, { x: 44, y: 37 }, r, 1); }
  if (gallery) { disc(14, 38, 6.6, T_GROUND); carve(m, { x: 26, y: 31 }, { x: 16, y: 37 }, r, 1); }
  const furnish = story.grow(m, (x, y, k) => disc(x, y, k, T_GROUND), (a, b) => carve(m, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, new Rng(hash32(a[0], b[1])), 1));
  disc(30, 23, 6.2, T_PATH);
  for (let k = 0; k < 2; k++) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const cs = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] as const, ts = cs.map(([i, j]) => m.c(i, j)); if (ts.includes(T_LIQUID) && ts.includes(T_PATH)) for (const [i, j] of cs) if (m.c(i, j) === T_PATH) m.setC(i, j, T_GROUND); }
  const at = (sprite: string, tx: number, ty: number, bw: number, bh: number, o: Partial<Prop> = {}) => m.add({ sprite, x: tx * TILE, y: ty * TILE, bw, bh, kind: 'stall', ...o });
  at('lm_fountain', 30, 24, 100, 44, { light: { r: 150, c: '#4fe8d0', dy: -30 }, kind: 'landmark' });
  at('lm_stall_parts', 10, 21, 100, 34, { light: { r: 90, c: '#ffc36b', dy: -40 } });
  at('lm_stall_food', 12, 28, 118, 40, { light: { r: 100, c: '#ff9a4a', dy: -50 } });
  at('lm_stall_arms', 49, 21, 104, 36, { light: { r: 90, c: '#ffc36b', dy: -40 } });
  at('lm_stall_curio', 47, 28.4, 118, 36, { light: { r: 90, c: '#c69bff', dy: -40 } });
  at('lm_stall_lab', 30, 7.4, 108, 40, { light: { r: 120, c: '#66ffe3', dy: -50 } });
  at('lm_registry', 22.4, 15.4, 108, 26, { light: { r: 70, c: '#ffc36b', dy: -70 } });
  at('lm_notice', 37.6, 15.6, 60, 12, { kind: 'use', tag: 'bounty', label: 'Bounty board', light: { r: 60, c: '#ffc36b', dy: -40 } });
  at('lm_v_desk', 37.4, 28.6, 84, 30, { kind: 'landmark', tag: 'desk', light: { r: 80, c: '#ffe9a8', dy: -40 } });
  at('lm_ring', 30, 42, 110, 24, { kind: 'use', tag: 'home', label: 'Go home', light: { r: 150, c: '#4fe8d0', dy: -60 } });
  for (const [x, y] of [[24, 34], [36, 34], [19, 19], [41, 19], [19, 29], [41, 29], [8, 27], [52, 27], [26, 13], [34, 13], [26, 38], [34, 38]] as const) at('pr_crystal_12', x, y, 10, 8, { kind: 'light', light: { r: 100, c: '#dfe9ff', dy: -44 } });
  for (const [x, y, s] of [[17, 15.6, 'crystal_13'], [41.6, 16.6, 'meadow_2'], [18, 33, 'crystal_14'], [42, 33, 'crystal_14'], [6.8, 24, 'crystal_13'], [53.4, 24, 'crystal_13'], [34.6, 40.6, 'verdant_2'], [25.4, 40.6, 'verdant_2'], [24, 9, 'crystal_13'], [36, 9, 'verdant_2']] as const) at('pr_' + s, x, y, 34, 14, { kind: 'deco' });
  // One bell for every world that rang back.
  lit.slice(0, 36).forEach((n, i) => { const a = -Math.PI / 2 + ((i % 18) / 18) * TAU + 0.17, k = i < 18 ? 1 : 0.86; at('pr_extra_2', 30 + Math.cos(a) * 12.6 * k, 23.6 + Math.sin(a) * 11.6 * k, 14, 8, { kind: 'use', tag: 'bell:' + n, label: `Bell of ${profile(n, G.save.zero).name}`, light: { r: 84, c: '#ffd98a', dy: -26 } }); });
  if (garden) {
    const B = [...new Set(lit.map((n) => profile(n, G.save.zero).biome))];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, b = B[i % B.length]!; at(`tr_${b}_${i % 3}`, 46 + Math.cos(a) * 5.4, 38 + Math.sin(a) * 4.6, 18, 10, { kind: 'tree' }); at(`pr_${b}_${2 + (i % 4)}`, 46 + Math.cos(a + 0.42) * 4.4, 38 + Math.sin(a + 0.42) * 3.8, 0, 0, { kind: 'deco' }); }
    at('pr_crystal_14', 45, 36.6, 34, 12, { kind: 'deco' }); at('pr_meadow_14', 47.6, 39.4, 34, 12, { kind: 'deco' });
  }
  if (gallery) { at('lm_observatory', 14, 36.6, 84, 40, { kind: 'use', tag: 'lights', label: 'Count the lights', light: { r: 130, c: '#ffd98a', dy: -40 } }); for (const x of [10, 18]) at('pr_crystal_12', x, 40, 10, 8, { kind: 'light', light: { r: 90, c: '#ffd98a', dy: -44 } }); }
  clutter(m, at); furnish(at);
  m.spawn = { x: 30 * TILE, y: 42 * TILE + 36 };
  m.centre = { x: 30 * TILE, y: 23 * TILE };
  m.rebuildSolid();
  return m;
}

function roomMap(b: Building): GameMap {
  const R = ROOMS[b.interior] ?? ROOMS.timber!, m = new GameMap('interior', Math.ceil(R.w / TILE), Math.ceil(R.h / TILE), '');
  m.bg = 'in_' + b.interior;
  m.dark = R.dark;
  m.solid.fill(0);
  boxes(m, R.solid);
  // Room pictures are not a whole number of tiles wide: wall off what lies beyond the picture.
  for (let y = 0; y < m.h * 2; y++) for (let x = 0; x < m.w * 2; x++) if (x * 16 + 8 > R.w || y * 16 + 8 > R.h) m.solid[y * m.w * 2 + x] = 1;
  m.spawn = { x: R.exit.x, y: R.exit.y - 14 };
  hot(m, 'exit', R.exit.x, R.exit.y, 'Leave');
  R.search.forEach(([x, y, label], i) => hot(m, `search:${b.i}:${i}`, x, y, label, { kind: 'chest', n: 0 }));
  for (const [x, y, r, c] of R.lights) m.add({ sprite: '', x, y, bw: 0, bh: 0, kind: 'light', light: { r, c } });
  return m;
}

// ---- putting a place on screen -------------------------------------------------------------------
/** How much a footstep rings, in each sort of place. */
const ECHO: Record<typeof G.kind, number> = { garage: 0.1, citadel: 0.12, world: 0.03, interior: 0.12, under: 0.4 };
function setScene(kind: typeof G.kind, seed: number, m: GameMap, x: number, y: number): void {
  const hp = G.player?.hp ?? G.save.hp; shutAll();
  G.kind = kind; G.seed = seed; G.map = m;
  G.actors = []; G.shots = []; G.zones = []; G.teles = []; G.waves = []; G.fx = []; G.pickups = []; G.texts = []; G.spawned.clear();
  G.inside = null; G.outside = null; G.deep = null; G.slow = 0; G.wedged = false;
  G.boss = null; G.target = null; G.portal = null; G.combatT = 0; G.cam.focus = null; G.recallT = -1; G.meter = null; G.look = null;
  if (kind === 'garage' || kind === 'citadel') G.gloom = 0;
  clearTimers(); resetCombat(); audio.air({}); audio.setSpace(ECHO[kind]); plainRules();
  G.d = S.delta(G.save, seed); cool();
  G.prof = m.loop ? m.profile! : seed >= 0 ? G.profile(seed) : null;
  const p = new Actor('player', G.save.look, x, y);
  p.r = 8; p.maxHp = S.maxHp(G.save); p.hp = Math.min(p.maxHp, Math.max(1, hp));
  G.player = p;
  G.actors.push(p);
  G.flow = new FlowField(m);
  G.flowT = 0;
  G.snapCam();
}
function addCrew(): void {
  const s = G.save, p = G.player;
  const c = s.crew.find((q) => `${q.seed}:${q.id}` === s.active);
  if (c && G.kind !== 'garage') { const q = G.map.nearestFree(p.x - 30, p.y + 10, 7); G.actors.push(makeCompanion(c, q.x, q.y)); }
  if (s.dog && (s.story.walkies || G.kind === 'garage')) { const q = G.kind === 'garage' && !s.story.walkies ? { x: 436, y: 330 } : G.map.nearestFree(p.x + 28, p.y + 12, 7); const d = makeDog('crumb', q.x, q.y); if (G.kind === 'garage') d.still = true; G.actors.push(d); }
  if (G.kind === 'garage') addPet(404, 344); else addPet(p.x - 20, p.y + 30);
}
export function refreshCrew(): void {
  if (G.kind === 'garage' && G.save.story.greyFight) return;                // rebuilding the room now would lose him
  if (G.kind === 'garage') { const { x, y } = G.player; enterGarage(x, y); return; }
  swap();
}
const swap = () => {
  // Someone just joined or left: refresh who is standing here.
  G.actors = G.actors.filter((a) => (!a.ally || a.tag === 'guest' || a.tag === 'greyally') && !(a.person && a.team === 'folk' && a.mem?.away));
  const s = G.save, c = s.crew.find((q) => `${q.seed}:${q.id}` === s.active);
  if (c && G.kind !== 'garage') { const q = G.map.nearestFree(G.player.x - 26, G.player.y + 8, 7); G.actors.push(makeCompanion(c, q.x, q.y)); }
  const has = !!dog(); if (s.dog && s.story.walkies && !has) { const q = G.map.nearestFree(G.player.x + 26, G.player.y + 8, 7); G.actors.push(makeDog('crumb', q.x, q.y)); } else if (!s.story.walkies) G.actors = G.actors.filter((a) => !a.pet || a.tag === 'critter');
};
setSwap(swap);
const present = (p: Person) => { const o = S.origin(G.save, G.seed, p.id), m = G.save.worlds[o.seed]?.people[o.id]; return !m?.dead && !m?.away && !m?.moved; };
/** Which of the towns you woke have sent somebody over today. The newest always has; the others take turns. Nobody comes who is wanted at home. */
export const GUESTS = 6, SQUARE = 4, MOVERS = 8;
export function sent(s = G.save): number[] {
  const l = s.lit.filter((n) => { try { const id = (JSON.parse(String(s.story['guest:' + n])) as Person).id, m = s.worlds[n]?.people[id]; return !m?.dead && !m?.away && !m?.moved && !story.needed(n, id); } catch { return false; } }), last = l.pop();
  if (last === undefined) return [];
  // Two towns can each have a Nell. They come on different days, and not while your own Nell is about.
  const name = (n: number): string => (JSON.parse(String(s.story['guest:' + n])) as Person).name, had = new Set([name(last), ...s.crew.map((c) => c.name)]);
  return [last, ...new Rng(hash32(hash32(s.zero, 0x6e57), S.day(s))).shuffle(l).filter((n) => !had.has(name(n)) && !!had.add(name(n)))].slice(0, GUESTS);
}
/** Somebody from one of those towns, to see who was holding the light. */
export function visitor(n: number, x: number, y: number): Person {
  return { ...(JSON.parse(String(G.save.story['guest:' + n])) as Person), id: 'guest' + n, x, y, home: 0, ties: [], dispute: undefined, quest: undefined, canJoin: false, indoors: false, title: `Visiting from ${profile(n, G.save.zero).name}` } as Person;
}
function visitors(m: GameMap): Person[] {
  const big = G.save.lit.length >= 2, l = sent(); return (big && G.save.story.wait ? l.slice(0, SQUARE) : l).map((n, i) => { const a = i * 0.9 + 0.5, f = m.nearestFree(big ? 46 * TILE + Math.cos(a) * 90 : m.centre.x + 150, big ? 38 * TILE + Math.sin(a) * 70 : m.centre.y + 120, 8); return visitor(n, f.x, f.y); });
}
/** Of everybody who lives here now, the ones who are out in the square. Anybody you have business with always is. */
export function outToday(s = G.save): { out: Person[]; rest: Person[] } {
  const l = movedHere(), busy = (p: Person) => { const o = S.origin(s, CITADEL, p.id); return s.quests.some((q) => (q.state === 'active' || q.state === 'ready') && [CITADEL, o.seed].includes(q.seed) && [q.who, q.to].some((id) => id === p.id || id === o.id)); };
  if (l.length <= MOVERS) return { out: l, rest: [] };
  const must = l.filter(busy), others = new Rng(hash32(s.born | 0, S.day(s))).shuffle(l.filter((p) => !must.includes(p))), out = [...must, ...others].slice(0, Math.max(MOVERS, must.length)); return { out: l.filter((p) => out.includes(p)), rest: others.filter((p) => !out.includes(p)) };
}
/** Anyone you talked into moving lives at the Citadel now, whatever number they came from. */
export function movedHere(): Person[] {
  const out: Person[] = [];
  for (const w of Object.values(G.save.worlds)) for (const [id, m] of Object.entries(w.people)) if (m.moved && !m.dead) { try { out.push(JSON.parse(m.moved) as Person); } catch { /* older save */ } void id; }
  return out;
}

export function enterGarage(x?: number, y?: number): void {
  G.save.story.walk = 0;
  if (G.save.where.kind === 'world') leaving();
  const m = garageMap();
  setScene('garage', GARAGE, m, x ?? m.spawn.x, y ?? m.spawn.y);
  G.save.where = { kind: 'garage', seed: GARAGE };
  G.people = story.people(GARAGE, m);
  story.dress(GARAGE, m);
  // Six who came along, and the four friends who always have a place. Nobody stands on Dot, or on the sofa.
  const spots: [number, number][] = [[214, 330], G.save.story.lines === 3 ? [94, 316] : [110, 330], [262, 300], [330, 250], [240, 220], [400, 280], [285, 250], [350, 300], [370, 205], [200, 212]];
  G.save.crew.forEach((c, i) => {
    const k = Math.floor(i / spots.length) * 14, [x0, y0] = spots[i % spots.length]!, { x: sx, y: sy } = k ? m.nearestFree(x0 + k, y0 + k, 8) : { x: x0, y: y0 }, a = makeCompanion(c, sx, sy);
    a.ally = false; a.team = 'folk'; a.mode = 'idle'; a.still = true; a.tag = 'crew';
    G.actors.push(a);
  });
  for (const p of G.people) if (present(p)) G.actors.push(makeFolk(p));
  dressEgg();
  addCrew();
  refreshFetch();
  story.settle();
}
/** `at` when you are only coming back out of one of its rooms, or, with `trip`, when a door has opened where you last stood. */
export function enterCitadel(at?: { x: number; y: number }, trip = !at): void {
  if (trip) G.save.story.visits = Number(G.save.story.visits ?? 0) + 1;
  if (G.save.where.kind === 'world') leaving();
  const m = citadelMap();
  setScene('citadel', CITADEL, m, at?.x ?? m.spawn.x, at?.y ?? m.spawn.y);
  G.save.where = { kind: 'citadel', seed: CITADEL };
  const moved = outToday().out, guests = visitors(m);
  G.people = [...story.people(CITADEL, m), ...moved, ...guests];
  story.dress(CITADEL, m);
  for (const p of G.people) {
    if (!moved.includes(p) && !present(p)) continue;
    const i = moved.indexOf(p), a = makeFolk(p, ...(i >= 0 ? ([m.centre.x + Math.cos(i * 1.7 + 0.6) * 230, m.centre.y + Math.sin(i * 1.7 + 0.6) * 170] as const) : ([p.x, p.y] as const)));
    if (i >= 0) { const f = m.nearestFree(a.x, a.y, 8); a.x = p.x = f.x; a.y = p.y = f.y; }
    G.actors.push(a);
  }
  if (at && trip) foothold();
  addCrew();
  audio.play('citadel');
}

/** A room off the square. It is still the Citadel, so everything that is true there is true in here. */
export interface Hall { id: string; bg: string; name: string; w: number; h: number; solid: Box[]; exit: { x: number; y: number }; dark: number; lights: [number, number, number, string][]; back: { x: number; y: number } }
let hallBack = { x: 0, y: 0 };
export function enterHall(h: Hall, dress: (m: GameMap) => Person[]): void {
  const m = new GameMap('interior', Math.ceil(h.w / TILE), Math.ceil(h.h / TILE), ''); m.bg = h.bg; m.dark = h.dark; m.solid.fill(0); boxes(m, h.solid);
  for (let y = 0; y < m.h * 2; y++) for (let x = 0; x < m.w * 2; x++) if (x * 16 + 8 > h.w || y * 16 + 8 > h.h) m.solid[y * m.w * 2 + x] = 1;
  m.spawn = { x: h.exit.x, y: h.exit.y - 14 }; hot(m, 'exit', h.exit.x, h.exit.y, 'Leave'); m.hall = h.id; for (const [x, y, r, c] of h.lights) m.add({ sprite: '', x, y, bw: 0, bh: 0, kind: 'light', light: { r, c } });
  hallBack = h.back; setScene('citadel', CITADEL, m, m.spawn.x, m.spawn.y); G.player.fy = -1; G.people = dress(m);
  for (const p of G.people) if (present(p)) { const a = makeFolk(p, p.x, p.y); a.still = true; a.mode = 'idle'; G.actors.push(a); }
  addCrew(); G.sfx('door');
}

/** Out of the side door. The dog’s been here first. Kept as part of the garage: nothing has been travelled. */
export function enterYard(m: GameMap): void { m.hall = 'yard'; setScene('citadel', GARAGE, m, m.spawn.x, m.spawn.y); G.people = []; addCrew(); addPet(m.spawn.x - 60, m.spawn.y - 20); G.player.fy = -1; G.sfx('door'); }
/** Whether you’re still on the road that this number’s at the end of. */
const onRoad = (seed: number): boolean => G.profile(seed).rare === 'endless' && !G.save.worlds[seed]?.flags.out;
export function buildWorld(seed: number, there = false): { map: GameMap; people: Person[] } {
  if (!there && onRoad(seed)) return { map: street(G.profile(seed)), people: [] };
  const prof = G.profile(seed), map = generate(prof.secret ? prof : profile(seed, G.save.zero));
  if (prof.secret) return { map, people: story.secret(prof, map) };
  return { map, people: prof.authored ? story.people(seed, map) : townsfolk(prof, map) };
}
const rosters = new Map<string, Person[]>();
/** Everyone who comes from a world, whether or not they are there now. */
export function roster(seed: number): Person[] {
  if (seed < 0) return [];
  const k = `${seed}:${G.save.zero}:${G.save.lit.includes(seed)}:${G.save.plain?.includes(seed)}:${!!G.save.worlds[seed]?.flags.named}`; const p = G.profile(seed); let l = p.authored && !p.secret ? undefined : rosters.get(k);
  if (!l) { l = buildWorld(seed, true).people; if (rosters.size > 40) rosters.clear(); rosters.set(k, l); }
  return l;
}
setRoster(roster);
/** A vault’s door shows how far you’ve got with it: a lamp for every pylon that’s awake, and then it stands open. */
export function vaultFace(map: GameMap, d: ReturnType<typeof S.delta>): void {
  for (const q of map.props) if (q.tag && q.sprite.startsWith('lm_vault')) { const n = [0, 1, 2].filter((i) => d.opened[`${q.tag}p${i}`]).length; q.sprite = d.opened[q.tag] ? 'lm_vaultopen' : n ? `lm_vaultlit${n}` : 'lm_vault'; if (n) q.light = { r: 34 + n * 18, c: '#4fe8d0', dy: -92 }; }
}
/** `back` when a save is picked up again where it was left: that is the same visit, not a new one. */
export function enterWorld(seed: number, at?: { x: number; y: number }, back = false): void {
  if (G.save.where.kind === 'world' && G.save.where.seed !== seed) leaving();
  const { map, people } = buildWorld(seed), s = G.save, prof = G.profile(seed), d = S.delta(s, seed), today = S.day(s), first = d.visits === 0;
  setScene('world', seed, map, at?.x ?? map.spawn.x, at?.y ?? map.spawn.y);
  s.where = { kind: 'world', seed };
  G.resumed = back && d.visits > 0;
  if (!G.resumed) d.visits++;
  d.lastDay = today;
  if (!s.dialled.includes(seed)) s.dialled.push(seed);
  G.people = people;
  overlay.f(map, prof, d);
  // What you changed last time.
  if (!map.loop) for (const [id, until] of Object.entries(d.gone)) { const q = map.props[Number(id)]; if (!q) continue; if (until !== -1 && until <= today) delete d.gone[Number(id)]; else map.removeProp(q); }
  for (const q of map.props) if (q.kind === 'chest' && q.tag && d.opened[q.tag]) { q.sprite = q.sprite === 'pr_common_2' ? 'pr_common_3' : 'pr_common_1'; q.label = undefined; }
  for (const q of map.props) if (q.tag && /p\d$/.test(q.tag) && d.opened[q.tag]) { q.sprite = 'lm_pylon1'; q.light = { r: 80, c: '#4fe8d0', dy: -50 }; }
  vaultFace(map, d);
  story.dress(seed, map);
  if (!map.loop) placeQuestProps();
  if (d.flags.satchel) dropSatchel();
  map.rebuildSolid();
  if (at) foothold();
  const r = new Rng(hash32(seed, 0xa7));
  for (const p of people) if (present(p)) {
    const a = makeFolk(p);
    if (p.indoors) { a.mode = 'inside'; a.hidden = true; a.tag = 'in'; }
    G.actors.push(a);
  }
  // On some arrivals somebody happens to be looking. It costs you nothing. It’s the best thing they’ve seen all week.
  if (first && !prof.authored && !prof.rare && people.length > 1 && r.chance(0.42)) {
    const w = G.actors.find((a) => a.person && !a.hidden && a.person.job !== 'child');
    if (w) { const q = map.nearestFree(map.spawn.x + 96, map.spawn.y - 70, 8); w.x = q.x; w.y = q.y; S.addRel(w.mem!, 4); w.noticed = 30; w.face(map.spawn.x, map.spawn.y); w.mode = 'idle'; w.modeT = 14; later(1.6, () => { w.say(['I could see right through you!', 'Do that again!', 'I KNEW there was a door there.', 'You’re late. I’ve been watching that bit of air all morning.'][seed % 4]!, 3, 47); }); }
  }
  for (const q of map.passive) { const a = new Actor('wild', q.sprite, q.x, q.y); a.passive = true; a.human = false; a.r = 8; a.maxHp = a.hp = 8; a.onDeath = () => G.drop('bone', 1, a.x, a.y); G.actors.push(a); }
  addCrew();
  refreshFetch(); checkClears();
  G.explore();
  // On the road there’s no town to set out. Everybody who’d see to that is told you’re somewhere else, so all they do is tidy up after the last place.
  if (map.loop) { G.kind = 'under'; G.hooks.enter.forEach((f) => f()); G.kind = 'world'; G.hooks.road.forEach((f) => f()); } else G.hooks.enter.forEach((f) => f());
  // Things have been put down since, and one of them may be where you were standing. Whatever chased you off may be there too.
  if (at) { foothold(); if (map.groups.some((g) => !d.cleared[g.i] && dist(g.x, g.y, G.player.x, G.player.y) < 420)) G.player.hurtT = 1.6; }
  songOf();
  // People you did not pay off talk. People who listen to them come looking.
  if (s.heat >= 3 && S.exStage(s) < 5 && !prof.authored && !prof.rare && s.act >= 1) later(16 + Math.random() * 18, () => { if (G.kind === 'world' && G.seed === seed && !G.busy) hunters(); });
}
/** Every seed plays its biome's song in its own key. */
export function songOf(): void { const p = G.prof!, d = G.d!, odd = strangeSong.f(); audio.play(odd && !d.flags.quiet ? odd : d.flags.quiet ? 'quiet' : p.state === 'lonely' && !d.flags.lit ? (p.hush ? 'quiet' : 'lonely') : p.biome, p.seed); }
/** Crumb hears a door open before you do. */
export const heardFirst = { f: (_x: number, _y: number): boolean => false };
function hunters(warned = false): void {
  const p = G.player, n = 1 + (G.danger > 3 ? 1 : 0), seed = G.seed;
  if (!warned && heardFirst.f(p.x + p.fx * 260, p.y + p.fy * 200)) { later(2.6, () => { if (G.kind === 'world' && G.seed === seed && !G.busy) hunters(true); }); return; }
  G.save.heat = Math.max(0, G.save.heat - 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = G.map.nearestFree(p.x + Math.cos(a) * 250, p.y + Math.sin(a) * 200, 9), f = makeFoe('hunter', q.x, q.y, { tag: 'hunt' }); f.aggro = true; f.cd = 2; if (i === 0) f.say('Word got out', 3, 60); G.addFx({ sprite: 'fx_6', x: q.x, y: q.y - 18, dur: 0.6, scale: 1.2, grow: 0.5 }); }
  G.sfx('portalOpen'); G.toast('Bounty hunters · fight or run', 52);
}
/** People forget. It takes them a couple of days, or one, if somebody’s been telling them you’re at lunch. */
export function cool(s = G.save): void {
  const t = S.day(s); if (s.heat <= 0) { delete s.story.heatDay; return; }
  const n = Math.floor((t - Number(s.story.heatDay ??= t)) / (S.exStage(s) >= 5 ? 1 : 2)); if (n > 0) { s.heat = Math.max(0, s.heat - n); s.story.heatDay = t; }
}
/** Loose ends from the world you are leaving. What you did, and who saw you do it. */
function leaving(): void {
  const d = G.save.worlds[G.save.where.seed];
  if (!d || !guilty(d)) return;
  for (const m of Object.values(d.people)) if (m.saw && !m.silenced && !m.dead && !d.flags['talked']) { G.save.heat = Math.min(6, G.save.heat + 1); d.flags.talked = 1; }
}

// ---- rooms -------------------------------------------------------------------------------------------
export function enterRoom(b: Building): void {
  const back = { x: b.doorX, y: b.doorY + 8 }, seed = G.seed, out = { map: G.map, actors: G.actors, people: G.people, pickups: G.pickups }, spawned = new Set(G.spawned), people = G.people;
  out.actors = out.actors.filter((a) => a !== G.player && !a.ally && !a.pet);
  const m = roomMap(b), R = ROOMS[b.interior] ?? ROOMS.timber!;
  setScene('interior', seed, m, m.spawn.x, m.spawn.y);
  G.outside = out; G.people = people; G.spawnedOut = spawned;
  G.inside = { seed, building: b, back };
  G.player.fy = -1;
  const here = out.actors.filter((a) => a.person && a.mode === 'inside' && a.person.home === b.i && !a.dead);
  here.forEach((o, i) => { const [x, y] = R.spots[i % R.spots.length]!, a = makeFolk(o.person!, x, y); a.still = true; a.mode = 'idle'; G.actors.push(a); });
  story.room(b, m);
  addCrew();
  G.sfx('door');
}
export function leaveRoom(): void {
  if (G.kind === 'citadel') { if (G.map.hall === 'yard') { enterGarage(252, 340); G.player.fy = -1; G.sfx('door'); return; } if (G.map.hall) { enterCitadel(hallBack); G.player.fy = 1; G.sfx('door'); } return; }
  const i = G.inside, o = G.outside;
  if (!i || !o) return;
  const seed = G.seed, spawned = G.spawnedOut, floor = G.kind === 'interior' ? G.pickups : [];
  setScene('world', seed, o.map, i.back.x, i.back.y);
  G.people = o.people;
  G.actors.push(...o.actors.filter((a) => !a.person || (!a.mem?.dead && !a.mem?.away && !a.mem?.moved)));
  G.spawned = spawned ?? new Set();
  G.inside = null; G.outside = null;
  // What lay in the square is still there, and what lay on the floor inside comes out onto the step.
  G.pickups = [...(o.pickups ?? []), ...floor.map((k, n) => ({ ...k, x: i.back.x + ((n % 5) - 2) * 9, y: i.back.y + 6, vx: 0, vy: 0, z: 0, vz: 0 }))];
  placeQuestProps();
  G.player.fy = 1;
  addCrew();
  songOf();
  G.sfx('door');
}

// ---- below ------------------------------------------------------------------------------------------------
const UNDER: Building = { i: -9, sprite: '', x: 0, y: 0, w: 0, doorX: 0, doorY: 0, role: 'under', interior: '', prop: -1 };
export function enterUnder(poi: string, pi: number, depth: number): void {
  const seed = G.seed, prof = G.prof!, up = G.kind === 'world';
  const out = up ? { map: G.map, actors: G.actors.filter((a) => a !== G.player && !a.ally && !a.pet), people: G.people, pickups: G.pickups } : G.outside, back = up ? { x: G.player.x, y: G.player.y + 6 } : G.inside!.back, spawned = up ? new Set(G.spawned) : G.spawnedOut;
  const C = poi.startsWith('seal') ? chamber(prof, pi, sealsOf(prof)[pi]!) : null, D = C ? { map: C.map, order: [], levers: 0, boss: '' } : dungeon(prof, pi, depth), m = D.map;
  setScene('under', seed, m, m.spawn.x, m.spawn.y);
  G.deep = { poi, pi, depth, order: D.order, levers: D.levers, lit: [], boss: D.boss, seen: new Set() };
  G.outside = out; G.spawnedOut = spawned; G.people = [];
  G.inside = { seed, building: UNDER, back };
  addCrew();
  audio.play(C ? THEMES[C.theme].song : themeOf(prof).song, seed + depth);
  if (C) overlay.room(C);
  G.hooks.under.forEach((f) => f());
}

// ---- crossing over ---------------------------------------------------------------------------------------
/** Where a door here should bring you back to. The garage has a ring of its own. Indoors and underground, it’s the way in. */
function standing(): { x: number; y: number } | undefined {
  if (G.seed === GARAGE) return undefined;
  return G.map.hall ? hallBack : G.inside?.back ?? G.player;
}
/** Where you were standing when you last left, if you did it on your feet. Told once: losing a fight, or closing the game, puts you back at the landing. */
function lastStood(seed: number): { x: number; y: number } | undefined {
  const d = G.save.worlds[seed], q = d?.left; if (!d || !q) return undefined;
  delete d.left; return { x: q[0], y: q[1] };
}
/** Moves you off anything that has turned up where you were standing. If there’s no room near by, you start from the landing. */
function foothold(): void {
  const p = G.player, m = G.map, off = p.x < FEET || p.y < FEET || p.x > m.pw - FEET || p.y > m.ph - FEET; if (!off && !m.blocked(p.x, p.y, FEET)) return;
  let q = m.nearestFree(p.x, p.y, FEET); if (off || dist(q.x, q.y, p.x, p.y) > 64) q = m.spawn;
  const dx = q.x - p.x, dy = q.y - p.y; p.x = p.homeX = q.x; p.y = p.homeY = q.y;
  for (const a of G.actors) if (a.ally || a.pet) { const k = m.nearestFree(a.x + dx, a.y + dy, 7); a.x = k.x; a.y = k.y; }
  G.snapCam();
}
/** Why the way you’ve found won’t take you there today, if it won’t. route.ts knows. */
export const detour = { f: (_to: number): string | undefined => undefined };
/** What falling costs, for whoever’s on a route. It’s been taken already by the time this answers. */
export const fallen = { f: (): { lost: S.Slot[]; fee: number; say: string } | null => null };
/** Half as wide as you are when you walk. */
const FEET = 5.6;
export async function travel(to: number): Promise<void> {
  const no = detour.f(to); if (no) { closeDoor(); G.toast(no, 62); return; }
  G.busy++;
  G.save.clock += 20;
  try {
    const p = G.player;
    const px = G.kind === 'garage' ? 359 : p.x, py = G.kind === 'garage' ? 112 : p.y;
    const at = G.door; G.door = null; G.recallT = -1;
    if (G.kind !== 'garage') { G.portal = at ? { x: at.x, y: at.y, t: 1, closing: false } : { x: px, y: py, t: 0, closing: false }; if (at) p.alpha = 0; }
    G.ringOpen = true;
    G.sfx('portalOpen');
    await wait(at ? 0.2 : 0.55);
    G.sfx('portal');
    await G.ui.fade(true, G.set.calm ? '#17353c' : '#c9fff4');
    // Ice you made isn’t there to come back to. Nor is an island you’d no other way of reaching: you’d never get off it.
    const wedged = G.wedged; shutAll(); const from = standing(); if (from && !(wedged && !G.save.up.line && G.kind === 'world' && !linked(from.x, from.y))) S.delta(G.save, G.seed).left = [from.x, from.y];
    if (to === GARAGE) enterGarage(); else if (to === CITADEL) enterCitadel(lastStood(to), true); else enterWorld(to, lastStood(to));
    G.persist();
    if (G.kind !== 'garage') G.portal = { x: G.player.x, y: G.player.y, t: 0.5, closing: true };
    await G.ui.fade(false);
    if (to >= 0) { const q = G.prof!; G.ui.banner(q.name, `World ${q.seed}`); }
    else G.ui.banner(to === GARAGE ? 'The Garage' : 'The Citadel', to === GARAGE ? 'Home, for now' : 'Between the numbers');
  } finally { G.busy--; G.ringOpen = false; }
  await story.entered();
}
export const wait = (t: number): Promise<void> => new Promise((ok) => G.waits.push({ t, ok }));

export const recallTime = () => (G.save.up.recall1 ? 1.6 : 3.2) * (G.wears('fourway') ? 0.5 : 1);
/** Whether the portal gun can open a door where you are standing. Says why, if not. */
export function canRecall(): boolean {
  if (G.kind === 'garage' || G.busy || G.dead || G.recallT >= 0) return false;
  if (G.d?.flags.norecall) { G.toast('You can’t open a way home from here', 47); return false; }
  if (G.kind === 'interior' || G.map.hall) { G.toast('Step outside to open a portal', 47); return false; }
  if (G.kind === 'under') { G.toast('Follow the stairs back to the surface', 47); return false; }
  return true;
}
/** Starts opening a door home, or to any other seed. */
export function startRecall(to: number = GARAGE): void {
  if (!canRecall()) return;
  G.recallTo = to; G.recallT = 0; G.door = { ...doorSpot(), to, t: 0, open: false, clear: false };
  const p = G.player; p.face(G.door.x, G.door.y); if (p.act === 'idle') p.start('shoot', 0.25); G.shake(2, -p.fx, -p.fy); G.sfx('foldShot'); G.sfx('portalOpen');
}
/** Lets go of it, whether it had finished opening or not. */
export function closeDoor(): void {
  const q = G.door; G.recallT = -1; G.recallTo = -1; G.door = null;
  if (q) { G.sfx('fold', q.x, q.y); G.addFx({ sprite: 'fx_12', x: q.x, y: q.y - 24, dur: 0.35, scale: 1.1, grow: -1 }); }
}
export function updateRecall(dt: number): void {
  const q = G.door, p = G.player;
  if (!q) { G.recallT = -1; return; }
  // It only opens where it could still have been fired. A scene, a fall or a locked place closes it.
  if (G.dead || G.d?.flags.norecall || (G.kind !== 'world' && G.kind !== 'citadel') || G.busy && !q.open) { G.recallT = -1; G.recallTo = -1; G.door = null; return; }
  if (G.busy) return;                                                       // talking to somebody. It will wait
  const d = dist(p.x, p.y, q.x, q.y);
  if (!q.open) {
    G.recallT += dt;
    if (d > 190) { closeDoor(); G.toast('Too far away to hold it open', 62); return; }
    if (Math.random() < 0.5) G.sparks(q.x, q.y - 10, 1, '#4fe8d0', 60, -90);
    if (G.recallT >= recallTime()) { G.recallT = -1; q.open = true; q.clear = d > DOOR.reach + 6; G.sfx('pulse', q.x, q.y); hint('door', 'Walk into the doorway to go through, or walk away and it’ll close', 62); }
    return;
  }
  q.t += dt;
  if (Math.random() < 0.2) G.sparks(q.x + (Math.random() - 0.5) * 20, q.y - 14, 1, '#4fe8d0', 30, -60);
  if (q.t > DOOR.life || d > DOOR.far) { closeDoor(); return; }
  // If it opened round your feet, you have to mean it.
  if (!q.clear) { if (d > DOOR.reach + 6) q.clear = true; return; }
  if (Math.abs(p.x - q.x) < DOOR.reach && Math.abs(p.y - q.y) < DOOR.reach) void travel(q.to);
}

// ---- losing a fight ------------------------------------------------------------------------------------------
export async function die(): Promise<void> {
  if (G.dead) return;
  G.dead = true; G.busy++; if (G.d) delete G.d.left;
  const s = G.save, seed = G.seed, p = G.player;
  G.sfx('quiet'); G.shake(8);
  await wait(1.1);
  await G.ui.fade(true, '#0b0710');
  if (G.d?.flags.retry) {
    // Clear the floor before the scene sets it again, or there would be two of whoever won.
    G.actors = G.actors.filter((a) => a.team !== 'foe'); G.shots = []; G.zones = []; G.teles = []; G.waves = []; G.boss = null; clearTimers(); resetCombat(); p.st = {};
    p.hp = p.maxHp; s.hp = p.maxHp; G.dead = false; G.busy--; await G.ui.fade(false); await story.entered(); return; }
  // Half of the loose materials stay where you fell. Everything else comes home with you.
  const walk = fallen.f(), lost: S.Slot[] = walk?.lost ?? [];
  const wedged = G.wedged; shutAll(); const below = G.kind === 'under', fell = below ? G.inside!.back : wedged && G.kind === 'world' ? ashore(p.x, p.y) : p;
  if (seed >= 0 && (G.kind === 'world' || G.kind === 'under')) {
    if (!walk) s.bag.forEach((x) => { if (x && ITEMS[x.id]!.kind === 'mat' && x.n > 1) { const n = Math.floor(x.n / 2); lost.push({ id: x.id, n }); } });
    if (!walk) for (const l of lost) S.take(s, l.id, l.n);
    // An older satchel nobody went back for is gathered up with the new one.
    if (lost.length) {
      let old: S.Slot[] = []; try { old = (JSON.parse(String(G.d!.flags.satchel ?? '{}')) as { items?: S.Slot[] }).items ?? []; } catch { /* unreadable: start again */ }
      const items = old.map((x) => ({ ...x })); for (const l of lost) { const q = items.find((x) => x.id === l.id); if (q) q.n += l.n; else items.push({ ...l }); }
      G.d!.flags.satchel = JSON.stringify({ x: Math.round(fell.x), y: Math.round(fell.y), items });
    }
  }
  const fee = walk ? walk.fee : Math.floor(s.credits * 0.1);
  if (!walk) s.credits -= fee;
  p.hp = s.hp = S.maxHp(s); s.energy = S.maxEnergy(s);
  s.clock += 300;
  enterGarage();
  G.dead = false; G.busy--;
  G.persist();
  await G.ui.fade(false);
  await G.ui.say(null, walk?.say ?? `The safety fires. You come round on the garage floor, five hours later and ${fee} credits lighter.`);
  if (lost.length) await G.ui.say(null, `Some materials stayed behind on world ${seed}. Look for your satchel ${below ? 'at the dungeon entrance' : 'where you fell'}.`);
  G.ui.endTalk();
  await story.entered();
}
function dropSatchel(): void {
  try {
    const q = JSON.parse(G.d!.flags.satchel as string) as { x: number; y: number };
    G.map.add({ sprite: 'pr_common_5', x: q.x, y: q.y, bw: 0, bh: 0, kind: 'use', tag: 'satchel', label: 'Your satchel', light: { r: 50, c: '#ffe9b8', dy: -8 } });
  } catch { delete G.d!.flags.satchel; }
}
