// The garage, as it fills up. All of it is worked out from the save each time you walk in: nothing is placed, and nothing can be lost.
import { WEAPONS } from '../content/weapons.ts';
import { ORIGIN } from '../content/legends.ts';
import { hash32, hashStr } from '../engine/rng.ts';
import { audio } from '../engine/audio.ts';
import { dist } from '../engine/math.ts';
import { RADIO_AFTER } from '../content/evening.ts';
import { BASKET, BIOME_KEEP, COAT, CORNER, CORNER_TOP, JUKE_FIRST, KETTLE, KETTLE_FIRST, PHOTO, RADIO, RADIO_FIRST, TANK, TANK_BOOT, TRACE, WINDOW, WINDOW_FIRST, WORLD_KEEP, type Memento, type Sky } from '../content/home.ts';
import { PEG, ROPE } from '../content/company.ts';
import { RELIC } from '../content/relics.ts';
import { LOTS } from '../content/square.ts';
import type { Trait } from '../content/voices.ts';
import type { GameMap, Prop } from '../world/map.ts';
import { seedOf, type Secret } from '../world/profile.ts';
import { heard, mug } from './company.ts';
import { crewKey } from './crew.ts';
import { introduce, link, mapLine } from './lines.ts';
import { since, standing } from './deeds.ts';
import { G } from './game.ts';
import { propHooks } from './interact.ts';
import { refreshCrew } from './places.ts';
import { open as racked } from './route.ts';
import * as S from './state.ts';

/** What the player calls a world, or its own name if they never gave it one. */
export const called = (seed: number): string => G.save.worlds[seed]?.name || G.profile(seed).name;
const day = () => S.day(G.save);
/** One of several lines, and the same one all day. */
const today = (l: readonly string[], salt = 0): string => l[(day() + salt) % l.length]!;
const pickBy = (l: readonly string[], k: string): string => l[hash32(hashStr(k), 0x9a7e) % l.length]!;
const fill = (t: string, w: Record<string, string>) => t.replace(/\{(\w)\}/g, (_, k: string) => w[k] ?? '');

// ---- mementoes ------------------------------------------------------------------------------------------------
const gone = (s: S.Save, seed: number, id: string) => !!s.worlds[seed]?.people[id]?.dead || !!s.worlds[-2]?.people[`m${seed}_${id}`]?.dead;
const withYou = (s: S.Save, story: string) => s.crew.some((c) => c.story === story);
/** One for each story you have come through, and it looks the way that story went. */
export function mementoes(s: S.Save): Memento[] {
  const q = s.story, out: Memento[] = [], add = (id: string, art: number, name: string, note: string) => out.push({ id, art, name, note });
  if (q.boiler && q.pip) {
    if (q.pipHow === 'fear' && !q.pipSorry && !q.pipSnow) add('pip', 1, 'Red mitten', 'The thumb’s coming loose. It was by the landing at Hollowmere. You’ve not worked out how to give it back.');
    else add('pip', 0, 'Pip’s drawing', { bread: 'A door in the air with a sandwich coming out of it. It’s signed by Pip and by the sandwich.', paid: 'You and Pip, shaking hands. He’s given himself ten fingers so that everybody knows how much.', truth: q.pipSnow ? 'You, a door and a dog. One ear up. One ear down.' : 'You, a door and a dog with no ears yet. There’s an arrow. “ASK.”', fear: 'A boy with his mittens over his eyes. On the back, the same boy with them off.', none: 'Every window in Hollowmere with a face in it. In the middle, a hole in the air and your boots.' }[String(q.pipHow)] ?? 'The clinic with smoke coming out. You’re very small, in the corner. It says SECRET.');
  }
  if (q.rime) add('rime', 18, 'Rimeback’s small claw', 'The small one. It still drips when the kettle’s on.');
  if (q.tam) add('tam', 19, 'Tam’s whistle', 'He gave you the spare one. It’s for the fellow in your wall.');
  if (q.quietDone) add('clinic', 16, 'Clinic key', q.doorLost ? 'On a loop of bandage. “For next time,” says the label. Somebody’s crossed that out and written, “There won’t be one.”' : 'Dr. Maren says anybody who’s held that door doesn’t have to knock on it.');
  if (q.digit2) {
    if (q.vance === 'paid') add('vance', 3, 'Receipt', 'One ledger, 220 credits. Vance has written SOLD AS SEEN across the total.');
    else if (q.vance === 'bluff') add('vance', 4, 'Marked card', 'It was tucked in the ledger to keep your place. The man in grey still has excellent credit.');
    else if (q.vance === 'dead') add('vance', 2, 'Page from the ledger', 'The last page Vance wrote on. It stops halfway down.');
    else add('vance', 2, 'Page from the ledger', 'Vance tore it out for you himself. PAID, it says, in handwriting that won’t keep still.');
  }
  if (q.sablePage) add('quin', 2, 'Sable’s page', withYou(s, 'sable') ? 'QUIN, S. She’s seen where you keep it. She hasn’t asked for it back.' : 'QUIN, S. Four years of mooring fees. The thread’s still in the holes.');
  if (q.choir === 'third') add('choir', 6, 'Hymn sheet', 'Two parts. The tune’s written out in full. The bottom line just says “Hers”.');
  else if (q.choir === 'thessaly') add('choir', 8, 'Cracked bell', q.mother ? 'It hung by the temple door. It cracked on the night the ground breathed in.' : 'It hung by the temple door. They had to shout to be heard over the singing, so nobody needs it now.');
  else if (q.choir === 'oom') add('choir', 7, 'Spore jar', 'A present from Prior Oom. If you put your ear to the lid there’s somebody halfway through a verse.');
  if (q.blood) add('blood', 17, 'Ixi’s slide', 'Two drops on one slide. Ixi labelled it DUPLICATE. Then she rubbed it out and put your name, twice.');
  if (q.tape) {
    if (s.dog) add('halden', 9, 'Dented saucepan', 'Off the step at 808. Crumb carried it through the ring herself. It hit every stair in a house with no stairs.');
    else add('halden', 12, 'Copy of the tape', 'Two taps. One bark. You left her the saucepan.');
  }
  if (s.dog && s.act >= 4) add('slipper', 10, 'Chewed slipper', 'The heel’s gone. You’ve never owned slippers.');
  if (q.route) add('juno', 11, 'Blunt pencil and a card', gone(s, 2600, 'juno') ? '“Things we know because she checked.” There’s room left on the card.' : withYou(s, 'juno') ? 'The card says RETURN TO AZAR. She walks past it every day.' : 'Juno’s. The card says RETURN TO AZAR. You keep finding reasons to need it.');
  if (q.greyDead) add('button', 15, 'Coat button', 'It was on the step. Grey, four holes, a bit of thread. You’ve put it where you’ll have to look at it.');
  if (q.ending === 'walk') add('tin', 13, 'Tin of addresses', 'Four hundred and eleven, in order. You started with the one who wore a bell.');
  else if (q.greyHome) add('tin', 13, 'Tin of addresses', 'It lives next to the sofa now, open, with a pen in it.');
  const my = s.myst ?? {};
  if (my.corin?.done) add('corin', 122, 'The other cup', 'He carried it through eight worlds and never used it. He says it’s yours. It’s got a chip in it now, so he must have meant it.');
  if (my.village?.done) add('village', 75, 'Postcard of a gate', my.village.done === 'together' ? '“All through. Come for bread. O., P., F. and W.” There’s a fifth name in pencil.' : 'It’s from Wren. “They’ve all written back. Mr. Finch corrected my spelling.”');
  if (my.light?.done) add('light', 95, 'Drawing of a lighthouse', my.light.done === 'home' ? 'Nela did it. She’s put a ship in. She’s never had to draw one before, and it’s got too many windows.' : 'Nela did it from memory, from the boat. She’s left the lamp off.');
  if (my.other?.done) add('other', 77, 'Bald tennis ball', 'They posted it through your door. “One throw left in it,” says the label. You haven’t.');
  if (my.post?.done) add('post', 79, 'Bundle of letters', 'Six years of them, both ways, in one ribbon. You read them like they asked. They’re mostly about haddock.');
  if (q.ending === 'stay') add('nail', 35, 'Bent nail', 'It did four hundred and thirteen marks. It was quite a good nail when you started.');
  const odd = (id: Secret, k = 'sdone') => Number(s.worlds[seedOf(id)]?.flags[k] ?? 0);
  if (odd('one')) add('s.one', 63, 'A warm stone', 'It’s smiling. It wasn’t when you picked it up. It’s never quite gone cold.');
  if (odd('dogs')) add('s.dogs', 58, 'A dog lead', '“One, two, three, four, three, two, one, and home.” It’s chewed at the end you’re meant to hold.');
  if (odd('street')) add('s.street', 38, 'Tea towel', 'SOUVENIR OF THE SEASIDE. Maureen gave it to you. You’d given it to her.');
  if (odd('god')) add('s.god', 112, 'Small brass scissors', 'They cut a ribbon with them, for the pump. There’s a card. “With thanks, for the minute.”');
  if (odd('after')) add('s.after', 36, 'The old bulb', 'It doesn’t work. It did four hundred years. You didn’t like to throw it out.');
  if (odd('feast')) add('s.feast', 52, 'A commemorative biscuit', 'It’s got a bite out of it. It had a bite out of it when they gave it to you. That’s how the story goes.');
  for (const l of LOTS) if (s.lots?.[l.id]?.w === 'me') add('lot:' + l.id, l.art, l.name, l.note);
  return out;
}
const STORIED = new Set([3, 47, 112, 808, 2600]);
/** One thing from every place that would remember you, whether or not you would like it to. Newest first. */
export function souvenirs(s: S.Save): Memento[] {
  const l: { w: S.WorldDelta; k: keyof typeof WORLD_KEEP }[] = [];
  for (const w of Object.values(s.worlds)) {
    if (w.seed < 0 || w.seed === s.zero || STORIED.has(w.seed) && !s.lit.includes(w.seed)) continue;
    const D = w.deeds ?? [], st = standing(D), how = Object.values(w.disputes);
    const k = s.lit.includes(w.seed) ? 'lit' : st === 'feared' ? 'fear' : D.some((q) => q.k === 'kill') ? 'grave' : st === 'hero' ? 'hero' : how.includes('third') ? 'meal' : how.length ? 'feud' : undefined;
    if (k) l.push({ w, k });
  }
  return l.sort((a, b) => b.w.lastDay - a.w.lastDay || b.w.seed - a.w.seed).map(({ w, k }) => {
    const q = WORLD_KEEP[k], b = k === 'hero' ? BIOME_KEEP[G.profile(w.seed).biome] : undefined;
    return { id: `w:${w.seed}`, art: b?.[0] ?? q.art, name: b?.[1] ?? (q.name || 'Little wooden you'), note: fill(pickBy(q.note, `${w.seed}${k}`), { w: called(w.seed) }) };
  });
}
/** What the others have left lying about. */
export function traces(s: S.Save): Memento[] {
  return s.crew.filter((c) => !CORNER[c.story ?? '']).map((c) => { const t = TRACE[c.traits[0] as Trait] ?? TRACE.warm; return { id: `c:${crewKey(c)}`, art: t.art, name: t.name, note: fill(t.note[c.gift ? (c.told === 'b' ? 2 : 1) : 0]!, { n: c.name }) }; });
}
export const keeps = (s: S.Save): Memento[] => [...mementoes(s), ...souvenirs(s), ...traces(s)];

// ---- the display cabinet --------------------------------------------------------------------------------------------
/** Kinds of thing that can stand in the cabinet. Later finds only need a line here. */
export const SHOWN: Record<string, (s: S.Save, id: string) => { sprite: string; name: string; note: string } | undefined> = {
  r: (s, id) => { const q = RELIC[id]; return q && s.relics.includes(id) ? { sprite: `icons_${64 + q.icon}`, name: q.name, note: q.lore } : undefined; },
  w: (s, id) => { const w = WEAPONS[id], o = ORIGIN[id]; return w?.legend && o && s.weapons.some((q) => q.id === id) ? { sprite: `weapons_${w.icon}`, name: w.name, note: o.lore } : undefined; },
  k: (s, id) => { const q = keeps(s).find((x) => x.id === id); return q && { sprite: `keep_${q.art}`, name: q.name, note: q.note }; },
};
export const shown = (s: S.Save, key: string) => { const i = key.indexOf('.'); return SHOWN[key.slice(0, i)]?.(s, key.slice(i + 1)); };
export const showable = (s: S.Save): string[] => [...s.weapons.filter((w) => WEAPONS[w.id]?.legend).map((w) => `w.${w.id}`), ...s.relics.map((id) => `r.${id}`), ...mementoes(s).map((q) => `k.${q.id}`), ...souvenirs(s).map((q) => `k.${q.id}`)];
/** Puts it in or takes it out. False when there is no room. */
export function display(s: S.Save, key: string): boolean {
  const l = (s.show ??= []).filter((k) => shown(s, k)); s.show = l;
  if (l.includes(key)) { s.show = l.filter((k) => k !== key); return true; }
  if (l.length >= S.SHOW_MAX || !shown(s, key)) return false;
  l.push(key); return true;
}

// ---- the photographs ----------------------------------------------------------------------------------------------------
export interface Photo { key: string; seed: number; name: string; portrait: string; hue: number; job: string; line: string; dead: boolean; where: string }
/** Friends whose picture has its own story. */
const KNOWN: Record<string, (s: S.Save) => string> = {
  '3:ilse': (s) => (s.story.quietDone ? 'She’s holding a spanner the way other people hold a glass.' : s.story.boiler ? 'It’s the first time you’ve seen her with her sleeves up.' : 'You can see her breath. She wouldn’t stop working for it.'),
  '3:pip': (s) => (s.story.pipHow === 'fear' && !s.story.pipSorry ? 'He’s got his eyes shut. You asked him to smile and he did that.' : 'He moved. He’s in it twice. He says that’s the point.'),
  '3:tam': () => 'He’s knocking on the camera.',
  '3:bram': (s) => ({ theft: 'He let you take it. Then he counted his spoons.', fear: 'He’s looking just past you, at the road out.' }[String(s.story.bramEmber)] ?? 'He’s holding up a fish. He’s covering part of it with his thumb, so you know there’s more.'),
  '3:osk': () => 'She’s wearing three scarves. One of them belongs to whoever sits down next.',
  '47:vance': () => 'He insisted on being behind the desk. You can only see one of his hands.',
  '47:ruk': (s) => (s.story.vanceDead ? 'He’s got a watering can. He holds it like a baby.' : 'He’s standing in front of a door. You had to ask him to stop saying “no photographs”.'),
  '112:oom': (s) => (s.story.choir === 'oom' ? 'His mouth’s open. You can’t remember if he was singing.' : 'He’s conducting. It’s only the two of you there.'),
  '2600:juno': () => 'You gave her the camera first, so she could check it. This is the one she allowed.',
  '-1:dot': () => 'Next door’s kitchen. She’s talking. She talked through the whole roll.',
  '-1:greyman': () => 'You used the timer. You’re both in it. It took you a moment to work out which was which.',
  '-2:nine': () => 'Nine asked for a copy, and for a form to say so.',
  '-2:aurel': (s) => (s.myst?.post?.done === 'met' ? 'He’s in the middle of saying something. You can see her hand, taking the sugar away.' : 'He’s holding up an envelope. He wanted the stamp in.'),
  '-2:bettany': (s) => (s.myst?.post?.done === 'met' ? 'She told you she’d blinked. She made you do it again. She’s blinked.' : 'She’s by the post box, with one arm round it.'),
  '-2:ixi': () => 'Four eyes. You’ve only ever got three of them open at once.',
};
function lineFor(s: S.Save, o: S.Origin, m: S.PersonMem, name: string, job: string): string {
  const k = `${o.seed}:${o.id}`, D = s.worlds[o.seed]?.deeds ?? [], say = (q: keyof typeof PHOTO) => fill(pickBy(PHOTO[q], k + q), { n: name, j: job });
  if (m.dead) return say(D.some((q) => q.k === 'kill' && q.x === o.id) || k === '47:vance' ? 'mine' : 'dead');
  if (KNOWN[k]) return KNOWN[k]!(s);
  if (S.crewAt(s, o)) return say('crew');
  if (m.moved) return say('moved');
  if (S.tier(m) === 'hostile') return say('hostile');
  if (m.fear > 50) return say(m.silenced ? 'silenced' : 'scared');
  if (m.anchor) return say('anchor');
  if (m.sided) return say(m.sided);
  if (m.quest === 'done') return say('done');
  if (m.giftDay !== undefined) return say('gift');
  if (m.rel >= 55) return say('close');
  if (m.quest === 'failed') return say('failed');
  return m.silenced ? say('silenced') : say('met');
}
/** Everyone you have come to know, once each, wherever they are living now. */
export function album(s: S.Save): Photo[] {
  const seen = new Map<string, { o: S.Origin; m: S.PersonMem; c: { n: string; p: string; j: string; h?: number; w?: number } }>();
  for (const w of Object.values(s.worlds)) for (const [id, m] of Object.entries(w.people)) {
    if (!m.card || !m.met && !m.dead) continue;
    const o = S.origin(s, w.seed, id), k = `${o.seed}:${o.id}`, was = seen.get(k), home = o.seed === w.seed && o.id === id;
    if (was && !home) { if (m.dead && !was.m.dead) was.m = { ...was.m, dead: true }; continue; }
    seen.set(k, { o, m: was?.m.dead ? { ...m, dead: true } : m, c: JSON.parse(m.card) as { n: string; p: string; j: string; h?: number; w?: number } });
  }
  const crew = (o: S.Origin) => (S.crewAt(s, o) ? 1 : 0);
  return [...seen.entries()].sort(([a, x], [b, y]) => crew(y.o) - crew(x.o) || y.m.rel - x.m.rel || (a < b ? -1 : 1))
    .map(([key, { o, m, c }]) => ({ key, seed: o.seed, name: c.n, portrait: c.p, hue: Number(c.h) || 0, job: c.j, dead: !!m.dead, line: lineFor(s, o, m, c.n, c.j), where: (c.w ?? o.seed) >= 0 ? `${called(c.w ?? o.seed)} · ${c.w ?? o.seed}` : o.seed === -2 ? 'The Citadel' : 'Home' }));
}

// ---- weather -------------------------------------------------------------------------------------------------------------------
/** The same all of one day. It rained on the night it started, and it rains on the day it ends. */
export function skyOf(s: S.Save, d = S.day(s)): Sky {
  if (d === 0 || s.story.homeRain === d) return 'rain';
  const r = hash32(s.born, 0x5c1 + d) % 100;
  return r < 34 ? 'clear' : r < 52 ? 'cloud' : r < 76 ? 'rain' : r < 82 ? 'storm' : r < 91 ? 'fog' : 'snow';
}
const DARK: Record<Sky, number> = { clear: 0, cloud: 0.05, rain: 0.08, storm: 0.14, fog: 0.06, snow: 0.02 };
/** How much of the day is coming in: 0 at night, 1 at noon. */
export const daylight = (h: number): number => (h < 5 || h > 21 ? 0 : h < 8 ? (h - 5) / 3 : h > 17.5 ? (21 - h) / 3.5 : 1);
export function indoors(): { a: number; c: string } {
  const s = G.save, h = G.hour; if (!s.story.gun) return { a: 0.16, c: '18,10,34' };
  const l = daylight(h), dusk = h > 16.8 && h < 20.6;
  return { a: 0.05 + DARK[skyOf(s)] + (1 - l) * 0.34, c: dusk ? '58,22,46' : l < 0.4 ? '14,14,48' : '18,10,34' };
}
export const lampsOn = (): boolean => daylight(G.hour) < 0.75;

// ---- the room ---------------------------------------------------------------------------------------------------------------------
/** What the painter needs. Worked out once, when you walk in. */
export const room = { on: false, sky: 'clear' as Sky, shelf: [] as number[], wall: [] as number[], pins: [] as number[], fridge: -1, bench: [] as { art: number; x: number; y: number }[], faces: [] as string[], board: false, radio: false, flash: 0, show: [] as string[], fish: [] as string[], steam: 0, feed: 0, crowd: 0 };
let lamps: { p: Prop; r: number; c: string; dy: number }[] = [], kettle: Prop | undefined, thunder = 9;
function block(m: GameMap, x0: number, y0: number, x1: number, y1: number): void { for (let y = Math.floor(y0 / 16); y <= Math.floor((y1 - 1) / 16); y++) for (let x = Math.floor(x0 / 16); x <= Math.floor((x1 - 1) / 16); x++) { const cx = x * 16 + 8, cy = y * 16 + 8; if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) m.solid[y * m.w * 2 + x] = 1; } }
const thing = (m: GameMap, tag: string, label: string, sprite: string, x: number, y: number, scale: number, o: Partial<Prop> = {}) => m.add({ sprite, x, y, bw: 0, bh: 0, kind: 'use', tag, label, scale, ...o });
/** Furniture with a lamp in it: lit from teatime. */
const lamp = (p: Prop, r: number, c: string, dy: number, always = false) => { if (always) p.light = { r, c, dy }; else lamps.push({ p, r, c, dy }); };
export function dressHome(m: GameMap): void {
  const s = G.save, q = s.story;
  Object.assign(room, { on: !!q.gun, sky: skyOf(s), shelf: [], wall: [], pins: [], fridge: -1, bench: [], faces: [], board: false, radio: false, show: [], fish: [], steam: 0, feed: 0, crowd: 0 });
  lamps = []; kettle = undefined;
  if (!q.gun) return;
  const win = m.add({ sprite: '', x: s.up.jukebox ? 274 : 298, y: s.up.jukebox ? 112 : 104, bw: 0, bh: 0, kind: 'use', tag: 'window', label: 'Window' });
  // Mementoes have a place of their own. Whatever is left goes on the shelves with the souvenirs.
  const M = mementoes(s), at = new Map(M.map((x) => [x.id, x.art])), put = (id: string, x: number, y: number) => { const a = at.get(id); if (a !== undefined) { room.bench.push({ art: a, x, y }); at.delete(id); } };
  if (at.has('pip')) { room.fridge = at.get('pip')!; at.delete('pip'); }
  for (const id of ['quin', 'vance']) if (at.has(id)) { room.pins.push(at.get(id)!); at.delete(id); }
  put('blood', 199, 78); put('juno', 134, 92); put('halden', 372, 344); put('slipper', 462, 352); put('tin', 22, 268);
  room.shelf = [...at.values(), ...souvenirs(s).map((x) => x.art)].slice(0, 11);
  const T = traces(s); room.wall = T.map((x) => x.art);
  const photos = album(s).filter((p) => p.seed !== -1);
  if (photos.length >= 3) { room.board = true; room.faces = photos.slice(0, 9).map((p) => p.portrait); thing(m, 'photos', 'Photographs', '', 38, 184, 1); }
  // The kettle, the wireless and the fridge.
  if (q.dotHere) kettle = thing(m, 'kettle', 'Kettle', 'pr_home_5', 449, 172, 0.62, { x: 449, y: 172 });
  room.radio = !!q.tape;
  if (room.radio || room.fridge >= 0) m.add({ sprite: '', x: 482, y: 132, bw: 0, bh: 0, kind: 'use', tag: 'fridge', label: room.fridge >= 0 ? 'Fridge' : 'Radio' });
  // Four people who have a corner, and a mark on it for what the two of you did.
  const corner = (story: string, sprite: string, x: number, y: number, k: number, tx: number, ty: number, solid?: [number, number, number, number]) => {
    const c = s.crew.find((z) => z.story === story); if (!c) return undefined;
    // Before 1.2 they may have had somebody else's errand. It leaves the mark that errand leaves.
    const top = !c.gift ? -1 : c.named ? CORNER_TOP[story]![c.told ?? 'a'] : (TRACE[c.traits[0] as Trait] ?? TRACE.warm).art;
    const p = thing(m, `corner:${story}`, CORNER[story]!.name, sprite, x, y, k, top >= 0 ? { over: [{ s: `keep_${top}`, dx: tx, dy: ty, k: 0.5 }] } : {});
    const cup = mug(s); if (cup?.corner === story) (p.over ??= []).push({ s: 'keep_14', dx: ({ runa: -14, sable: -12, thessaly: 24, juno: -13 } as Record<string, number>)[story]!, dy: ({ runa: -4, sable: -21, thessaly: -2, juno: -14 } as Record<string, number>)[story]!, k: 0.4 });
    if (story === 'runa' && heard(s, 'runa+crumb.2')) (p.over ??= []).push({ s: 'keep_58', dx: 2, dy: -3, k: 0.4 });
    if (solid) block(m, ...solid); return p;
  };
  corner('runa', 'pr_home_7', 484, 236, 0.72, 13, -22);
  const chest = corner('sable', 'pr_home_8', 64, 360, 0.72, 12, -22, [44, 344, 88, 366]); if (chest) lamp(chest, 60, '#ffc36b', -32);
  corner('thessaly', 'pr_home_9', 104, 152, 0.74, 14, -30, [98, 138, 112, 154]);
  const reel = corner('juno', 'pr_home_10', 324, 366, 0.74, 9, -14, [308, 350, 340, 368]); if (reel) reel.light = { r: 24, c: '#ff8a5a', dy: -24 };
  if (s.act >= 1) thing(m, 'basket', 'Biscuit’s things', 'pr_home_13', 446, 306, 0.62);
  if (q.greyHome) thing(m, 'coat', 'Folded blanket', 'pr_home_12', 170, 266, 0.56);
  if (s.crew.length >= 2) m.add({ sprite: 'pr_home_15', x: 300, y: 288, bw: 0, bh: 0, kind: 'deco', floor: true });
  if (T.length > 4 || s.crew.length >= 3) { const t = m.add({ sprite: 'pr_home_14', x: 213, y: 282, bw: 0, bh: 0, kind: 'deco', scale: 0.66 }); block(m, 200, 268, 226, 284); lamp(t, 88, '#ffc36b', -34); }
  // Three things to save up for.
  if (s.up.jukebox) { const j = thing(m, 'jukebox', 'Jukebox', 'pr_home_1', 297, 116, 0.68); block(m, 284, 96, 312, 118); lamp(j, 54, '#ff9ad0', -22, true); }
  if (s.up.tank) { const t = thing(m, 'tank', 'Aquarium', 'pr_home_2', 164, 212, 1); block(m, 142, 194, 186, 212); lamp(t, 62, '#7fe8ff', -32, true); room.fish = Object.keys(s.codex.fish).filter((k) => s.codex.fish[k]! > 0); }
  if (s.up.cabinet) { const c = thing(m, 'cabinet', 'Display cabinet', 'pr_home_3', 182, 364, 1); block(m, 160, 346, 204, 368); lamp(c, 60, '#ffd98a', -34, true); room.show = (s.show ?? []).filter((k) => shown(s, k)).map((k) => shown(s, k)!.sprite); }
  if (q.lines === 3) { const l = thing(m, 'mapoflights', 'Map of lights', 'pr_life_7', 125, 366, 0.86); block(m, 102, 350, 148, 370); l.light = { r: 34 + Math.min(40, s.lit.length * 2), c: '#ffcf7a', dy: -26 }; }
  // The rack of cards, once Linnet has somebody worth sending them to.
  if (racked(s)) { thing(m, 'rack', 'Card rack', '', 410, 184, 1, s.story.routes ? {} : { light: { r: 40, c: '#ffd98a', dy: -24, flicker: true } }); block(m, 400, 176, 420, 185); }
  // Daylight falls in under the window.
  const l = daylight(G.hour); if (l > 0.2) win.light = { r: 40 + l * 70, c: room.sky === 'clear' ? '#fff0c8' : '#cfdcea', dy: -40 };
  setLamps();
}
function setLamps(): void { const on = lampsOn(); for (const q of lamps) q.p.light = on ? { r: q.r, c: q.c, dy: q.dy } : undefined; }
/** The sounds of the room, for as long as you are in it. */
export function sounds(): void { const s = G.save, h = !!s.story.gun && G.kind === 'garage'; audio.air(h ? { rain: room.sky === 'rain' ? 0.5 : room.sky === 'storm' ? 0.75 : 0, radio: room.radio && !s.story.radioOff && !room.crowd, crowd: room.crowd } : {}); }
/** The tune you left on, or the one the room has always had. */
export function homeTune(): void {
  const s = G.save, n = Number(s.story.juke ?? -1);
  if (s.up.jukebox && n >= 0 && s.worlds[n] && !(s.act === 3 && s.story.blood && !s.story.benchTalk)) audio.play(G.profile(n).biome, n); else audio.play('garage');
}

function tick(dt: number): void {
  if (G.kind !== 'garage' || !room.on) return;
  setLamps(); room.flash = Math.max(0, room.flash - dt * 2.4); room.feed = Math.max(0, room.feed - dt);
  if (room.sky === 'storm' && (thunder -= dt) < 0) { thunder = 14 + Math.random() * 26; if (!G.busy) { room.flash = 1; audio.sfx('thunder', 0.7); } }
  if (kettle && room.steam > 0) { room.steam -= dt; if (Math.random() < dt * 9) G.addFx({ sprite: 'fx_13', x: kettle.x - 8, y: kettle.y - 30, vx: -3, vy: -14, dur: 1.1, scale: 0.08, grow: 0.2 }); }
  if (G.save.dog && !G.busy) { const h = G.hour, d = G.actors.find((a) => a.sprite === 'crumb'); if (d && d.still && !d.bubble && (h >= 21 || h < 7) && dist(d.x, d.y, G.player.x, G.player.y) > 40 && Math.random() < dt * 0.25) G.float(d.x + 8, d.y - 26, 'z', '#cfe0ff'); }
}
const tell = (t: string) => G.ui.say(null, t);
/** Said the first time, then never again. */
const once = async (k: string, t: string): Promise<boolean> => { if (G.save.story[k]) return false; G.save.story[k] = 1; await tell(t); return true; };
async function use(p: Prop): Promise<boolean> {
  const s = G.save, q = s.story, tag = p.tag ?? '', dark = daylight(G.hour) < 0.25;
  if (tag.startsWith('corner:')) {
    const id = tag.slice(7), k = CORNER[id]!, c = s.crew.find((z) => z.story === id), l = !c?.gift ? k.look : c.named ? (c.told === 'b' ? k.b : k.a) : [fill((TRACE[c.traits[0] as Trait] ?? TRACE.warm).note[c.told === 'b' ? 2 : 1], { n: c.name })];
    await tell(today(c?.gift && (day() + 1) % 3 === 0 ? k.look : l, tag.length));
    const cup = mug(s); if (cup?.corner === id) await tell(cup.note); else if (id === 'runa' && s.dog && heard(s, 'runa+crumb.2')) await tell(PEG);
    return true;
  }
  switch (tag) {
    case 'window': if (!(await once('hWindow', WINDOW_FIRST))) await tell(today(WINDOW[room.sky][dark ? 'night' : 'day'])); return true;
    case 'photos': await G.ui.open('photos'); return true;
    case 'kettle': {
      G.sfx('kettle'); room.steam = 7;
      if (await once('hKettle', KETTLE_FIRST)) return true;
      const here = [...s.crew.map((c) => c.story ?? '').filter((k) => KETTLE[k]), ...(q.greyHome ? ['greyman'] : []), ...(s.dog ? ['crumb'] : []), ...(s.crew.length >= 3 ? ['crew'] : [])];
      await tell(today(KETTLE[here.length ? here[day() % here.length]! : 'nobody']!, 1)); return true;
    }
    case 'fridge': {
      const draw = mementoes(s).find((x) => x.id === 'pip'), look = () => tell(draw!.note), on = !q.radioOff;
      const wireless = async () => { if (on && await once('hRadio', RADIO_FIRST)) return; await tell(on ? today(q.airDone ? [...RADIO, ...RADIO_AFTER] : RADIO) : 'It’s off. You can hear the fridge.'); };
      if (draw && !room.radio) { await look(); return true; }
      const k = await G.ui.choose([{ t: draw ? draw.name : 'Listen for a bit', tag: draw ? 'heart' : 'talk' }, ...(draw ? [{ t: 'Listen to the radio', tag: 'talk' }] : []), { t: on ? 'Turn the radio off' : 'Turn the radio on', tag: 'side' }, { t: 'Leave it', tag: 'bye' }], 'Fridge');
      const n = draw ? k : k + 1;
      if (n === 0) await look(); else if (n === 1) await wireless(); else if (n === 2) { if (on) q.radioOff = 1; else delete q.radioOff; G.sfx('ui'); sounds(); }
      return true;
    }
    case 'basket': await tell(today(s.dog ? BASKET.crumb : BASKET.alone)); if (s.dog && heard(s, 'sable+crumb.1')) await tell(ROPE); return true;
    case 'coat': await tell(today(COAT)); return true;
    case 'jukebox': await once('hJuke', JUKE_FIRST); await G.ui.open('jukebox'); return true;
    case 'tank': if (!room.fish.length) { await tell('Water, weed and a stone. All it needs is somebody to live in it.'); return true; } await G.ui.open('tank'); return true;
    case 'mapoflights': for (let told = false; ;) { if (!told) { told = true; await tell(mapLine()); } const j = await G.ui.open('lights') as [number, number] | null | undefined; if (!j) { enterAgain(); return true; } if (link(j[0], j[1])) { G.persist(); await introduce(j[0], j[1]); } }
    case 'cabinet': await G.ui.open('cabinet'); enterAgain(); return true;
    default: return false;
  }
}
/** Looks at the room again without moving anybody. */
export function enterAgain(): void { if (G.kind === 'garage') refreshCrew(); }
export const tankLine = (): string => (room.fish.includes('boot') && day() % 2 ? TANK_BOOT : today(TANK));
export function initHome(): void {
  G.hooks.tick.push(tick);
  G.hooks.end.push(() => { lamps = []; kettle = undefined; thunder = 9; room.on = false; room.flash = room.steam = room.feed = 0; audio.air({}); });
  propHooks.push(async (p) => (G.kind === 'garage' && G.save.story.gun ? use(p) : false));
}
