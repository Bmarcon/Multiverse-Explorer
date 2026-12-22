import { Rng, hash32 } from '../engine/rng.ts';
import { GIFTS } from '../content/items.ts';
import { DISPUTES, JOBS, NAMES, PITCH, TRAITS, type Trait } from '../content/voices.ts';
import { ENEMIES } from '../content/enemies.ts';
import type { GameMap } from './map.ts';
import { BIOME_INFO, findSeed, type Species, type TipQuery, type WorldProfile } from './profile.ts';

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
  const T: [TipQuery, string][] = [
    [{ biome: 'crystal', minRich: 1.2 }, 'The ground there glows. You could fill a cart with it and nobody would shout.'],
    [{ poi: 'vault', maxDanger: 6 }, 'There is a vault with three pylons and nobody left who remembers why.'],
    [{ state: 'lonely', biome: 'city' }, 'Nobody there. Nobody at all. But they left the lights on, and the shelves full.'],
    [{ biome: 'ash', minRich: 1.2 }, 'Hot country. The crystals come up out of the ash like teeth.'],
    [{ biome: 'glass', poi: 'crash' }, 'A ship came down in the glass. Good metal, if you are quicker than the scorpions.'],
    [{ state: 'thriving', echo: 'loved' }, 'A kind place. They have a statue of someone who looks rather like you.'],
    [{ biome: 'fungal', poi: 'grotto' }, 'It smells like a cellar and shines like a church.'],
    [{ poi: 'monolith', minDanger: 7 }, 'There is a black stone there. My uncle read it aloud. He does not speak now.'],
    [{ res: 'rift', minRich: 1.3 }, 'Rift crystal, lying about like gravel. I have seen it. I did not stay.'],
    [{ state: 'cartel', minDanger: 6 }, 'Meridian country. Bad people, very good warehouses.'],
  ];
  const [query, text] = r.pick(T);
  return { kind: 'seed', seed: findSeed(r, query), need, price, text };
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
  if (kind === 'courier') return { kind, seed: findSeed(r, r.pick<TipQuery>([{ state: 'village' }, { state: 'thriving' }])) };
  const s = r.sample(others.filter((o) => o.job !== 'child'), 3);
  if (s.length < 3) return { kind: 'fetch', item: 'herb', n: 4 };
  return { kind: 'thief', suspects: s.map((x) => x.id), culprit: r.pick(s).id };
}
