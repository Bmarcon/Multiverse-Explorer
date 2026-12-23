// Mirror. Somebody here has your face, and is a little behind.
import { dist } from '../../engine/math.ts';
import { WEAPONS } from '../../content/weapons.ts';
import type { EnemyDef } from '../../content/enemies.ts';
import { Actor, move } from '../actor.ts';
import { blast, playerState as P, shoot } from '../combat.ts';
import { stranger } from '../echoes.ts';
import { G } from '../game.ts';
import * as S from '../state.ts';
import { by, hero, hint, key, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { clear, lay } from '../../story/mysteries/lib.ts';
import { songOf } from '../places.ts';
import { grantLegend } from '../legends.ts';
import { flag, setFlag, theirs, type RareDef } from './lib.ts';
import { rule } from './rules.ts';

export const BEAT = 0.9;
type Did = { t: number; x: number; y: number; big: boolean; shot: boolean; fx: number; fy: number; warned: boolean };
interface Me { a: Actor; did: Did[]; fought: boolean; open: number; calm: number; last: string; lastT: number }
let me: Me | null = null, glass = { x: 0, y: 0 }, waved = 0;
export const reflection = () => me;
const DEF: EnemyDef = { id: 'reflection', name: 'You', sprite: 'hero', human: true, hp: 260, dmg: 14, speed: 86, ai: 'melee', range: 44, wind: 0.4, cd: 1, r: 9, drops: [], credits: 0, fame: 0 };
const armed = () => !!S.weaponOf(G.save) && !P.stow;

function appear(x: number, y: number): Actor {
  const w = S.weaponOf(G.save), q = G.map.nearestFree(x, y, 9), a = new Actor('foe', G.save.look, q.x, q.y);
  a.def = DEF; a.mode = 'script'; a.level = G.danger; a.hue = 190; a.alpha = 0.92; a.guard = true; a.tag = 'reflection'; a.bossName = 'You';
  // It is as tough as what you are hitting it with is strong, so that it is the same fight whatever you brought.
  a.maxHp = a.hp = Math.round((w ? WEAPONS[w.id]!.dmg * (1 + (w.mk - 1) * 0.28) : 12) * 15 * (WEAPONS[w?.id ?? '']?.kind === 'ranged' ? 0.9 : 1)); a.stop = 0.06;
  G.actors.push(a); return a;
}
/** Everything you do is written down, with the place you were standing when you did it. */
function watch(m: Me): void {
  const p = G.player, k = p.act, fresh = (k === 'light' || k === 'heavy' || k === 'special' || k === 'shoot') && (k !== m.last || p.actT < m.lastT);
  m.last = k; m.lastT = p.actT; if (!fresh) return;
  const w = S.weaponOf(G.save); if (!w) return;
  m.fought = true; m.calm = 0;
  if (m.open > 0 || m.did.length > 3 || m.did.length && G.time - m.did[m.did.length - 1]!.t < 0.3) return;
  m.did.push({ t: G.time, x: p.x, y: p.y, big: k === 'heavy' || k === 'special', shot: WEAPONS[w.id]!.kind === 'ranged', fx: p.fx, fy: p.fy, warned: false });
}
/** It does what you did, to where you were. If you are not there any more, it is wide open. */
function answer(m: Me, d: Did): void {
  const a = m.a, p = G.player, hit = 13 + G.danger * 2.2;
  a.face(d.x, d.y); a.start(d.shot ? 'shoot' : d.big ? 'heavy' : 'light', 0.3); G.sfx(d.shot ? 'shoot' : d.big ? 'swingHeavy' : 'swing', a.x, a.y, 0.8);
  if (d.shot) {
    const an = Math.atan2(d.y - a.y, d.x - a.x); for (const o of d.big ? [-0.16, 0, 0.16] : [0]) shoot({ x: a.x + Math.cos(an) * 14, y: a.y + Math.sin(an) * 10, ang: an + o, speed: 300, life: 1.1, dmg: hit, team: 'foe', sprite: 7, from: a, tint: '#ff9ad8' });
    if (dist(p.x, p.y, d.x, d.y) > 34) leaveOpen(m); return;
  }
  const r = d.big ? 58 : 40, near = dist(p.x, p.y, d.x, d.y) < r + p.r && G.buffs.dash <= 0 && !(p.act === 'dodge' && p.actT < 0.24);
  G.addFx({ sprite: 'fx_0', x: d.x, y: d.y - 14, dur: 0.18, scale: r / 34, rot: Math.atan2(a.fy, a.fx), tint: '#ff9ad8' }); blast(d.x, d.y, r, hit * (d.big ? 1.5 : 1), { team: 'foe', from: a, push: 160 });
  if (!near) leaveOpen(m);
}
function leaveOpen(m: Me): void { m.open = 1.7; m.a.guard = false; m.a.expose = 1.7; m.a.start('stun', 1.7); m.did.length = 0; m.a.emote(48, 1.2); G.sfx('whirr', m.a.x, m.a.y, 0.7); }

function fight(m: Me, dt: number): void {
  const a = m.a, p = G.player, d = dist(a.x, a.y, p.x, p.y);
  a.t += dt; a.flash = Math.max(0, a.flash - dt); a.hurtT = Math.max(0, a.hurtT - dt); a.expose = Math.max(0, a.expose - dt); a.st = {};
  if (a.held) { void beaten(m); return; }
  if (d > 640) { const q = G.map.nearestFree(p.x + Math.cos(G.time) * 260, p.y + Math.sin(G.time) * 200, 9); a.x = q.x; a.y = q.y; }
  watch(m);
  if (a.act !== 'idle') { a.actT += dt; if (a.actT >= a.actDur) a.act = 'idle'; }
  if (m.open > 0) { if ((m.open -= dt) <= 0) { a.guard = true; a.act = 'idle'; } }
  else {
    const k = m.did[0], beat = a.hp < a.maxHp * 0.5 ? BEAT * 0.82 : BEAT;
    if (k) {
      if (!k.warned && G.time - k.t > beat - 0.48) { k.warned = true; a.start('wind', 0.48); a.face(k.x, k.y); if (!k.shot) G.teles.push({ shape: 'circle', x: k.x, y: k.y, r: k.big ? 58 : 40, ang: 0, w: 0, t: 0, dur: 0.48, foe: true, by: a }); }
      if (k.warned && !k.shot && G.time - k.t > beat - 0.26) { const e = dist(a.x, a.y, k.x, k.y); if (e > 26) { const v = Math.min(430, e * 9); a.vx = ((k.x - a.x) / e) * v; a.vy = ((k.y - a.y) / e) * v; } } else { a.vx *= 0.8; a.vy *= 0.8; }
      if (G.time - k.t >= beat) { m.did.shift(); answer(m, k); }
    } else if (armed()) {
      // With nothing to copy it only comes and stands in front of you.
      const want = 52, v = d > want + 8 ? 84 : d < want - 14 ? -60 : 0; a.vx = ((p.x - a.x) / (d || 1)) * v; a.vy = ((p.y - a.y) / (d || 1)) * v; a.moving = v !== 0; a.moveT += a.moving ? dt * 0.8 : 0; if (a.act === 'idle') a.face(p.x, p.y);
    } else { a.vx = a.vy = 0; a.moving = false; a.face(p.x, p.y); }
    move(G.map, a, (a.vx + a.kx) * dt, (a.vy + a.ky) * dt);
  }
  a.kx *= 0.86; a.ky *= 0.86;
  if (m.fought) { a.aggro = true; if (d < 420) G.combatT = Math.max(G.combatT, 1); if (!armed()) a.aggro = false; G.meter = { label: 'You', v: a.hp / a.maxHp, bad: true }; }
  // It can only hold what you are holding.
  if (!armed() && d < 200) { m.calm += dt; if (m.calm > 1 && m.did.length) m.did.length = 0; if (m.calm > 2.4) void quiet(m); } else m.calm = 0;
}
async function given(): Promise<void> {
  if (theirs('mirror')) { await tell('There’s something in its other hand. You haven’t got one of those. You check.'); await grantLegend('argument'); }
  else { await tell('There’s something in its other hand. A purse, and it’s yours, or it’s one just like it.'); G.gain('credits', 140 + G.danger * 20); G.award('rift', 3); }
}
function over(m: Me, how: 'peace' | 'beat'): void { setFlag('mirror', how === 'peace' ? 1 : 2); me = null; G.meter = null; G.teles = G.teles.filter((t) => t.by !== m.a); G.combatT = 0; G.save.helped++; G.fame(10); G.persist(); songOf(); }
/** Put yours away and it puts its own away. A beat later. */
async function quiet(m: Me): Promise<void> {
  if (G.busy || me !== m) return; me = null; const a = m.a, say = by({ ...a, person: { name: G.save.name, portrait: G.save.look, pitch: 0.92 } } as Actor); a.guard = true; a.aggro = false; a.act = 'idle';
  await scene(async () => {
    look(a); G.meter = null;
    await tell('It looks at your empty hand. Then it looks at its own.');
    await wait(0.5); G.sfx('ui', a.x, a.y, 0.7);
    await tell('A beat later it’s put the thing away, on the wrong side.');
    const c = await pick([{ t: '“I don’t want to do this.”', tag: 'heart' }, { t: '“Who are you?”', tag: 'ask' }, { t: 'Hold out a hand', tag: 'heart' }]);
    if (c === 0) { await wait(0.7); await say('I don’t want to do this.'); await tell('It sounds surprised. It’s been wanting to say that.'); }
    if (c === 1) { await wait(0.7); await say('Who are you?'); await tell('It waits. It would honestly like to know.'); await hero('I was hoping you’d go first.'); await wait(0.7); await say('I was hoping you’d go first.', 44); }
    if (c === 2) await tell('It holds out its hand. You’ve both gone for the right. You both swap. You both swap back.');
    await given();
    await tell('Then it sits down on the ground, and looks at you, until you realise you’ve sat down first.');
    log(`Met myself in ${G.prof!.name}. I put mine down, and then I put mine down.`); over(m, 'peace');
  });
  a.gone = true; if (G.kind === 'world') resident(a.x, a.y);
}
async function beaten(m: Me): Promise<void> {
  if (G.busy || me !== m) return; me = null; const a = m.a;
  await scene(async () => {
    look(a); G.meter = null; G.hitstop = 0.1; a.guard = true;
    await tell('It’s on its knees. So are you. You don’t remember doing that.');
    await pick([{ t: 'Give it your hand', tag: 'heart', run: async () => { await tell('It’s a cold hand, and it’s holding on exactly as hard as you are.'); } }, { t: '“Go home.”', tag: 'talk', run: async () => { await wait(0.6); await by({ ...a, person: { name: G.save.name, portrait: G.save.look, pitch: 0.92 } } as Actor)('Go home.'); await tell('It isn’t being rude. It hasn’t got anything else to say it with.'); } }]);
    await given();
    await tell('It walks back to the mirror and gets in, as you’d get into a cold bath.');
    log(`Fought myself in ${G.prof!.name}. I won. I’ve got the bruises from both of us.`); over(m, 'beat');
  });
  G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 14, dur: 0.6, scale: 1.2, grow: 0.4 }); a.gone = true;
}
/** It stays, if you let it. It helps. It is always slightly behind. */
let still: Actor | null = null;
function resident(x: number, y: number): void {
  const q = G.map.nearestFree(x, y, 8); still = stranger(G.save.look, q, { hue: 190, alpha: 0.92, tag: 'echo' });
}
const echo: { t: number; fx: number; fy: number }[] = [];

export const mirror: RareDef = {
  id: 'mirror', name: 'Mirror', sub: 'After you',
  log: 'Everything here’s the wrong way round, and there’s somebody walking about in my face.',
  page: 'Somebody here has your face and whatever you’re holding. They never do anything first.', after: 'You’ve met. One of you came out of it with something neither of you had.',
  song: 'mirror', sound: 'perfect', pitch: 0.6,
  hearsay: 'I was paid twice this morning. Same coin, same face, a moment apart. The second one wrote me a number, backwards. I’ve turned it round for you. {s}.',
  aside: { runa: 'There’s two of you. I’m going to need you to say something only you’d say.', sable: 'If it owes me money as well, I’m moving in here.', thessaly: 'It’s breathing when you breathe. No. After. Just after.', juno: 'It isn’t copying you. It’s remembering you. There’s a gap.', '*': 'That’s you. Over there. That’s you.' },
  over: () => flag('mirror') > 0,
  lay: () => {
    me = null; still = null; waved = 0; echo.length = 0;
    const m = G.map, at = clear(m.centre.x + (m.spawn.x - m.centre.x) * 0.3, m.centre.y + (m.spawn.y - m.centre.y) * 0.3, 50); glass = at;
    lay('pr_myst_11', at, { label: 'Standing mirror', bw: 22, bh: 8 }, async () => {
      if (flag('mirror') === 1) { await tell('There’s nobody in it. They’re out here.'); return; }
      if (flag('mirror') === 2) { await tell('You wave. It waves. You could swear it was together, that time.'); return; }
      await tell('Nobody in it. There’s the street, and the sky, and a space the shape of you.');
      await tell('You lift your hand. Behind you, a beat later, somebody’s sleeve rustles.'); setFlag('glass');
      if (!me) meet(at.x + 120, at.y + 40);
    });
    if (flag('mirror') === 1) resident(at.x + 34, at.y + 14);
  },
  tick: (dt) => {
    rule.strange = !mirror.over(); const p = G.player;
    if (still && !still.gone) { echo.push({ t: G.time, fx: p.fx, fy: p.fy }); while (echo.length > 1 && G.time - echo[0]!.t > BEAT) { const e = echo.shift()!; still.fx = -e.fx; still.fy = e.fy; } if (dist(p.x, p.y, still.x, still.y) < 70 && !waved) { waved = 1; still.emote(44, 1.6); } }
    if (mirror.over() || G.busy || G.dead) return;
    if (!me) { if (dist(p.x, p.y, glass.x, glass.y) < 210) meet(glass.x + (p.x > glass.x ? -90 : 90), glass.y + 30); return; }
    fight(me, dt);
  },
  end: () => { me = null; still = null; echo.length = 0; },
};
function meet(x: number, y: number): void {
  if (me || mirror.over()) return; const a = appear(x, y); me = { a, did: [], fought: false, open: 0, calm: 0, last: 'idle', lastT: 0 };
  G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 14, dur: 0.6, scale: 1.1, grow: -0.4 }); G.sfx('perfect', a.x, a.y, 0.6); G.look = { a, t: 1.25 }; G.ui.banner('You', 'A beat behind');
  if (!flag('glass')) setFlag('glass'); hint('stow', `Hold ${key('swap')} to put your weapon away, or to take it out again`, 48);
}
