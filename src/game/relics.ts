// Finding relics and wearing them.
import { Rng, hash32 } from '../engine/rng.ts';
import { RELIC, RELICS, WORN } from '../content/relics.ts';
import { ORIGIN } from '../content/legends.ts';
import { G } from './game.ts';
import * as S from './state.ts';

export async function giveRelic(id: string): Promise<void> {
  const s = G.save, r = RELIC[id]!;
  if (s.relics.includes(id)) return;
  s.relics.push(id);
  const on = s.worn.length < WORN;
  if (on) s.worn.push(id);
  if (ORIGIN[id]) S.note(s, 'origins', id);
  S.retune(s);
  G.player.maxHp = S.maxHp(s);
  G.sfx('level');
  G.ui.banner(r.name, r.desc);
  G.addFx({ sprite: `icons_${64 + r.icon}`, x: G.player.x, y: G.player.y - 60, vy: -10, dur: 2.2, scale: 1.2 });
  await G.ui.say(null, `${r.name}. ${r.lore}`);
  if (!on) G.toast('Change worn relics in your notebook', 64 + r.icon);
}
/** The same spot always holds the same relic for this save, and never one you already own. */
export function pickRelic(...key: number[]): string | null {
  const left = RELICS.filter((r) => !G.save.relics.includes(r.id));
  if (!left.length) return null;
  return new Rng(key.reduce((a, b) => hash32(a, b), G.save.born | 0)).pick(left).id;
}
export function wear(id: string): void {
  const s = G.save, i = s.worn.indexOf(id);
  if (i >= 0) s.worn.splice(i, 1); else { if (s.worn.length >= WORN) s.worn.shift(); s.worn.push(id); }
  S.retune(s);
  G.player.maxHp = S.maxHp(s); G.player.hp = Math.min(G.player.hp, G.player.maxHp); s.energy = Math.min(s.energy, S.maxEnergy(s));
}
