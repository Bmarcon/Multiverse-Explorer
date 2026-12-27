// Backwards. They say goodbye when you get here. The rain goes home, and nothing you hit stays hit.
import { TAU, clamp, dist } from '../../engine/math.ts';
import type { EnemyDef } from '../../content/enemies.ts';
import type { Prop } from '../../world/map.ts';
import type { Actor } from '../actor.ts';
import { makeFoe } from '../foes.ts';
import { walkTo } from '../folk.ts';
import { G } from '../game.ts';
import * as S from '../state.ts';
import { STORY } from '../talk.ts';
import { GROWN } from '../wane.ts';
import { by, cast, extra, hero, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { clear, lay, site, stand } from '../../story/mysteries/lib.ts';
import { earn, flag, setFlag, theirs, type RareDef } from './lib.ts';
import { rule, type Hung } from './rules.ts';

type P2 = { x: number; y: number };
/** How little of it there has to be before it’s only as big as it ever was. */
export const SMALL = 0.08;
let ring: P2 = { x: 0, y: 0 }, idol: Prop | null = null, foe: Actor | null = null, hit = 0, last = 1, said = 0, birds: Hung[] = [], ending = false;
export const grown = () => foe;
const done = (): boolean => flag('won') > 0;
const HOUND: EnemyDef = { id: 'grown', name: 'Something Enormous', sprite: 'hushhound', hp: 330, dmg: 17, speed: 78, ai: 'charger', range: 120, wind: 0.62, cd: 2.1, r: 24, drops: [], credits: 0, fame: 0 };
const size = (k: number): number => 0.5 + 1.75 * k;

// ---- Emrys, and Elspeth ----------------------------------------------------------------------------------------------------------------
const emrys = (at: P2) => cast('bk_emrys', 'Emrys', 'miner', 'guard', ['proud', 'loyal'], 5, at, -1, { story: 'bk_emrys', still: true, title: 'Nearly got it', likes: ['bread', 'tea'], pitch: 0.92 });
const elspeth = (at: P2) => cast('bk_elspeth', 'Elspeth', 'farmerw', 'cook', ['warm', 'bitter'], 2, at, -1, { story: 'bk_elspeth', still: true, likes: ['tea', 'book'], pitch: 1.08 });
const find = (id: string): Actor | undefined => G.actors.find((a) => a.person?.id === id && !a.gone);
async function first(a: Actor): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look({ x: (a.x + ring.x) / 2, y: a.y - 20 });
    await say('Stand back! I’ve nearly got it!');
    await hero('How long have you been hitting it?');
    await say('Nine years.');
    await say('It was the size of a dog when I started.');
    await pick([
      { t: '“It’s the size of a shed.”', tag: 'talk', run: () => say('That’s how you know it’s worried.') },
      { t: '“Would you like a hand?”', tag: 'heart', run: () => say('No, no. I’d only lose count.') },
    ]);
    await say('If you’re going past the house, tell my sister I won’t be long.');
    setFlag('emrys');
  });
  log(`Emrys, out past ${G.prof!.name}, has been hitting the same thing with a stick for nine years. He’s nearly got it.`);
}
async function sitDown(a: Actor): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look(a); await tell('You hold up the lead. He stops, with the stick over his head.');
    await say('Where did you get that?'); await say('That’s Midge’s. That’s my dog’s. That thing had her, the night it came.', 45);
    await hero('Elspeth says your supper’s nearly hot.');
    await say('It was stone cold when I…'); await tell('He looks at the stick as though somebody’s just handed it to him.');
    await say('I’ll sit down for one minute. I’ve not sat down since I don’t know when. You keep an eye on it.');
    await say('It goes for whoever’s closest. It never used to.');
    setFlag('sat'); G.ui.endTalk();
  });
  const q = G.map.nearestFree(ring.x - 120, ring.y + 34, 9); a.act = 'idle'; await walkTo(a, q.x, q.y, 78); a.homeX = a.x; a.homeY = a.y; a.fx = -1; a.fy = 0.2; loose(1); G.persist();
}
async function told(a: Actor): Promise<'end' | void> {
  const say = by(a);
  if (done()) return undefined; if (!flag('emrys')) { await first(a); return 'end'; }
  if (flag('sat')) { await say(foe && foe.hp < foe.maxHp * 0.5 ? 'What are you doing to it? You’re not doing anything to it.' : 'My arms feel ever so strange. They’re just hanging there.'); return 'end'; }
  if (!flag('lead')) {
    await say(['Nearly!', 'Did you see that? It flinched.', 'One more. One more ought to do it.'][said++ % 3]!);
    await scene(() => pick([{ t: '“What if you stopped?”', tag: 'ask', run: async () => { await say('Stopped?'); await say('I’ve put nine years into this. You don’t stop when you’ve nearly got it.', 46); } }, { t: 'Leave him to it', tag: 'bye' }])); return 'end';
  }
  await say('Can’t talk. Nearly got it.'); await scene(async () => { const c = await pick([{ t: 'Show him the lead', tag: 'heart' }, { t: 'Leave him to it', tag: 'bye' }]); if (c === 0) await sitDown(a); }); return 'end';
}
async function atHome(a: Actor): Promise<'end' | void> {
  const say = by(a); if (done()) return undefined;
  if (flag('lead')) { await say(flag('sat') ? 'It’s gone very quiet out there. I’m not going to look. I’m going to warm a plate.' : 'He’ll stop for that. He’d stop for that if he was on fire.'); return 'end'; }
  await scene(async () => {
    look(a); await say('Goodbye! Lovely of you to have come.'); await hero(flag('emrys') ? 'Your brother says he won’t be long.' : 'I’ve only just got here.');
    await say(flag('emrys') ? 'He says that.' : 'That’s right. That’s when you say it.');
    await tell('There’s a table laid for two. One of the plates has a lid on it, and there’s steam coming out from under.');
    await say('That’s his. I dished it up nine years ago, and it was stone cold. It’s been coming on nicely ever since.');
    await pick([
      { t: '“What’s he hitting?”', tag: 'ask', run: async () => { await say('We had a dog. Midge. She got out in the big storm, and he went to look for her.'); await say('He came back in for the stick. He said there was something out there in the dark, all teeth, and it’d had her.'); await say('I said, did you see it? He said he’d seen its eyes.'); } },
      { t: '“Don’t you mind?”', tag: 'heart', run: async () => { await say('I minded for a bit. Then I had two chairs, and I got used to putting my feet on one of them.'); await say('I’d like my foot-chair filled, if I’m honest. That dog went the same night, you know. He’s never got over it.', 45); } },
    ]);
    await say('Here. This is hers. I’ve washed it. He won’t stop for me, and he won’t stop for supper, but he’d stop for that.');
    setFlag('lead'); G.sfx('pickup'); G.toast('A dog’s lead', 39);
  });
  log('Elspeth gave me a dog’s lead. It’s been washed. She says he’d stop for that.'); G.persist(); return 'end';
}
STORY.bk_emrys = {
  plain: true, safe: true, before: told,
  greet: () => flag('home') ? ['We went for a walk. We went all the way round, and nobody hit anything.', 'She’s asleep on my foot. I’ve not been able to feel it since breakfast. It’s wonderful.', 'I keep my hands in my pockets now. She likes to know where they are.'][S.day(G.save) % 3]! : ['I finished it, you know. Nine years. Did Elspeth tell you?', 'I don’t know what to do with my mornings.', 'I’ve hung the stick up. I don’t like looking at it. I don’t know why that is.'][S.day(G.save) % 3]!,
  topics: (a) => { const say = by(a); return flag('home') ? [{ t: 'How’s Midge?', tag: 'heart' as const, run: async () => { await say('She still goes in the other room if I drop something.'); await say('Then she comes back. She doesn’t have to. She comes back every time.', 44); } }] : [{ t: 'What was it, in the end?', tag: 'ask' as const, run: async () => { await say('You said nothing much. I’ve thought about that.'); await say('It’s funny. I can remember it being big. I can’t remember it ever coming at me.', 45); } }]; },
};
STORY.bk_elspeth = {
  plain: true, safe: true, before: atHome,
  greet: () => flag('home') ? 'Two for supper, and one underneath it. Goodbye, love. Come in.' : 'He ate the lot. He said it was the best thing he’d ever tasted. It was nine years old.',
  topics: (a) => { const say = by(a); return flag('free') ? [{ t: 'Whose bowl is that?', tag: 'heart' as const, run: async () => { await say('Something comes for the scraps. After dark, on the back step. I leave the gate on the latch.'); await say('She’s got ever so grey round the chin. I haven’t told him. I’m waiting for him to go out there with his hands empty.', 44); } }] : []; },
};

// ---- the thing itself ------------------------------------------------------------------------------------------------------------------
/** It’s up, and there’s nobody left to hit it but you. */
function loose(k: number): void {
  if (idol) { idol.gone = true; idol = null; G.map.rebuildSolid(); } if (foe || done()) return;
  const q = G.map.nearestFree(ring.x, ring.y, 14), f = makeFoe({ ...HOUND }, q.x, q.y, { tag: GROWN, danger: Math.min(4, G.danger) }); f.hp = f.maxHp * 0.985 * k; f.aggro = true; f.cd = 1.6; f.scale = size(f.hp / f.maxHp); f.bossName = undefined; foe = f; last = f.hp; said = 0;
  G.sfx('growl', f.x, f.y, 0.6); G.shake(5); G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 20, dur: 0.6, scale: 1.8, grow: 0.8 });
}
const GREW = ['That’s what I do!', 'See? Nine years.', 'It gets cross when you do that.', 'I’d only just got it down to that!'], SHRANK = ['What’s it doing? What are you doing?', 'You’re not even touching it.', 'Was it always that small?'];
function tickFoe(dt: number): void {
  const f = foe; if (!f || ending) return; if (f.gone || f.dead) { foe = null; return; }
  const k = f.hp / f.maxHp, e = find('bk_emrys'); f.scale = size(k); f.r = 9 + 17 * k; f.def!.dmg = 5 + 12 * k; f.def!.speed = 88 - 14 * k; f.aggro = true; f.lostT = 0;
  if (f.hp > last + 1) { hit = 1.4; if (e && !e.bubble && Math.random() < 0.75) e.say(GREW[said++ % GREW.length]!, 2.6, 46); } hit -= dt;
  const step = [0.7, 0.42, 0.2].findIndex((n) => last / f.maxHp > n && k <= n); if (step >= 0 && e) e.say(SHRANK[step]!, 3, 48); last = f.hp;
  G.meter = { label: hit > 0 ? 'It’s getting bigger' : k < 0.97 && f.left > 1.1 ? 'It’s getting smaller' : 'It’s enormous', v: k, bad: hit > 0 };
  if (k <= SMALL) { ending = true; void over(f); }
}
async function over(f: Actor): Promise<void> {
  const a = find('bk_emrys'), at = { x: f.x, y: f.y }; f.gone = true; foe = null; G.meter = null; G.shots.length = 0; G.teles.length = 0; for (const q of G.hostiles()) if (dist(q.x, q.y, at.x, at.y) < 420) q.gone = true; G.combatT = 0;
  G.addFx({ sprite: 'fx_6', x: at.x, y: at.y - 12, dur: 0.9, scale: 1.2, grow: 0.7 }); G.sfx('quiet', at.x, at.y, 1.6);
  if (!theirs('backwards') || !a) { ending = false; const r = extra('rabbit', at.x, at.y); r.human = false; r.passive = true; r.mode = 'idle'; await wait(0.8); await scene(() => tell('It’s a rabbit. It was always a rabbit. It looks at you for a moment, and then it goes home.')); log(`I left something in ${G.prof!.name} alone for long enough, and it turned out to be a rabbit.`); earn('Backwards'); G.sfx('level'); G.persist(); return; }
  await scene(async () => {
    const d = extra('collie', at.x, at.y, a); d.human = false; d.pet = true; d.scale = 0.9; look(d); await wait(0.7);
    await tell('It’s about the size of a dog.'); await tell('It’s exactly the size of a dog. It’s got a collar on.');
    const say = by(a); a.fx = -1; await say('It’s gone quiet. Is it dead? I can’t look.');
    await tell('She’s shaking. She looks at him, and then at you, and then at the gap in the hedge.');
    await pick([
      { t: '“Emrys. It’s Midge.”', tag: 'heart', run: async () => {
        a.face(d.x, d.y); await say('No.'); await say('No, I saw it. It was all teeth.', 45); await hero('It was dark. She was frightened.'); await say('So was I.', 45);
        const q = G.map.nearestFree(d.x - 26, d.y + 6, 7); void walkTo(a, q.x, q.y, 58); await wait(1.2); a.face(d.x, d.y);
        await tell('He puts the stick down, a long way away. He gets on his knees, and he puts out his hand, and he leaves it there.'); await tell('You’ve never seen anybody do so much nothing.');
        d.face(a.x, a.y); await wait(0.9); await tell('She smells it. She thinks about it for a long time. Then she puts her chin in it.');
        await say('Nine years. She could’ve gone anywhere.'); await tell('He’s talking to the dog. You’re not sure he knows you’re still here.'); await say('You were waiting for me to stop. You daft thing. You were just waiting for me to stop.', 44);
        setFlag('home', S.day(G.save) + 1); log('It was Midge. It was Midge the whole time. They’ve gone in for their supper.');
      } },
      { t: '“It’s gone. You got it.”', tag: 'talk', run: async () => {
        await tell('You look at the gap in the hedge as well. She’s through it before you’ve finished.'); G.sfx('rustle', d.x, d.y); const q = G.map.nearestFree(d.x + 220, d.y - 130, 7); void walkTo(d, q.x, q.y, 190).then(() => { d.gone = true; }); await wait(1.2); a.face(G.player.x, G.player.y);
        await say('I got it?'); await say('I knew I’d got it. I said. What was it?'); await hero('Nothing much, in the end.'); await say('Nine years. …It feels like it ought to feel like more than this.', 45); await say('Is she still cross? About supper?');
        setFlag('free', S.day(G.save) + 1); log('I told Emrys he’d got it. Midge went through the hedge without looking back. I hope that was right.');
      } },
    ], 'He hasn’t turned round');
    G.ui.endTalk(); await G.ui.fade(true); d.gone = true; a.gone = true; if (idol) idol.gone = true; supper(); await wait(0.5); await G.ui.fade(false);
  });
  ending = false; earn('Backwards'); G.sfx('level'); G.persist();
}

// ---- the house ---------------------------------------------------------------------------------------------------------------------------
let house: P2 = { x: 0, y: 0 };
/** Everybody who’s come in is at the table. */
function supper(): void {
  const m = G.map, e = find('bk_elspeth'), q = m.nearestFree(house.x + 34, house.y + 12, 8), a = stand(emrys(q), q); a.face(house.x, house.y); if (e) a.face(e.x, e.y);
  if (flag('home')) { const p = m.nearestFree(q.x + 20, q.y + 10, 6), d = extra('collie', p.x, p.y, a); d.human = false; d.pet = true; d.scale = 0.9; } else lay('icons_162', m.nearestFree(house.x - 44, house.y - 6, 6), { label: 'A bowl' }, 'It’s been licked very clean. Neither of them has said anything about it.');
}
const GOODBYE = ['Goodbye! It’s been lovely. What’s your name?', 'Off you go, then. You’ve only just got here.', 'Goodbye. I’ll miss you, once we’ve met.', 'Thank you for what you’re about to do.', 'Cheerio! I hope you like it, whatever it was.', 'You’ll be glad you came. You looked ever so happy going out.', 'I’m sorry about what I’m going to say. Goodbye.'];
/** Tail first, and quite at home with it. */
function flock(): void { const r = (k: number) => ((G.seed * (k + 5) * 6151) % 1000) / 1000, c = G.map.centre; birds = []; for (let i = 0; i < 6; i++) birds.push({ s: '', wing: i, x: c.x + (r(i) - 0.5) * 700, y: c.y + (r(i + 20) - 0.5) * 460, h: 70 + r(i + 40) * 30, flip: r(i + 60) < 0.5 }); }
export const hello = (a: Actor): string => GOODBYE[(a.id + S.day(G.save)) % GOODBYE.length]!;
export const backwards: RareDef = {
  id: 'backwards', name: 'Backwards', sub: 'Goodbye, goodbye',
  log: 'Somebody waved at me, and said goodbye, and asked me my name.',
  page: 'They say goodbye when you turn up. The rain goes home. Nothing you hit stays hit.', after: 'It only wanted leaving alone.',
  song: 'backwards', sound: 'unfold', pitch: 0.6,
  hearsay: 'Had one in who paid, and ate, and then asked me what was on. {s}, he’d come from. He thanked me on his way in. Nobody thanks me on their way in.',
  aside: { runa: 'I clipped that boar, and it’s limping less. It’s limping less.', sable: 'They’ve locked all their doors from the outside. I respect that.', thessaly: 'Look at the rain. It’s going home.', juno: 'That man’s just given me change for something I haven’t bought.', '*': 'We’ve only just got here. Why’s everybody saying goodbye?' },
  over: () => false,
  lay: () => {
    idol = null; foe = null; hit = 0; said = 0; ending = false; birds = []; const m = G.map, own = theirs('backwards'); flock();
    const b = [...m.buildings].sort((x, y) => dist(x.x, x.y, m.centre.x, m.centre.y) - dist(y.x, y.y, m.centre.x, m.centre.y))[0]; house = b ? clear(b.doorX + 52, b.doorY + 42, 34) : clear(m.centre.x, m.centre.y - 40, 40);
    if (own) {
      lay('pr_myst_25', house, { label: 'A table, laid for two', bw: 34, bh: 10 }, () => tell(done() ? 'Two plates. They’re both empty. They’ve both got gravy on them.' : 'Two plates. One’s empty. One’s got a lid on it, and it’s nearly too hot to touch.'));
      const q = m.nearestFree(house.x - 30, house.y + 10, 8), e = stand(elspeth(q), q); e.face(q.x, q.y + 30); if (done()) { supper(); return; }
    } else if (done()) return;
    ring = site(210, 150, 1.55); m.groups = m.groups.filter((g) => dist(g.x, g.y, ring.x, ring.y) > g.r + 300);
    // Everything he’s broken on it so far.
    if (own) for (let i = 0; i < 6; i++) { const an = TAU * (i / 6) + 0.4; lay(['weapons_0', 'weapons_2', 'icons_124', 'weapons_5', 'icons_124', 'icons_172'][i]!, { x: ring.x + Math.cos(an) * (104 + (i % 3) * 16), y: ring.y + Math.sin(an) * (70 + (i % 2) * 12) }, { floor: true, rot: an * 2.3, scale: 0.62 }); }
    else lay('pr_myst_19', clear(ring.x - 90, ring.y + 46, 20), { label: 'A sign' }, 'Somebody’s worn a ring in the grass, going round and round. “It was the size of a teacup,” it says on the sign. “I’ve gone for a bigger stick.”');
    if (own) { const q = m.nearestFree(ring.x - (flag('sat') ? 120 : 62), ring.y + (flag('sat') ? 34 : 22), 9), a = stand(emrys(q), q, ring); if (flag('sat')) { a.fx = -1; a.fy = 0.2; } }
    if (own ? flag('sat') : flag('woke')) { loose(1); return; }
    idol = lay('cr_hushhound', ring, { label: 'Something enormous', bw: 70, bh: 26, scale: size(1) }, async () => {
      if (own) { await tell('It’s got its eyes shut, and its ears flat, and it’s as big as a shed. It isn’t doing anything. It’s only being hit.'); return; }
      await tell('It’s as big as a shed. It opens one eye.'); setFlag('woke'); loose(1);
    });
  },
  tick: (dt) => {
    rule.back = true; rule.strange = true;
    for (const q of birds) { q.x -= (q.flip ? -1 : 1) * dt * 34; if (q.x < -60) q.x = G.map.pw + 50; if (q.x > G.map.pw + 60) q.x = -50; } birds.forEach((q, i) => { q.wing = i * 2 - G.time * 9; }); rule.hang = [...birds];
    if (G.dead) return;
    // He’s been keeping it up all this time, and he keeps it up while you watch.
    if (idol && !flag('sat')) {
      const a = find('bk_emrys'); idol.scale = size(1) + clamp(hit, 0, 1) * 0.05; hit -= dt * 3; if (!G.busy && a && dist(a.x, a.y, G.player.x, G.player.y) < 420) { swing -= dt; if (swing <= 0) { swing = 1.5; hit = 1; a.start('heavy', 0.4); a.hop = 0.22; G.sfx('hit', idol.x, idol.y, 0.8); G.addFx({ sprite: 'fx_0', x: a.x + 22, y: a.y - 20, dur: 0.16, scale: 0.8, rot: -0.2 }); G.sparks(idol.x - 34, idol.y - 30, 4, '#c8a0ff', 60); G.float(idol.x, idol.y - 104, 'Better', '#a6f0b4'); } }
    }
    if (!G.busy) tickFoe(dt);
  },
  end: () => { idol = null; foe = null; birds = []; ending = false; },
};
let swing = 1;
