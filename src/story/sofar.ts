// The story so far, for anybody who put the game down for a month. Only ever says what the player has already seen.
import type { Save } from '../game/state.ts';

export function soFar(s: Save): { title: string; text: string }[] {
  const q = s.story, A = s.act, out: { title: string; text: string }[] = [], add = (title: string, text: string) => out.push({ title, text });
  if (!q.gun) return out;
  add('The ring', 'You spent fourteen months building a ring in your garage that opens doors to other worlds. The night it worked, a man in a grey coat stepped out and killed your dog, Biscuit. He knew the secret knock you used to call her. You made a portal gun from what was left, and his trail led to world 3.');
  if (q.citadel) add('Hollowmere', 'In world 3, a snowy village, Doctor Ilse Maren told you she’d stitched the man up last autumn. She gave you a sample of his blood and the keycard he left behind. It opens the Citadel.');
  else if (A >= 1) add('Hollowmere', 'World 3 is a snowy village. The man in grey came here last autumn, bleeding, and the doctor treated him.');
  if (q.nine) add('The Citadel', 'The Citadel is a city in between worlds, where travellers sign in. The registrar’s plate read your hand as his. He kept going back to three worlds: Cinder Key, 47. Moss Choir, 112. Halden, 808.');
  if (q.digit2) add('Cinder Key', 'He had sold a gate to Marrow Vance, who runs the town. Vance’s ledger gave you a digit of his home number.');
  if (q.digit3) add('Moss Choir', 'He built the box in the temple that takes the singers’ voices, to stop something huge under the moss from hearing them.');
  if (q.digit4) add('Halden', 'Here he met a dog called Crumb and let her live. Nine days later, everybody in town had lost their voice. The first was the man who sold him a pear.');
  if (q.blood) add('The blood', 'Ixi put his blood beside yours. They match. The man in grey is you, from another world, about twenty years older.');
  if (q.benchTalk) add('The man in grey', 'He was waiting at your workbench. In his world, Biscuit ran through the ring, and a week later something came back wearing her. It took every voice he knew. So he goes from garage to garage and stops her before she can cross. You were number 412.');
  if (q.quietDone) add('The Quiet', 'The thing that takes voices came for Hollowmere. You and Doctor Maren drove it off by getting the whole village to make a noise. It lets go when people answer each other.');
  if (q.route) add('Juno', `Juno Azar used to travel with him. Her recordings prove he’s the one carrying the Quiet from world to world, without knowing it. His home is Seed Zero, number ${s.zero}. Somebody has to shut the door there: one person from the inside, or six friends in six different worlds.`);
  if (q.ending) add('Seed Zero', q.ending === 'answered' ? `Six friends in six worlds held the line, the door closed, and nobody had to stay behind.${q.greyHome ? ' Grey came home with you. He sleeps on your sofa, and writes to the people he hurt.' : ''}` : q.ending === 'walk' ? 'When Grey understood what he’d done, he stayed inside to hold the door shut. You brought home his list of every Biscuit.' : 'You went inside and held the door shut yourself, for 413 days, until somebody found you.');
  if (q.relight) add('Since then', `Towns the Quiet silenced are ringing again. Take an Anchor Kit to each one and guard its light until somebody answers.${s.lit.length ? ` ${s.lit.length === 1 ? 'One town has' : `${s.lit.length} towns have`} answered so far.` : ''}`);
  return out;
}
