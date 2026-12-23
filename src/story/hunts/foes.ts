// How each of them fights. Every one has a habit, you can see it, and it is the way through.
import { TAU, angDiff, dist } from '../../engine/math.ts';
import type { EnemyDef } from '../../content/enemies.ts';
import type { Actor } from '../../game/actor.ts';
import { blast, fair, hurt, later } from '../../game/combat.ts';
import { OWN, alert, dashAt, dmgOf, fireAt, makeFoe, tele, wind } from '../../game/foes.ts';
import { G } from '../../game/game.ts';
import { LAWS, type Law, type WorldProfile } from '../../world/profile.ts';
import type { Prop } from '../../world/map.ts';
import { hint } from '../lib.ts';

const boss = (id: string, name: string, sprite: string, o: Partial<EnemyDef>): EnemyDef => ({ id, name, sprite, human: true, hp: 190, dmg: 14, speed: 60, ai: 'boss', range: 120, wind: 0.62, cd: 1.35, r: 10, shot: { sprite: 9, speed: 190 }, drops: [], credits: 0, fame: 0, boss: true, ...o });
export const WANTED: Record<string, EnemyDef> = {
  quill: boss('quill', 'Ambrose Quill', 'quill', { hp: 330, dmg: 15, shot: { sprite: 11, speed: 150 } }),
  marrow: boss('marrow', 'Old Marrow', 'marrow', { human: false, hp: 135, dmg: 16, speed: 62, range: 200, wind: 0.8, cd: 1.5, r: 24 }),
  eleven: boss('eleven', 'Subject Eleven', 'eleven', { hp: 190, dmg: 13, speed: 66, status: ['chill', 0.3], shot: { sprite: 8, speed: 170 } }),
  sabine: boss('sabine', 'Sabine Ro', 'sabine', { hp: 330, dmg: 18, speed: 74, shot: { sprite: 7, speed: 220 } }),
  bigmoth: boss('bigmoth', 'The Lamp-Eater', 'bigmoth', { human: false, hp: 200, dmg: 14, speed: 78, wind: 0.8, r: 22, hover: 26, shot: { sprite: 10, speed: 120 } }),
  teague: boss('teague', 'Marshal Teague', 'teague', { hp: 330, dmg: 19, speed: 46, wind: 0.95, cd: 1.2, shot: { sprite: 9, speed: 300 } }),
  gale: boss('gale', 'Professor Gale', 'gale', { hp: 370, dmg: 17, speed: 54, wind: 0.95, cd: 1.3, shot: { sprite: 8, speed: 160 } }),
};
const PAPER: EnemyDef = { id: 'paper', name: 'Ambrose Quill', sprite: 'quill', human: true, hp: 1, dmg: 8, speed: 60, ai: 'melee', range: 34, wind: 0.6, cd: 1.6, r: 9, drops: [], credits: 0, fame: 0 };
const DECKS: Record<string, NonNullable<EnemyDef['deck']>> = {
  quill: { near: ['roll', 'copies'], far: ['copies', 'volley', 'burst'], rage: ['copies', 'bombs', 'volley'] },
  marrow: { near: ['bull'], far: ['bull'], rage: ['bull', 'wave'] },
  eleven: { near: ['combo', 'wave'], far: ['blink', 'volley'], rage: ['blink', 'ring', 'combo'] },
  sabine: { near: ['step', 'roll'], far: ['window', 'step', 'burst'], rage: ['window', 'step', 'window'] },
  bigmoth: { near: ['ring', 'wave'], far: ['rain', 'ring'], rage: ['rain', 'spiral', 'wave'] },
  teague: { near: ['call', 'roll'], far: ['call'], rage: ['calls', 'call'] },
  gale: { near: ['gust', 'uncork'], far: ['thunder', 'uncork', 'gust', 'rain'], rage: ['uncork', 'thunder', 'gust'] },
};
for (const [k, d] of Object.entries(DECKS)) WANTED[k]!.deck = d;
const puff = (x: number, y: number, s = 'fx_6') => G.addFx({ sprite: s, x, y: y - 16, dur: 0.35, scale: 1, grow: 0.5 });

// ---- Quill: there are three of him, and two are paper ----------------------------------------------------------------------
OWN.copies = (a, t) => {
  G.sfx('rustle', a.x, a.y); puff(a.x, a.y, 'fx_13'); for (const q of G.actors) if (q.tag === 'paper') q.gone = true; const s = Math.random() * TAU;
  for (let i = 0; i < 3; i++) { const q = G.map.nearestFree(t.x + Math.cos(s + (i / 3) * TAU) * 100, t.y + Math.sin(s + (i / 3) * TAU) * 84, 9); if (!i) { a.x = q.x; a.y = q.y; continue; } const f = makeFoe(PAPER, q.x, q.y, { tag: 'paper' }); f.aggro = true; f.hue = 28; f.alpha = 0.86; f.cd = 0.9 + i * 0.4; f.maxHp = f.hp = 1; f.onDeath = () => { G.sfx('rustle', f.x, f.y); for (let k = 0; k < 8; k++) G.addFx({ x: f.x, y: f.y - 16, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 60, g: 120, dur: 0.7, size: 3, color: '#fff4d8' }); }; }
  a.cd = 0.7; a.start('recover', 0.2);
};
// ---- Old Marrow: nothing gets through him from outside, and he cannot turn ------------------------------------------------
OWN.bull = (a, t, d) => { dashAt(a, t, Math.max(0.55, a.def!.wind * (a.enraged ? 0.8 : 1)), a.enraged ? 400 : 340, Math.min(420, d + 240), 1.2); };
// ---- Sabine: a window here, and a window by your ear -------------------------------------------------------------------------
OWN.window = (a, t) => {
  const s = Math.random() * TAU, x = t.x + Math.cos(s) * 92, y = t.y + Math.sin(s) * 76; tele({ shape: 'circle', x, y, r: 22, dur: 0.85, by: a }); G.sfx('portalOpen', x, y, 1.2); for (const [X, Y] of [[a.x + a.fx * 26, a.y], [x, y]]) G.addFx({ sprite: 'fx_12', x: X!, y: Y! - 18, dur: 1.2, scale: 0.9 });
  wind(a, 0.85, () => { const n = a.enraged ? 5 : 3, an = Math.atan2(t.y - y, t.x - x), ox = a.x, oy = a.y; a.x = x; a.y = y; for (let i = 0; i < n; i++) fireAt(a, an + (i - (n - 1) / 2) * 0.24, 0.75); a.x = ox; a.y = oy; G.sfx('shoot', x, y); a.start('strike', 0.3); });
};
/** She comes through herself, and it always takes her a moment to find her feet. */
OWN.step = (a, t) => {
  const s = Math.random() * TAU, q = G.map.nearestFree(t.x + Math.cos(s) * 58, t.y + Math.sin(s) * 50, 9); tele({ shape: 'circle', x: q.x, y: q.y, r: 46, dur: 0.7, by: a }); G.sfx('portalOpen', q.x, q.y); puff(a.x, a.y, 'fx_12');
  wind(a, 0.7, () => { a.x = q.x; a.y = q.y; puff(a.x, a.y, 'fx_12'); blast(a.x, a.y, 46, dmgOf(a, 1), { team: 'foe', from: a, push: 200 }); a.face(t.x, t.y); a.start('stun', a.enraged ? 1.1 : 1.5); a.expose = 1.5; a.emote(48, 1); });
};
// ---- Teague: he was a marshal for thirty years, and he always says where ---------------------------------------------------------
const CALL = [['Left.', -1], ['Right.', 1]] as const;
/** Said from where you are standing: the half of the ground on that side of the line between you. */
function calling(a: Actor, t: Actor, windup: number): void {
  const [w, k] = CALL[Math.random() < 0.5 ? 0 : 1]!, an = Math.atan2(t.y - a.y, t.x - a.x), side = t.y >= a.y ? k : -k, c = an + -side * 0.62; a.face(t.x, t.y); a.say(w, windup + 0.5); G.sfx('alert', a.x, a.y, 0.6);
  tele({ shape: 'cone', x: a.x, y: a.y, ang: c, r: 330, w: 0.72, dur: windup, by: a });
  wind(a, windup, () => { G.sfx('shoot', a.x, a.y, 0.45); G.shake(5); for (let i = -3; i <= 3; i++) G.addFx({ sprite: 'fx_9', x: a.x + Math.cos(c + i * 0.18) * 60, y: a.y - 14 + Math.sin(c + i * 0.18) * 60, vx: Math.cos(c + i * 0.18) * 520, vy: Math.sin(c + i * 0.18) * 520, dur: 0.4, scale: 0.8 }); for (const q of [G.player, ...G.actors.filter(fair)]) { const d = dist(a.x, a.y, q.x, q.y); if (d < 330 && Math.abs(angDiff(c, Math.atan2(q.y - a.y, q.x - a.x))) < 0.72) hurt(q, dmgOf(a, 1.15), { from: a, kx: Math.cos(c) * 220, ky: Math.sin(c) * 220 }); } a.start('strike', 0.35); });
}
OWN.call = (a, t) => calling(a, t, a.def!.wind);
OWN.calls = (a, t) => { calling(a, t, a.def!.wind); a.queue.push(() => calling(a, t, 0.75)); };
// ---- Gale: hit him while he has a cork in his teeth ---------------------------------------------------------------------------
OWN.gust = (a, t) => { const an = Math.atan2(t.y - a.y, t.x - a.x); tele({ shape: 'cone', x: a.x, y: a.y, ang: an, r: 230, w: 0.6, dur: a.def!.wind, by: a }); wind(a, a.def!.wind, () => { G.sfx('dodge', a.x, a.y, 0.4); for (let i = 0; i < 12; i++) { const q = an + (Math.random() - 0.5) * 1.1; G.addFx({ x: a.x, y: a.y - 14, vx: Math.cos(q) * 420, vy: Math.sin(q) * 420, dur: 0.5, size: 2, color: '#e6f4ff' }); } for (const q of [G.player, ...G.actors.filter(fair)]) if (dist(a.x, a.y, q.x, q.y) < 230 && Math.abs(angDiff(an, Math.atan2(q.y - a.y, q.x - a.x))) < 0.6) hurt(q, dmgOf(a, 0.7), { from: a, kx: Math.cos(an) * 520, ky: Math.sin(an) * 520 }); a.start('strike', 0.3); }); };

const JARS: [Law, string][] = [['lowgrav', 'Somebody else’s GRAVITY!'], ['swift', 'Tuesday afternoon! At double speed!'], ['brittle', 'Early frost! Mind your elbows!']];
/** Out of the jar and into the world, until he opens the next one. Knock it out of his hand and it stays in. */
OWN.uncork = (a) => { const j = JARS[a.pattern % JARS.length]!; a.say(j[1], 1.8); tele({ shape: 'circle', x: a.x, y: a.y, r: 34, dur: 1.2, by: a }); wind(a, 1.2, () => { if (!G.prof) return; G.prof = { ...G.prof, law: j[0] }; G.toast(`${LAWS[j[0]].label}, all of a sudden`, 48); G.sfx('catch', a.x, a.y); G.shake(4); puff(a.x, a.y, 'fx_3'); a.start('strike', 0.4); }); };

// ---- the habits ---------------------------------------------------------------------------------------------------------------
interface Fight { id: string; a: Actor; t: number; hp: number; learnt: string; doing: string; lamps: Prop[]; feed: Prop | null; feedT: number; wound: number; sky?: WorldProfile; from?: Actor }
let now: Fight | null = null;
export const fighting = (): Actor | undefined => now?.a;
export const lampsNow = (): Prop[] => now?.lamps ?? [];
/** `from` is whoever was standing there talking. They step aside for the fight, and step back if you walk out of it. */
export function begin(id: string, x: number, y: number, o: { from?: Actor; lamps?: Prop[]; danger?: number } = {}): Actor {
  end(); const danger = o.danger ?? Math.max(3, Math.min(8, G.danger + 1)); if (o.from) o.from.hidden = true; const q = G.map.nearestFree(x, y, WANTED[id]!.r > 14 ? 14 : 9), a = makeFoe(WANTED[id]!, q.x, q.y, { tag: 'wanted', danger }); a.stop = 0.2; a.seen = true; a.homeX = q.x; a.homeY = q.y; a.cd = 1.4;
  if (id === 'marrow' || id === 'bigmoth') a.guard = true; now = { id, a, t: 0, hp: a.hp, learnt: '', doing: '', lamps: o.lamps ?? [], ...(o.from ? { from: o.from } : {}), feed: null, feedT: 5, wound: 0, ...(G.prof ? { sky: G.prof } : {}) }; alert(a); a.cd = 1.4; return a;
}
/** Over, or you left. Nothing of it stays on the ground. */
export function end(gone = true): void { if (!now) return; const a = now.a; if (gone) a.gone = true; G.teles = G.teles.filter((t) => t.by !== a); for (const q of G.actors) if (q.tag === 'paper' || q.tag === 'add') q.gone = true; if (G.boss === a) G.boss = null; if (now.sky && G.prof?.seed === now.sky.seed) G.prof = now.sky; if (now.from) { if (gone) now.from.hidden = false; else now.from.gone = true; } now = null; }
const LIT = 'pr_crystal_12';
export const shine = (q: Prop, on: boolean): void => { q.n = on ? 1 : 0; q.light = on ? { r: 120, c: '#ffd98a', dy: -44 } : undefined; q.alpha = on ? 1 : 0.7; q.label = on ? 'Lamp' : 'Light the lamp'; };
export const LAMP = LIT;
export function step(dt: number): Actor | undefined {
  const f = now; if (!f) return undefined; const a = f.a, p = G.player; if (a.gone || !G.actors.includes(a)) { end(); return undefined; } if (a.held) return a; f.t += dt; if (a.aggro) G.boss = a;
  const lost = Math.max(0, f.hp - a.hp); f.hp = a.hp;
  if (f.id === 'quill') { if (Math.random() < dt * 3) G.addFx({ x: a.x, y: a.y - 12, vx: (Math.random() - 0.5) * 30, vy: -30, g: 160, dur: 0.6, size: 2, color: '#ffd75e' }); if (f.t > 7) hint('quill', 'Two of him are paper. The real one can’t stop dropping change', 48); }
  if (f.id === 'marrow') {
    if (a.act === 'stun') { a.guard = false; a.expose = Math.max(a.expose, 0.2); } else { a.guard = true; if (a.dashing && f.t > 0.4) { const m = Math.hypot(a.dashX, a.dashY) || 1, x = a.x + (a.dashX / m) * (a.r + 12), y = a.y + (a.dashY / m) * (a.r * 0.6 + 8); if (G.map.blocked(x, y, 6)) { a.dashing = false; a.vx = a.vy = 0; a.strike = undefined; a.start('stun', a.enraged ? 3 : 3.8); a.expose = 3; a.guard = false; G.shake(9); G.sfx('boom', a.x, a.y); G.addFx({ sprite: 'fx_13', x, y, dur: 0.4, scale: 1.2, grow: 0.5, ground: true }); a.emote(48, 1.6); } } }
    if (f.t > 9 && a.hp > a.maxHp * 0.97) hint('marrow', 'Nothing gets through that hide. He can’t turn once he’s running', 48);
  }
  if (f.id === 'eleven') {
    // It has only got room for one thing at a time, and it goes the colour of whatever that is.
    const k = p.act; if (k === 'light' || k === 'heavy' || k === 'special' || k === 'shoot') f.doing = `${k}${G.save.hands[G.save.hand] ?? ''}`; if (lost > 0 && f.doing && f.doing !== f.learnt) { f.learnt = f.doing; G.float(a.x, a.y - 52, 'Oh! I see.', '#9fe8ff'); a.hue = (a.hue + 70) % 360; }
    a.guard = !!f.learnt && f.doing === f.learnt; if (f.t > 9) hint('eleven', 'It only falls for a thing once. Do something else, and it forgets the last one', 48);
  }
  if (f.id === 'gale') { if (a.act === 'wind') { f.wound += lost; if (f.wound > a.maxHp * 0.035) { f.wound = 0; { G.teles = G.teles.filter((t) => t.by !== a); a.strike = undefined; a.start('stun', 1.9); a.expose = 1.9; G.sfx('break', a.x, a.y); G.sfx('zap', a.x, a.y, 0.6); G.addFx({ sprite: 'fx_7', x: a.x, y: a.y - 40, dur: 0.3, scale: 1.3, rot: Math.PI / 2 }); a.say('My THUNDER!', 1.6); } } } else f.wound = 0; if (f.t > 9) hint('gale', 'Get him while he’s got the cork in his teeth', 48); }
  if (f.id === 'bigmoth') {
    f.feedT -= dt; const lit = f.lamps.filter((q) => q.n === 1);
    if (f.feed) {
      a.guard = false; a.mode = 'script'; const q = f.feed, d = dist(a.x, a.y, q.x, q.y + 6); if (d > 12) { a.x += ((q.x - a.x) / d) * Math.min(d, 150 * dt); a.y += ((q.y + 6 - a.y) / d) * Math.min(d, 150 * dt); f.feedT = 4.6; } else { a.expose = 0.3; if (q.light) q.light.r = 40 + 80 * Math.max(0, f.feedT / 4.6); if (Math.random() < dt * 8) G.addFx({ x: q.x + (Math.random() - 0.5) * 50, y: q.y - 40, vy: 20, dur: 0.8, size: 2, color: '#ffe9a8' }); }
      a.t += dt; a.flash = Math.max(0, a.flash - dt); if (f.feedT <= 0) { shine(q, false); G.sfx('quiet', q.x, q.y); f.feed = null; f.feedT = 5.5; a.mode = 'idle'; a.guard = true; a.cd = 0.8; }
    } else { a.guard = true; if (f.feedT <= 0 && a.act === 'idle' && lit.length) { f.feed = lit.sort((x, y) => dist(a.x, a.y, x.x, x.y) - dist(a.x, a.y, y.x, y.y))[0]!; f.feedT = 4.6; G.sfx('hollow', a.x, a.y); } if (f.t > 10) hint('bigmoth', 'It’s all dust until it settles. It only settles on a light', 48); }
  }
  return undefined;
}
