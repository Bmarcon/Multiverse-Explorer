// There is one of it. It has been singing the same four notes for a very long time, and leaving a gap at the end.
import { put } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { T_LIQUID, type GameMap, type Prop } from '../../world/map.ts';
import { disc, legalise } from '../../world/gen.ts';
import { called } from '../../game/home.ts';
import { hero, log, look, pick, scene, tell, wait } from '../lib.ts';
import { foot, lay } from '../mysteries/lib.ts';
import { deco, finished, flag, flat, mow, setFlag, still, type P2, type Place } from './lib.ts';

const TUNE = [2, 0, 3, 1], NOTE = [0.5, 0.6, 0.75, 0.9], COL = ['#7fd0ff', '#ffd98a', '#c69bff', '#8affc0'], BIG = 1.3;
let hill: Prop | null = null, cairns: Prop[] = [], lit: { i: number; t: number }[] = [], tune: { i: number; at: number; low: boolean }[] = [], clock = 0, idle = 0, mine: number[] = [], busy = false;

/** Where it has walked. Each one has five toes, and has rained full. */
function print(m: GameMap, x: number, y: number, a: number): void {
  disc(m, { x: x / 32, y: y / 32 }, 2.3, T_LIQUID); for (let i = -2; i <= 2; i++) { const b = a + i * 0.5; disc(m, { x: x / 32 + Math.cos(b) * 4.3, y: y / 32 + Math.sin(b) * 4.3 }, 0.9, T_LIQUID); }
}
const ring = (m: GameMap, i: number): P2 & { a: number } => { const a = (i / 7) * Math.PI * 2 + 0.25; return { x: m.centre.x + Math.cos(a) * 780, y: m.centre.y + Math.sin(a) * 640, a: a + Math.PI / 2 }; };

function strike(i: number, low: boolean): void { const q = cairns[i]!; lit.push({ i, t: 0.5 }); G.sfx('perfect', low && hill ? hill.x : q.x, low && hill ? hill.y : q.y, NOTE[i]! * (low ? 0.5 : 1)); if (low) { G.sfx('hollow', hill!.x, hill!.y, 0.7); G.shake(1); } G.addFx({ sprite: 'fx_15', x: q.x, y: q.y - 26, dur: 0.6, scale: 0.7, grow: 0.9 }); }
function hum(extra: number[] = [], gap = 0.62): number { const l = [...TUNE, ...extra]; tune = l.map((i, k) => ({ i, at: 0.2 + k * gap, low: true })); clock = 0; return 0.4 + l.length * gap; }

async function answered(): Promise<void> {
  busy = true; mine = [];
  await scene(async () => {
    await wait(0.5); look({ x: hill!.x - 130, y: hill!.y - 60 }); G.shake(3); await wait(0.7);
    hill!.sprite = 'lm_hillup'; G.sfx('growl', undefined, undefined, 0.3); await wait(1.1);
    await tell('It’s got brown eyes. One of them’s as tall as you are, and you’re in it.');
    await tell('It doesn’t move. It’s stopped breathing. You think it’s trying not to frighten you off.');
    G.ui.endTalk(); await wait(hum()); await wait(0.4);
    await tell('The same four notes. Then it stops, and it looks at the stones, and it looks at you.'); await tell('It’s always stopped there. You thought that was the end of the song. It’s a gap.');
    setFlag('song');
  });
  look(null); busy = false; G.toast('It’s your turn. Play any one of the four stones', 60);
}
async function yours(i: number): Promise<void> {
  busy = true; setFlag('note', i + 1); setFlag('song', 2);
  await scene(async () => {
    await wait(0.8); look({ x: hill!.x - 130, y: hill!.y - 60 }); await wait(0.5); await tell('It tries yours. It tries it very quietly, the way you’d try a stair.');
    G.ui.endTalk(); await wait(hum([i], 0.5)); await tell('Then all five, from the beginning, and the whole hill’s in it. It comes up through your boots. Every flower on its back’s opened.');
    await tell('It’s been singing that for longer than there’s been grass. It’s got an end now.');
    await hero('That’s all right. It’s yours. I was only passing.');
  });
  look(null); busy = false; finished(); G.award('rift', 3); log('There’s one of it. It’s been singing half a song. I gave it a note, and it’s kept it.');
}
function ringIt(i: number): void {
  if (busy) return; strike(i, false); idle = 0; tune = tune.filter((q) => !q.low);
  if (flag('song') === 2) return; if (flag('song') === 1) { void yours(i); return; }
  mine.push(i); if (mine[mine.length - 1] !== TUNE[mine.length - 1]) { mine = i === TUNE[0] ? [i] : []; return; }
  if (mine.length === TUNE.length) void answered();
}
async function sit(): Promise<void> {
  if (flag('sat') === S.day(G.save) + 1) { await tell('It’s got its chin on its paws, and its eyes on you. There’s no hurry in it anywhere.'); return; }
  await tell('You sit down against it. It’s like leaning on a warm wall that’s pleased to see you.'); G.ui.endTalk(); await G.ui.fade(true); G.save.clock += 180; G.player.hp = G.player.maxHp; setFlag('sat', S.day(G.save) + 1); await wait(0.5); await G.ui.fade(false);
  await tell(['When you wake up, it’s moved one paw, so that the sun wouldn’t be in your eyes.', 'You don’t sleep. You both watch a cloud, all the way across.', 'It hums the first note, and waits. You hum the last one. That seems to be a joke. It’s delighted.'][S.day(G.save) % 3]!);
}
async function talkTo(): Promise<void> {
  const up = flag('song') === 2, s = G.save;
  if (!flag('song')) {
    await tell('It’s a hill. It’s got grass on it, and small flowers, and it’s breathing.');
    await pick([{ t: 'Climb it', tag: 'ask', run: top }, { t: 'Put your ear to it', tag: 'heart', run: async () => { await tell('There’s a heart in there. You count to nine between one beat and the next.'); await tell('It’s humming. It isn’t loud. It’s only very, very large.'); } }, { t: 'Shout', tag: 'fear', run: async () => { await hero('HELLO!'); await tell('An ear turns round. It listens to you the way you’d listen to a kettle. It isn’t the right tune.'); } }, { t: 'Leave it be', tag: 'bye' }]); return;
  }
  if (!up) { await tell('It’s watching the stones. It hasn’t blinked.'); return; }
  await pick([
    !flag('told') && { t: 'Tell it there are other places', tag: 'talk', run: async () => {
      await tell('You tell it about the numbers, and how there’s somebody at nearly all of them.');
      const l = s.lit[s.lit.length - 1]; if (l !== undefined) await tell(`You tell it about ${called(l)}, and how that was quiet too, and what it sounded like when they picked up.`);
      await tell('It listens with both ears. When you’ve finished it looks up at the sky for a long time, as if you’d told it somebody was in.'); setFlag('told');
    } },
    { t: 'Sit with it', tag: 'heart', run: sit }, { t: 'Climb up', tag: 'ask', run: top }, { t: '“See you.”', tag: 'bye' },
  ]);
}
async function top(): Promise<void> {
  await tell('You go up by the spines. It lifts one shoulder, to help. It’s done that in its sleep.');
  await tell('You can see all of it from here. Every pond’s got five toes. They go right round the edge, over and over, and there’s only ever the one set.'); await tell(flag('song') === 2 ? 'The path stops at the stones now. It hasn’t needed to go and look.' : 'It’s been walking round to see if there was anybody on the other side.');
}

export const one: Place = {
  id: 'one', log: 'There’s nobody here. There’s a hill, and the hill’s asleep.',
  aside: { runa: 'I’ve hunted big. I’m going to put my spear down now, slowly.', sable: 'Nobody move. It’s got to roll over some time.', thessaly: 'It’s singing. It’s only got the one part. Where’s everybody else?', juno: 'That isn’t a hill. I’d like it noted that I said so first.', '*': 'Is that… no. No, that’s breathing.' },
  build: (m) => {
    still(m); const C = m.centre; mow(m, C.x, C.y + 20, 460, 330); flat(m, C.x, C.y, 420, 260); for (let i = 0; i < 7; i++) { const q = ring(m, i); mow(m, q.x, q.y, 200, 190); print(m, q.x, q.y, q.a); } legalise(m);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 300 + (i % 5) * 26; deco(m, i % 3 ? 'pr_meadow_5' : 'pr_verdant_5', C.x + Math.cos(a) * r, C.y + 30 + Math.sin(a) * r * 0.62); }
    m.rebuildSolid(); return [];
  },
  lay: () => {
    const m = G.map, C = m.centre, done = flag('song') === 2, near = done && G.d!.visits > 1 && !G.resumed || !!flag('near'); if (near) setFlag('near');
    // It goes back to sleep if you leave before the end, and it doesn't hold it against you.
    if (flag('song') === 1) setFlag('song', 0); lit = []; tune = []; clock = 0; idle = 5; mine = []; busy = false;
    const k = near ? 0.42 : 0, x = C.x + (m.spawn.x - C.x) * k, y = C.y + 58 + (m.spawn.y - C.y) * k; if (near) { mow(m, x, y, 330, 210); m.rebuildSolid(); }
    hill = lay(done ? 'lm_hillup' : 'lm_hill', { x, y }, { bw: 440, bh: 96, scale: BIG, label: 'The hill' }, talkTo);
    put('', { x: x - 180, y: y + 16 }, { label: 'The hill' }, talkTo);
    cairns = [-216, -78, 78, 216].map((dx, i) => { const q = foot(C.x + dx, C.y + 112 + (i % 3 ? 22 : 0)); return lay('pr_autumn_1', q, { bw: 26, bh: 12, label: 'Stacked stones', hue: i * 40 }, () => ringIt(i)); });
    const p = ring(m, 1); put('', foot(p.x - 100, p.y - 60), { label: 'A pond' }, 'It’s five toes and a heel. You’re standing on the bit where it leaned.');
    if (near) lay('pr_myst_16', foot(x + 150, y + 60), { floor: true, label: 'A small flat place' }, async () => { await tell('It’s about your size. It’s been padded out with clover, and patted.'); await sit(); });
  },
  tick: (dt) => {
    if (!hill || G.kind !== 'world') return; const p = G.player, breath = Math.sin(G.time * 0.9) * 0.012; hill.scale = BIG + breath;
    for (const q of cairns) { q.light = undefined; q.scale = 1; } lit = lit.filter((q) => (q.t -= dt) > 0); for (const q of lit) { const c = cairns[q.i]!; c.light = { r: 40 + q.t * 160, c: COL[q.i]!, dy: -24 }; c.scale = 1 + q.t * 0.24; }
    clock += dt; for (const q of [...tune]) if (clock >= q.at) { tune.splice(tune.indexOf(q), 1); strike(q.i, q.low); }
    if (busy || G.busy) return; idle += dt; const d = Math.hypot(p.x - hill.x, p.y - hill.y); if (idle < 8 || d > 620 || flag('song') === 1) return;
    idle = 0; mine = []; hum(flag('song') === 2 ? [flag('note') - 1] : []);
  },
  task: () => (flag('song') === 2 || !G.d?.flags.sseen ? undefined : { title: 'Hill', goal: flag('song') ? 'Play it a note of your own' : 'Listen to it, and look at the stones', icon: 60, at: () => cairns[1] }),
  end: () => { hill = null; cairns = []; lit = []; tune = []; mine = []; busy = false; },
};
