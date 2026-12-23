// What is under the stairs depends on what is on top of them.
import type { Biome, WorldProfile } from './profile.ts';

export type Theme = 'deep' | 'ice' | 'fire' | 'water' | 'roots' | 'works' | 'crypt' | 'loft';
export interface ThemeDef { id: Theme; name: string; line: string; glow: string; lamp: string; dark: number; door?: string; rule: string; wild: string[]; bosses: string[]; song: string }
export const THEMES: Record<Theme, ThemeDef> = {
  deep: { id: 'deep', name: 'The Underway', line: 'One stair beneath a thousand skies', glow: '#4fe8d0', lamp: '#ff9a4a', dark: 0.6, rule: '', wild: [], bosses: [], song: 'deep' },
  ice: { id: 'ice', name: 'The Cold Store', line: 'Stand by a fire now and then', glow: '#8fd8ff', lamp: '#ffb45e', dark: 0.42, door: 'lm_v_dig_ice', rule: 'The cold gets into you. Fires let it out again.', wild: ['icegolem', 'frostcrab'], bosses: ['rimeback', 'clockwork'], song: 'frost' },
  fire: { id: 'fire', name: 'The Foundry', line: 'Mind the third beat', glow: '#ff8a3a', lamp: '#ff7a3a', dark: 0.5, door: 'lm_v_dig_fire', rule: 'It runs on a count of four. On four, get off the hot floor.', wild: ['slagbeetle', 'cinderhound'], bosses: ['slagking', 'clockwork'], song: 'ash' },
  water: { id: 'water', name: 'The Low Rooms', line: 'The tide has a key', glow: '#5fd8e8', lamp: '#7ff0c0', dark: 0.5, door: 'lm_v_dig_water', rule: 'The tide comes in. While it’s in, everything’s wet and so are you.', wild: ['tidecrab', 'eel'], bosses: ['anchorcrab', 'leviathan'], song: 'drowned' },
  roots: { id: 'roots', name: 'The Root Floor', line: 'Walk, and they’ll sleep', glow: '#9fe870', lamp: '#ffd36b', dark: 0.48, door: 'lm_v_dig_roots', rule: 'They’re asleep. Running wakes them, and so does fighting.', wild: ['golem', 'lurker'], bosses: ['colossus', 'choirmother', 'honeyqueen'], song: 'verdant' },
  works: { id: 'works', name: 'The Works', line: 'Property of a company nobody can name', glow: '#ffd75e', lamp: '#ff6a4a', dark: 0.55, door: 'lm_v_dig_works', rule: 'The lamps look both ways. Stay out of the beam, or meet the staff.', wild: ['drone', 'gearling'], bosses: ['warden', 'mascot', 'clockwork'], song: 'city' },
  crypt: { id: 'crypt', name: 'The Quiet Neighbours', line: 'Most of them only get up once', glow: '#c79bff', lamp: '#ffb45e', dark: 0.62, door: 'lm_v_dig_crypt', rule: 'What dies down here gets up again, once. Burn it, or shatter it, and it won’t.', wild: ['skelhound', 'ribspider'], bosses: ['ossuary', 'onilord'], song: 'bone' },
  loft: { id: 'loft', name: 'The Upstairs', line: 'The stairs go down. You come out higher', glow: '#9fd8ff', lamp: '#ffe9a8', dark: 0.12, door: 'lm_v_dig_loft', rule: 'The wind has opinions. Lean, or hold on to something.', wild: ['griffling', 'wisp'], bosses: ['stormroc', 'mirror'], song: 'sky' },
};
const OF: Partial<Record<Biome, Theme>> = { frost: 'ice', crystal: 'ice', ash: 'fire', glass: 'fire', drowned: 'water', reef: 'water', verdant: 'roots', fungal: 'roots', bloom: 'roots', city: 'works', neon: 'works', bone: 'crypt', autumn: 'crypt', sky: 'loft' };
/** The written worlds keep the cellars they were written with. */
export const themeOf = (p: WorldProfile): ThemeDef => THEMES[p.authored || p.secret || p.rare ? 'deep' : OF[p.biome] ?? 'deep'];
