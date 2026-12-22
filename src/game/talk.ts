// Conversations. Every option here is a rule about trust, money or fear.
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS } from '../content/items.ts';
import { BRIBED, BRIBE_NO, DISPUTES, ECHO_LINES, GIFT_BAD, GIFT_LIKE, GIFT_OK, GREET, GREET_TRAIT, GREY_RUMOURS, HUSHED, JOBS, JOIN_NO, JOIN_YES, POI_NAME, REFUSE, SCARED, TRAIT_LABEL, UNSCARED, type Tier } from '../content/voices.ts';
import type { Person } from '../world/people.ts';
import { BIOME_INFO, DIVERGENCES, profile } from '../world/profile.ts';
import { BIOME_TALK, LAW_TALK, SPECIES_TALK } from '../content/talk.ts';
import { favourTopic } from './favours.ts';
import type { Actor } from './actor.ts';
import { kill } from './combat.ts';
import { assault, fill, provoke, speaker } from './folk.ts';
import { G, type Choice } from './game.ts';
import { accept, canOffer, complete, doneLine, local, offer, questOf, receiver, refreshFetch, setReady } from './quests.ts';
import * as S from './state.ts';

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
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
    if ((G.d?.flags.quiet && !p.story) || p.quiet) { await say(pick(HUSHED)); await G.ui.say(null, 'Something has taken the sound out of them.'); return; }
    const st = p.story ? STORY[p.story] : undefined;
    const r = await st?.before?.(a);
    if (r === 'end') return;
    if (r !== 'menu') await hello(a, say, st);
    m.met = true;
    m.card = JSON.stringify({ n: p.name, p: p.portrait, d: p.danger, j: p.title ?? JOBS[p.job]?.label ?? 'Traveller', t: p.traits.map((t) => TRAIT_LABEL[t]) });
    if (m.talkDay !== S.day(s)) { m.talkDay = S.day(s); S.addRel(m, p.traits.includes('warm') ? 4 : 2); }
    for (;;) {
      refreshFetch();                                                       // what you carry may have changed since
      const list = [...(st?.topics?.(a) ?? []), ...(st?.plain ? [] : topics(a, say))];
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
async function hello(a: Actor, say: Say, st?: StoryTalk): Promise<void> {
  const p = a.person!, m = a.mem!, t = S.tier(m), own = st?.greet?.(a);
  if (own) { await say(own); return; }
  if (a.yielded) { await say('You won. What else do you want?', 50); return; }
  if (m.saw && !m.silenced && !m.asked) { m.asked = true; await say(p.danger > 5 ? 'I saw you come out of the air. I am still deciding how I feel about it.' : 'I saw you. There was nothing there, and then there was a hole in it, and then you.', 47); return; }
  if (!m.met && G.prof && Math.random() < 0.55) { await say(pick(ECHO_LINES[G.prof.echo]!)); if (G.prof.echo === 'loved') S.addRel(m, 10); if (G.prof.echo === 'wanted') S.addRel(m, -8); return; }
  await say(!m.met ? pick(GREET_TRAIT[p.traits[0]]) : pick(GREET[t]), t === 'bound' ? 44 : t === 'hostile' ? 46 : undefined);
}

function topics(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, s = G.save, tier = S.tier(m), out: Topic[] = [], home = local(a), q = home ? questOf(p) : undefined, J = JOBS[p.job];
  const hostile = tier === 'hostile';
  // --- work
  if (q?.state === 'ready') out.push({ t: `About "${q.title}": it is done`, tag: 'quest', run: async () => { await say(doneLine(q), 44); complete(q, a); } });
  else if (q?.kind === 'thief' && q.state === 'active') out.push({ t: 'I know who took the money', tag: 'quest', run: () => accuse(a, q, say) });
  else if (q?.state === 'active') out.push({ t: `Remind me about "${q.title}"`, tag: 'quest', run: async () => { await say(q.text); } });
  else if (home && canOffer(p) && !hostile && !m.locked) out.push({ t: 'Do you need a hand with anything?', tag: 'quest', run: async () => {
    if (m.rel < -10) { await say('Not from you.'); return; }
    const o = offer(p)!;
    await say(o.ask);
    const c = await G.ui.choose([{ t: 'I will do it', tag: 'quest' }, { t: `What does it pay?`, tag: 'coin' }, { t: 'Not today', tag: 'bye' }]);
    if (c === 1) { await say(`${o.q.reward.credits} credits, and ${o.q.reward.items.map((i) => `${i.n} ${ITEMS[i.id]!.name.toLowerCase()}`).join(', ')}. And my good opinion, for what that is worth.`); if ((await G.ui.choose([{ t: 'Deal', tag: 'quest' }, { t: 'Not today', tag: 'bye' }])) !== 0) return; }
    if (c === 2) return;
    accept(o.q);
    await say(p.traits.includes('joker') ? 'Excellent. If you die, I will say you were taller.' : 'Thank you. Be careful, will you?');
  } });
  // --- things carried for other people
  if (home) for (const d of s.quests) {
    if (d.state !== 'active') continue;
    if (d.kind === 'deliver' && d.seed === G.seed && d.to === p.id && S.count(s, 'parcel')) out.push({ t: `This is from ${d.whoName}`, tag: 'gift', run: async () => { S.take(s, 'parcel', 1); await say(p.ties.find((t) => t.to === d.who)?.kind === 'rival' ? `From ${d.whoName}? ... Tell them the knot was neat. Only that.` : `From ${d.whoName}? They remembered. Tell them I laughed.`, 51); S.addRel(m, 8); setReady(d); } });
    if (d.kind === 'courier' && d.toSeed === G.seed && S.count(s, 'letter') && receiver() === p.id) out.push({ t: 'I have a letter for you, from another world', tag: 'gift', run: async () => { S.take(s, 'letter', 1); await say(`This is ${d.whoName}'s handwriting. That is not possible. I buried... oh. Oh, there is more than one of everything, is there not? Tell them I am well. Tell them I laughed.`, 44); S.addRel(m, 30); setReady(d); } });
    if (d.kind === 'thief' && d.seed === G.seed && d.suspects?.includes(p.id)) out.push({ t: 'Where were you when the money went?', tag: 'ask', run: () => alibi(a, d, say) });
  }
  // --- a disagreement
  if (p.dispute && !hostile) out.push(...dispute(a, say));
  // --- what they know
  if (p.tip.text && !m.tip) out.push({ t: p.tip.kind === 'grey' ? 'Have you seen a man in a grey coat?' : p.tip.kind === 'poi' ? 'Anything worth finding near here?' : 'Know any numbers worth dialling?', tag: 'ask', off: m.locked ? 'They will never tell you now' : undefined, run: () => ask(a, say) });
  else if (m.tip) out.push({ t: 'Tell me that again', tag: 'ask', run: async () => { await tell(a, say, true); } });
  // --- the hole in the air
  if (m.saw && !m.silenced) out.push(...silence(a, say));
  if (p.trades && !hostile) out.push({ t: 'Show me what you have', tag: 'coin', run: async () => { await G.ui.open('shop', { stock: stockOf(p), factor: S.priceFactor(m), who: p.name, buys: true, portrait: p.portrait, seed: G.seed, id: p.id }); } });
  if (!hostile || a.yielded) out.push({ t: 'I brought you something', tag: 'gift', off: S.tier(m) === 'hostile' && !a.yielded ? 'Not now' : undefined, run: () => gift(a, say) });
  if (a.ally || a.tag === 'crew') out.unshift(...favourTopic(a, say));
  if (J && !hostile) out.push({ t: a.ally || a.tag === 'crew' ? 'How are you holding up?' : 'How is life here?', tag: 'talk', run: async () => { await say(lifeLine(p, J.small)); if (m.rel < 20 && Math.random() < 0.4) S.addRel(m, 1); } });
  if (p.canJoin && !p.story && G.kind !== 'garage') out.push({ t: 'Come with me', tag: 'join', off: m.rel < 25 ? 'They barely know you' : undefined, run: () => recruit(a, say) });
  if (tier === 'cold' || tier === 'hostile' || m.grudge) out.push({ t: 'I want to make it right', tag: 'gift', run: () => amends(a, say) });
  if (s.story.anchors && m.rel >= 40 && !m.anchor && !m.dead) out.push({ t: 'Will you hold a line for me?', tag: 'heart', run: () => anchor(a, say) });
  if (!m.dead && p.job !== 'child' && !(p.story && STORY[p.story]?.safe) && !a.ally && a.tag !== 'crew') out.push({ t: a.yielded ? 'Finish it' : 'Threaten them', tag: 'fear', run: () => (a.yielded ? finish(a, say) : frighten(a, say)) });
  return out;
}
/** One thing about life here: the work, the place, the sky, the family next door. Never the same twice running. */
let lastLife = '';
const lifeLine = (p: Person, work: string[]): string => {
  const f = G.prof, L: string[][] = [work, work];
  if (f) L.push([DIVERGENCES[f.divergence]!.local], BIOME_TALK[f.biome] ?? work, [tieLine(p)]);
  if (f?.second && f.second !== f.biome) L.push(BIOME_TALK[f.second] ?? work);
  if (f?.law && LAW_TALK[f.law]) L.push(LAW_TALK[f.law]!, LAW_TALK[f.law]!);
  if (SPECIES_TALK[p.species]) L.push(SPECIES_TALK[p.species]!);
  for (let i = 0; i < 6; i++) { const t = pick(pick(L)); if (t && t !== lastLife) return (lastLife = t); }
  return lastLife;
};
const tieLine = (p: Person): string => {
  const t = pick(p.ties.length ? p.ties : [{ to: '', kind: 'friend' as const }]), n = G.people.find((q) => q.id === t.to)?.name;
  if (!n) return 'Quiet. I have decided to like it.';
  return { family: `${n} is family. That means I am allowed to complain and you are not.`, friend: `${n} and I go back. Further back than either of us admits.`, rival: `Do not get me started on ${n}. No, really. I will not stop.`, owes: `${n} owes me. They know. I know. We wave.`, sweet: `Do you think ${n} has noticed the new coat? Never mind. Never mind!` }[t.kind];
};

// ---- knowledge ----------------------------------------------------------------------------
async function ask(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, ok = m.rel >= p.tip.need || m.fear >= 60;
  if (ok) { await say(m.fear >= 60 && m.rel < p.tip.need ? 'You already know I will tell you.' : 'For you? Yes. Come closer.'); await tell(a, say); return; }
  await say(REFUSE[p.traits[0]]);
  const price = Math.round(p.tip.price * (tierDisc(S.tier(m)))), list: Topic[] = [
    { t: `Pay ${price} credits`, tag: 'coin', off: s.credits < price ? 'Not enough credits' : p.traits.includes('proud') && m.rel < 10 ? 'Too proud to sell it' : undefined, run: async () => { s.credits -= price; G.sfx('coin'); await say(p.traits.includes('greedy') ? 'Now you are speaking my language.' : 'Fine. That is a fair price for a bad idea.'); await tell(a, say); } },
    { t: 'Tell them something true about yourself', tag: 'heart', off: m.asked && m.rel < 0 ? 'They do not believe you' : undefined, run: () => truth(a, say) },
    { t: `Frighten them (danger ${p.danger})`, tag: 'fear', run: async () => { if (await scare(a, say)) await tell(a, say); } },
    { t: 'Leave it', tag: 'bye', run: async () => {} },
  ];
  await list[await G.ui.choose(list, `They need to trust you more (${Math.round(m.rel)} of ${p.tip.need}).`)]?.run();
}
const tierDisc = (t: Tier) => ({ hostile: 2, cold: 1.6, wary: 1.2, friendly: 1, trusted: 0.7, bound: 0.4 })[t];
/** Once per person: honesty is worth a good deal, if the trait allows it. */
async function truth(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!;
  if (m.truth) { await say('You told me that already. I still think about it.'); return; }
  m.truth = true;
  await G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, 'I had a dog. A man I had never met came into my house and killed her. Then he said sorry, as if he meant it.');
  const good = !p.traits.includes('bitter') && !p.traits.includes('greedy');
  S.addRel(m, good ? 16 : 7);
  await say(good ? 'Oh. ... What was her name?' : 'Everyone has lost something.', good ? 45 : undefined);
  if (good) { await G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, 'Biscuit.'); await say('That is a good name for a dog.'); }
  if (m.rel >= p.tip.need) await tell(a, say);
}
async function tell(a: Actor, say: Say, again = false): Promise<void> {
  const p = a.person!, m = a.mem!, t = p.tip, s = G.save;
  if (t.kind === 'seed') {
    await say(`${t.text} Dial ${t.seed}.`);
    if (!again) { s.marks[t.seed!] = `${p.name}: ${BIOME_INFO[profile(t.seed!, s.zero).biome].label.toLowerCase()}`; G.toast(`Seed ${t.seed} added to the dial book`, 62); S.log(s, `${p.name} told me to dial ${t.seed}. "${t.text}"`); }
  } else if (t.kind === 'poi') {
    const poi = G.map.pois.find((x) => x.tag === t.poi);
    await say(poi ? `There is a ${POI_NAME[poi.kind]} out ${compass(poi.x - G.map.centre.x, poi.y - G.map.centre.y)} of here. I will mark it for you.` : 'There used to be something. It is gone now.');
    if (poi && G.d && !G.d.found.includes(poi.tag)) { G.d.found.push(poi.tag); G.toast('Marked on your map', 43); }
  } else {
    await say(GREY_RUMOURS[Number(t.text.split(':')[1])] ?? GREY_RUMOURS[0]!);
    if (!again) { s.story.rumours = ((s.story.rumours as number) ?? 0) + 1; S.log(s, `${p.name} saw him. "${GREY_RUMOURS[Number(t.text.split(':')[1])]}"`); G.fame(1); if (s.story.rumours === 3) G.toast('Three people, three worlds, one grey coat', 60); }
  }
  if (!again) { m.tip = true; G.sfx('quest'); }
}
export const compass = (dx: number, dy: number) => ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'][((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8]!;

// ---- fear ------------------------------------------------------------------------------------
async function scare(a: Actor, say: Say): Promise<boolean> {
  const p = a.person!, m = a.mem!, s = G.save;
  G.sfx('hitHeavy'); G.shake(3);
  if (S.canFrighten(s, p.danger)) {
    m.fear = Math.min(100, m.fear + 65); S.addRel(m, -18);
    for (const t of p.ties) if (t.kind !== 'rival' && G.d) S.addRel(S.mem(G.d, t.to), -6);
    await say(pick(SCARED), 50);
    return true;
  }
  S.addRel(m, -14);
  await say(pick(UNSCARED), 46);
  if (p.danger >= S.renown(s) + 3 && (p.traits.includes('proud') || p.traits.includes('bitter'))) { await say('You had your turn.', 46); provoke(a); }
  return false;
}
async function frighten(a: Actor, say: Say): Promise<'end' | void> {
  const p = a.person!, m = a.mem!, s = G.save, want: Topic[] = [
    { t: `"You have heard of me." (danger ${p.danger}, your renown ${S.renown(s)})`, tag: 'fear', run: async () => { if (await scare(a, say)) { if (m.saw) { m.silenced = true; await say('And I never saw you. I never saw anything.'); } if (!m.stole && Math.random() < 0.7) { m.stole = true; const n = 8 + p.danger * 5; G.gain('credits', n); await say('Here. Take it. Just go.'); } } } },
    { t: 'Attack them', tag: 'fight', run: async () => { await say(pick(['Is that how it is.', 'I wondered if you were that sort.']), 46); assault(a); return 'end'; } },
    { t: 'Never mind', tag: 'bye', run: async () => {} },
  ];
  return want[await G.ui.choose(want)]?.run();
}
async function finish(a: Actor, say: Say): Promise<'end' | void> {
  const c = await G.ui.choose([{ t: 'Let them live', tag: 'heart' }, { t: 'Kill them. This is permanent.', tag: 'fight' }]);
  if (c !== 1) { a.yielded = true; a.mem!.grudge = false; S.addRel(a.mem!, 6); await say('... Thank you. I will not forget which way you chose.', 45); return 'end'; }
  a.team = 'foe'; a.hp = 1;
  provoke(a);
  a.yielded = true;
  kill(a, G.player);
  return 'end';
}

// ---- money, gifts, amends -------------------------------------------------------------------------
function silence(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, s = G.save, cost = Math.round(10 + p.danger * 6 + (m.saw ?? 1) * 5), stiff = BRIBE_NO[p.traits.find((t) => BRIBE_NO[t]) ?? ''];
  const done = async (t: string) => { m.silenced = true; G.sfx('quest'); G.toast(`${p.name} will keep quiet`, 60); await say(t); };
  const out: Topic[] = [{ t: `Buy their silence (${cost} credits)`, tag: 'coin', off: s.credits < cost ? 'Not enough credits' : undefined, run: async () => { if (stiff && m.rel < 15) { await say(stiff, 46); S.addRel(m, -3); return; } s.credits -= cost; G.sfx('coin'); await done(pick(BRIBED)); } }];
  if (stiff || m.rel >= 25) out.push({ t: m.rel >= 25 ? 'Ask them, as a friend, to keep it quiet' : 'Tell them who you are looking for, and why it matters', tag: 'heart', run: async () => { if (m.rel >= 25 || m.rel >= 5 || p.traits.includes('devout')) await done('Then it stays with me. You should have said so at the start.'); else { await say('Maybe that is true. Do something for this place, and then ask me again.'); S.addRel(m, 4); } } });
  return out;
}
async function gift(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, id = (await G.ui.open('gift', { who: p.name })) as string | null;
  if (!id) return;
  if (m.giftDay === S.day(s)) { await say('You have already been too kind today. Sit down.'); return; }
  S.take(s, id, 1);
  m.giftDay = S.day(s);
  const like = p.likes.includes(id), it = ITEMS[id]!, ok = it.kind === 'gift' || it.kind === 'use';
  S.addRel(m, like ? 16 : ok ? 7 : it.price >= 18 ? 5 : 1);
  if (like) { a.emote(44, 1.5); G.sfx('heal'); }
  await say(like ? pick(GIFT_LIKE) : ok ? pick(GIFT_OK) : pick(GIFT_BAD), like ? 44 : undefined);
  G.toast(`${p.name}: ${S.TIER_LABEL[S.tier(m)]} (${Math.round(m.rel)})`, like ? 44 : 49);
}
async function amends(a: Actor, say: Say): Promise<void> {
  const p = a.person!, m = a.mem!, s = G.save, cost = 25 + p.danger * 12;
  const c = await G.ui.choose([{ t: `Offer ${cost} credits`, tag: 'coin', off: s.credits < cost ? 'Not enough credits' : undefined }, { t: 'Say you were wrong', tag: 'heart' }, { t: 'Leave it', tag: 'bye' }]);
  if (c === 0) { s.credits -= cost; m.grudge = false; S.addRel(m, 18); G.sfx('coin'); await say('It does not fix it. It is a start.'); }
  if (c === 1) { if (m.giftDay === S.day(s)) { await say('Words. Come back tomorrow and mean them again.'); return; } m.giftDay = S.day(s); const ok = m.locked ? 5 : 11; S.addRel(m, ok); if (m.rel > -15) m.grudge = false; await say(p.traits.includes('bitter') ? 'Everyone is sorry. Hm. You did look me in the eye, though.' : 'That cannot have been easy to say. I heard it.', 45); }
}

// ---- disagreements -----------------------------------------------------------------------------------
function dispute(a: Actor, say: Say): Topic[] {
  const p = a.person!, m = a.mem!, D = DISPUTES.find((x) => x.id === p.dispute!.id)!, d = G.d!, o = G.people.find((q) => q.id === p.dispute!.other), om = o && S.mem(d, o.id), done = d.disputes[D.id];
  if (!o || !om) return [];
  if (done) return [{ t: `How did "${D.title}" turn out?`, tag: 'talk', run: async () => { await say(done === 'third' ? D.after3 : done === 'a' ? D.afterA : D.afterB); await say(done === 'third' ? 'Nobody lost. I did not know that was allowed.' : done === p.dispute!.side ? 'You stood with me. I do not forget that.' : `You stood with ${o.name}. I do not forget that either.`); } }];
  if (om.dead) return [];
  const A = p.dispute!.side === 'a' ? p : o, B = p.dispute!.side === 'a' ? o : p, f = (t: string) => t.replaceAll('{A}', A.name).replaceAll('{B}', B.name);
  return [{ t: `What is going on between you and ${o.name}?`, tag: 'side', run: async () => {
    await say(f(p.dispute!.side === 'a' ? D.a : D.b), 46);
    d.flags['heard:' + D.id + p.dispute!.side] = 1;
    const both = d.flags['heard:' + D.id + 'a'] && d.flags['heard:' + D.id + 'b'];
    await say(both ? 'You have heard us both. So? What do you say?' : `Do not take my word for it. Ask ${o.name}. Then tell us both what you think.`);
    const c = await G.ui.choose([
      { t: `Side with ${A.name}: ${D.aChoice}`, tag: 'side', off: both ? undefined : 'Hear both sides first' },
      { t: `Side with ${B.name}: ${D.bChoice}`, tag: 'side', off: both ? undefined : 'Hear both sides first' },
      { t: d.clues[D.id] ? D.third : 'There must be another way', tag: 'heart', off: d.clues[D.id] ? undefined : 'Find something that proves it' },
      { t: 'I need to think', tag: 'bye' },
    ]);
    if (c > 2 || c < 0) return;
    const v = (['a', 'b', 'third'] as const)[c]!, mine = v === 'third' ? 'both' : v === p.dispute!.side ? 'with' : 'against';
    d.disputes[D.id] = v;
    m.sided = mine; om.sided = mine === 'both' ? 'both' : mine === 'with' ? 'against' : 'with';
    for (const [k, w] of [[m, m.sided], [om, om.sided]] as const) { S.addRel(k, w === 'both' ? 26 : w === 'with' ? 22 : -20); if (w === 'against') k.grudge = true; }
    G.fame(v === 'third' ? 6 : 3); G.save.helped++;
    G.sfx('quest');
    S.log(G.save, `${D.title}, in ${G.prof!.name}. I said: ${v === 'a' ? D.aChoice : v === 'b' ? D.bChoice : D.third}`);
    await say(mine === 'both' ? 'That is... we have been fools, have we not? Both of us.' : mine === 'with' ? 'Thank you. I will tell them it is settled.' : 'I see. So that is where you stand. I will remember it.', mine === 'against' ? 46 : 44);
    G.toast(`${A.name}: ${S.TIER_LABEL[S.tier(p === A ? m : om)]}.  ${B.name}: ${S.TIER_LABEL[S.tier(p === B ? m : om)]}.`, 60);
  } }];
}

// ---- who took the money -------------------------------------------------------------------------------
async function alibi(a: Actor, q: S.Quest, say: Say): Promise<void> {
  const p = a.person!, i = q.suspects!.indexOf(p.id), guilty = q.culprit === p.id, others = q.suspects!.filter((x) => x !== p.id), n = (id: string) => G.people.find((x) => x.id === id)?.name ?? '?', who = n(q.culprit!), clean = others.find((x) => x !== q.culprit)!;
  if (guilty) { await say('Me? In bed. Asleep. It was a foggy night, you could not see a thing. Not that I was looking.', 50); await say('How did I know it was the back window? You just said. Did you not say?'); const cost = 30 + p.danger * 6; const c = await G.ui.choose([{ t: 'I did not mention a window', tag: 'ask' }, { t: 'Leave it there', tag: 'bye' }]); if (c === 0) { await say(`Please. My roof is falling in. Take ${cost} credits and look somewhere else.`, 50); const k = await G.ui.choose([{ t: `Take the ${cost} credits and keep quiet`, tag: 'coin' }, { t: 'Tell them you will speak up for them', tag: 'heart' }, { t: 'Walk away', tag: 'bye' }]); if (k === 0) { G.gain('credits', cost); S.addRel(a.mem!, 20); q.state = 'failed'; S.mem(G.d!, q.who).quest = 'failed'; S.log(G.save, `${p.name} took the winter money. I took some of it.`); G.toast('Task closed: Light Fingers', 45); } else if (k === 1) { S.addRel(a.mem!, 15); q.clues = 9; await say('You would do that? After what I... Tell them I will pay it back. Every coin.', 45); } } }
  else await say(i % 2 ? `With ${n(clean)}, until late. We both saw a light at the back window. ${who} came past in a hurry after, and would not say why.` : `Mending nets. I did see ${who} by the store, long after dark. I said good evening. They did not say it back.`);
}
async function accuse(a: Actor, q: S.Quest, say: Say): Promise<void> {
  const n = q.suspects!.map((id) => G.people.find((x) => x.id === id)!).filter(Boolean), c = await G.ui.choose([...n.map((x) => ({ t: x.name, tag: 'ask' })), { t: 'I am not sure yet', tag: 'bye' }], 'Who took the winter money?');
  const x = n[c];
  if (!x) return;
  if (x.id === q.culprit) { if (q.clues === 9) { await say(`${x.name}. And they want to pay it back? ... You could have just said a name. You said more than that. All right.`, 45); S.addRel(S.mem(G.d!, x.id), 15); } else { await say(doneLine(q), 45); S.addRel(S.mem(G.d!, x.id), -25); } q.state = 'ready'; complete(q, a); }
  else { await say(`${x.name}? ... I asked them. In front of everyone. They cried. It was not them. What did you do?`, 46); q.state = 'failed'; a.mem!.quest = 'failed'; S.addRel(a.mem!, -12); const k = S.mem(G.d!, x.id); S.addRel(k, -40); k.grudge = true; }
}

// ---- company -------------------------------------------------------------------------------------------
export function join(a: Actor): void {
  const p = a.person!, s = G.save;
  if (!s.crew.some((c) => c.id === p.id && c.seed === G.seed)) s.crew.push({ seed: G.seed, id: p.id, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: p.danger, species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch, hue: p.hue });
  a.mem!.away = true;
  s.active = `${G.seed}:${p.id}`;
  S.log(s, `${p.name} is travelling with me now.`);
  G.sfx('level');
  G.toast(`${p.name} joined you`, 44);
}
async function recruit(a: Actor, say: Say): Promise<'end' | void> {
  const m = a.mem!, need = 45 - (a.person!.traits.includes('curious') ? 12 : 0) + (a.person!.traits.includes('timid') ? 15 : 0);
  if (m.rel < need) { await say(pick(JOIN_NO)); G.toast(`They would need to trust you more (${Math.round(m.rel)} of ${need})`, 44); return; }
  if (G.save.crew.length >= 6) { G.toast('The garage is full. Someone would have to go home first.', 47); return; }
  await say(pick(JOIN_YES), 44);
  join(a);
  swapCompanion();
  return 'end';
}
let swapCompanion: () => void = () => {};
export const setSwap = (f: () => void) => { swapCompanion = f; };

/** Late in the story: one friend per world, each holding one end of a line. */
async function anchor(a: Actor, say: Say): Promise<void> {
  const m = a.mem!, s = G.save, seed = a.ally || a.tag === 'crew' ? s.crew.find((c) => c.id === a.person!.id && c.name === a.person!.name)?.seed ?? G.seed : G.seed;
  await G.ui.say({ name: s.name, portrait: s.look, pitch: 1.05 }, 'There is something out there that eats worlds where nobody answers. When I call, on this, I need you to answer. Whatever the hour. Whatever you are doing.');
  await say(pick(['That is all? Answer? I can do that.', 'Nobody has ever asked me to pick up before. Yes.', 'I will keep it by the bed. I will keep it by the bath, if I must.', 'Then call me. And after that, call me when nothing is wrong.']), 44);
  m.anchor = true;
  const n = Object.values(s.worlds).filter((w) => Object.values(w.people).some((q) => q.anchor && !q.dead)).length;
  G.sfx('upgrade'); G.toast(`Line held in ${n} of 6 worlds`, 54); void seed;
  if (n >= 6 && !s.story.six) { s.story.six = 1; S.log(s, 'Six people in six worlds will answer when I call. Nobody has to hold the door alone.'); G.toast('Six worlds will answer', 62); }
}

// ---- shops -----------------------------------------------------------------------------------------------
export interface StockLine { id: string; n: number; price: number; weapon?: boolean }
export function stockOf(p: Person): StockLine[] {
  const r = new Rng(hash32(G.seed ^ (p.x | 0), S.day(G.save))), J = JOBS[p.job], ids = new Set<string>(['sv_' + G.prof!.biome, ...(J?.sells ?? []), ...r.sample(BIOME_INFO[G.prof!.biome].res, 2), ...(r.chance(0.4) ? [r.pick(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch', 'bread'])] : [])]);
  return [...ids].map((id) => ({ id, n: r.int(1, ITEMS[id]!.price > 15 ? 3 : 7), price: ITEMS[id]!.price }));
}
