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
      await G.ui.picture('c_bench', ['A work light burns over the bench. Somebody has cleared a space just big enough for two elbows.', 'Grey sits in your chair. Above him, the third shelf is level.']);
      await say('Wrong screws. I spent fourteen months blaming the wall.');
      await hero('Get out of my chair.', 'angry');
      g.face(G.player.x, G.player.y);
      await say('I kept thinking one of you would come after me. I thought about what I’d say on the way over. It’s gone.');
      await hero('Start with our dog.');
      await say('Wednesday at mine. Same loop of wire with teeth marks. She went straight through. I laughed. First dog in another universe.');
      await say('A week later I heard her at the kitchen door. I’d slept there every night. I let her in before I turned on the light.', 45);
      await say('Something was wearing her. It took my neighbour’s voice. Then the street.');
      await say('Two years I was the last voice in the world, {n}. I read the backs of tins to finish a sentence.', 45);
      await hero('So you came here and killed her.', 'sad');
      await say('I found the other garages. I worked out the night the coil would take. If she never goes through, nothing can come back in her skin.');
      await say('Four hundred and eleven times I took the collar away with me. I left yours here.');
      await say('I thought if I came away empty-handed, it would mean I was finished.', 45);
      const talk = async () => {
        if (!has('tape')) return;
        await hero('Crumb sat on your feet. You let her live. I’ve heard the tape.', 'angry');
        await say('Nine days. I went back on the tenth with a bag of shopping. A whole town gone because I couldn’t bring myself to move my feet.', 45);
        await hero('Who did you buy the pear from? Did Crumb go into the shop with you?');
        await tell('He grips the edge of the bench. You can see him finding his way back down that street.');
        await say('Don’t. I’ve got to be able to do this again.');
      };
      await pick([
        { t: '“Halden. You’re wrong about the dogs.”', tag: 'heart', run: talk },
        { t: '“She trusted you.”', tag: 'side', run: async () => { await say('I know. If I’d been anyone else I couldn’t have got near enough.', 45); await talk(); } },
        { t: 'Reach for your weapon', tag: 'fear', run: async () => { await say('I’d have done the same.'); } },
      ]);
      await say('I came for the gun. One of us going through those doors is enough. Put it on the bench and move away.');
    } else await say('Leave it on the bench. Please don’t make me ask again.');
    g.gone = true;
    s.greyFight = 1; G.d!.flags.retry = 1;
    const b = makeFoe('grey', 226, 158, { tag: 'greyboss', name: 'The Man in Grey', danger: 4 });
    b.face(G.player.x, G.player.y); alert(b); b.cd = 1;
    G.ui.banner('The Man in Grey', 'He knows every move you mean to make');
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
    await say('I forgot how hard you fight when there’s someone expecting you back.', 50);
    G.sfx('dial');
    await tell('The answering machine picks up. Through a whistle of static, a child takes an enormous breath.');
    const pip = as('Pip, radio', 'pip_scared', 1.5);
    for (const t of PIP_CALL) await pip(t, 50);
    heardLive('pip');
    await wait(0.6);
    await say('Hollowmere? I checked every house. There’s no bench there. No first crossing. I checked last autumn.', 47);
    await hero('You slept in the clinic.', 'angry');
    await tell('He looks at his hands. He tries to wipe them on his coat without you seeing.');
    await say('I can’t stand in another street and listen to it happen.', 45);
    G.sfx('portalOpen'); G.ringOpen = true;
    await walkTo(g, 359, 150, 90);
    G.sfx('portal'); g.gone = true; G.ringOpen = false;
    s.call = 1; G.save.act = 3;
    W(HOLLOW).flags.quiet = 1;
    log('Grey says something came back wearing his dog. He kills the others before they can cross. Now it’s in Hollowmere, where nobody built a ring.');
    G.gain('credits', 60); G.award('medgel', 3); G.award('cell', 2);
    await hero('Seed three. I’m coming, Pip.', 'angry');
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
  if (!first) { for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; } s.siege = 0; delete d.flags.retry; G.ui.toast('The clinic’s holding. See Ilse.', 55); return; }
  await scene(async () => {
    await G.ui.picture('c_quiet', ['The lamps are lit. People stand in doorways with snow collecting on their tongues.', 'You can see a loose shutter hitting a wall.', 'Somewhere behind the red cross, somebody is counting very fast.']);
    await hero('Pip!');
    await tell('“Seventy-one thousand and four, seventy-one thousand and five, seventy-one thousand and BOOTS! Doctor, I can hear boots!”');
  });
}
export const quietIlse = async (a: Actor): Promise<'end' | 'menu' | void> => {
  const s = st(), say = by(a);
  if (!s.call || s.quietDone) return;
  if (!s.ilsePlan) {
    s.ilsePlan = 1;
    await say('He said you’d come. Every hundred, he fitted it in.', 45);
    await say('The first case slept in the bed your man used. Then the next bed. By morning half the village. I could see them trying to call from the windows.');
    await say('Watch the frost. The pipe knocks, Tam knocks back, and the frost retreats an inch. When he sleeps, it comes right up to the glass.');
    await hero('What if we get the whole street answering?');
    await say('I can run the boiler high enough to rattle every pan in Hollowmere. Pip knows what to do with a spoon.');
    await say('Keep them off the clinic door while I get the pressure up. If the heat goes we start again. Tell me when you’re ready.');
    log('The Quiet recedes when someone answers the pipes. Hold the clinic door while Ilse gets the boiler hot.');
  } else await say('We’ve got pressure. Pip’s got a spoon. Ready?');
  const i = await pick([{ t: 'Light it. I’ll hold the door.', tag: 'fear' }, { t: 'Give me time to prepare', tag: 'bye' }]);
  if (i === 0) { await say('Come back in through this door when it’s done. That’s an instruction.', 44); await startSiege(); }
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
    await tell('Orange light climbs the panes. A pipe knocks twice. A spoon strikes a pan.');
    if (come.includes('Bram Holt')) await as('Bram Holt', 'bram', 0.82)(fuel === 'own' ? 'You stood up for my house. My turn.' : 'Brought what I could. Where d’you want it?', 56);
    if (come.length) await tell(come.length === 1 ? `${come[0]} takes the step beside you. A boot heel comes down in time with the spoon.` : `${come.slice(0, -1).join(', ')} and ${come[come.length - 1]} take the step beside you. One by one their heels pick up the beat.`);
    else await tell('The step beside you stays empty. From the other side of the door, one small clang.');
    if (fuel === 'store') await tell('Ilse opens the clinic reserve. The second load is ready before the first burns down.');
    if (fuel === 'ice') await tell('There’s north ice melting off the sacks. Ilse feeds the boiler by the shovelful.');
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
  if (n === 3) { const q = G.map.nearestFree(b.doorX, b.doorY + 300, 9), f = makeFoe('hushhound', q.x, q.y, { tag: 'siege', danger: 4, elite: true, name: 'The Borrowed Bark' }); f.aggro = true; f.cd = 2; }
  G.sfx('quiet');
  G.ui.banner(`Wave ${n + 1} of 4`, ['Between the houses', 'They’re heading for the pipes', 'Look at the coats they’re wearing', 'The barking comes from inside your head'][n]);
}
export const siegeLine = () => `Defend the door · ${Math.max(1, wave)}/4 · Warmth ${Math.ceil(warmth)}%`;
function tickSiege(dt: number): void {
  const s = st();
  if (!s.siege || G.busy || G.dead || G.kind !== 'world' || G.seed !== HOLLOW) return;
  const b = G.map.buildings[0]!, foes = G.hostiles().filter((a) => a.tag === 'siege');
  let at = 0;
  for (const f of foes) if (dist(f.x, f.y, b.doorX, b.doorY) < 62) at++;
  if (at) { warmth -= dt * at * (s.fuel === 'store' || s.fuel === 'ice' ? 1.6 : 2.8); if (Math.random() < dt * 5) G.addFx({ sprite: 'fx_6', x: b.doorX + (Math.random() - 0.5) * 50, y: b.doorY - 20, dur: 0.5, scale: 0.5, grow: 0.4 }); if (!told) { told = true; G.toast('Clear the door! You’re losing heat!', 47); } }
  if (warmth <= 0) { warmth = 100; void lostDoor(); return; }
  if (foes.length === 0) {
    waveT -= dt;
    if (waveT <= 0) {
      if (wave >= 4) { s.siege = 0; void siegeWon(); return; }
      siegeWave(wave); wave++; waveT = 3.2; told = false;
      if (wave > 1) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 20); G.float(G.player.x, G.player.y - 50, 'Clinic warmth', '#ffc36b'); }
    }
  }
}
async function lostDoor(): Promise<void> {
  const s = st();
  s.siege = 0;
  await scene(async () => {
    await G.ui.fade(true);
    G.actors = G.actors.filter((a) => a.tag !== 'siege' && a.tag !== 'guest');
    for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; }
    G.player.hp = G.player.maxHp;
    await G.ui.fade(false);
    await as('Dr. Ilse Maren', 'ilse', 1)('We’ve lost the heat. I’ve got the pilot going again. Catch your breath and come find me.');
  });
  delete W(HOLLOW).flags.retry; music('quiet');
}
async function siegeWon(): Promise<void> {
  const s = st(), d = W(HOLLOW);
  delete d.flags.retry; delete d.flags.quiet; clearBubbles();
  s.quietDone = 1; G.save.act = 4; G.save.helped += 3;
  await scene(async () => {
    G.sfx('boom'); G.shake(6); await wait(0.4);
    await tell('Two great knocks run under the square. The answer comes from a house so far up the hill you can barely see the roof.');
    await tell('Then a cough. A saucepan. A chair dragged over boards. Somebody swears at the top of their lungs.');
    music('frost');
    for (const a of G.actors) if (a.person && a.team === 'folk' && !a.mem?.dead) { if (a.tag !== 'in') { a.hidden = false; a.mode = 'idle'; } }
    G.actors = G.actors.filter((a) => a.tag !== 'guest');
    const b = G.map.buildings[0]!, il = extra('ilse', b.doorX, b.doorY + 4, G.player), pp = extra('pip', b.doorX + 26, b.doorY + 12, G.player), P = as('Pip', 'pip', 1.55, pp), I = as('Dr. Ilse Maren', 'ilse_smile', 1, il);
    look(il);
    await P('Seventy-three thousand two hundred and nine. Did you hear the first one?', 44);
    await hero('I heard you get to four. Then I lost you. I’m glad you kept going.', 'smile');
    if (s.pipHow === 'fear') { s.pipSorry = 1; await P('I shut my eyes like before. This time I kept my mouth open.'); await hero('I was wrong to scare you. I’m sorry, Pip.', 'sad'); }
    await I('That’s the first accurate case history I’ve had all day. Both of you sit down.', 44);
    const ilse = as('Dr. Ilse Maren', 'ilse', 1, il);
    await ilse('I stripped that bed. Same blue grit you get round the feet of your gun. All the way through the mattress.', 45);
    await ilse('Found this in the seam. “Juno, you were right to leave. If I turn up again, don’t let me in. I’ll ask in the voice you know.” On the back, 2600.');
    G.save.marks[ARCHIVE] = 'The Long Archive · Juno, the woman who left'; if (!G.save.dialled.includes(ARCHIVE)) G.save.dialled.push(ARCHIVE);
    s.page = 1;
    log('Hollowmere answered. Grey left rift grit in the mattress and an unsent letter to Juno. The address is 2600.');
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
    cast('index', 'Index', 'auto1', 'scholar', ['loyal', 'proud'], 4, door(m, 1, -40, 46), 1, { likes: ['book', 'record'], pitch: 0.85, trades: true, ties: [{ to: 'juno', kind: 'friend' }], quest: { kind: 'fetch', item: 'lens', n: 3 }, greet: st().quietDone || st().route ? ['Filed under HIM, pending a second opinion.', 'I do her sleeping for her. The dreams are quite good.'] : ['Provisional filing only. Visitors may leave by any convenient door.'] }),
    cast('tamsin', 'Tamsin', 'nomad', 'trader', ['joker', 'greedy'], 5, near(m, m.centre.x - 90, m.centre.y + 70), 1, { likes: ['whisky', 'watch'], trades: true, ties: [{ to: 'index', kind: 'friend' }], tip: { kind: 'poi', poi: 'poi3', text: 'poi:vault', need: 12, price: 26 }, quest: { kind: 'hunt', enemy: 'scorpion', n: 4 } }),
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
  if (!junoLost()) { await tell('The last reel ticks round. A blue light falls across an empty chair.'); return true; }
  if (!s.wyrm) {
    await tell('A reel labelled FOR THE NEXT ONE. The reading lens has been torn out of the projector. Glass scales are wedged in the hole.');
    if (!s.wyrmAsk) wyrmAsk('The Glass Wyrm has the reading lens. Bring it to the projector in Juno’s archive.');
    return true;
  }
  await scene(async () => {
    await tell('The lens slips into place. A blue light falls across your hands.');
    const rec = as('Juno, recording', 'juno', 1.02);
    await rec('If this is playing, I’ve missed you. Pull up a chair. You’ll want to check my figures.');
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
      await say('Keep your hands in sight. If you’re here for his address, bring me something he wrote and never sent.', 47);
      if (!s.junoEarly) { s.junoEarly = 1; log('Juno at 2600 wants an unsent letter in Grey’s hand. Keep following his trail.'); }
      return 'end';
    }
    if (!s.juno) {
      s.juno = 1; a.mem!.met = true;
      if (s.junoEarly) await say('So he wrote back after all. Give me a second.', 45);
      await tell('A rifle barrel tracks your right hand. Behind it a woman in goggles has gone very pale.');
      await say('Sleeves up. Which arm did she bite?', 47);
      await hero('Neither. He came to my garage. I’m four hundred and twelve.');
      await say('Put your sleeves down.', 45);
      await say('I used to keep count for him. I stopped. Apparently he didn’t.');
      await say('I was nineteen when he carried me out of a silent town. I went through forty worlds with him.');
      await say('Took me six years to ask which way he’d been going when he found me.', 45);
      log('Juno Azar travelled with Grey. She used to keep his count. She keeps an archive now.');
    } else await say('Sleeves. Sorry. Every time.');
    if (!good) { await say('I believed that face once. Bring five pieces of evidence, get your renown to five, or bring back my lens from the Glass Wyrm. Then we’ll talk.'); s.junoWait = 1; if (!s.wyrmAsk) wyrmAsk(); return 'menu'; }
    if (!s.junoOpen) {
      s.junoOpen = 1;
      if (!s.wyrm) {
        await say(G.save.evidence.length >= 5 ? 'Five entries. Dates, places, the bits that don’t fit. I can work with this.' : 'I’ve asked around. People remember what you did after you got what you came for. Come in.');
        await say('Four hundred recordings. Play them in order and you’ll hear it. I showed him once.');
        await say('Since then a Glass Wyrm’s eaten the reading lens. And the wall around it. I need the lens back.');
        wyrmAsk();
        return 'menu';
      }
    }
    if (s.wyrm) { await route(a); return 'end'; }
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'His light switch was on the other side. Still find myself reaching for it.' : st().route ? 'You’re cleared for entry. I’ve explained it to the rifle.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'What was Grey like?', tag: 'talk', run: async () => { await say('Funny. He gave the voltmeter a little voice. “I can’t take much more of this, Doctor.”'); await say('Then one day the needle hit the stop and I did the voice. He didn’t even look up.', 45); } }];
    if (!s.wyrm) out.push({ t: 'Any advice on the wyrm?', tag: 'ask', run: async () => { await say('You’ll see the light coming up its throat. Get off that line. When the head’s up, get in under it.'); } });
    if (s.route && !s.ending) out.push({ t: 'How do I seal the door?', tag: 'ask', run: async () => { await say('One person can brace it from inside. I don’t know how you’d get them back. Or six people can hold it from outside, one line to each world.'); await say('Ask someone who trusts you to hold a line. Get an actual yes. Two friends from one world still give you one point.'); } });
    if (s.route) out.push({ t: 'Come with me', tag: 'join', off: a.mem!.rel >= 20 ? undefined : 'Juno needs more trust', run: async () => { if (s.ending) await say('Somewhere he’s never been?'); else { await say('Back to his garage?'); await say('I’ve written him nine years of letters. I’m going to take the short one.', 44); } join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
function wyrmAsk(note = 'The Glass Wyrm swallowed Juno’s reading lens. She needs it for the tapes.'): void { const s = st(); s.wyrmAsk = 1; const q = (G.outside?.map ?? G.map).pois.find((z) => z.kind === 'den'); if (q && !G.d!.found.includes(q.tag)) { G.d!.found.push(q.tag); G.toast('Glass Wyrm’s den marked', 43); } log(note); }
/** What the reels show, in her own voice or on the recording she left. */
async function analysis(say: ReturnType<typeof as>): Promise<void> {
  await G.ui.picture('c_archive', ['Four hundred reels. On the wall each recording becomes a point of light. Juno runs the film forward.', 'One light goes out. Then another. Sometimes days apart. Sometimes months.', 'She winds back and adds a second track. A pinprick of blue moving from world to world.']);
  await say('Blue is his gate. Dark is the last voice on a recording. Find me a dark one where the blue didn’t get there first.');
  await say('He said I had the dates wrong. We spent a winter checking. I wanted them wrong too.', 45);
  await hero('He gets there ahead of it because he brings it with him.', 'sad');
  await say('Two years in a kitchen with the thing. His was the only voice left for it to learn.');
  await say('I travelled beside him. When I took a gate alone, nothing followed. It waits for him. I’ve got the dates for that too.');
  digit(4);
  await say(`Last digit’s on the original reel. ${String(G.save.zero).split('').join(', ')}. We called his place Seed Zero. That’s where we started counting.`);
  await say('Dial the five digits. You’ll need a Null Stabilizer to get a foothold. Here’s the design. Once you’re in, the gun won’t bring you out until this is settled.');
  await say('One more test. I sent a tone into the dark on six lines. Nothing. Then six people answered, each in a different world. The dark let go.');
  await say('Find people who trust you. Ask them to hold a line. Six worlds, six promises. You can go with fewer, but someone will have to stay inside.', 44);
}
/** Everything the archive gives you, once, however you came by it. */
function grant(live: boolean): void {
  const s = st();
  if (s.route || !s.quietDone) return;
  s.route = 1; s.design = 1; s.anchors = 1; G.save.act = 4;
  evidence('route'); digit(4);
  G.award('null', 1); G.fame(20);
  if (live) { message('juno'); rel(ARCHIVE, 'juno', 25); }
  log(live ? `Grey’s gate reaches each silent town before the Quiet. Seed Zero is ${G.save.zero}. Build a Null Stabilizer. For a way out together, ask Trusted friends in six different worlds to hold a line.` : `Juno left a recording. Grey carried the Quiet. His home is ${G.save.zero}. Fit a Null Stabilizer. Six promises in six different worlds can close the door.`);
  G.toast('Bench design · Null Stabilizer', 19);
  G.persist();
}
async function route(a: Actor): Promise<void> {
  const say = by(a);
  await say('There it is. Hold it up to the light. Good. That crack’s in my glasses.');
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
    await G.ui.picture('c_zero', ['The gun counts off five digits. For a moment you can see through your own boots.', 'Then there’s the slope of your street. A light on in the garage. The rest of the houses are gone.']);
    await hero('Hello?');
    await wait(1.1);
    await tell('You feel your throat move. That’s all.');
    const c = G.actors.find((q) => q.ally);
    if (c) await by(c)({ sable: 'If we get out of here, I’m sleeping down by an engine.', runa: 'Dust like this should take a print. Look behind us.', juno: 'That light. He said he’d leave it on for me.', thessaly: 'Put your hand here. You can feel me singing, can’t you?' }[c.person?.id ?? ''] ?? 'Take my sleeve. I’m right here.', 45);
    log('Seed Zero. His garage is still standing. No recall until the door is dealt with.');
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
  if (zero && p.tag && G.map.pois.find((q) => q.tag === p.tag)?.kind === 'grave') { await tell(s.ending ? 'BISCUIT. A little green shoot has split the earth at the foot of the stone.' : 'BISCUIT. GOOD GIRL. Grey dust on everything except the letters. Somebody cleans them out by hand.'); return true; }
  if (zero && s.ending && p.tag === 'poi0') { await tell('The light’s out. For once you don’t reach for the switch.'); return true; }
  return false;
});
async function confront(): Promise<void> {
  const s = st(), g = G.actors.find((a) => a.tag === 'grey'), say = GREY(g), cry = CRY(g);
  if (g) { g.face(G.player.x, G.player.y); G.player.face(g.x, g.y); }
  if (!s.zeroMet) {
    s.zeroMet = 1; s.zeroStage = 'met';
    await say('That bracket holding? I had to drill new holes.');
    await say('Keep it down. It sleeps outside the kitchen now. Right where she used to.');
    await hero('I’ve got things to show you.');
    await say('I remember saying that to somebody.');
  } else await say('I’m listening. Go on.');
  let points = num('points'), broke = false;
  const said = (k: string) => String(s.said ?? '').includes(k), mark = (k: string, n: number) => { s.said = String(s.said ?? '') + k; points += n; s.points = points; };
  while (!broke) {
    await pick([
      has('bite') && !said('b') && { t: '“You wept while Ilse stitched you.”', tag: 'heart', run: async () => { mark('b', 1); await say('She told you it was a bite?'); await hero('She told me you asked her twice if she had a dog.'); await say('First time I was hoping she’d say no. Second time I was hoping I could go in the next room and sit with it.', 45); } },
      has('collars') && !said('c') && { t: '“You kept the collars.”', tag: 'heart', run: async () => { mark('c', 1); await say('Put them in order. Wrote down where each one came from. Took me twenty minutes to go through them at night.'); await say('There’s one with a bell. I kept a finger on it while I read.', 45); } },
      has('saint') && !said('s') && { t: '“Your box took their voices.”', tag: 'side', run: async () => { mark('s', 1); await say('It kept the sound from reaching her. I wound every turn myself.'); await hero('Where was the return wire?'); await tell('He draws the circuit with his finger in the dust. At the gap his finger keeps going, all the way off the edge.'); } },
      has('blood') && !said('l') && { t: '“Ixi tested your blood against mine.”', tag: 'talk', run: async () => { mark('l', 1); await say('So you know. It was my bench. My house. My dog. I told myself the only person I was hurting was me.', 45); await hero('I was in the room.', 'sad'); } },
      has('tape') && !said('t') && { t: 'Play him the Halden tape', tag: 'heart', run: async () => { mark('t', 2); await tell('“Crumb’s fine. She’s just eaten the heel off my slipper. If you come back here looking for the first case, start at the pear shop.”'); await say('He couldn’t have known I went in there.'); await tell('Two taps. One bark. Grey reaches down beside his knee.'); } },
      has('route') && !said('r') && { t: 'Lay Juno’s route over the blackouts', tag: 'side', run: async () => { mark('r', 2); await say('She’s got the dates wrong.'); await hero('Pick one. I’ll wait.'); await tell('He starts at the beginning. He checks the dates in both directions. Then he starts again.'); } },
      { t: '“Enough. You killed my dog.” Fight Grey', tag: 'fear', run: async () => { broke = true; } },
      { t: 'Step away', tag: 'bye', run: () => { lastWasStep = true; } },
    ], points >= 5 ? 'His knuckles have gone white' : undefined);
    if (broke) { await say('Yes. Come outside before we wake it.'); await duel(); return; }
    if (points >= 5 && said('r') && said('t')) break;
    if (lastWasStep) { lastWasStep = false; return; }
  }
  await tell('His knees give. Halfway down the wall he seems to decide to sit.');
  await cry('I went in for a pear.', 45);
  await cry('He said they’d be good by Friday. We talked about ripening them in a paper bag.', 45);
  await cry('I remember thinking how nice it was to talk to somebody who didn’t know what I’d done.', 45);
  await hero('He was the first.', 'sad');
  await tell('You sit a little way from him. For a minute it’s just the two of you breathing. Then a third breath, trying to keep time.');
  s.greyAlly = 1; s.mercy = 1;
  log('Grey finally looked at the dates. We heard a third breath in the room.');
  await say('It’s awake. Stay beside me.', 47);
  await toQuiet();
}
let lastWasStep = false;
async function duel(): Promise<void> {
  const s = st(), b = G.inside!.building;
  s.zeroStage = 'grey';
  await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++;
  const f = makeFoe('grey', b.doorX, b.doorY + 50, { tag: 'greylast', name: 'The Man in Grey', danger: 6 }), q = near(G.map, b.doorX, b.doorY + 150);
  G.player.x = q.x; G.player.y = q.y; G.player.face(f.x, f.y); alert(f); f.cd = 1.4; G.snapCam();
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
      { t: 'Spare him. Tell him what happened.', tag: 'heart' },
      { t: 'Finish it. Kill Grey.', tag: 'fear' },
    ]);
    if (i === 0) {
      await hero('The fruit seller went quiet first. Crumb never went near him. Juno’s got four hundred reels and the order never changes. You arrive. Then the voices go.', 'sad');
      await cry('But I washed my hands. Every time.', 45);
      await cry('He told me the pears would be good by Friday.', 45);
      s.greyAlly = 1; s.mercy = 1; g.gone = true;
      log('I beat Grey and let him live. When I told him about the shop he remembered the man behind the counter.');
    } else {
      G.sfx('hitHeavy'); await G.ui.fade(true); await wait(0.6);
      await tell('This time you see how quick it is.');
      g.gone = true; s.greyDead = 1;
      await G.ui.fade(false);
      await hero('That was for—', 'sad');
      await tell('You wait for the rest of the sentence. A drop of water falls from his coat onto the step.');
      log('I killed him. I couldn’t bring myself to say her name over it.');
    }
    await tell('Behind the garage something gets up on four feet.');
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
    if (!again) await G.ui.picture('c_shape', ['Her ears. Her red collar. The little lean to the left where she broke a toe as a pup.', 'It wags its tail twice. Then it makes the sound of your knuckles on wood.']);
    G.player.x = P.x; G.player.y = P.y; G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.snapCam();
    if (s.greyAlly) { const q = near(G.map, P.x - 40, P.y); ally = makeCompanion({ seed: G.save.zero, id: 'grey', name: 'Grey', sprite: 'greyopen', portrait: 'greyopen', danger: 9, species: 'human', traits: ['bitter', 'loyal'], job: 'smith', mood: 60, pitch: 0.72 }, q.x, q.y); ally.tag = 'greyally'; G.actors.push(ally); if (!again) await GREY(ally)('All those years I’d hear her in the kitchen. She never once got the order right.', 45); }
    const f = makeFoe('quiet', Q.x, Q.y, { tag: 'final', name: 'The Quiet', danger: 6 });
    f.face(G.player.x, G.player.y); alert(f); f.cd = 1.6;
    music('boss');
  });
}
/** Everyone who would be sorry if you did not ring. */
function callers(): { name: string; line: string }[] {
  const out: { name: string; line: string; rel: number; seed: string }[] = [], L = ['Got you.', 'Stay on. I’m here.', 'You’re coming through.', 'A little louder!', 'I knew that ring.', 'Go on. I can hear.', 'Still with you.', 'I’ve got this end.'];
  for (const [seed, w] of Object.entries(G.save.worlds)) { let best: S.PersonMem | null = null; for (const m of Object.values(w.people)) if (!m.dead && m.card && (m.anchor || m.rel >= 40) && (!best || Number(!!m.anchor) * 100 + m.rel > Number(!!best.anchor) * 100 + best.rel)) best = m; if (best) out.push({ name: (JSON.parse(best.card!) as { n: string }).n, line: '', rel: best.rel, seed }); }
  return out.sort((a, b) => b.rel - a.rel).slice(0, 8).map((q, i) => ({ name: q.name, line: q.name === 'Dot' ? 'Love, I’m right here.' : q.name === 'Pip' ? 'Five! Six! Can you hear?' : L[i % L.length]! }));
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
    await tell('Behind it, a door swings in empty air. Each time the wind pulls it open, the thing draws another breath.');
    if (alive) await GREY(ally ?? undefined)('I can hold it shut from the far side. Go home. Leave me the handle.', 45);
    else await hero('I can get a grip on it from inside. I don’t think I can get back.', 'sad');
    if (six) await hero('Wait. I’ve got six promises.');
    const o = await pick([
      six && { t: 'All six. Call in the promises.', tag: 'heart' },
      alive && { t: 'Let him hold the door', tag: 'side' },
      { t: 'Hold the door yourself', tag: 'fear' },
    ]);
    end = ['answered', 'walk', 'stay'][o]!;
    if (end === 'answered') await endAnswered(alive); else if (end === 'walk') await endWalk(); else await endStay(alive);
  });
  s.ending = end; s.zeroStage = 'over'; P.act = 6;
  const d = W(P.zero); delete d.flags.norecall; delete d.flags.retry;
  if (end !== 'stay') log(end === 'walk' ? 'Grey stayed inside. I brought his list of addresses home.' : 'Six people answered. The door held. Nobody had to stay.');
  await epilogue(end);
}
async function endAnswered(alive: boolean): Promise<void> {
  G.sfx('dial');
  await hero('It’s me. Is anybody there?');
  await G.ui.picture('c_six', ['You tap twice on the gun. Six little lights come up. For once the voices tumble over one another, each trying to be first.', 'The door stops moving. At your feet the thing lifts its head.', 'Two soft taps. They come from inside the red collar. This time it waits.', 'You put one knuckle against the buckle. Once.', 'The collar slips to the ground. Whatever was inside it goes out through the open door. All six lines pull tight. The door shuts.']);
  if (!alive) { await tell('There’s a space on the step where a second pair of boots would fit. You close the ring yourself.'); return; }
  await CRY(ally ?? undefined)('When it did that at my house I used to turn the radio up.', 45);
  await hero('You can sleep on the sofa. I don’t want to talk on the way home.');
  await tell('At the ring he stops. You go through first. You leave it open.');
  st().greyHome = 1;
}
async function endWalk(): Promise<void> {
  const g = GREY(ally ?? undefined);
  await g('Don’t tell me what you’d do in my place. I’ve spent years getting that wrong about you.', 44);
  await g('All right. There’s a tin on the shelf. Addresses, in order. If you ever have twenty minutes—', 45);
  await hero('I’ll read every one.', 'sad');
  await g('Start with the one who wore a bell. She liked going first.');
  await G.ui.picture('c_hold', ['He steps through and sets his shoulder against the door. The wind drops.', 'In the last strip of light you see a great dark shape sit down on his boots.', 'Two taps from the other side. You answer once. You keep your hand on the wood until it’s gone.']);
}
async function endStay(alive: boolean): Promise<void> {
  if (alive) { await GREY(ally ?? undefined)('Give me the handle. You’ve got people waiting.', 47); await hero('Then tell them where I am.'); }
  else await hero('If anybody can hear me, I’m going through.');
  await G.ui.picture('c_stay', ['The handle’s cold. You carry the gun across the threshold and pull until the wind stops. The latch won’t catch. You brace your back against the boards.', 'Something heavy leans against your leg. Its breathing slows to match yours.', 'You start with the time Biscuit stole a whole string of sausages and the butcher helped her get away.']);
}
/** One card for each person at the other end, by what became of them and what you chose. */
export function epilogueCards(P: S.Save, end: string): { name?: string; p?: string; t: string }[] {
  const s = P.story, out: { name?: string; p?: string; t: string }[] = [], at = (seed: number, id: string) => P.worlds[seed]?.people[id];
  const dead = (seed: number, id: string) => !!at(seed, id)?.dead || !!P.worlds[-2]?.people[`m${seed}_${id}`]?.dead, grey = !!s.greyAlly;
  const card = (name: string, p: string, t: string) => out.push({ name, p, t }), tell = (t: string) => out.push({ t });
  card('Dr. Ilse Maren', 'ilse_smile', 'A second boiler stands beside the first. Both run perfectly. Every afternoon Dr. Maren makes her rounds with a spanner, tapping on the pipes to see who’s awake.');
  card('Pip', 'pip', s.pipHow === 'fear' ? 'Pip gets to a hundred thousand. When he tells the story he includes the bit about the stranger who frightened him. He makes them wait for the apology.' : s.pipHow === 'none' ? 'Pip tells the whole village how he found a door in the air. This time he gets to finish before anybody runs off.' : 'Pip gets to a hundred thousand. He saves the last number until Granny Osk’s in the room to hear it.');
  if (at(HOLLOW, 'bram') && !dead(HOLLOW, 'bram')) card('Bram Holt', 'bram', { store: 'Ilse cuts a second key for Bram. He wears it on a cord under his shirt. Ask who’s in charge and each points at the other.', ice: 'The first boat back brings enough ember for a winter. The second brings Dr. Maren, who insists she was that colour when she left.', own: 'The Holt tin has a new place by the door. When the river freezes, someone leaves it on a different step every morning.' }[String(s.fuel)] ?? 'Bram teaches his girl to mend a net. She asks for a chair of her own. By winter he’s built her two.');
  if (dead(47, 'sable')) tell('On the quay there’s a boat with QUIN cut into the rail. Even at the height of the season nobody takes her berth.');
  else if (s.sable) card('Sable Quin', 'sable', s.vanceDead ? 'The mooring fees end. Sable draws up a new harbour tariff. One good story per night. No charge in bad weather.' : s.sablePage ? 'Vance employs a guard to watch the gap in his ledger. Sable sends him a bill for the paper.' : 'Vance still has a page with Sable’s name on it. Under “assets” someone has written, in her hand, “a very good memory.”');
  if (s.choir === 'third') card('Prior Oom', 'oom', 'A whole choir and a bass note nobody can quite place. Prior Oom conducts with one hand on the floor.');
  else if (s.choir === 'oom') card('Prior Oom', 'oom', 'The box stays on. Oom teaches the choir to sing with their hands. At the end of each rehearsal he waits until every hand has come down.');
  else if (s.choir) { const t = s.mother ? 'They sing in shifts. Half keep watch at the doors. When the ground stirs, the next verse begins a little faster.' : 'At the first outdoor concert, everyone takes a long breath together. Two people start laughing. It takes three tries to get to the song.'; if (dead(112, 'thessaly')) tell(t); else card('Thessaly', 'thessaly', t); }
  if (s.route) { if (dead(ARCHIVE, 'juno')) tell('One drawer in the archive stands open. It contains a pair of goggles, a blunt pencil and an index card marked “Things we know because she checked.”'); else card('Juno Azar', 'juno', 'Juno leaves the recorder running through a whole uneventful afternoon. On the label she writes “Good copy” and, after some thought, “Keep.”'); }
  if (s.greyHome) card('The man on the sofa', 'greyopen', 'He starts writing to the addresses. “I have her collar. Would you like it back?” Some say yes. He keeps the letters that say no, too.');
  else if (end === 'stay' && grey) card('Grey', 'greyopen', 'He goes to the Citadel, puts both hands flat on Nine’s counter and gives his real name. Then he draws them a plan of the door.');
  const others = Object.values(P.worlds).flatMap((w) => Object.entries(w.people).filter(([id, m]) => m.card && !m.dead && m.rel >= 45 && !['ilse', 'pip', 'bram', 'sable', 'oom', 'thessaly', 'juno', 'dot'].includes(id)).map(([, m]) => m)).sort((a, b) => b.rel - a.rel).slice(0, 4);
  const L = ['puts a second peg by the door. Under it, in careful letters, COAT FROM ELSEWHERE.', 'can do a convincing impression of a portal opening. It’s mostly elbows.', 'starts saying hello twice on the telephone, just to be safe.', 'puts a lamp in the window and begins getting visitors from very far away.'];
  for (const [i, m] of others.entries()) { const c = JSON.parse(m.card!) as { n: string; p: string }; card(c.n, c.p, `${c.n} ${L[i % L.length]}`); }
  card('Dot', 'dot', 'Dot gets a larger pot. When the shop asks how many it’s for she says she’ll have to get back to them.');
  if (P.dog) card('Crumb', 'crumb', 'Crumb learns the noise the ring makes just before a visitor steps through. She’s usually there to meet them. Occasionally she brings a slipper.');
  else tell('At 808 the road is still empty. There are two sets of prints by the bowl, one leading back to a ring in the air.');
  return out;
}
const ENDS: Record<string, string> = { answered: 'The Answered', walk: 'The Long Walk Home', stay: 'Four Hundred and Thirteen' };
async function epilogue(end: string): Promise<void> {
  const s = st(), P = G.save;
  await scene(async () => {
    await G.ui.fade(true);
    music('ending');
    if (end === 'stay') await tell('You scratch a mark in the wood for each day. At four hundred and twelve, you run out of door.');
    for (const c of epilogueCards(P, end)) await (c.name ? G.ui.say({ name: c.name, portrait: c.p!, pitch: 1 }, c.t) : tell(c.t));
    if (end === 'stay') {
      await tell('On day four hundred and thirteen, two hard knocks come through the wood, right against your spine.');
      await tell('You knock once. “There you are!” Dot shouts. “Mind your head, love. We’ve brought a bar.”');
      await tell('Hands take the weight from outside, one after another. They wedge the door fast. When the ring opens beside you, you need help getting to your feet.');
      P.clock += 413 * S.DAY;
      log('I held the door for 413 days. Someone kept looking.');
    }
    const rain = 'It’s raining when you get home. You sit on the garage floor to take your boots off.';
    await G.ui.picture(P.dog ? 'c_home' : 'c_empty', P.dog ? [rain, 'Crumb comes over and puts a paw on your knee. Twice.', 'You answer before her paw comes down a second time. For once it’s you who’s cheating.'] : [rain, 'Two taps at the side door. Dot, with both hands full, knocking with her elbow.', 'You tap back once. Then you get up to let her in.']);
    const n = Object.keys(P.worlds).filter((k) => Number(k) >= 0).length, k = S.friends(P);
    await G.ui.picture('title', ['MULTIVERSE EXPLORER', ENDS[end]!, `${n} world${n === 1 ? '' : 's'} visited · ${P.helped} helped · ${k} friend${k === 1 ? '' : 's'}`, 'For Biscuit, who always went first.']);
    s.dotHere = 1; message('after1'); message('after2'); s.relight = 1;
    enterGarage(280, 230); music('garage');
    deliverKit();
    G.persist();
    await G.ui.fade(false);
  });
  G.ui.banner('Home', 'The dial is live');
  log('A different number is ringing. I can still get there.');
}

// ---- hooks -----------------------------------------------------------------------------------------------------------
G.hooks.kill.push((a) => {
  const s = st();
  if (a.def?.id === 'wyrm' && G.seed === ARCHIVE) { s.wyrm = 1; log(junoLost() ? 'Found the reading lens inside the Glass Wyrm. It belongs to the projector in Juno’s archive.' : 'Found the reading lens inside the Glass Wyrm. Take it to Juno.'); G.toast('Reading lens recovered', 5); }
  // These three do not die from a blow. What happens to them is decided in words.
  if (a.tag === 'final' || a.tag === 'greyboss' || a.tag === 'greylast') { a.dead = false; a.gone = false; a.hp = 1; a.act = 'idle'; }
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
    if (!s.benchTalk) return s.greyFight ? { text: 'Disarm Grey' } : { text: 'Intruder in the garage · go home' };
    if (s.siege && G.seed === HOLLOW) return { text: siegeLine(), at: () => room('clinic') };
    return { text: G.seed === HOLLOW ? 'See Ilse in the clinic' : 'Answer Pip · Hollowmere, seed 3', seed: 3, at: () => (G.seed === HOLLOW ? whereIs('ilse') : undefined) };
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
