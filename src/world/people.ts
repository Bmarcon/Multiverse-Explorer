import { Rng, hash32 } from '../engine/rng.ts';
import { GIFTS } from '../content/items.ts';
import { DISPUTES, JOBS, NAMES, PITCH, SPARE_NAMES, TRAITS, type Trait } from '../content/voices.ts';
import { ENEMIES } from '../content/enemies.ts';
import type { GameMap } from './map.ts';
import { BIOME_INFO, findRaw, findSeed, odd, profile, type Species, type TipQuery, type WorldProfile } from './profile.ts';

export type TieKind = 'family' | 'friend' | 'rival' | 'owes' | 'sweet';
export interface Tie { to: string; kind: TieKind }
export type QuestKind = 'fetch' | 'hunt' | 'deliver' | 'find' | 'clear' | 'courier' | 'thief';
export interface QuestSeed { kind: QuestKind; item?: string; n?: number; enemy?: string; to?: string; poi?: string; seed?: number; suspects?: string[]; culprit?: string }
export interface Tip { kind: 'seed' | 'grey' | 'lore' | 'poi'; seed?: number; text: string; need: number; price: number; poi?: string }
export interface Person {
  id: string; name: string; species: Species; sprite: string; portrait: string; job: string;
  traits: [Trait, Trait]; danger: number; home: number; x: number; y: number;
  ties: Tie[]; likes: string[]; pitch: number; tip: Tip; quest?: QuestSeed; trades: boolean; canJoin: boolean; dispute?: { id: string; side: 'a' | 'b'; other: string };
  story?: string; hue?: number; still?: boolean; title?: string; indoors?: boolean; quiet?: boolean; greet?: string[];
  /** Somebody met away from home, and where they are remembered. */
  from?: { seed: number; id: string };
}
const SPRITES: Record<Species, string[]> = {
  human: ['farmerw', 'farmerm', 'hunter', 'miner', 'guard', 'priest', 'mechanic', 'nomad', 'sailor', 'punk', 'scholar', 'oldman', 'granny', 'astronaut'],
  oculi: ['oculi1', 'oculi2'], verdan: ['goblin', 'goblin2'], blip: ['imp', 'imp2'], saurian: ['saurian1', 'saurian2'], mothkin: ['moth2'], myconid: ['myco2', 'myco3'],
  automaton: ['auto1', 'auto2', 'robot'], tidefolk: ['tide1', 'tide2'], corvid: ['corvid1', 'corvid2'], lithic: ['lithic1', 'lithic2'],
  reefkin: ['axol1', 'axol2', 'axol3'], vulpin: ['vulp1', 'vulp2', 'vulp3'], skyfolk: ['avi1', 'avi2', 'avi3'], floran: ['flor1', 'flor2'], ossian: ['oss1', 'oss2'],
};
const CITY_SLICK = ['neona', 'cyber', 'idol', 'punk', 'mechanic', 'guard', 'scholar', 'oldman'];
const JOB_OF: Record<string, string> = { farmerw: 'farmer', farmerm: 'farmer', hunter: 'hunter', miner: 'smith', guard: 'guard', priest: 'priest', mechanic: 'tinker', nomad: 'drifter', sailor: 'fisher', punk: 'drifter', scholar: 'scholar', oldman: 'elder', granny: 'elder', astronaut: 'drifter', myco3: 'child', saurian1: 'guard', auto2: 'farmer', corvid2: 'trader', oculi1: 'trader', tide1: 'fisher', tide2: 'elder', saurian2: 'priest', neona: 'drifter', cyber: 'guard', idol: 'trader', axol1: 'healer', axol2: 'smith', axol3: 'child', vulp1: 'trader', vulp2: 'drifter', vulp3: 'elder', avi1: 'guard', avi2: 'farmer', avi3: 'hunter', flor1: 'healer', flor2: 'guard', oss1: 'elder', oss2: 'scholar' };

export function makePeople(p: WorldProfile, m: GameMap): Person[] {
  if (!p.people || !m.buildings.length || p.authored) return [];
  const r = new Rng(hash32(p.seed, 0x9e091e)), out: Person[] = [];
  const names = new Map<string, string[]>(), sprites = new Map<string, string[]>();
  const draw = (mem: Map<string, string[]>, key: string, pool: string[]) => { let l = mem.get(key); if (!l || !l.length) mem.set(key, (l = r.shuffle(pool))); return l.pop()!; };
  const homes = m.buildings.filter((b) => b.role !== 'garage');
  for (let i = 0; i < p.people; i++) {
    const species = r.weighted(p.species), sprite = draw(sprites, species, species === 'human' && p.biome === 'neon' ? CITY_SLICK : SPRITES[species]);
    const job = JOB_OF[sprite] ?? r.pick(['farmer', 'smith', 'healer', 'trader', 'tinker', 'scholar', 'fisher', 'drifter']);
    const t = r.sample(TRAITS, 2) as [Trait, Trait], home = homes[i % homes.length]!;
    let danger = Math.max(1, Math.min(10, Math.round(p.danger * 0.55 + r.range(-1.5, 3.5))));
    if (job === 'child') danger = 1;
    if (job === 'guard' || job === 'hunter') danger = Math.min(10, danger + 2);
    const a = r.range(0, 6.28), at = r.chance(0.5) ? m.nearestFree(home.doorX + r.range(-70, 70), home.doorY + r.range(26, 60), 8) : m.nearestFree(m.centre.x + Math.cos(a) * r.range(50, 130), m.centre.y + Math.sin(a) * r.range(40, 110), 8);
    const likes = [...new Set([JOBS[job]!.likes[0]!, r.pick(JOBS[job]!.likes), r.pick(GIFTS)])];
    out.push({ id: 'p' + i, name: draw(names, species, NAMES[species]!), species, sprite, portrait: sprite, job, traits: t, danger, home: home.i, x: at.x, y: at.y, ties: [], likes, pitch: PITCH[species]! * r.range(0.9, 1.12), tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: ['trader', 'smith', 'healer', 'tinker', 'hunter', 'farmer', 'fisher'].includes(job) && r.chance(0.75), canJoin: danger >= 3 && job !== 'child' && r.chance(0.55), hue: species === 'human' ? r.pick([0, 0, 40, 160, 220]) : r.pick([0, 0, 25, -30]) });
  }
  // Worlds that come in pairs: the same face twice, and never the same opinion.
  if (p.law === 'doubles') for (const q of out.filter((o) => o.job !== 'child').slice(0, 3)) {
    const at = m.nearestFree(q.x + r.range(-60, 60), q.y + r.range(20, 60), 8);
    out.push({ ...q, id: 'p' + out.length, name: 'Other ' + q.name.replace(/^(Old|Lady|Sir|Mister|Captain|Brother) /, ''), traits: r.sample(TRAITS.filter((t) => !q.traits.includes(t)), 2) as [Trait, Trait], x: at.x, y: at.y, ties: [], likes: [r.pick(GIFTS), r.pick(GIFTS)], tip: { ...q.tip }, canJoin: false });
    q.ties.push({ to: out[out.length - 1]!.id, kind: 'rival' }); out[out.length - 1]!.ties.push({ to: q.id, kind: 'rival' });
  }
  // Ties: everyone knows somebody, and not everyone is glad of it.
  const tie = (a: Person, b: Person, kind: TieKind) => { if (a === b || a.ties.some((t) => t.to === b.id)) return; a.ties.push({ to: b.id, kind }); b.ties.push({ to: a.id, kind }); };
  for (let i = 1; i < out.length; i++) tie(out[i]!, out[r.int(0, i - 1)]!, r.weighted<TieKind>([['family', 3], ['friend', 5], ['rival', p.state === 'feud' ? 6 : 2], ['owes', 2], ['sweet', 1]]));
  if (out.length >= 3) {
    const n = p.state === 'feud' ? 2 : r.chance(0.7) ? 1 : 0, ds = r.sample(DISPUTES, n), used = new Set<string>();
    for (const d of ds) {
      const a = out.find((q) => !used.has(q.id) && q.job !== 'child' && q.ties.some((t) => !used.has(t.to)));
      const bId = a?.ties.find((t) => !used.has(t.to))?.to, b = out.find((q) => q.id === bId);
      if (!a || !b) break;
      used.add(a.id); used.add(b.id);
      a.dispute = { id: d.id, side: 'a', other: b.id };
      b.dispute = { id: d.id, side: 'b', other: a.id };
    }
  }
  // Something each of them knows, and something some of them need.
  for (const q of out) {
    q.tip = makeTip(r, p, m, q);
    if (q.job === 'child' ? r.chance(0.3) : r.chance(0.55)) q.quest = makeQuest(r, p, m, q, out);
  }
  return out;
}

export function makeTip(r: Rng, p: WorldProfile, m: GameMap, q: Pick<Person, 'danger' | 'traits' | 'job'>): Tip {
  const need = 12 + q.danger * 4 + (q.traits.includes('paranoid') ? 12 : 0) - (q.traits.includes('warm') ? 10 : 0), price = 18 + q.danger * 9 + (q.traits.includes('greedy') ? 20 : 0);
  const kind = r.weighted<Tip['kind']>([['seed', 6], ['grey', 2], ['poi', m.pois.length ? 2 : 0]]);
  if (kind === 'poi') {
    const c = m.pois.filter((x) => ['vault', 'grotto', 'crash', 'shrine'].includes(x.kind));
    if (c.length) { const t = r.pick(c); return { kind, poi: t.tag, need: need - 6, price: Math.round(price * 0.6), text: `poi:${t.kind}` }; }
  }
  if (kind === 'grey') return { kind, need: need + 4, price, text: 'grey:' + r.int(0, 11) };
  const [query, text] = r.pick(TIPS);
  return { kind: 'seed', seed: findRaw(r, query), need, price, text };
}
const TIPS: [TipQuery, string][] = [
  [{ biome: 'crystal', minRich: 1.2 }, 'Crystal country. Rich enough to leave a sparkle on your boots.'],
  [{ poi: 'vault', maxDanger: 6 }, 'A vault with three pylons. I’d wake all three.'],
  [{ state: 'lonely', biome: 'city' }, 'The city was empty when we went through. Whole streets with the lights on.'],
  [{ biome: 'ash', minRich: 1.2 }, 'Good pickings in the ash. Bring something to wrap hot finds in.'],
  [{ biome: 'glass', poi: 'crash' }, 'Wreck in the glass. Last I saw you could still make out the hatch.'],
  [{ state: 'thriving', echo: 'loved' }, 'Busy town. Someone with your face is very well thought of.'],
  [{ biome: 'fungal', poi: 'grotto' }, 'A grotto among the mushrooms. Follow the glow.'],
  [{ poi: 'monolith', minDanger: 7 }, 'Black stone with writing on it. Dangerous country. Don’t go in unprepared.'],
  [{ res: 'rift', minRich: 1.3 }, 'Plenty of rift crystal there. The cargo sang all the way back.'],
  [{ state: 'cartel', minDanger: 6 }, 'Cartel territory. Take a weapon you know how to use.'],
];
/** Where a letter goes if the address it was given is no good: somewhere rare, or this save's Seed Zero, where nobody has ever lived to open it. The same bad address always turns into the same good one. */
export function letterFor(seed: number, zero = -1): number {
  const state = profile(seed).state; let n = seed;
  for (let i = 0; i < 8 && (n === zero || odd(n)); i++) n = findSeed(new Rng(hash32(n, 0x7e55)), { state });
  return n;
}
/** Nobody sends you somewhere rare without knowing it. Done once the world is finished, because making it may not change. */
export function steady(l: Person[], zero = -1): Person[] {
  for (const p of l) {
    const t = p.tip, q = p.quest;
    if (t.seed !== undefined && odd(t.seed)) { const w = TIPS.find((x) => x[1] === t.text); if (w) p.tip = { ...t, seed: findSeed(new Rng(hash32(t.seed, 0x7e55)), w[0]) }; }
    if (q?.kind === 'courier' && q.seed !== undefined && (q.seed === zero || odd(q.seed))) p.quest = { ...q, seed: letterFor(q.seed, zero) };
  }
  return l;
}

/** Names are dealt without a look at who’s getting them. These are the ones people would notice. */
const HERS = new Set(['Bea', 'Dalia', 'Fenna', 'Hattie', 'Jessamy', 'Lotte', 'Nell', 'Petra', 'Rosalind', 'Tamsin', 'Vera', 'Yara', 'Maud', 'Agnes', 'Marguerite', 'Philippa', 'Odette']);
const HER = new Set(['farmerw', 'hunter', 'mechanic', 'granny', 'neona', 'idol', 'sister', 'reader', 'guardw', 'nomadw']), HIM = new Set(['farmerm', 'guard', 'priest', 'nomad', 'punk', 'scholar', 'oldman', 'cyber']);
/** The same trade, and somebody else doing it. */
const OTHER: Record<string, string> = { farmerw: 'farmerm', farmerm: 'farmerw', granny: 'oldman', oldman: 'granny', priest: 'sister', scholar: 'reader', guard: 'guardw', nomad: 'nomadw' };
const ONLY: Record<string, string[]> = {
  'Hoot': ['avi1'], 'Woolsey': ['avi2'], 'Brother Thermals': ['avi1', 'avi2'], 'Tailwind Tess': ['avi3'], 'Sir Bumble': ['flor2'], 'Buzz-in-Waiting': ['flor2'], 'Peony': ['flor1'], 'Dahlia': ['flor1'], 'Marigold': ['flor1'], 'Bramble': ['flor1'], 'Primrose': ['flor1'], 'Petal-in-the-Post': ['flor1'], 'Honey Jack': ['flor2'], 'Windsock Wendy': ['avi3'],
  'Mister Suckers': ['axol2'], 'Seventh Arm': ['axol2'], 'Puff': ['axol3'], 'Mudpuppy': ['axol1'], 'Bubbles the Elder': ['axol1', 'axol2'], 'Old Tanu': ['vulp2'], 'Shiro': ['vulp3'], 'Akane': ['vulp1'], 'Russet': ['vulp1'], 'Nine-Tails-Minus-Two': ['vulp1', 'vulp3'],
  'Mister Femur': ['oss1'], 'Knuckles': ['oss1'], 'The Late Harold': ['oss1'], 'Patella': ['oss1'], 'Lady Quietus': ['oss2'], 'Wisp of Anne': ['oss2'], 'Old Rattle': ['oss1'], 'Mrs Ribs': ['oss1'], 'Rest-in-Pete': ['oss1'], 'Pale Meg': ['oss2'], 'Draughty Nora': ['oss2'], 'Old Model': ['auto1'],
};
export const suits = (name: string, sprite: string): boolean => (ONLY[name] ? ONLY[name]!.includes(sprite) : !(HERS.has(name) ? HIM : NAMES.human!.includes(name) || SPARE_NAMES.human!.includes(name) ? HER : new Set()).has(sprite));
/** Puts right whatever name doesn’t go with its face: somebody else who does the same job, or a swap with a neighbour, or a name nobody here has. Done once the town is finished, like everything else that isn’t in the number. */
export function suit(l: Person[]): Person[] {
  const short = (n: string) => 'Other ' + n.replace(/^(Old|Lady|Sir|Mister|Captain|Brother) /, ''), twins = l.filter((p) => p.name.startsWith('Other ')).map((p) => [p, l.find((q) => q !== p && q.sprite === p.sprite && short(q.name) === p.name)] as const);
  const all = l.filter((p) => !p.name.startsWith('Other ')), names = new Set(all.map((p) => p.name)), fresh = (p: Person) => { const free = [...NAMES[p.species]!, ...SPARE_NAMES[p.species]!].filter((n) => !names.has(n) && suits(n, p.sprite)); if (free.length) { p.name = free[hash32(Math.round(p.x), Math.round(p.y)) % free.length]!; names.add(p.name); } }, looks = new Set(all.map((p) => p.sprite));
  for (const p of all) {
    if (suits(p.name, p.sprite)) continue; const o = OTHER[p.sprite];
    if (o && !looks.has(o)) { looks.add(o); p.sprite = p.portrait = o; continue; }
    const q = all.find((x) => x !== p && x.species === p.species && suits(x.name, p.sprite) && suits(p.name, x.sprite)); if (q) { [p.name, q.name] = [q.name, p.name]; continue; }
    fresh(p);
  }
  // A big town can run through all the names there are for a people, and start again.
  all.forEach((p, i) => { if (all.findIndex((q) => q.name === p.name) < i) fresh(p); });
  for (const p of all) if (p.species === 'human') p.pitch *= HER.has(p.sprite) ? 1.1 : HIM.has(p.sprite) ? 0.9 : 1;
  for (const [p, q] of twins) if (q) { p.name = short(q.name); p.sprite = p.portrait = q.sprite; p.pitch = q.pitch; }
  return l;
}

function makeQuest(r: Rng, p: WorldProfile, m: GameMap, q: Person, all: Person[]): QuestSeed | undefined {
  const others = all.filter((o) => o.id !== q.id), pois = m.pois.filter((x) => !['camp', 'den'].includes(x.kind)), camp = m.pois.find((x) => x.kind === 'camp');
  const kinds: [QuestKind, number][] = [['fetch', 4], ['hunt', 4], ['deliver', others.length ? 3 : 0], ['find', pois.length ? 3 : 0], ['clear', camp ? 4 : 0], ['courier', 1.4], ['thief', others.length >= 4 ? 1.6 : 0]];
  const kind = r.weighted(kinds);
  if (kind === 'fetch') { const item = r.pick([...BIOME_INFO[p.biome].res.filter((x) => x !== 'scrap'), 'cloth', 'herb']); return { kind, item, n: r.int(3, 6) }; }
  if (kind === 'hunt') { const wild = BIOME_INFO[p.biome].wild, lives = (x: string) => m.groups.some((g) => g.enemy === x), one = r.pick(wild), e = lives(one) ? one : wild.find(lives); if (!e) return { kind: 'fetch', item: 'herb', n: 4 }; return { kind, enemy: ENEMIES[e]!.id, n: r.int(3, 5) }; }
  if (kind === 'deliver') return { kind, to: r.pick(others).id };
  if (kind === 'find') return { kind, poi: r.pick(pois).tag };
  if (kind === 'clear') return { kind, poi: camp!.tag };
  if (kind === 'courier') return { kind, seed: findRaw(r, r.pick<TipQuery>([{ state: 'village' }, { state: 'thriving' }])) };
  const s = r.sample(others.filter((o) => o.job !== 'child'), 3);
  if (s.length < 3) return { kind: 'fetch', item: 'herb', n: 4 };
  return { kind: 'thief', suspects: s.map((x) => x.id), culprit: r.pick(s).id };
}
