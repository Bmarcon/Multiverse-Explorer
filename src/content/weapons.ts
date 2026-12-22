import type { Cost } from './items.ts';
export type Status = 'burn' | 'chill' | 'shock' | 'poison' | 'hush';
export interface WeaponDef {
  id: string; name: string; icon: number; kind: 'melee' | 'ranged'; desc: string;
  dmg: number; rate: number;            // seconds between light attacks
  reach: number; arc: number;           // melee reach in px, arc in radians
  heavy: string; heavyMul: number;
  shot?: { speed: number; life: number; sprite: number; pierce?: number; spread?: number; count?: number };
  energy: number;                       // light attack energy, ranged weapons only
  status?: [Status, number];
  special: { name: string; desc: string; cost: number; cd: number };
  cost: Cost; bench: number; tint: string;
}
const W: WeaponDef[] = [
  { id: 'wrench', name: 'Pipe Wrench', icon: 0, kind: 'melee', desc: 'It fixed everything in the garage. It can fix this.', dmg: 13, rate: 0.32, reach: 44, arc: 1.9, heavy: 'Overhead slam', heavyMul: 2.3, energy: 0, special: { name: 'Loose Screws', desc: 'Sprays a fan of hot screws.', cost: 24, cd: 3 }, cost: { screws: 6, scrap: 2 }, bench: 0, tint: '#cfd8dc' },
  { id: 'nailer', name: 'Nail Driver', icon: 1, kind: 'ranged', desc: 'Rated for timber. Overqualified for crabs.', dmg: 9, rate: 0.24, reach: 0, arc: 0, heavy: 'Three-nail burst', heavyMul: 1.1, shot: { speed: 420, life: 0.75, sprite: 14 }, energy: 3, special: { name: 'Pin Down', desc: 'A heavy spike that roots what it hits.', cost: 26, cd: 5 }, cost: { screws: 14, scrap: 3, copper: 2 }, bench: 0, tint: '#ffb74d' },
  { id: 'baton', name: 'Shock Baton', icon: 2, kind: 'melee', desc: 'Repurposed from a rude door.', dmg: 12, rate: 0.26, reach: 42, arc: 1.7, heavy: 'Live thrust', heavyMul: 2, energy: 0, status: ['shock', 0.35], special: { name: 'Chain Arc', desc: 'Lightning jumps between up to five enemies.', cost: 30, cd: 5 }, cost: { copper: 6, battery: 2, scrap: 2 }, bench: 0, tint: '#7fdfff' },
  { id: 'saw', name: 'Frost Saw', icon: 3, kind: 'melee', desc: 'Cuts cold. Leaves the edges tidy.', dmg: 17, rate: 0.4, reach: 46, arc: 2, heavy: 'Grinding lunge', heavyMul: 2.4, energy: 0, status: ['chill', 0.6], special: { name: 'Whiteout', desc: 'Freezes everything close by.', cost: 38, cd: 8 }, cost: { frost: 3, scrap: 5, circuit: 1 }, bench: 1, tint: '#a7e8ff' },
  { id: 'ember', name: 'Ember Thrower', icon: 4, kind: 'ranged', desc: 'Short range, long memories.', dmg: 5, rate: 0.09, reach: 0, arc: 0, heavy: 'Fireball', heavyMul: 4, shot: { speed: 230, life: 0.42, sprite: 9, spread: 0.32, pierce: 2 }, energy: 2.2, status: ['burn', 0.35], special: { name: 'Wall of Summer', desc: 'Lays a line of fire that keeps burning.', cost: 36, cd: 8 }, cost: { ember: 4, scrap: 4, copper: 3 }, bench: 1, tint: '#ff9447' },
  { id: 'hammer', name: 'Gravity Hammer', icon: 5, kind: 'melee', desc: 'The floor is on your side now.', dmg: 27, rate: 0.62, reach: 50, arc: 2.2, heavy: 'Shockwave', heavyMul: 2.2, energy: 0, special: { name: 'Collapse', desc: 'Drags enemies together, then slams.', cost: 42, cd: 8 }, cost: { alloy: 3, rift: 2, circuit: 2 }, bench: 1, tint: '#c79bff' },
  { id: 'acid', name: 'Acid Sprayer', icon: 6, kind: 'ranged', desc: 'Label reads: garden use only.', dmg: 8, rate: 0.2, reach: 0, arc: 0, heavy: 'Lobbed flask', heavyMul: 2.4, shot: { speed: 260, life: 0.7, sprite: 10, spread: 0.12 }, energy: 2.6, status: ['poison', 0.5], special: { name: 'Bad Rain', desc: 'Coats a wide area in acid.', cost: 36, cd: 8 }, cost: { venom: 4, gel: 5, scrap: 3 }, bench: 1, tint: '#a5e65a' },
  { id: 'blade', name: 'Crystal Blade', icon: 7, kind: 'melee', desc: 'Sings faintly in empty rooms.', dmg: 19, rate: 0.25, reach: 50, arc: 1.9, heavy: 'Rising cut', heavyMul: 2.2, energy: 0, special: { name: 'Through', desc: 'Dash through enemies, cutting each one.', cost: 28, cd: 3.5 }, cost: { rift: 4, alloy: 2, resin: 3 }, bench: 2, tint: '#66ffe3' },
  { id: 'rail', name: 'Rail Lens', icon: 8, kind: 'ranged', desc: 'One straight line, drawn quickly.', dmg: 30, rate: 0.75, reach: 0, arc: 0, heavy: 'Full charge', heavyMul: 2.6, shot: { speed: 900, life: 0.5, sprite: 8, pierce: 6 }, energy: 9, special: { name: 'Sunbeam', desc: 'A beam that cuts across the whole screen.', cost: 48, cd: 9 }, cost: { lens: 5, alloy: 3, battery: 3, circuit: 2 }, bench: 2, tint: '#fff2a8' },
  { id: 'disc', name: 'Rift Disc', icon: 9, kind: 'ranged', desc: 'It always comes back. That is the trouble with rifts.', dmg: 16, rate: 0.45, reach: 0, arc: 0, heavy: 'Twin discs', heavyMul: 1.3, shot: { speed: 330, life: 0.95, sprite: 9, pierce: 99 }, energy: 4, special: { name: 'Orbit', desc: 'Three discs circle you for six seconds.', cost: 36, cd: 10 }, cost: { rift: 3, alloy: 2, chitin: 4 }, bench: 2, tint: '#58f0d0' },
  { id: 'hive', name: 'Swarm Hive', icon: 10, kind: 'ranged', desc: 'They voted. They like you.', dmg: 9, rate: 0.36, reach: 0, arc: 0, heavy: 'Release three', heavyMul: 1, shot: { speed: 210, life: 2.4, sprite: 15 }, energy: 5, special: { name: 'Full Hive', desc: 'Eight seekers at once.', cost: 46, cd: 9 }, cost: { circuit: 4, battery: 3, chitin: 4, alloy: 1 }, bench: 2, tint: '#ffd75e' },
  { id: 'cleaver', name: 'Null Cleaver', icon: 11, kind: 'melee', desc: 'It does not cut. It disagrees that you are joined.', dmg: 38, rate: 0.46, reach: 56, arc: 2.3, heavy: 'Severance', heavyMul: 2.3, energy: 0, status: ['hush', 0.4], special: { name: 'Unmake', desc: 'A rift wave that ignores armour.', cost: 50, cd: 8 }, cost: { null: 3, alloy: 4, ink: 5 }, bench: 3, tint: '#f2f7ff' },
];
export const WEAPONS: Record<string, WeaponDef> = Object.fromEntries(W.map((w) => [w.id, w]));
export const WEAPON_LIST = W;
export const MAX_MK = 5;
export const mkMul = (mk: number) => 1 + (mk - 1) * 0.28;
export function mkCost(id: string, mk: number): Cost {
  const w = WEAPONS[id]!;
  const main = Object.keys(w.cost)[0]!;
  return { [main]: 2 + mk * 2, screws: 4 + mk * 4, ...(mk >= 2 ? { alloy: mk - 1 } : {}), ...(mk >= 4 ? { rift: 2 } : {}) };
}

// ---- things that are not weapons but get built the same way
export interface UpgradeDef { id: string; name: string; group: 'gun' | 'suit' | 'garage'; desc: string; cost: Cost; credits: number; bench: number; needs?: string; icon: number; story?: string }
export const UPGRADES: UpgradeDef[] = [
  { id: 'scan1', name: 'Spectrometer', group: 'gun', desc: 'Scanner shows biome and weather before you jump.', cost: { lens: 2, copper: 3 }, credits: 40, bench: 0, icon: 60 },
  { id: 'scan2', name: 'Census Coil', group: 'gun', desc: 'Scanner shows who lives there, or that nobody does.', cost: { circuit: 2, copper: 4, lens: 1 }, credits: 90, bench: 1, needs: 'scan1', icon: 60 },
  { id: 'scan3', name: 'Threat Lattice', group: 'gun', desc: 'Scanner shows danger level and what hunts there.', cost: { circuit: 3, battery: 2, rift: 1 }, credits: 150, bench: 1, needs: 'scan2', icon: 52 },
  { id: 'scan4', name: 'Assay Prism', group: 'gun', desc: 'Scanner shows resources, richness and vaults.', cost: { lens: 4, rift: 2, alloy: 1 }, credits: 220, bench: 2, needs: 'scan3', icon: 53 },
  { id: 'scan5', name: 'Echo Reader', group: 'gun', desc: 'Scanner shows what went differently there, and who you are to them.', cost: { rift: 4, ink: 2, circuit: 3 }, credits: 320, bench: 2, needs: 'scan4', icon: 62 },
  { id: 'recall1', name: 'Quick Recall', group: 'gun', desc: 'Opening the way home takes half as long.', cost: { battery: 3, copper: 4 }, credits: 80, bench: 0, icon: 62 },
  { id: 'recall2', name: 'Steady Recall', group: 'gun', desc: 'Being hit no longer breaks a recall.', cost: { rift: 3, alloy: 2 }, credits: 200, bench: 2, needs: 'recall1', icon: 62 },
  { id: 'null', name: 'Null Stabilizer', group: 'gun', desc: 'Lets the gun hold a door open where a world used to be.', cost: { null: 3, rift: 5, alloy: 3 }, credits: 0, bench: 1, icon: 19, story: 'design' },
  { id: 'suit1', name: 'Padded Lining', group: 'suit', desc: '+25 health.', cost: { cloth: 6, resin: 3 }, credits: 0, bench: 0, icon: 44 },
  { id: 'suit2', name: 'Chitin Plates', group: 'suit', desc: '+35 health and 10% less damage.', cost: { chitin: 8, resin: 4, screws: 10 }, credits: 0, bench: 1, needs: 'suit1', icon: 44 },
  { id: 'suit3', name: 'Alloy Weave', group: 'suit', desc: '+45 health and a further 12% less damage.', cost: { alloy: 5, cloth: 8, rift: 2 }, credits: 0, bench: 2, needs: 'suit2', icon: 44 },
  { id: 'cap1', name: 'Bigger Capacitor', group: 'suit', desc: '+30 energy.', cost: { battery: 4, copper: 5 }, credits: 0, bench: 0, icon: 56 },
  { id: 'cap2', name: 'Resonant Capacitor', group: 'suit', desc: '+40 energy and faster recovery.', cost: { battery: 6, rift: 2, circuit: 2 }, credits: 0, bench: 2, needs: 'cap1', icon: 56 },
  { id: 'field1', name: 'Tuned Field', group: 'suit', desc: 'Forcefield drains a third less, perfect blocks are easier.', cost: { lens: 3, frost: 3, circuit: 1 }, credits: 0, bench: 1, icon: 55 },
  { id: 'bench1', name: 'Solid Bench', group: 'garage', desc: 'Unlocks better weapons and parts.', cost: { screws: 20, scrap: 8, copper: 4 }, credits: 60, bench: 0, icon: 0 },
  { id: 'bench2', name: 'Powered Bench', group: 'garage', desc: 'Unlocks advanced weapons and upgrades.', cost: { circuit: 4, alloy: 2, battery: 4 }, credits: 180, bench: 1, needs: 'bench1', icon: 0 },
  { id: 'bench3', name: 'Rift Bench', group: 'garage', desc: 'Lets you work with null shards.', cost: { rift: 6, alloy: 4, ink: 2 }, credits: 350, bench: 2, needs: 'bench2', icon: 0 },
  { id: 'locker', name: 'Second Locker', group: 'garage', desc: 'Doubles storage in the garage.', cost: { scrap: 10, screws: 16 }, credits: 40, bench: 0, icon: 1 },
];
export const UPGRADE: Record<string, UpgradeDef> = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
