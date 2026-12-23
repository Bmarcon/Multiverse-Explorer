// What you have found out about each of them. The first line is what anybody would say. The rest is worked out from what they
// really do, so that a page in the codex can never be wrong about a fight.
import { ENEMIES, type EnemyDef } from './enemies.ts';
import { ITEMS } from './items.ts';

const LOOK: Record<string, string> = {
  frostcrab: 'It’s wearing a drift. Tap the snow and see what stands up.', wolf: 'It isn’t howling at you. It’s telling the others where you are.', wisp: 'A cold spot that’s learned to follow people.',
  slagbeetle: 'You can cook an egg on it. It resents this.', cinderhound: 'It fetches. It just doesn’t let go of what it’s fetched.', ashbat: 'Sounds like somebody shaking out a coat.',
  lurker: 'It was a hedge a second ago.', golem: 'There’s a bird’s nest on its left shoulder. It’s very careful of that side.', boar: 'All of the thorns point forwards. So does the rest of it.',
  puffer: 'Don’t pop it. Somebody always pops it.', slime: 'There’s a whole skeleton in there, and it isn’t the slime’s.', scorpion: 'You can see right through it, which is how it gets so close.',
  skimmer: 'It never quite touches the ground. It hasn’t got the patience.', tidecrab: 'It moves sideways until it’s decided about you.', eel: 'Swims through air. Nobody’s told it.',
  sentinel: 'It was guarding something. It’s forgotten what, and it’s stayed on.', stag: 'Every point throws a different colour. It knows how good it looks.', drone: 'Still doing deliveries. It’s run out of parcels.',
  turret: 'It’s bolted down. It’s been thinking about that.', icegolem: 'Creaks like a pond with somebody on it.', jelly: 'It drifts at you as though it’s an accident.', worm: 'The sand goes up, then the sand comes down. Be somewhere else in between.',
  hounder: 'It’s got a name on its collar. It’s a part number.', adbot: 'You’ve been selected. You’ve been selected quite hard.', angler: 'It’s a lovely warm light. There’s a mouth behind it.', urchin: 'It’s learned to walk. It hasn’t learned to stop.',
  kitsune: 'It lets you see one tail. It’s got more.', chochin: 'Somebody forgot to blow it out. A hundred years ago.', griffling: 'It’s only young. It’s got its mother’s temper.', cloudram: 'You can hear the weather in it.',
  beeknight: 'It bows first. It’s the only one here that does.', flytrap: 'It’s got a face, if you’re not fussy.', skelhound: 'It’s buried itself several times. It keeps getting dug up.', ribspider: 'Those aren’t its ribs.',
  shadeling: 'It’s about the size of a child. Try not to think about that.', shade: 'The sound goes first. Then there it is.', hushhound: 'It runs without any footsteps.',
  rimeback: 'The hill’s breathing.', choirmother: 'She’s holding a note. She’s been holding it for as long as there’s been anybody to hear.', warden: 'It’s got a list of visiting hours. It’s never had a visitor.', wyrm: 'The desert folds up, and looks at you.',
  colossus: 'There’s a path worn round its feet. People used to come here on Sundays.', slagking: 'It’s got a crown. It’s melted into place.', anchorcrab: 'It’s moored to itself.', mascot: 'It waves. It’s been waving for nine years, and nobody’s come in.',
  leviathan: 'It’s much too big for the water it’s in.', stormroc: 'When the shadow gets here it’s already too late to look up.', honeyqueen: 'She’s very polite. It’s the others you want to listen to.', onilord: 'Every leaf on the ground is one he’s cut.',
  ossuary: 'He’s made of everybody he’s ever ruled.', clockwork: 'It’s done its rounds every night since the building fell down.', mirror: 'You’ve seen that coat somewhere.',
};
export const LEAVES: Record<string, string> = { burn: 'burning', chill: 'chilled and slow', shock: 'shocked', poison: 'poisoned', hush: 'hushed' };
const COMES: Record<EnemyDef['ai'], string> = {
  melee: 'Walks up close and swings in front of it.', charger: 'Picks a line, and runs down it.', ranged: 'Keeps its distance and shoots.', flyer: 'Hovers in close and swipes in front of it.', turret: 'Never moves. Shoots at whatever it can see.',
  lobber: 'Throws to where you’re heading. Get right up close and it lashes out all round instead.', boss: 'Changes what it does halfway through, when it’s hurt.',
};
const WORKS: Record<EnemyDef['ai'], string> = {
  melee: 'It has to stop to swing. Step out of the cone, then hit it.', charger: 'Wait for the line, and step sideways. A pinned one can’t run at all.', ranged: 'It has to see you. Put a wall in the way, or come round the side of it.', flyer: 'It lands nothing it hasn’t shown you first. Let it swipe, then answer.',
  turret: 'It has to see you, too. Go from wall to wall.', lobber: 'The circle shows where it’ll land. Keep walking, and it’s always behind you.', boss: 'Hit it hard in the first half of a wind-up and it loses its place.',
};
const DEAL: Record<string, string> = { slam: 'hits the ground round it', charge: 'charges', rain: 'brings things down on you', wave: 'sends a ring out along the ground', summon: 'calls for help', volley: 'throws a fan of shots', ring: 'shoots in every direction', beam: 'draws a line and burns it', burst: 'shoots in quick bursts', orb: 'lets go of something slow and heavy', combo: 'swings more than once', roll: 'rolls away', bombs: 'leaves bombs', pools: 'leaves pools', blink: 'isn’t where it was', spiral: 'shoots in a spiral', cross: 'cuts a cross through the room', thunder: 'calls down lightning', pen: 'fences you in' };
/** How many it takes to notice something. Juno only needs to look. */
export const LEARN = { carries: 3, shrugs: 8, master: 25 };
export interface Page { name: string; look: string; comes: string; leaves?: string; carries?: string; shrugs?: string; works?: string; reading?: string; more?: string }
const list = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`), secs = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
export function shrugs(e: EnemyDef): string {
  const l: string[] = [];
  if (e.boss) l.push('Burning, chill and the rest wear off it in half the time.', 'It’s too big to fold away.');
  else if (e.r > 15) l.push('It hardly moves, however hard you hit it.'); else if (!e.speed) l.push('It can’t be chased off, and there’s nothing to slow down.');
  if (e.hush) l.push('Hush doesn’t bother it. It’s made of it.');
  return l.join(' ') || 'Nothing much. Everything you’ve tried has worked.';
}
/** `n` is how many you have beaten. `read` is whether Juno has had a look at one. */
export function page(id: string, n: number, read: boolean, deck?: { near: string[]; far: string[]; rage: string[] }): Page | undefined {
  const e = ENEMIES[id]; if (!e || !n && !read) return undefined;
  const all = read || !!e.boss, p: Page = { name: e.name, look: LOOK[id] ?? '', comes: COMES[e.ai] };
  if (deck) p.comes = `${[['Up close it', deck.near], ['Further off it', deck.far], ['When it’s hurt it', deck.rage]].map(([a, l]) => `${a as string} ${list([...new Set(l as string[])].map((k) => DEAL[k] ?? k))}`).join('. ')}.`;
  if (e.status) p.leaves = `Can leave you ${LEAVES[e.status[0]]}.`;
  if (n >= LEARN.carries || n && e.boss) p.carries = `${list(e.drops.map(([k]) => ITEMS[k]!.name))}.`;
  if (n >= LEARN.shrugs || all) { p.shrugs = shrugs(e); p.works = WORKS[e.ai]; }
  if (read) p.reading = e.boss ? `About ${secs(e.wind)} seconds of warning. When it’s below half it’s quicker, so don’t learn the rhythm too well.` : `${secs(e.wind)} seconds of warning, and at least ${secs(e.cd * 0.8 + 0.35)} before it can do it again. That’s your turn.`;
  if (!e.boss && n < LEARN.master) p.more = n < LEARN.carries && !read ? 'You’ve hardly met.' : n < LEARN.shrugs && !read ? 'You’re starting to know them.' : `${LEARN.master - n} more and you’ll know them well enough to hit 8% harder.`;
  else if (!e.boss) p.more = 'You know them well. You hit them 8% harder.';
  return p;
}
export const LOOKS = LOOK, DEALS = DEAL;
