// Acts III to V. He is sitting at your bench, then the first place that was kind to you goes quiet.
import { TAU, dist } from '../engine/math.ts';
import { G } from '../game/game.ts';
import { alert, makeFoe } from '../game/foes.ts';
import { kill, later } from '../game/combat.ts';
import { clearBubbles, guarded, makeCompanion } from '../game/folk.ts';
import { propHooks } from '../game/interact.ts';
import { GARAGE, enterGarage, leaveRoom, refreshCrew, wait } from '../game/places.ts';
import { STORY, join, type Topic } from '../game/talk.ts';
import * as S from '../game/state.ts';
import type { Actor } from '../game/actor.ts';
import type { Building, GameMap } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { M, W, as, by, cast, digit, door, evidence, exit, extra, has, heardLive, hero, lives, log, look, message, music, near, num, pick, place, prop, rel, room, scene, st, stroll, tell, walkTo, whereIs, type Spot } from './lib.ts';
import { HOLLOW } from './hollowmere.ts';
import { PIP_CALL } from './garage.ts';
import { deliverKit } from '../game/relight.ts';

export const ARCHIVE = 2600;
const GREY = (a?: Actor) => as('Grey', 'greyopen', 0.72, a), CRY = (a?: Actor) => as('Grey', 'greycry', 0.72, a);

// ================================ III: at your bench ============================================================
export async function benchScene(): Promise<void> {
  const s = st(), again = !!s.greyFight;
  await scene(async () => {
    let g = G.actors.find((a) => a.tag === 'grey');
    if (!g) { g = extra('greyopen', 226, 142); g.tag = 'grey'; }
    g.fx = 0; g.fy = -1;
    G.player.x = 330; G.player.y = 210; G.player.face(g.x, g.y); G.snapCam();
    music('quiet');
    const say = GREY(g);
    if (!again) {
      await G.ui.picture('c_bench', ['A work light burns over your bench. Someone has cleared just enough space on it for two elbows.', 'The man in grey is sitting in your chair. Above him, the crooked shelf is finally level.']);
      await say('You used the wrong screws. I spent fourteen months blaming the wall.');
      await hero('Get out of my chair.', 'angry');
      g.face(G.player.x, G.player.y);
      await say('I kept thinking one of you would come after me. I planned what I’d say the whole way over. Now it’s gone.');
      await hero('Start with my dog.', 'angry');
      await say('On Wednesday, in my garage, mine took the same wire with the same teeth marks. She ran straight through the ring. I laughed. First dog ever in another universe.');
      await say('A week later I heard her scratching at the kitchen door. I’d slept there every night, waiting. I let her in before I’d turned on the light.', 45);
      await say('Something was wearing her. It took my neighbour’s voice first. Then the whole street’s.');
      await say('For two years I was the last voice in my world, {n}. I read the backs of tins aloud just to finish a sentence.', 45);
      await hero('So you came here and killed my dog.', 'sad');
      await say('I found the other garages and worked out which night each coil would light. If she never goes through, nothing can come back wearing her skin.');
      await say('Four hundred and eleven times, I took the collar away with me. I left yours here.');
      await say('I thought if I left with empty hands, it would mean I was finished.', 45);
      const talk = async () => {
        if (!has('tape')) return;
        await hero('Crumb sat on your feet and you let her live. I’ve heard the tape.', 'angry');
        await say('For nine days. On the tenth I went back with my shopping. A whole town gone silent because I couldn’t bring myself to move my feet.', 45);
        await hero('Who did you buy the pear from? Did Crumb even go into the shop with you?');
        await tell('He grips the edge of the bench. You can watch him walking back down that street in his head.');
        await say('Don’t. I need to be able to do this again.');
      };
      await pick([
        { t: '“Halden. You’re wrong about the dogs.”', tag: 'heart', run: talk },
        { t: '“She trusted you.”', tag: 'side', run: async () => { await say('I know. If I’d been anyone else, I couldn’t have got near enough.', 45); await talk(); } },
        { t: 'Reach for your weapon', tag: 'fear', run: async () => { await say('I’d have done exactly the same.'); } },
      ]);
      await say('I came for your portal gun. One of us walking through those doors is enough. Put it on the bench and step away.');
    } else await say('Leave it on the bench. Please don’t make me ask again.');
    g.gone = true;
    s.greyFight = 1; G.d!.flags.retry = 1;
    const b = makeFoe('grey', 226, 158, { tag: 'greyboss', name: 'The Man in Grey', danger: 4 }); b.stop = 0.4;
    b.face(G.player.x, G.player.y); alert(b); b.cd = 1;
    G.ui.banner('The Man in Grey', 'He knows every move you’re about to make');
    music('boss');
  });
}
async function benchEnd(b: Actor): Promise<void> {
  const s = st();
  s.greyFight = 0; s.benchTalk = 1; delete G.d!.flags.retry;
  G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  b.gone = true;
  await scene(async () => {
    const g = extra('greyopen', b.x, b.y, G.player), say = GREY(g);
    music('quiet');
    await say('I’d forgotten how hard you fight when somebody’s expecting you back.', 50);
    G.sfx('dial');
    await tell('Your answering machine picks up. Through a whistle of static, a child takes an enormous breath.');
    const pip = as('Pip, radio', 'pip_scared', 1.5);
    for (const t of PIP_CALL) await pip(t, 50);
    heardLive('pip');
    await wait(0.6);
    await say('Hollowmere? I checked every house. There’s no bench there, no ring, no first crossing. I checked last autumn.', 47);
    await hero('You slept in their clinic.', 'angry');
    await tell('He looks down at his hands. He tries to wipe them on his coat without you seeing.');
    await say('I can’t stand in another street and listen to it happen.', 45);
    G.sfx('portalOpen'); G.ringOpen = true;
    await walkTo(g, 359, 150, 90);
    G.sfx('portal'); g.gone = true; G.ringOpen = false;
    s.call = 1; G.save.act = 3;
    W(HOLLOW).flags.quiet = 1;
    log('Grey says something came back wearing his dog, so he kills every other dog before she can cross. Now that thing is in Hollowmere, where nobody ever built a ring.');
    G.gain('credits', 60); G.award('medgel', 3); G.award('cell', 2);
    await hero('World Three. I’m coming, Pip.', 'angry');
    music('garage');
  });
  G.persist();
}

// ================================ III: hold the clinic ===========================================================
let wave = 0, warmth = 100, waveT = 0, told = false;
const alliesHere = () => G.actors.filter((a) => a.tag === 'guest');
export async function enterQuietHollow(): Promise<void> {
  const s = st(), d = G.d!, first = !s.quietSeen;
  s.quietSeen = 1;
  G.actors = G.actors.filter((a) => a.team !== 'foe' && a.tag !== 'guest');
  wave = 0; warmth = 100;
  if (!first) { for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; } s.siege = 0; delete d.flags.retry; G.ui.toast('The clinic is still holding. Go and see Doctor Ilse.', 55); return; }
  await scene(async () => {
    await G.ui.picture('c_quiet', ['The lamps are lit. People stand in their doorways, mouths open, silently collecting snow on their tongues.', 'A loose shutter hits a wall. You can see it, but it makes no sound.', 'Somewhere behind the red cross, someone is counting very fast.']);
    await hero('Pip!', 'shock');
    await tell('“Seventy-one thousand and four, seventy-one thousand and five, seventy-one thousand and BOOTS! Doctor, I can hear boots!”');
  });
}
export const quietIlse = async (a: Actor): Promise<'end' | 'menu' | void> => {
  const s = st(), say = by(a);
  if (!s.call || s.quietDone) return;
  if (!s.ilsePlan) {
    s.ilsePlan = 1;
    await say('He said you’d come. He fitted it in between every hundred.', 45);
    await say('The first one to lose their voice slept in the bed your man used. Then the next bed. By morning it was half the village, trying to shout from their windows.');
    await say('Watch the frost. When a pipe knocks and Tam knocks back, it retreats an inch. When Tam sleeps, it creeps right up to the glass.');
    await hero('So answering pushes it back. What if the whole street answers?', 'smile');
    await say('I can run the boiler hot enough to rattle every pan in Hollowmere. Pip knows what to do with a spoon.');
    await say('Keep those things off the clinic door while I build up pressure. If the heat goes out, we start again. Tell me when you’re ready.');
    log('The Quiet backs away when someone answers. I need to hold the clinic door while Ilse gets the boiler hot enough to rattle the whole village.');
  } else await say('We’ve got pressure. Pip’s got a spoon. Ready?');
  const i = await pick([{ t: 'Light it. I’ll hold the door.', tag: 'fear' }, { t: 'Give me time to prepare', tag: 'bye' }]);
  if (i === 0) { await say('When it’s over, you come back in through this door. That’s an instruction.', 44); await startSiege(); }
  return 'end';
};
async function startSiege(): Promise<void> {
  const s = st(), d = W(HOLLOW), fuel = String(s.fuel ?? '');
  if (G.kind === 'interior') { await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++; await G.ui.fade(false); }
  s.siege = 1; d.flags.retry = 1; wave = 0; warmth = 100; waveT = 3; told = false;
  for (const a of G.actors) if (a.person && a.team === 'folk') { a.mode = 'inside'; a.hidden = true; }
  const b = G.map.buildings[0]!, come: string[] = [];
  const invite = (id: string, ok: boolean) => { const m = d.people[id], p = G.people.find((q) => q.id === id); if (!ok || !p || m?.dead || m?.away || m?.moved) return; const q = near(G.map, b.doorX + (come.length % 2 ? 60 : -60) * (1 + (come.length >> 1)), b.doorY + 50), c = makeCompanion({ seed: HOLLOW, id: p.id, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: Math.max(4, p.danger), species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch }, q.x, q.y); c.tag = 'guest'; G.actors.push(c); come.push(p.name); };
  const R = (id: string) => d.people[id]?.rel ?? 0;
  invite('bram', fuel === 'own' || fuel === 'ice' || R('bram') >= 20);
  invite('runa', R('runa') >= 15);
  invite('warrick', R('warrick') >= 25);
  invite('edda', fuel === 'own' && R('edda') >= 10);
  await scene(async () => {
    G.sfx('boom'); G.shake(6);
    await tell('Orange light climbs the windows. A pipe knocks twice. A spoon strikes a pan.');
    if (come.includes('Bram Holt')) await as('Bram Holt', 'bram', 0.82)(fuel === 'own' ? 'You stood up for my house. My turn to stand up for yours.' : 'Brought what I could. Where do you want it?', 56);
    if (come.length) await tell(come.length === 1 ? `${come[0]} takes the step beside you. Their boot heel comes down in time with the spoon.` : `${come.slice(0, -1).join(', ')} and ${come[come.length - 1]} take the step beside you. One by one their heels pick up the beat.`);
    else await tell('The step beside you stays empty. Then, from the other side of the door, comes one small clang of a spoon.');
    if (fuel === 'store') await tell('Ilse opens the clinic’s fuel store. The second load is ready before the first burns down.');
    if (fuel === 'ice') await tell('Meltwater drips off sacks of ember from the north ice. Ilse feeds the boiler by the shovelful.');
  });
  G.ui.banner('Hold the clinic', 'Keep the doorway clear');
  music('boss');
}
function siegeWave(n: number): void {
  const b = G.map.buildings[0]!, sets: [string, number, boolean?][][] = [[['shadeling', 5]], [['shade', 2], ['shadeling', 4]], [['hollow', 3], ['hushhound', 1]], [['shade', 2], ['hushhound', 2], ['shadeling', 3]]];
  let k = 0;
  for (const [id, c] of sets[n]!) for (let i = 0; i < c; i++, k++) {
    const a = 0.15 * Math.PI + (k / 8) * 0.8 * Math.PI + Math.random() * 0.2, q = G.map.nearestFree(b.doorX + Math.cos(a) * 330, b.doorY + Math.sin(a) * 260, 9);
    const f = makeFoe(id, q.x, q.y, { tag: 'siege', danger: 3 });
    G.addFx({ sprite: 'fx_6', x: q.x, y: q.y - 14, dur: 0.6, scale: 0.9, grow: 0.5 });
    if (k % 2) { f.aggro = true; f.cd = 1 + Math.random(); } else { f.guardX = b.doorX + (Math.random() - 0.5) * 50; f.guardY = b.doorY + 6; f.lostT = 999; }
  }
  if (n === 3) { const q = G.map.nearestFree(b.doorX, b.doorY + 300, 9), f = makeFoe('hushhound', q.x, q.y, { tag: 'siege', danger: 4, elite: true, name: 'The Stolen Bark' }); f.aggro = true; f.cd = 2; }
  G.sfx('quiet');
  G.ui.banner(`Wave ${n + 1} of 4`, ['Coming from between the houses', 'They’re heading for the pipes', 'They’re wearing your neighbours’ coats', 'You can hear barking inside your head'][n]);
}
export const siegeLine = () => `Defend the door · ${Math.max(1, wave)}/4 · Warmth ${Math.ceil(warmth)}%`;
function tickSiege(dt: number): void {
  const s = st();
  if (!s.siege || G.busy || G.dead || G.kind !== 'world' || G.seed !== HOLLOW) return;
  const b = G.map.buildings[0]!, foes = G.hostiles().filter((a) => a.tag === 'siege');
  let at = 0;
  for (const f of foes) if (dist(f.x, f.y, b.doorX, b.doorY) < 62) at++;
  if (at) { warmth -= dt * at * (s.fuel === 'store' || s.fuel === 'ice' ? 1.6 : 2.8); if (Math.random() < dt * 5) G.addFx({ sprite: 'fx_6', x: b.doorX + (Math.random() - 0.5) * 50, y: b.doorY - 20, dur: 0.5, scale: 0.5, grow: 0.4 }); if (!told) { told = true; G.toast('Clear the door! We’re losing heat!', 47); } }
  if (warmth <= 0) { warmth = 100; void lostDoor(); return; }
  if (foes.length === 0) {
    waveT -= dt;
    if (waveT <= 0) {
      if (wave >= 4) { s.siege = 0; void siegeWon(); return; }
      siegeWave(wave); wave++; waveT = 3.2; told = false;
      if (wave > 1) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 20); G.float(G.player.x, G.player.y - 50, 'Warmth from the clinic', '#ffc36b'); }
    }
  }
}
async function lostDoor(): Promise<void> {
  const s = st();
  s.siege = 0; s.doorLost = num('doorLost') + 1;
  await scene(async () => {
    await G.ui.fade(true);
    G.actors = G.actors.filter((a) => a.tag !== 'siege' && a.tag !== 'guest');
    for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; }
    G.player.hp = G.player.maxHp;
    await G.ui.fade(false);
    await as('Dr. Ilse Maren', 'ilse', 1)('We lost the heat. I’ve got the pilot light going again. Catch your breath, then come and find me.');
  });
  delete W(HOLLOW).flags.retry; music('quiet');
}
async function siegeWon(): Promise<void> {
  const s = st(), d = W(HOLLOW);
  delete d.flags.retry; delete d.flags.quiet; clearBubbles();
  s.quietDone = 1; G.save.act = 4; G.save.helped += 3;
  await scene(async () => {
    G.sfx('boom'); G.shake(6); await wait(0.4);
    await tell('Two great knocks run beneath the square. An answer comes from a house so far up the hill you can barely see its roof.');
    await tell('Then a cough. A saucepan. A chair dragged across floorboards. Somebody swears at the top of their lungs. The village has its voice back.');
    music('frost');
    for (const a of G.actors) if (a.person && a.team === 'folk' && !a.mem?.dead) { if (a.tag !== 'in') { a.hidden = false; a.mode = 'idle'; } }
    G.actors = G.actors.filter((a) => a.tag !== 'guest');
    const b = G.map.buildings[0]!, il = extra('ilse', b.doorX, b.doorY + 4, G.player), pp = extra('pip', b.doorX + 26, b.doorY + 12, G.player), P = as('Pip', 'pip', 1.55, pp), I = as('Dr. Ilse Maren', 'ilse_smile', 1, il);
    look(il);
    await P('Seventy-three thousand, two hundred and nine! Did you hear the very first one?', 44);
    await hero('I heard you get to four, and then I lost you. I’m so glad you kept going.', 'smile');
    if (s.pipHow === 'fear') { s.pipSorry = 1; await P('I shut my eyes, like you told me to before. But this time I kept my mouth open.'); await hero('I was wrong to frighten you. I’m sorry, Pip.', 'sad'); }
    await I('That’s the first accurate medical history I’ve had all day. Both of you, sit down.', 44);
    const ilse = as('Dr. Ilse Maren', 'ilse', 1, il);
    await ilse('I stripped the bed your man slept in. There’s the same blue grit that’s on your gun, ground right through the mattress.', 45);
    await ilse('I found this in the seam. “Juno, you were right to leave. If I come back, don’t let me in. I’ll ask in a voice you know.” On the back it says 2600.');
    G.save.marks[ARCHIVE] = 'The Long Archive · Juno, who left him'; if (!G.save.dialled.includes(ARCHIVE)) G.save.dialled.push(ARCHIVE);
    s.page = 1;
    log('Hollowmere answered. Ilse found a letter Grey never sent, to a woman called Juno who once left him. The number on the back is 2600.');
    G.fame(40); G.gain('credits', 120); G.award('ink', 2); G.award('alloy', 3);
    for (const p of G.people) rel(HOLLOW, p.id, 18);
    il.gone = pp.gone = true;
  });
  message('dot2');
  G.toast('Long Archive added · 2600', 62);
  G.persist();
}

// ================================ IV: the witness =================================================================
export function peopleArchive(m: GameMap): Person[] {
  return [
    cast('juno', 'Juno Azar', 'juno', 'scholar', ['paranoid', 'loyal'], 6, door(m, 0, 50, 46), 0, { story: 'juno', still: true, title: 'Archivist', likes: ['tea', 'book', 'record'], pitch: 1.02, ties: [{ to: 'index', kind: 'friend' }] }),
    cast('index', 'Index', 'auto1', 'scholar', ['loyal', 'proud'], 4, door(m, 1, -40, 46), 1, { likes: ['book', 'record'], pitch: 0.85, trades: true, ties: [{ to: 'juno', kind: 'friend' }], quest: { kind: 'fetch', item: 'lens', n: 3 }, greet: st().quietDone || st().route ? ['Filed under HIM, pending review.', 'I sleep for her. Nice dreams.'] : ['Visitors may use any door to leave.'] }),
    cast('tamsin', 'Tamsin', 'nomadw', 'trader', ['joker', 'greedy'], 5, near(m, m.centre.x - 90, m.centre.y + 70), 1, { likes: ['whisky', 'watch'], trades: true, ties: [{ to: 'index', kind: 'friend' }], tip: { kind: 'poi', poi: 'poi3', text: 'poi:vault', need: 12, price: 26 }, quest: { kind: 'hunt', enemy: 'scorpion', n: 4 } }),
  ];
}
// Her tapes hold the last digit, so she stays out of every fight until she has played them.
guarded.f = (p) => p.story === 'juno' && !st().route;
/** An old save can have lost her before she showed anybody the reels. Her desk still knows. */
export const junoLost = () => !!st().quietDone && !st().route && !lives(ARCHIVE, 'juno');
export function roomArchive(b: Building, m: GameMap): void {
  if (b === (G.outside?.map ?? G.map).buildings[0] && junoLost()) place(m, 'pr_common_6', 150, 132, { tag: 'junoNotes', label: 'Juno’s field notes', light: { r: 60, c: '#9fd8ff', dy: -8 } });
}
propHooks.push(async (p) => {
  if (G.seed !== ARCHIVE || p.tag !== 'junoNotes') return false;
  const s = st();
  if (!junoLost()) { await tell('The last reel ticks round. Blue light falls across an empty chair.'); return true; }
  if (!s.wyrm) {
    await tell('There’s a reel labelled FOR THE NEXT ONE. The projector’s reading lens has been torn out, and glass scales are wedged in the hole.');
    if (!s.wyrmAsk) wyrmAsk('The Glass Wyrm has the reading lens. Bring it back to the projector in Juno’s archive.');
    return true;
  }
  await scene(async () => {
    await tell('The lens slips into place. Blue light falls across your hands.');
    const rec = as('Juno, recording', 'juno', 1.02);
    await rec('If you’re playing this, I’m sorry we missed each other. Pull up a chair. You’ll want to check my figures.');
    await analysis(rec);
    grant(false);
  });
  return true;
});
STORY.juno = {
  before: async (a) => {
    const s = st(), say = by(a), good = G.save.evidence.length >= 5 || S.renown(G.save) >= 5 || !!s.wyrm;
    if (a.ally || a.tag === 'crew' || s.route) return;
    if (!s.quietDone) {
      await say('Keep your hands where I can see them. If you want his address, bring me something he wrote and never sent.', 47);
      if (!s.junoEarly) { s.junoEarly = 1; log('Juno, in world 2600, wants to see a letter Grey wrote and never sent. I should keep following his trail.'); }
      return 'end';
    }
    if (!s.juno) {
      s.juno = 1; a.mem!.met = true;
      if (s.junoEarly) await say('So he did write to me, after all. Give me a second.', 45);
      await tell('A rifle barrel follows your right hand. Behind it, a woman in goggles has gone very pale.');
      await say('Roll up your sleeves. Which arm did she bite?', 47);
      await hero('Neither. He came to my garage. I’m number four hundred and twelve.');
      await say('Put your sleeves down.', 45);
      await say('I used to keep count of them for him. I stopped. Apparently he didn’t.');
      await say('I was nineteen when he carried me out of a silent town. I went through forty worlds with him.');
      await say('It took me six years to ask which way he’d been heading when he found me.', 45);
      log('Juno Azar used to travel with Grey and keep count for him. Now she keeps an archive.');
    } else await say('Sleeves. Sorry. I do that every time now.');
    if (!good) { await say('I trusted that face once. Bring five pieces of evidence, or a renown of five, or my reading lens back from the Glass Wyrm. Then we’ll talk.'); s.junoWait = 1; if (!s.wyrmAsk) wyrmAsk(); return 'menu'; }
    if (!s.junoOpen) {
      s.junoOpen = 1;
      if (!s.wyrm) {
        await say(G.save.evidence.length >= 5 ? 'Five entries, with dates, places, and the parts that don’t fit. I can work with this.' : 'I’ve asked around. People remember how you treated them after you got what you wanted. Come in.');
        await say('I have four hundred recordings. Play them in order and you’ll hear what’s happening. I showed him once.');
        await say('But a Glass Wyrm has since eaten my reading lens, and the wall around it. I need that lens back.');
        wyrmAsk();
        return 'menu';
      }
    }
    if (s.wyrm) { await route(a); return 'end'; }
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'He kept his light switch on the other side. I still find myself reaching for it over there.' : st().route ? 'You’re cleared to come in. I’ve explained it to the rifle.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'What was Grey like?', tag: 'talk', run: async () => { await say('He was funny. He used to give the voltmeter a little voice. “I can’t take much more of this, Doctor!”'); await say('Then one day the needle hit the stop and I did the voice for it. He didn’t even look up.', 45); } }];
    if (!s.wyrm) out.push({ t: 'Any advice on the wyrm?', tag: 'ask', run: async () => { await say('You’ll see light coming up its throat. Get out of that line. When it lifts its head, get in underneath.'); } });
    if (s.route && !s.ending) out.push({ t: 'How do I seal the door?', tag: 'ask', run: async () => { await say('One person can brace the door from inside, but I don’t know how you’d get them back out. Or six people can hold it shut from outside.'); await say('Ask someone who trusts you to hold a line, and get a real yes. Six different worlds. Two friends in one world only count once.'); } });
    if (s.route) out.push({ t: 'Come with me', tag: 'join', off: a.mem!.rel >= 20 ? undefined : 'Juno needs more trust', run: async () => { if (s.ending) await say('Somewhere he’s never been?'); else { await say('Back to his garage?'); await say('I’ve written him nine years of letters. I’m going to deliver the short version in person.', 44); } join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
function wyrmAsk(note = 'The Glass Wyrm swallowed Juno’s reading lens. She needs it for the tapes.'): void { const s = st(); s.wyrmAsk = 1; const q = (G.outside?.map ?? G.map).pois.find((z) => z.kind === 'den'); if (q && !G.d!.found.includes(q.tag)) { G.d!.found.push(q.tag); G.toast('Glass Wyrm’s den marked', 43); } log(note); }
/** What the reels show, in her own voice or on the recording she left. */
async function analysis(say: ReturnType<typeof as>): Promise<void> {
  await G.ui.picture('c_archive', ['Four hundred reels. Each recording becomes a point of light on the wall. Juno runs the film forward.', 'One light goes out. Then another. Sometimes days apart, sometimes months.', 'She winds back and adds a second film over the first: a tiny blue dot, jumping from world to world.']);
  await say('The blue dot is his gate. A light going dark is the last voice on a recording. Show me one that went dark before the blue got there.');
  await say('He said I had my dates wrong. We spent a whole winter checking them. I wanted them to be wrong too.', 45);
  await hero('It doesn’t get there before him. He brings it with him.', 'sad');
  await say('That thing spent two years in a kitchen with him. His was the only voice it had left to learn.');
  await say('When I went through a gate without him, nothing followed me. It follows him. I have the dates for that, too.');
  digit(4);
  await say(`The last digit of his home number is on the first reel. The whole number is ${String(G.save.zero).split('').join(', ')}. We called his place Seed Zero. That’s where we started counting.`);
  await say('Dial all five digits. You’ll need a Null Stabilizer to keep your footing there; here’s the design. Once you’re in, your gun won’t bring you out until this is settled.');
  await say('One more test. I sent a tone into the dark on six lines. Nothing. Then six people answered, each from a different world, and the dark let go.');
  await say('Find people who trust you, and ask each to hold a line. Six worlds, six promises. You can go with fewer, but then someone has to stay inside.', 44);
}
/** Everything the archive gives you, once, however you came by it. */
function grant(live: boolean): void {
  const s = st();
  if (s.route || !s.quietDone) return;
  s.route = 1; s.design = 1; s.anchors = 1; G.save.act = 4;
  evidence('route'); digit(4);
  G.award('null', 1); G.fame(20);
  if (live) { message('juno'); rel(ARCHIVE, 'juno', 25); }
  log(live ? `Grey’s gate reaches each town before the Quiet does. His home is ${G.save.zero}. Build a Null Stabilizer. For a way out together, ask Trusted friends in six different worlds to hold a line.` : `Juno left a recording: Grey carried the Quiet from world to world. His home is ${G.save.zero}. Fit a Null Stabilizer. Six promises in six different worlds can close the door.`);
  G.toast('Bench design · Null Stabilizer', 19);
  G.persist();
}
async function route(a: Actor): Promise<void> {
  const say = by(a);
  await say('There it is. Hold it up to the light. Good, that crack is in my glasses.');
  await analysis(say);
  grant(true);
}

// ================================ V: Seed Zero ======================================================================
let ally: Actor | null = null;
export async function enterZero(): Promise<void> {
  const s = st(), d = G.d!;
  if (s.ending) return;
  d.flags.norecall = 1; d.flags.retry = 1; G.save.act = 5;
  if (s.zeroStage === 'quiet') { await quietRises(true); return; }
  if (s.zeroStage === 'grey') { s.zeroStage = 'met'; }
  if (s.zeroIn) return;
  s.zeroIn = 1;
  await scene(async () => {
    await G.ui.picture('c_zero', ['The gun dials all five digits. For a moment you can see straight through your own boots.', 'Then you see the slope of your own street, and a light on in the garage. All the other houses are gone.']);
    await hero('Hello?');
    await wait(1.1);
    await tell('You can feel your throat move, but no sound comes out.');
    const c = G.actors.find((q) => q.ally);
    if (c) await by(c)({ sable: 'If we get out of here, I’m sleeping next to a nice loud engine.', runa: 'Dust like this should hold a footprint. Watch our backs.', juno: 'That light. He used to say he’d leave it on for me.', thessaly: 'Put your hand on my throat. You can feel me singing, can’t you?' }[c.person?.id ?? ''] ?? 'Take hold of my sleeve. I’m right here.', 45);
    log('This is Seed Zero, and his garage is still standing. My gun can’t take me home until the door is dealt with.');
  });
}
export function roomZero(b: Building, m: GameMap): void {
  const s = st();
  if (b.role !== 'garage' || G.save.act >= 6) return;
  if (s.zeroStage && s.zeroStage !== 'met') return;
  const g = extra('greyopen', 158, 134); g.tag = 'grey'; g.fx = 0; g.fy = -1;
  place(m, '', 158, 140, { tag: 'him', label: 'Grey', light: { r: 60, c: '#9fd8ff', dy: -20 } });
}
propHooks.push(async (p) => {
  const s = st(), zero = G.seed === G.save.zero;
  if (zero && p.tag === 'him') { await confront(); return true; }
  if (zero && p.tag && G.map.pois.find((q) => q.tag === p.tag)?.kind === 'grave') { await tell(s.ending ? 'BISCUIT. A little green shoot has split the soil at the foot of the stone.' : 'BISCUIT. GOOD GIRL. Grey dust covers everything except the letters. Somebody keeps cleaning them out by hand.'); return true; }
  if (zero && s.ending && p.tag === 'poi0') { await tell('The garage light is out. For once, you don’t reach for the switch.'); return true; }
  return false;
});
async function confront(): Promise<void> {
  const s = st(), g = G.actors.find((a) => a.tag === 'grey'), say = GREY(g), cry = CRY(g);
  if (g) { g.face(G.player.x, G.player.y); G.player.face(g.x, g.y); }
  if (!s.zeroMet) {
    s.zeroMet = 1; s.zeroStage = 'met';
    await say('Is that shelf bracket holding? I had to drill new holes.');
    await say('Keep your voice down. It sleeps outside the kitchen now, right where she used to.');
    await hero('I’ve got things you need to see.');
    await say('I remember saying that to somebody once.');
  } else await say('I’m listening. Go on.');
  let points = num('points'), broke = false;
  const said = (k: string) => String(s.said ?? '').includes(k), mark = (k: string, n: number) => { s.said = String(s.said ?? '') + k; points += n; s.points = points; };
  while (!broke) {
    await pick([
      has('bite') && !said('b') && { t: '“You wept while Ilse stitched you up.”', tag: 'heart', run: async () => { mark('b', 1); await say('Did she tell you it was a dog bite?'); await hero('She told me you asked her twice whether she had a dog.'); await say('The first time I was hoping she’d say no. The second time I was hoping I could go and sit with it in the next room.', 45); } },
      has('collars') && !said('c') && { t: '“You kept the collars.”', tag: 'heart', run: async () => { mark('c', 1); await say('I put them in order and wrote down where each one came from. At night it takes me twenty minutes to read the list.'); await say('There’s one with a bell. I kept a finger on it while I read.', 45); } },
      has('saint') && !said('s') && { t: '“Your box took their voices.”', tag: 'side', run: async () => { mark('s', 1); await say('It stopped their voices reaching her. I wound every turn of that coil myself.'); await hero('And where was the wire to send their voices back?'); await tell('He draws the circuit in the dust with his finger. When he reaches the gap, his finger keeps going, right off the edge of the table.'); } },
      has('blood') && !said('l') && { t: '“Ixi matched your blood with mine.”', tag: 'talk', run: async () => { mark('l', 1); await say('So you know. It was my bench, my house, my dog. I told myself the only person I was hurting was me.', 45); await hero('I was in the room when you did it.', 'sad'); } },
      has('tape') && !said('t') && { t: 'Play him the Halden tape', tag: 'heart', run: async () => { mark('t', 2); await tell('“Crumb’s fine. She’s just eaten the heel off my slipper. If you come back here looking for the first case, start at the pear shop.”'); await say('He couldn’t have known I went in there.'); await tell('Two taps. One bark. Grey reaches down beside his knee.'); } },
      has('route') && !said('r') && { t: 'Lay Juno’s route over the blackouts', tag: 'side', run: async () => { mark('r', 2); await say('She’s got the dates wrong.'); await hero('Pick any one. I’ll wait.'); await tell('He starts at the beginning. He checks the dates forwards and backwards. Then he starts again.'); } },
      { t: '“Enough. You killed my dog.” Fight Grey', tag: 'fear', run: async () => { broke = true; } },
      { t: 'Step away', tag: 'bye', run: () => { lastWasStep = true; } },
    ], points >= 5 ? 'His knuckles have gone white' : undefined);
    if (broke) { await say('Yes. Come outside, before we wake it.'); await duel(); return; }
    if (points >= 5 && said('r') && said('t')) break;
    if (lastWasStep) { lastWasStep = false; return; }
  }
  await tell('His knees give way. Halfway down the wall, he decides to sit.');
  await cry('All I did was go in for a pear.', 45);
  await cry('The man said they’d be good by Friday. We talked about ripening them in a paper bag.', 45);
  await cry('I remember thinking how nice it was to talk to somebody who didn’t know what I’d done.', 45);
  await hero('He was the first one to lose his voice.', 'sad');
  await tell('You sit down a little way from him. For a minute it’s just the two of you breathing. Then a third breath joins in, trying to keep time.');
  s.greyAlly = 1; s.mercy = 1;
  log('Grey finally checked the dates, and saw that the Quiet follows him. Then we heard a third breath in the room.');
  await say('It’s awake. Stay beside me.', 47);
  await toQuiet();
}
let lastWasStep = false;
async function duel(): Promise<void> {
  const s = st(), b = G.inside!.building;
  s.zeroStage = 'grey';
  await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++;
  const f = makeFoe('grey', b.doorX, b.doorY + 50, { tag: 'greylast', name: 'The Man in Grey', danger: 6 }), q = near(G.map, b.doorX, b.doorY + 150);
  G.player.x = q.x; G.player.y = q.y; G.player.face(f.x, f.y); f.stop = 0.22; alert(f); f.cd = 1.4; G.snapCam();
  await G.ui.fade(false); music('boss');
}
async function duelEnd(b: Actor): Promise<void> {
  const s = st();
  b.gone = true; G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  await scene(async () => {
    const g = extra('greyopen', b.x, b.y, G.player), say = GREY(g), cry = CRY(g);
    music('quiet');
    await say('Go on. At least you’ll know who she was.', 50);
    const i = await pick([
      { t: 'Spare him, and tell him the truth.', tag: 'heart' },
      { t: 'Finish it. Kill Grey.', tag: 'fear' },
    ]);
    if (i === 0) {
      await hero('The fruit seller went quiet first. Crumb never went near him. Juno has four hundred reels, and the order never changes. You arrive, then the voices go.', 'sad');
      await cry('But I washed my hands. Every single time.', 45);
      await cry('He told me the pears would be good by Friday.', 45);
      s.greyAlly = 1; s.mercy = 1; g.gone = true;
      log('I beat Grey and let him live. When I told him about the fruit shop, he remembered the man behind the counter.');
    } else {
      G.sfx('hitHeavy'); await G.ui.fade(true); await wait(0.6);
      await tell('This time you find out how quick it is.');
      g.gone = true; s.greyDead = 1;
      await G.ui.fade(false);
      await hero('That was for—', 'sad');
      await tell('You wait for the rest of the sentence to come. A drop of water falls from his coat onto the step.');
      log('I killed him. I couldn’t bring myself to say her name over him.');
    }
    await tell('Behind the garage, something gets up onto four feet.');
  });
  await toQuiet();
}
async function toQuiet(): Promise<void> {
  const s = st();
  s.zeroStage = 'quiet';
  if (G.kind === 'interior') { await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++; await G.ui.fade(false); }
  G.persist();
  await quietRises(false);
}
let calls = 0, heard: string[] = [], spare = 0;
G.hooks.end.push(() => { wave = waveT = calls = spare = 0; warmth = 100; told = lastWasStep = false; heard = []; ally = null; });
async function quietRises(again: boolean): Promise<void> {
  const s = st();
  calls = 0; heard = []; spare = 0;
  await scene(async () => {
    G.actors = G.actors.filter((a) => a.team !== 'foe' && a.tag !== 'greyally' && a.tag !== 'grey');
    const c = G.map.pois.find((q) => q.kind === 'garage')!, Q = near(G.map, c.x, c.y + 150), P = near(G.map, c.x, c.y + 300);
    if (!again) await G.ui.picture('c_shape', ['You know those ears and that red collar. You know the lean to the left, where she broke a toe as a puppy.', 'It wags its tail twice. Then it makes the sound of your knuckles knocking on wood.']);
    G.player.x = P.x; G.player.y = P.y; G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.snapCam();
    if (s.greyAlly) { const q = near(G.map, P.x - 40, P.y); ally = makeCompanion({ seed: G.save.zero, id: 'grey', name: 'Grey', sprite: 'greyopen', portrait: 'greyopen', danger: 9, species: 'human', traits: ['bitter', 'loyal'], job: 'smith', mood: 60, pitch: 0.72 }, q.x, q.y); ally.tag = 'greyally'; G.actors.push(ally); if (!again) await GREY(ally)('All those years I heard it in the kitchen, doing her. It never once got the knocks in the right order.', 45); }
    const f = makeFoe('quiet', Q.x, Q.y, { tag: 'final', name: 'The Quiet', danger: 6 }); f.stop = 0.07;
    f.face(G.player.x, G.player.y); alert(f); f.cd = 1.6;
    music('boss');
  });
}
/** Everyone who would be sorry if you did not ring. */
function callers(): { name: string; line: string }[] {
  const out: { name: string; line: string; rel: number; seed: string }[] = [], L = ['Got you!', 'Stay on. I’m here.', 'You’re coming through!', 'A little louder!', 'I knew that ring!', 'Go on. I can hear.', 'Still with you.', 'I’ve got this end.'];
  for (const [seed, w] of Object.entries(G.save.worlds)) { let best: S.PersonMem | null = null; for (const m of Object.values(w.people)) if (!m.dead && m.card && (m.anchor || m.rel >= 40) && (!best || Number(!!m.anchor) * 100 + m.rel > Number(!!best.anchor) * 100 + best.rel)) best = m; if (best) out.push({ name: (JSON.parse(best.card!) as { n: string }).n, line: '', rel: best.rel, seed }); }
  return out.sort((a, b) => b.rel - a.rel).slice(0, 8).map((q, i) => ({ name: q.name, line: q.name === 'Dot' ? 'Love, I’m right here.' : q.name === 'Pip' ? 'Five! Six! Hear me?' : L[i % L.length]! }));
}
function tickZero(dt: number): void {
  const s = st();
  if (G.seed !== G.save.zero || G.kind !== 'world' || G.busy || G.dead) return;
  const g = G.actors.find((a) => a.tag === 'greylast');
  if (g && g.hp < g.maxHp * 0.22) { void duelEnd(g); return; }
  const f = G.actors.find((a) => a.tag === 'final');
  if (!f) return;
  const k = f.hp / f.maxHp;
  if (spare === 0 && k < 0.7) { spare = 1; G.ui.banner('It’s borrowing voices', undefined); G.sfx('quiet'); for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, q = near(G.map, f.x + Math.cos(a) * 90, f.y + Math.sin(a) * 80), h = makeFoe(i ? 'shadeling' : 'hollow', q.x, q.y, { tag: 'final2', danger: 4 }); h.aggro = true; h.cd = 1.5; } }
  if (k < 0.5) {
    const C = callers();
    calls += dt;
    if (calls > 2.4 && heard.length < C.length) {
      calls = 0;
      if (!heard.length) G.ui.banner('Incoming calls', 'Someone picked up');
      const c = C[heard.length]!; heard.push(c.name);
      G.ui.toast(`${c.name}: “${c.line}”`, 44); G.sfx('perfect');
      const a = Math.random() * TAU;
      for (let i = 0; i < 26; i++) G.addFx({ x: f.x + Math.cos(a) * i * 13, y: f.y - 24 + Math.sin(a) * i * 13, dur: 0.3 + Math.random() * 0.4, size: 7, color: '#9ffcf0', vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 });
      f.hp = Math.max(1, f.hp - f.maxHp * 0.055); f.flash = 0.2; f.start('stun', 0.8); G.shake(5); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 14);
      G.float(f.x, f.y - 90, 'Answered', '#9ffcf0', true);
    }
  }
  if (k < 0.07) { f.mode = 'script'; void finale(f); }
}

// ---- endings --------------------------------------------------------------------------------------------------------
async function finale(f: Actor): Promise<void> {
  const s = st(), P = G.save, six = S.pledgedWorlds(P) >= 6, alive = !!s.greyAlly;
  f.tag = 'done'; G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  for (const a of G.actors) if (a.team === 'foe' && a !== f) a.gone = true;
  let end = '';
  await scene(async () => {
    music('quiet');
    await tell('It folds down onto the ground. A long sigh leaks out of it in a dozen different voices.');
    await tell('Behind it, a door swings in mid-air. Every time the wind pulls it open, the thing draws another breath.');
    if (alive) await GREY(ally ?? undefined)('I can hold it shut from the far side. You go home. Just leave me the handle.', 45);
    else await hero('I can get a grip on it from the inside. I don’t think I can get back.', 'sad');
    if (six) await hero('Wait. I’ve got six promises.', 'smile');
    const o = await pick([
      six && { t: 'All six. Call in the promises.', tag: 'heart' },
      alive && { t: 'Let him hold the door', tag: 'side' },
      { t: 'Hold the door yourself', tag: 'fear' },
    ]);
    end = ['answered', 'walk', 'stay'][o]!;
    if (end === 'answered') await endAnswered(alive); else if (end === 'walk') await endWalk(); else await endStay(alive);
  });
  s.ending = end; s.zeroStage = 'over'; P.act = 6; s.endCrew = P.crew.flatMap((c) => c.story ?? []).join(',');
  const d = W(P.zero); delete d.flags.norecall; delete d.flags.retry;
  if (end !== 'stay') log(end === 'walk' ? 'Grey stayed inside to hold the door. I brought his list of addresses home.' : 'Six people answered. The door held, and nobody had to stay behind.');
  await epilogue(end);
}
async function endAnswered(alive: boolean): Promise<void> {
  G.sfx('dial');
  await hero('It’s me. Is anybody there?');
  await G.ui.picture('c_six', ['You knock twice on the gun. Six little lights come on. For once, the voices tumble over each other, every one trying to be first.', 'The door stops swinging. At your feet, the thing lifts its head.', 'Two soft taps come from inside the red collar. This time, it waits for your answer.', 'You touch one knuckle to the buckle. Once.', 'The collar slips to the ground. Whatever was wearing it leaves through the open door. All six lines pull tight, and the door slams shut.']);
  if (!alive) { await tell('There’s a space on the step where a second pair of boots would fit. You close the ring yourself.'); return; }
  await CRY(ally ?? undefined)('When it did that at my house, I used to turn the radio up.', 45);
  await hero('You can sleep on the sofa. I don’t want to talk on the way home.');
  await tell('He stops at the ring. You go through first, and you leave it open behind you.');
  st().greyHome = 1;
}
async function endWalk(): Promise<void> {
  const g = GREY(ally ?? undefined);
  await g('Don’t tell me what you’d do in my place. I’ve spent years getting that wrong about you.', 44);
  await g('All right. There’s a tin on the shelf with all the addresses in it, in order. If you ever have twenty minutes—', 45);
  await hero('I’ll read every one.', 'sad');
  await g('Start with the one who wore a bell. She liked going first.');
  await G.ui.picture('c_hold', ['He steps through and sets his shoulder against the door. The wind drops.', 'In the last strip of light, you see a great dark shape settle down on his boots.', 'Two knocks come from the other side. You answer once. You keep your hand on the wood until it’s gone.']);
}
async function endStay(alive: boolean): Promise<void> {
  if (alive) { await GREY(ally ?? undefined)('Give me the handle. You’ve got people waiting for you.', 47); await hero('Then tell them where I am.'); }
  else await hero('If anybody can hear me, I’m going through.', 'sad');
  await G.ui.picture('c_stay', ['You carry the gun over the threshold and pull the cold handle until the wind stops. The latch won’t catch, so you brace your back against it.', 'Something heavy leans against your leg. Its breathing slows to match yours.', 'You start talking. You begin with the time Biscuit stole a whole string of sausages and the butcher helped her get away.']);
}
/** One card for each person at the other end, by what became of them and what you chose. */
export function epilogueCards(P: S.Save, end: string): { name?: string; p?: string; hue?: number; t: string }[] {
  const s = P.story, out: { name?: string; p?: string; hue?: number; t: string }[] = [], at = (seed: number, id: string) => P.worlds[seed]?.people[id];
  const dead = (seed: number, id: string) => !!at(seed, id)?.dead || !!P.worlds[-2]?.people[`m${seed}_${id}`]?.dead, grey = !!s.greyAlly;
  const card = (name: string, p: string, t: string, hue?: number) => out.push({ name, p, t, hue }), tell = (t: string) => out.push({ t });
  card('Dr. Ilse Maren', 'ilse_smile', 'A second boiler now stands beside the first. Every afternoon, Doctor Maren does her rounds with a spanner, tapping the pipes to see who’s awake.');
  card('Pip', 'pip', s.pipHow === 'fear' ? 'Pip counts to a hundred thousand. When he tells the story, he includes the stranger who frightened him, and makes everyone wait for the apology.' : s.pipHow === 'none' ? 'Pip tells the whole village how he found a door in the air. This time he gets to finish before anybody runs off.' : 'Pip counts to a hundred thousand. He saves the very last number until Granny Osk is in the room to hear it.');
  if (at(HOLLOW, 'bram') && !dead(HOLLOW, 'bram')) card('Bram Holt', 'bram', { store: 'Ilse cuts Bram a second key to the fuel store. He wears it on a cord under his shirt. Ask who’s in charge and each one points at the other.', ice: 'The first boat back brings enough ember for a winter. The second brings Doctor Maren, who insists she was that green when she set off.', own: 'The Holt fuel tin has a new place by the door. When the river freezes, someone leaves it on a different neighbour’s step each morning.' }[String(s.fuel)] ?? 'Bram teaches his girl to mend a net. She asks for a chair of her own. By winter, he’s built her two.');
  if (dead(47, 'sable')) tell('On the quay sits a boat with QUIN carved into the rail. Even in the busy season, nobody takes her berth.');
  else if (s.sable) card('Sable Quin', 'sable', s.vanceDead ? 'The mooring fees are over. Sable draws up a new harbour tariff: one good story per night, and no charge in bad weather.' : s.sablePage ? 'Vance hires a guard to watch the gap in his ledger. Sable sends him a bill for the missing paper.' : 'Vance still has a page with Sable’s name on it. Under “assets”, someone has written in her handwriting, “a very good memory.”');
  if (s.choir === 'third') card('Prior Oom', 'oom', 'A full choir now, and a bass note nobody can quite place. Prior Oom conducts with one hand resting on the floor.');
  else if (s.choir === 'oom') card('Prior Oom', 'oom', 'The box stays on. Oom teaches the choir to sing with their hands. After each rehearsal, he waits until every hand has come down.');
  else if (s.choir) { const t = s.mother ? 'They sing in shifts, with half keeping watch at the doors. When the ground stirs, the next verse begins a little faster.' : 'At their first outdoor concert, everyone takes a deep breath together. Two people start laughing. It takes three tries to begin the song.'; if (dead(112, 'thessaly')) tell(t); else card('Thessaly', 'thessaly', t); }
  if (s.route) { if (dead(ARCHIVE, 'juno')) tell('One drawer in the archive stands open. It holds a pair of goggles, a blunt pencil, and a card marked “Things we know because she checked.”'); else card('Juno Azar', 'juno', 'Juno leaves the recorder running through a whole uneventful afternoon. On the label she writes “Good copy” and, after some thought, “Keep.”'); }
  if (s.greyHome) card('The man on the sofa', 'greyopen', 'He writes to every address. “I have her collar. Would you like it back?” Some say yes. He keeps the letters that say no, too.');
  else if (end === 'stay' && grey) card('Grey', 'greyopen', 'He goes to the Citadel, lays both hands flat on Nine’s counter and gives his real name. Then he draws them a plan of the door.');
  const others = Object.values(P.worlds).flatMap((w) => Object.entries(w.people).filter(([id, m]) => m.card && !m.dead && m.rel >= 45 && !['ilse', 'pip', 'bram', 'sable', 'oom', 'thessaly', 'juno', 'dot'].includes(id)).map(([, m]) => m)).sort((a, b) => b.rel - a.rel).slice(0, 4);
  const L = ['hangs a second coat peg by the door. Under it, in careful letters: COAT FROM ELSEWHERE.', 'can now do a convincing impression of a portal opening. It’s mostly elbows.', 'starts saying hello twice on the telephone, just to be safe.', 'puts a lamp in the window and starts getting visitors from very far away.'];
  for (const [i, m] of others.entries()) { const c = JSON.parse(m.card!) as { n: string; p: string; h?: number }; card(c.n, c.p, `${c.n} ${L[i % L.length]}`, c.h); }
  card('Dot', 'dot', 'Dot buys a bigger pot. When the shopkeeper asks how many she’s feeding, she says she’ll have to get back to him.');
  if (P.dog) card('Crumb', 'crumb', 'Crumb learns the noise the ring makes just before a visitor steps through. She’s usually there to greet them, sometimes with a slipper.');
  else tell('In world 808 the road is still empty. There are two sets of paw prints by the bowl, and one of them leads back to a ring in the air.');
  return out;
}
const ENDS: Record<string, string> = { answered: 'The Answered', walk: 'The Long Walk Home', stay: 'Four Hundred and Thirteen' };
async function epilogue(end: string): Promise<void> {
  const s = st(), P = G.save;
  await scene(async () => {
    await G.ui.fade(true);
    music('ending');
    if (end === 'stay') await tell('You scratch a mark in the wood for each day. At four hundred and twelve, you run out of room on the door.');
    for (const c of epilogueCards(P, end)) await (c.name ? G.ui.say({ name: c.name, portrait: c.p!, pitch: 1, hue: c.hue }, c.t) : tell(c.t));
    if (end === 'stay') {
      await tell('On day four hundred and thirteen, two hard knocks come through the wood, right against your spine.');
      await tell('You knock back once. “There you are!” shouts Dot. “Mind your head, love. We’ve brought a great big bar!”');
      await tell('One after another, hands take the weight from outside and wedge the door fast. A ring opens beside you, and you need help getting to your feet.');
      P.clock += 413 * S.DAY;
      log('I held the door for 413 days. Somebody never stopped looking for me.');
    }
    const rain = 'It’s raining when you get home. You sit down on the garage floor to take your boots off.';
    await G.ui.picture(P.dog ? 'c_home' : 'c_empty', P.dog ? [rain, 'Crumb comes over and puts a paw on your knee. Twice.', 'You answer before her paw comes down the second time. For once, you’re the one cheating.'] : [rain, 'Two knocks at the side door. It’s Dot, both hands full, knocking with her elbow.', 'You knock back once. Then you get up to let her in.']);
    const n = Object.keys(P.worlds).filter((k) => Number(k) >= 0).length, k = S.friends(P);
    await G.ui.picture('title', ['MULTIVERSE EXPLORER', ENDS[end]!, `${n} world${n === 1 ? '' : 's'} visited · ${P.helped} helped · ${k} friend${k === 1 ? '' : 's'}`, 'For Biscuit, who always went first.']);
    s.dotHere = 1; message('after1'); message('after2'); s.relight = 1;
    s.homeRain = S.day(P);
    enterGarage(280, 230); music('garage');
    deliverKit();
    G.persist();
    await G.ui.fade(false);
  });
  G.ui.banner('Home', 'The dial is live');
  log('A different number is ringing. I can still get to it.');
}

// ---- hooks -----------------------------------------------------------------------------------------------------------
G.hooks.kill.push((a) => {
  const s = st();
  if (a.def?.id === 'wyrm' && G.seed === ARCHIVE) { s.wyrm = 1; log(junoLost() ? 'I found the reading lens inside the Glass Wyrm. It belongs in the projector in Juno’s archive.' : 'I found the reading lens inside the Glass Wyrm. I should take it to Juno.'); G.toast('Reading lens recovered', 5); }
});
void kill; void later; void dist;
export function tickAfter(dt: number): void {
  const s = st();
  if (G.kind === 'garage' && s.greyFight && !G.busy && !G.dead) { const b = G.actors.find((a) => a.tag === 'greyboss'); if (b && b.hp < b.maxHp * 0.4) { void benchEnd(b); return; } }
  tickSiege(dt); tickZero(dt);
}
export function goalAfter(): { text: string; seed?: number; at?: () => Spot } | null {
  const s = st(), A = G.save.act;
  if (A === 3) {
    if (!s.benchTalk) return s.greyFight ? { text: 'Disarm Grey' } : { text: 'Someone’s in your garage · go home' };
    if (s.siege && G.seed === HOLLOW) return { text: siegeLine(), at: () => room('clinic') };
    return { text: G.seed === HOLLOW ? 'See Ilse in the clinic' : 'Answer Pip · Hollowmere, world 3', seed: 3, at: () => (G.seed === HOLLOW ? whereIs('ilse') : undefined) };
  }
  if (A === 4) {
    if (!s.route) {
      if (G.seed !== ARCHIVE) return { text: 'Find Juno at 2600', seed: ARCHIVE };
      const den = () => (G.kind === 'world' ? G.map.pois.find((p) => p.kind === 'den') : exit());
      if (junoLost()) return s.wyrm ? { text: 'Fit the lens in Juno’s archive', at: () => (G.kind === 'interior' ? prop('junoNotes') ?? exit() : { x: G.map.buildings[0]!.doorX, y: G.map.buildings[0]!.doorY }) } : { text: 'Recover the lens from the Glass Wyrm', at: den };
      if (!s.juno) return { text: 'Talk to Juno Azar', at: () => whereIs('juno') };
      return s.wyrm ? { text: 'Return the lens to Juno', at: () => whereIs('juno') } : { text: 'Recover the lens from the Glass Wyrm', at: den };
    }
    const n = S.pledgedWorlds(G.save), side = n >= 6 ? 'Six worlds ready' : `Lines held in ${n}/6 worlds`;
    return G.save.up.null ? { text: `Dial ${G.save.zero} · ${side}`, seed: G.save.zero } : { text: `Fit the Null Stabilizer · ${side}` };
  }
  if (A === 5 && !s.ending && G.seed !== G.save.zero) return { text: `Return to Seed Zero · ${G.save.zero}`, seed: G.save.zero };
  if (A === 5 && !s.ending) return s.zeroStage === 'grey' ? { text: 'Defeat Grey' } : s.zeroStage === 'quiet' ? { text: 'Face the Quiet' } : { text: 'Find Grey in his garage', at: () => (G.kind === 'interior' ? prop('him') : room('garage')) };
  return null;
}
export { GARAGE, stroll };
