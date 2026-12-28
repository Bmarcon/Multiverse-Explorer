// Conversations. Every option here is a rule about trust, money or fear.
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS } from '../content/items.ts';
import { BRIBED, BRIBE_NO, DISPUTES, ECHO_LINES, GIFT_BAD, GIFT_LIKE, GIFT_OK, GREET, GREET_TRAIT, GREY_RUMOURS, HUSHED, JOBS, JOIN_NO, JOIN_YES, POI_NAME, REFUSE, SAY, SCARED, TIE_TALK, TIP_WAYS, TRAIT_LABEL, UNSCARED, type Tier, type Trait } from '../content/voices.ts';
import type { Person } from '../world/people.ts';
import { BIOME_INFO, DIVERGENCES, profile } from '../world/profile.ts';
import { BIOME_TALK, HISTORY_TALK, LAW_TALK, SPECIES_TALK } from '../content/talk.ts';
import { favourTopic } from './favours.ts';
import type { Actor } from './actor.ts';
import { kill } from './combat.ts';
import { crewFull, crewOf, enlist } from './crew.ts';
import { did, guilty } from './deeds.ts';
import { assault, fill, hushed, provoke, spare, speaker, unheard } from './folk.ts';
import { strangeHello } from './rare/rules.ts';
import { G, type Choice } from './game.ts';
import { accept, canOffer, complete, doneLine, local, more, offer, questOf, receives, refreshFetch, refused, setReady } from './quests.ts';
import { TWIST } from '../content/jobs.ts';
import { amount } from '../content/amounts.ts';
import * as S from './state.ts';

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
/** One of these, and not one you’ve heard lately. */
const one = (l: readonly string[]): string => unheard(l, (q) => q);
export interface Topic extends Choice { run: () => Promise<'end' | void> }
export interface StoryTalk { before?: (a: Actor) => Promise<'end' | 'menu' | void>; topics?: (a: Actor) => Topic[]; greet?: (a: Actor) => string | undefined; plain?: boolean; safe?: boolean }
/** Story characters hang their scenes here, keyed by Person.story. */
export const STORY: Record<string, StoryTalk> = {};

export async function talkTo(a: Actor): Promise<void> {
  if (!a.person || a.dead) return;
  const p = a.person, m = a.mem!, s = G.save;
  G.talking = a; G.busy++;
  if (a.partner) a.partner.noticed = 5;
  a.mode = a.mode === 'chat' ? 'idle' : a.mode;
  a.bubble = undefined;
  a.face(G.player.x, G.player.y);
  G.player.face(a.x, a.y);
  const say = (t: string, emote?: number) => G.ui.say(speaker(a), fill(t), { emote });
  try {
    if (hushed(a)) { const h = pick(HUSHED); if (h.startsWith('(')) await G.ui.say(null, h.slice(1, -1)); else await say(h); await G.ui.say(null, 'They’re still trying. You can feel their breath on your cheek.'); return; }
    const st = p.story ? STORY[p.story] : undefined;
    const r = (a.ally || a.tag === 'crew') && await word.f(a, say) ? 'menu' : await st?.before?.(a);
    if (r === 'end') return;
    if (r !== 'menu') await hello(a, say, st);
    m.met = true;
    m.card = JSON.stringify({ n: p.name, p: p.portrait, d: p.danger, j: p.title ?? JOBS[p.job]?.label ?? 'Traveller', t: p.traits.map((t) => TRAIT_LABEL[t]), ...(p.hue ? { h: p.hue } : {}), ...(a.from?.seed === -2 && G.seed >= 0 ? { w: G.seed } : {}) });
    if (m.talkDay !== S.day(s)) { m.talkDay = S.day(s); S.addRel(m, p.traits.includes('warm') ? 4 : 2); }
    for (;;) {
      refreshFetch();                                                       // what you carry may have changed since
      const list = [...word.topics(a, say), ...(st?.topics?.(a) ?? []), ...(st?.plain ? [] : topics(a, say))];
      list.push({ t: 'Goodbye', tag: 'bye', run: async () => 'end' });
      const i = await G.ui.choose(list);
      const c = list[i] ?? list[list.length - 1]!;
      if ((await c.run()) === 'end') break;
      if (a.team === 'foe' || a.dead) break;
    }
  } finally {
    G.ui.endTalk();
    G.talking = null; G.busy--;
    a.modeT = 3; a.noticed = 20;
  }
}
type Say = (t: string, emote?: number) => Promise<void>;
/** A look on somebody’s face, without the sign over their head that goes with bigger feelings. */
const SMILE = -44, SAD = -45, CROSS = -46, WORRIED = -50;
const FIRST: Partial<Record<Trait, number>> = { warm: SMILE, joker: SMILE, curious: SMILE, bitter: CROSS, timid: WORRIED, paranoid: WORRIED }, NOT_YET: Partial<Record<Trait, number>> = { warm: SMILE, joker: SMILE, timid: WORRIED, bitter: CROSS, paranoid: CROSS };
/** Somebody with something on their mind says that first. Then there may be something you overheard. */
export const word = { f: async (_a: Actor, _say: Say): Promise<boolean> => false, topics: (_a: Actor, _say: Say): Topic[] => [] };
/** What a place as a whole makes of you, which can colour a hello and a price. */
export const regard = { hello: (_a: Actor): [string, number?] | undefined => undefined, price: (): number => 1 };
/** Somebody in the middle of something cannot pack a bag. */
export const needed = { f: (_o: S.Origin): boolean => false };
async function hello(a: Actor, say: Say, st?: StoryTalk): Promise<void> {
  const p = a.person!, m = a.mem!, t = S.tier(m), own = st?.greet?.(a) ?? strangeHello.f(a);
  if (own) { await say(own); return; }
  if (a.yielded) { await say('I put my hands up. What more do you want?', 50); return; }
  if (m.saw && !m.silenced && !m.asked && guilty(G.d ?? undefined)) { m.asked = true; await say(p.danger > 5 ? 'I saw what you did. Give me a reason to keep that to myself.' : 'I was stood right there. I saw you. I haven’t told anyone. Yet.', 47); return; }
  if (!m.met && G.prof && Math.random() < 0.55) { await say(one(ECHO_LINES[G.prof.echo]!), ({ loved: SMILE, wanted: CROSS, buried: SAD } as Record<string, number>)[G.prof.echo]); if (G.prof.echo === 'loved') S.addRel(m, 10); if (G.prof.echo === 'wanted') S.addRel(m, -8); return; }
  const town = regard.hello(a); if (town) { await say(...town); return; }
  await say(!m.met ? one(GREET_TRAIT[p.traits[0]]) : one(GREET[t]), t === 'hostile' ? 46 : !m.met ? FIRST[p.traits[0]] : t === 'bound' ? 44 : t === 'cold' ? CROSS : t === 'wary' ? undefined : SMILE);
}

function topics(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, s = G.save, tier = S.tier(m), out: Topic[] = [], home = local(a), from = a.from ?? { seed: G.seed, id: p.id }, q = questOf(from), with_ = a.ally || a.tag === 'crew', J = JOBS[p.job];
  const hostile = tier === 'hostile';
  // --- work
  if (q?.state === 'ready') out.push({ t: `“${q.title}” is done`, tag: 'quest', run: async () => { if (await more(q, a, say)) return; await say(doneLine(q), 44); complete(q, a); } });
  else if (home && q?.kind === 'thief' && q.state === 'active') out.push({ t: 'I can name the thief', tag: 'quest', run: () => accuse(a, q, say) });
  else if (q?.state === 'active') out.push({ t: `Go over “${q.title}” again`, tag: 'quest', run: async () => { await say(q.text); } });
  else if (home && canOffer(p) && !hostile && !m.locked) out.push({ t: 'Could you use a hand?', tag: 'quest', run: async () => {
    if (m.rel < -10) { await say('I’ll manage without yours.'); return; }
    const o = offer(p)!;
    await say(o.ask);
    const c = await G.ui.choose([{ t: 'Count me in', tag: 'quest' }, { t: 'What’s the pay?', tag: 'coin' }, { t: 'Maybe later', tag: 'bye' }]);
    if (c === 1) { await say(`${o.q.reward.credits} credits, and ${o.q.reward.items.map((i) => amount(ITEMS[i.id]!.name, i.n)).join(' and ')}. ${one(SAY.pay)}`); if ((await G.ui.choose([{ t: 'Deal', tag: 'quest' }, { t: 'I’ll pass', tag: 'bye' }])) !== 0) return; }
    if (c === 2) return;
    accept(o.q);
    await say(one(p.traits.includes('joker') ? SAY.offJoker : SAY.off), SMILE);
  } });
  // --- things carried for other people
  for (const d of s.quests) {
    if (d.state !== 'active') continue;
    if (d.kind === 'deliver' && d.seed === from.seed && d.to === from.id && S.count(s, 'parcel')) out.push({ t: `A parcel from ${d.whoName}`, tag: 'gift', run: async () => { S.take(s, 'parcel', 1); if (d.twist === 'half') { await say(TWIST.half.got[d.id.length % 2]!, 44); S.addRel(m, 12); setReady(d); return; } if (d.twist === 'refuse') { await refused(d, m, say); setReady(d); return; } await say(p.ties.find((t) => t.to === d.who)?.kind === 'rival' ? `${d.whoName} tied that knot? Tell them I had to fetch a knife. They’ll like that.` : `From ${d.whoName}? I know what this is by the weight. Tell them yes.`, 51); S.addRel(m, 8); setReady(d); } });
    if (d.kind === 'courier' && S.count(s, 'letter') && receives(from, d.toSeed!)) out.push({ t: 'A letter came through the ring for you', tag: 'gift', run: async () => { S.take(s, 'letter', 1); await say(`I’d know ${d.whoName}’s hand anywhere. We buried someone with that hand. Give me a minute.`, 45); await say('Tell them I got it. Tell them I laughed at the bit about the stairs.', 44); S.addRel(m, 30); setReady(d); } });
    if (home && d.kind === 'thief' && d.seed === G.seed && d.suspects?.includes(p.id)) out.push({ t: 'Where were you when the fund went missing?', tag: 'ask', run: () => alibi(a, d, say) });
  }
  // --- a disagreement
  if (p.dispute && !hostile) out.push(...dispute(a, say));
  // --- what they know
  if (p.tip.text && !m.tip) out.push({ t: p.tip.kind === 'grey' ? 'Seen a traveller in a grey coat?' : p.tip.kind === 'poi' ? 'What’s worth a look nearby?' : 'Know a world I should visit?', tag: 'ask', off: m.locked ? 'They won’t share this with you' : undefined, run: () => ask(a, say) });
  else if (m.tip) out.push({ t: 'Can I hear that again?', tag: 'ask', run: async () => { await tell(a, say, true); } });
  // --- the hole in the air
  if (m.saw && !m.silenced && guilty(G.d ?? undefined)) out.push(...silence(a, say));
  if (p.trades && !hostile) out.push({ t: 'Let’s trade', tag: 'coin', run: async () => { await G.ui.open('shop', { stock: stockOf(p, from.seed), factor: S.priceFactor(m) * regard.price(), who: p.name, buys: true, portrait: p.portrait, seed: G.seed, id: p.id }); } });
  if (!hostile || a.yielded) out.push({ t: 'I’ve brought a gift', tag: 'gift', off: S.tier(m) === 'hostile' && !a.yielded ? 'Not now' : undefined, run: () => gift(a, say) });
  if (with_) out.unshift(...favourTopic(a, say));
  if (J && !hostile) out.push({ t: with_ ? 'How’s the road treating you?' : 'Tell me about life here', tag: 'talk', run: async () => { await say(lifeLine(a, J.small)); if (m.rel < 20 && Math.random() < 0.4) S.addRel(m, 1); } });
  if (p.canJoin && !p.story && !with_ && home && !S.crewAt(s, from) && G.kind !== 'garage') out.push({ t: 'Come with me', tag: 'join', off: needed.f(from) ? 'They’re needed here just now' : m.rel < 25 ? 'Get to know them first' : undefined, run: () => recruit(a, say) });
  if (tier === 'cold' || tier === 'hostile' || m.grudge) out.push({ t: 'I owe you an apology', tag: 'gift', run: () => amends(a, say) });
  if (s.story.anchors && m.rel >= 40 && !m.anchor && !m.dead) out.push({ t: s.story.ending ? 'Will you hold a line for the silent towns?' : 'Will you hold a line for me?', tag: 'heart', run: () => anchor(a, say) });
  else if (s.story.ending && m.anchor && !m.dead) out.push({ t: 'How’s your end of the line?', tag: 'talk', run: async () => { await say('Still here. Ring me sometime when it’s just news.'); } });
  // Nobody else can give you the last digit, so she cannot come to harm before she has.
  const keep = p.story === 'juno' && !s.story.route;
  if (!m.dead && !keep && p.job !== 'child' && !(p.story && STORY[p.story]?.safe) && !a.ally && a.tag !== 'crew') out.push({ t: a.yielded ? 'Decide their fate' : 'Threaten them', tag: 'fear', run: () => (a.yielded ? finish(a, say) : frighten(a, say)) });
  return out;
}
/** One thing about life here: the work, the place, the sky, the family next door. Nothing you’ve been told lately, if there’s anything else to say. */
const told: string[] = [];
const lifeLine = (a: Actor, work: string[]): string => {
  const p = a.person!, c = crewOf(a);
  // Far from home, people talk about home. Citadel folk come from too many places to say.
  const f = c ? (c.seed >= 0 ? profile(c.seed, G.save.zero) : null) : G.prof, L: string[][] = [work, work];
  if (f) { const h = DIVERGENCES[f.divergence]!; L.push([h.local, ...(HISTORY_TALK[h.short] ?? [])], BIOME_TALK[f.biome] ?? work, ...(c ? [] : [tieLines(p)])); }
  if (f?.second && f.second !== f.biome) L.push(BIOME_TALK[f.second] ?? work);
  if (f?.law && LAW_TALK[f.law]) L.push(LAW_TALK[f.law]!, LAW_TALK[f.law]!);
  if (SPECIES_TALK[p.species]) L.push(SPECIES_TALK[p.species]!);
  let t = ''; for (let i = 0; i < 12; i++) { t = pick(pick(L)); if (!told.includes(t)) break; }
  told.push(t); if (told.length > 60) told.shift();
  return t;
};
const tieLines = (p: Person): string[] => {
  const t = p.ties.length ? pick(p.ties) : undefined, n = G.people.find((q) => q.id === t?.to)?.name;
  return n ? TIE_TALK[t!.kind].map((q) => q.replaceAll('{who}', n)) : TIE_TALK.none;
};

// ---- knowledge ----------------------------------------------------------------------------
async function ask(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, ok = m.rel >= p.tip.need || m.fear >= 60;
  if (ok) { await say(m.fear >= 60 && m.rel < p.tip.need ? 'I’d tell you for the asking.' : one(SAY.tell), m.fear >= 60 && m.rel < p.tip.need ? WORRIED : SMILE); await tell(a, say); return; }
  await say(one(REFUSE[p.traits[0]]), NOT_YET[p.traits[0]]);
  const price = Math.round(p.tip.price * (tierDisc(S.tier(m)))), list: Topic[] = [
    { t: `Pay ${price} credits`, tag: 'coin', off: s.credits < price ? 'Short of credits' : p.traits.includes('proud') && m.rel < 10 ? 'They won’t sell' : undefined, run: async () => { s.credits -= price; G.sfx('coin'); await say(p.traits.includes('greedy') ? 'Hear that? That’s my favourite sound.' : one(SAY.sold), p.traits.includes('greedy') ? SMILE : undefined); await tell(a, say); } },
    { t: 'Tell them about Biscuit', tag: 'heart', off: m.asked && m.rel < 0 ? 'They won’t take your word' : undefined, run: () => truth(a, say) },
    { t: `Scare them · danger ${p.danger}`, tag: 'fear', run: async () => { if (await scare(a, say)) await tell(a, say); } },
    { t: 'Let it go', tag: 'bye', run: async () => {} },
  ];
  await list[await G.ui.choose(list, `Trust ${Math.round(m.rel)}/${p.tip.need}`)]?.run();
}
const tierDisc = (t: Tier) => ({ hostile: 2, cold: 1.6, wary: 1.2, friendly: 1, trusted: 0.7, bound: 0.4 })[t];
/** Once per person: honesty is worth a good deal, if the trait allows it. */
async function truth(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!;
  if (m.truth) { await say('I remember. The dog.', SAD); return; }
  m.truth = true;
  await G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, 'A man came into my garage and killed my dog. He called her over first. She was so pleased to see him.');
  const good = !p.traits.includes('bitter') && !p.traits.includes('greedy');
  S.addRel(m, good ? 16 : 7);
  await say(good ? 'What did you call her?' : 'I’ve got a name I can’t say either.', good ? 45 : undefined);
  if (good) { await G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, 'Biscuit.'); await say('Biscuit. There. Now somebody here knows her too.', SMILE); }
  if (m.rel >= p.tip.need) await tell(a, say);
}
async function tell(a: Actor, say: Say, again = false): Promise<void> {
  const p = a.person!, m = a.mem!, t = p.tip, s = G.save;
  if (t.kind === 'seed') {
    // The same person always puts it the same way, so asking to hear it again gets you the same answer.
    const ways = TIP_WAYS.find((q) => q[0] === t.text) ?? [t.text], way = ways[hash32(t.seed!, p.id.length * 31 + p.name.length) % ways.length]!;
    await say(`${way} Try ${t.seed}.`);
    if (!again) { s.marks[t.seed!] = `${p.name} · ${BIOME_INFO[profile(t.seed!, s.zero).biome].label}`; G.toast(`World ${t.seed} saved to your dial`, 62); S.log(s, `${p.name} gave me ${t.seed}. “${way}”`); }
  } else if (t.kind === 'poi') {
    const poi = G.map.pois.find((x) => x.tag === t.poi);
    const n = poi && POI_NAME[poi.kind], w = poi && compass(poi.x - G.map.centre.x, poi.y - G.map.centre.y);
    await say(poi ? [`I’ll mark the ${n}. Look ${w} of the town centre.`, `There’s a ${n} ${w} of the town centre. Give me your map, I’ll draw it on.`, `Go ${w} from the town centre until you see the ${n}. There. It’s on your map.`][hash32(poi.x, poi.y) % 3]! : 'Can’t find it on here now.');
    if (poi && G.d && !G.d.found.includes(poi.tag)) { G.d.found.push(poi.tag); G.toast('Map updated', 43); }
  } else {
    await say(GREY_RUMOURS[Number(t.text.split(':')[1])] ?? GREY_RUMOURS[0]!);
    if (!again) { s.story.rumours = ((s.story.rumours as number) ?? 0) + 1; S.log(s, `${p.name} remembers Grey. “${GREY_RUMOURS[Number(t.text.split(':')[1])]}”`); G.fame(1); if (s.story.rumours === 3) G.toast('Three accounts of the man in grey', 60); }
  }
  if (!again) { m.tip = true; G.sfx('quest'); }
}
export const compass = (dx: number, dy: number) => ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'][((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8]!;

// ---- fear ------------------------------------------------------------------------------------
async function scare(a: Actor, say: Say): Promise<boolean> {
  const p = a.person!, m = a.mem!, s = G.save;
  G.sfx('hitHeavy'); G.shake(3);
  if (S.canFrighten(s, p.danger)) {
    m.fear = Math.min(100, m.fear + 65); S.addRel(m, -18); did(s, G.seed, 'fright', p.id);
    for (const t of p.ties) if (t.kind !== 'rival' && G.d) S.addRel(S.mem(G.d, t.to), -6);
    await say(one(SCARED), 50);
    return true;
  }
  S.addRel(m, -14);
  await say(one(UNSCARED), 46);
  if (p.danger >= S.renown(s) + 3 && (p.traits.includes('proud') || p.traits.includes('bitter'))) { await say('My turn.', 46); provoke(a); }
  return false;
}
async function frighten(a: Actor, say: Say): Promise<'end' | void> {
  const p = a.person!, m = a.mem!, s = G.save, want: Topic[] = [
    { t: `“You know my name.” · Danger ${p.danger}, renown ${S.renown(s)}`, tag: 'fear', run: async () => { if (await scare(a, say)) { if (m.saw) { m.silenced = true; await say('I’ll keep my mouth shut.', WORRIED); } if (!m.stole && Math.random() < 0.7) { m.stole = true; const n = 8 + p.danger * 5; G.gain('credits', n); await say('Here. It’s all I’ve got.', WORRIED); } } } },
    { t: 'Attack', tag: 'fight', run: async () => { await say(pick(['So that’s why you came.', 'I was waiting for this.']), 46); assault(a); return 'end'; } },
    { t: 'Back off', tag: 'bye', run: async () => {} },
  ];
  return want[await G.ui.choose(want)]?.run();
}
async function finish(a: Actor, say: Say): Promise<'end' | void> {
  const c = await G.ui.choose([{ t: 'Spare them', tag: 'heart' }, { t: 'Kill them permanently', tag: 'fight' }]);
  if (c !== 1) { spare(a); await say('I’ll remember that you stopped.', 45); return 'end'; }
  a.team = 'foe'; a.hp = 1;
  provoke(a);
  a.yielded = true;
  kill(a, G.player);
  return 'end';
}

// ---- money, gifts, amends -------------------------------------------------------------------------
function silence(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, s = G.save, cost = Math.round(10 + p.danger * 6 + (m.saw ?? 1) * 5), stiff = BRIBE_NO[p.traits.find((t) => BRIBE_NO[t]) ?? ''];
  const done = async (t: string) => { m.silenced = true; G.sfx('quest'); G.toast(`${p.name} will keep quiet`, 60); await say(t, SMILE); };
  const out: Topic[] = [{ t: `Pay for silence · ${cost} credits`, tag: 'coin', off: s.credits < cost ? 'Short of credits' : undefined, run: async () => { if (stiff && m.rel < 15) { await say(stiff, 46); S.addRel(m, -3); return; } s.credits -= cost; G.sfx('coin'); await done(one(BRIBED)); } }];
  if (stiff || m.rel >= 25) out.push({ t: m.rel >= 25 ? 'Ask them to keep it between friends' : 'Explain what’s at stake', tag: 'heart', run: async () => { if (m.rel >= 25 || m.rel >= 5 || p.traits.includes('devout')) await done('I won’t tell. You can put your hands down.'); else { await say('Give this place a reason to trust you first.'); S.addRel(m, 4); } } });
  return out;
}
async function gift(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, id = (await G.ui.open('gift', { who: p.name })) as string | null;
  if (!id) return;
  if (m.giftDay === S.day(s)) { await say('One gift’s plenty for today.'); return; }
  S.take(s, id, 1);
  m.giftDay = S.day(s);
  const like = p.likes.includes(id), it = ITEMS[id]!, ok = it.kind === 'gift' || it.kind === 'use';
  S.addRel(m, like ? 16 : ok ? 7 : it.price >= 18 ? 5 : 1);
  if (like) { a.emote(44, 1.5); G.sfx('heal'); }
  await say(one(like ? GIFT_LIKE : ok ? GIFT_OK : GIFT_BAD), like ? 44 : ok ? SMILE : undefined);
  G.toast(`${p.name} · ${S.TIER_LABEL[S.tier(m)]} (${Math.round(m.rel)})`, like ? 44 : 49);
}
async function amends(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, cost = 25 + p.danger * 12;
  const c = await G.ui.choose([{ t: `Offer ${cost} credits`, tag: 'coin', off: s.credits < cost ? 'Short of credits' : undefined }, { t: 'Admit you were wrong', tag: 'heart' }, { t: 'Leave it there', tag: 'bye' }]);
  if (c === 0) { s.credits -= cost; m.grudge = false; did(s, G.seed, 'amend', p.id); S.addRel(m, 18); G.sfx('coin'); await say('I’ll put it towards the damage.'); }
  if (c === 1) { if (m.giftDay === S.day(s)) { await say('Try me tomorrow. Let’s give today a rest.'); return; } m.giftDay = S.day(s); const ok = m.locked ? 5 : 11; did(s, G.seed, 'amend', p.id); S.addRel(m, ok); if (m.rel > -15) m.grudge = false; await say(p.traits.includes('bitter') ? 'Hm. At least you stayed to hear my answer.' : 'I appreciate you coming back to say it.', 45); }
}

// ---- disagreements -----------------------------------------------------------------------------------
function dispute(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, D = DISPUTES.find((x) => x.id === p.dispute!.id)!, d = G.d!, o = G.people.find((q) => q.id === p.dispute!.other), om = o && S.mem(d, o.id), done = d.disputes[D.id];
  if (!o || !om) return [];
  if (done) return [{ t: `How did “${D.title}” turn out?`, tag: 'talk', run: async () => { await say(done === 'third' ? D.after3 : done === 'a' ? D.afterA : D.afterB); await say(done === 'third' ? 'Neither of us had seen it that way.' : done === p.dispute!.side ? 'You backed me. I remember.' : `You backed ${o.name}. I remember.`, done === 'third' || done === p.dispute!.side ? SMILE : CROSS); } }];
  if (om.dead || (om.away || om.moved) && !(d.flags['heard:' + D.id + 'a'] && d.flags['heard:' + D.id + 'b'])) return [];
  const A = p.dispute!.side === 'a' ? p : o, B = p.dispute!.side === 'a' ? o : p, f = (t: string) => t.replaceAll('{A}', A.name).replaceAll('{B}', B.name);
  return [{ t: `What happened with ${o.name}?`, tag: 'side', run: async () => {
    await say(f(p.dispute!.side === 'a' ? D.a : D.b), 46);
    d.flags['heard:' + D.id + p.dispute!.side] = 1;
    const both = d.flags['heard:' + D.id + 'a'] && d.flags['heard:' + D.id + 'b'];
    await say(both ? one(SAY.both) : one(SAY.other).replace('{who}', o.name));
    const c = await G.ui.choose([
      { t: `Back ${A.name} · ${D.aChoice}`, tag: 'side', off: both ? undefined : 'Hear both accounts' },
      { t: `Back ${B.name} · ${D.bChoice}`, tag: 'side', off: both ? undefined : 'Hear both accounts' },
      { t: d.clues[D.id] ? D.third : 'Look for another way', tag: 'heart', off: d.clues[D.id] ? undefined : 'Find a clue nearby' },
      { t: 'Let me think', tag: 'bye' },
    ]);
    if (c > 2 || c < 0) return;
    const v = (['a', 'b', 'third'] as const)[c]!, mine = v === 'third' ? 'both' : v === p.dispute!.side ? 'with' : 'against';
    d.disputes[D.id] = v;
    did(G.save, G.seed, 'dispute', `${D.id}:${v}`);
    m.sided = mine; om.sided = mine === 'both' ? 'both' : mine === 'with' ? 'against' : 'with';
    for (const [k, w] of [[m, m.sided], [om, om.sided]] as const) { S.addRel(k, w === 'both' ? 26 : w === 'with' ? 22 : -20); if (w === 'against') k.grudge = true; }
    G.fame(v === 'third' ? 6 : 3); G.save.helped++;
    G.sfx('quest');
    S.log(G.save, `${G.prof!.name} · ${D.title}. My answer was “${v === 'a' ? D.aChoice : v === 'b' ? D.bChoice : D.third}”.`);
    await say(mine === 'both' ? 'Let me see that again. We’ll have to try it.' : mine === 'with' ? 'I’ll tell them what you said.' : 'I’d hoped for better from you.', mine === 'against' ? 46 : 44);
    G.toast(`${A.name} · ${S.TIER_LABEL[S.tier(p === A ? m : om)]}. ${B.name} · ${S.TIER_LABEL[S.tier(p === B ? m : om)]}.`, 60);
  } }];
}

// ---- who took the money -------------------------------------------------------------------------------
async function alibi(a: Actor, q: S.Quest, say: Say): Promise<void> {
  const p = a.person!, i = q.suspects!.indexOf(p.id), guilty = q.culprit === p.id, others = q.suspects!.filter((x) => x !== p.id), n = (id: string) => G.people.find((x) => x.id === id)?.name ?? '?', who = n(q.culprit!), clean = others.find((x) => x !== q.culprit)!;
  if (guilty) { await say('In bed. Ask anyone. Thick fog. You couldn’t see the back window from ten paces.', 50); await say('I mean the window they got in through. You said it was the back one, didn’t you?'); const cost = 30 + p.danger * 6; const c = await G.ui.choose([{ t: 'I didn’t say anything about a window', tag: 'ask' }, { t: 'Let that pass', tag: 'bye' }]); if (c === 0) { await say(`The roof came down. I needed the money. Here, take ${cost} credits and say you couldn’t tell.`, 50); const k = await G.ui.choose([{ t: `Take ${cost} credits and close the case`, tag: 'coin' }, { t: 'Offer to plead for them', tag: 'heart' }, { t: 'Walk away', tag: 'bye' }]); if (k === 0) { G.gain('credits', cost); S.addRel(a.mem!, 20); q.state = 'failed'; S.mem(G.d!, q.who).quest = 'failed'; S.log(G.save, `${p.name} stole the winter fund. I kept a share for looking away.`); G.toast(`Task closed · ${q.title}`, 45); } else if (k === 1) { S.addRel(a.mem!, 15); q.clues = 9; await say('You’d do that? Tell them I’ll pay every bit back. I’ll start today.', 45); } } }
  else await say(i % 2 ? `I was with ${n(clean)} earlier. Later I saw ${who} by the shutter, trying to lift it without a sound.` : `I was mending a net when ${who} came round the back of the store with both hands tucked under a coat.`);
}
async function accuse(a: Actor, q: S.Quest, say: Say): Promise<void> {
  const n = q.suspects!.map((id) => G.people.find((x) => x.id === id)!).filter(Boolean), c = await G.ui.choose([...n.map((x) => ({ t: x.name, tag: 'ask' })), { t: 'I need more time', tag: 'bye' }], 'Who took the winter fund?');
  const x = n[c];
  if (!x) return;
  if (x.id === q.culprit) { if (q.clues === 9) { await say(`${x.name}. And they’re willing to repay it? Bring them round. We’ll make a list of what’s needed for that roof.`, 45); S.addRel(S.mem(G.d!, x.id), 15); } else { await say(doneLine(q), 45); S.addRel(S.mem(G.d!, x.id), -25); } q.state = 'ready'; complete(q, a); }
  else { await say(`${x.name} emptied their pockets in front of everyone. They’d been nowhere near it. How do I take that back?`, 46); q.state = 'failed'; a.mem!.quest = 'failed'; S.addRel(a.mem!, -12); const k = S.mem(G.d!, x.id); S.addRel(k, -40); k.grudge = true; }
}

// ---- company -------------------------------------------------------------------------------------------
export function join(a: Actor): void {
  const p = a.person!, s = G.save, from = a.from ?? { seed: G.seed, id: p.id };
  if (a.ally || a.tag === 'crew' || S.crewAt(s, from)) return;               // they are already with you
  enlist(s, from, p);
  S.log(s, `${p.name} agreed to travel with me.`);
  G.sfx('level');
  G.toast(`${p.name} joined the crew`, 44);
}
async function recruit(a: Actor, say: Say): Promise<'end' | void> {
  const m = a.mem!, need = 45 - (a.person!.traits.includes('curious') ? 12 : 0) + (a.person!.traits.includes('timid') ? 15 : 0);
  if (m.rel < need) { await say(one(JOIN_NO), SAD); G.toast(`Trust ${Math.round(m.rel)}/${need} to travel together`, 44); return; }
  if (crewFull(G.save)) { G.toast('Six in the garage. Send someone home first.', 47); return; }
  await say(one(JOIN_YES), 44);
  join(a);
  swapCompanion();
  return 'end';
}
let swapCompanion: () => void = () => {};
export const setSwap = (f: () => void) => { swapCompanion = f; };

/** Late in the story: one friend per world, each holding one end of a line. */
const ANCHOR: Record<string, string> = {
  ilse: 'I’ll put it by the night bell. That one always gets answered.', pip: 'I can do that. You have to say when I can stop. Promise?', bram: 'Aye. I’ll lash it to the thwart. You’ll hear the water.',
  runa: 'Once to tell you I’m there. Twice if you need to run.', sable: 'I’ll take the watch. You can owe me a morning off.', oom: 'I can still make a sound. You shall have it.',
  thessaly: 'Give me the first note. I’ll hold it as long as you like.', juno: 'Yes. Write it down. I’d like to be in the right column for once.', nine: 'Personal calls are forbidden. I have classified this as a wake-up service.',
  ladle: 'Yes. Mind the whistle. I’ll be by the stove.', dot: 'You’ve never had to ask me that. But since you have, yes.',
};
const ANCHOR_ANY = ['Yes. Let it ring. I sleep like a stone.', 'I’ll keep it where I can reach it. You’ve got my word.', 'Of course. I’ll stay on as long as you need.', 'I will. And one day will you ring just to tell me how you are?'];
async function anchor(a: Actor, say: Say): Promise<void> {
  const m = a.mem!, p = a.person!, s = G.save, after = !!s.story.ending;
  await G.ui.say({ name: s.name, portrait: s.look, pitch: 1.05 }, after ? 'A town goes quiet, we put a light in the middle of it. Someone has to ring through while it comes on. Would you?' : 'There’s a door I can’t shut on my own. If this rings, pick up. Stay with me until it closes. Can I count on you?');
  await say(ANCHOR[p.story ?? ''] ?? pick(ANCHOR_ANY), 44);
  m.anchor = true;
  G.sfx('upgrade');
  if (after) { G.toast(`${p.name} is on the line`, 54); return; }
  const n = S.pledgedWorlds(s);
  G.toast(`Lines held · ${Math.min(6, n)}/6 worlds`, 54);
  if (n >= 6 && !s.story.six) { s.story.six = 1; S.log(s, 'Six promises from six different worlds. There’s a way to close the door from outside.'); G.toast('Six lines ready', 62); }
}

// ---- shops -----------------------------------------------------------------------------------------------
export interface StockLine { id: string; n: number; price: number; weapon?: boolean }
/** What has come down the line from somewhere else. */
export const goods = { f: (): StockLine[] => [] };
/** Somebody who has moved away still sells what they always sold, from wherever it is they’re from. */
export function stockOf(p: Person, from = G.seed): StockLine[] {
  const home = from >= 0 ? from : Number(/^guest(\d+)$/.exec(p.id)?.[1] ?? 0), land = (G.prof ?? G.profile(home)).biome, r = new Rng(hash32((G.prof ? G.seed : home) ^ (p.x | 0), S.day(G.save))), J = JOBS[p.job], ids = new Set<string>(['sv_' + land, ...(J?.sells ?? []), ...r.sample(BIOME_INFO[land].res, 2), ...(r.chance(0.4) ? [r.pick(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch', 'bread'])] : [])]);
  return [...[...ids].map((id) => ({ id, n: r.int(1, ITEMS[id]!.price > 15 ? 3 : 7), price: ITEMS[id]!.price })), ...goods.f().filter((g) => !ids.has(g.id))];
}
