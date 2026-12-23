// Handing over something with a history.
import { ORIGIN } from '../content/legends.ts';
import { WEAPONS } from '../content/weapons.ts';
import { G } from './game.ts';
import * as S from './state.ts';

/** A weapon that is only ever given. It comes well kept, and the bench can still improve it. */
export async function grantLegend(id: string, mk = 3): Promise<void> {
  const s = G.save, w = WEAPONS[id]!, o = ORIGIN[id]!;
  if (s.weapons.some((q) => q.id === id)) return;
  S.addWeapon(s, id, mk); S.note(s, 'origins', id);
  G.sfx('level'); G.ui.banner(w.name, w.desc); G.addFx({ sprite: `weapons_${w.icon}`, x: G.player.x, y: G.player.y - 60, vy: -10, dur: 2.2, scale: 1 });
  await G.ui.say(null, `${w.name}. ${o.lore}`);
  if (!s.hands.includes(id)) G.toast('Ready it at the case in the garage', 48);
}
