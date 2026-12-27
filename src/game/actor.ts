import type { EnemyDef } from '../content/enemies.ts';
import type { Status } from '../content/weapons.ts';
import type { Person } from '../world/people.ts';
import type { Kept, PersonMem } from './state.ts';
import type { GameMap } from '../world/map.ts';

export type Team = 'player' | 'foe' | 'folk' | 'wild';
export type Act = 'idle' | 'light' | 'heavy' | 'special' | 'shoot' | 'dodge' | 'charge' | 'wind' | 'strike' | 'stun' | 'recover';
let nextId = 1;
export class Actor {
  id = nextId++;
  team: Team;
  sprite: string;
  x: number; y: number;
  vx = 0; vy = 0;
  kx = 0; ky = 0;                       // knockback
  fx = 0; fy = 1;                       // facing
  r = 9;
  hp = 1; maxHp = 1;
  dead = false; gone = false;
  t = 0;                                // own clock, for animation phase
  moveT = 0; moving = false; speedNow = 0;
  flash = 0; hurtT = 0;
  act: Act = 'idle'; actT = 0; actDur = 0; hitDone = false;
  st: Partial<Record<Status, number>> = {};
  tick = 0;                             // damage over time accumulator
  human = true; hover = 0; scale = 1; alpha = 1; hue = 0;
  // enemies
  def?: EnemyDef; group?: number; tag?: string; elite = false; level = 1;
  cd = 0; aggro = false; lostT = 0; homeX = 0; homeY = 0; pattern = 0; phase = 0; tx = 0; ty = 0; enraged = false; bossName?: string; strafe = 1;
  guardX?: number; guardY?: number;
  // people
  person?: Person; mem?: PersonMem;
  from?: { seed: number; id: string };  // where they are from, and who they are there, wherever they are now
  mode: 'idle' | 'wander' | 'chat' | 'flee' | 'fight' | 'follow' | 'inside' | 'script' = 'idle';
  modeT = 0; goal?: { x: number; y: number }; partner?: Actor; noticed = 0; line = 0; downT = 0;
  bubble?: { text: string; t: number; dur: number; emote?: number };
  hop = 0;                              // seconds left of jumping up and down
  ally = false; pet = false; passive = false; hidden = false; still = false;
  // what companions do to them
  away = 0;                             // seconds left folded up in the air. Still here, still counted, cannot be touched
  hx = 0; hy = 0; hitT = 0;             // which way the last blow came from, for as long as it shows
  aims?: Actor;                         // who they are lining a shot up on
  seen = false;                         // has already been introduced
  pale = false;                         // stands in the sun and leaves nothing on the ground
  guard = false;                        // nothing gets through until it leaves itself open
  soak = 0; jolt = 0; steam = 0; shoved = 0; told = false; shattered = false;
  // what somebody else’s ground is doing to them: how big it’s made them, how long they’ve been breathing it, how long since they could see you, and whether you broke a truce
  size = 1; air = 0; blind = 0; sore = false; left = 0;   // wet, lately shocked, lately steamed, still sliding, and has it been said what it’s made of
  pin = 0; expose = 0; steady = false; lure?: { at: Actor; t: number };
  // come through a door left ajar: which number from, how much longer it’ll go for anybody at all, and its place in the gun if it’s got one
  stray?: number; wild = 0; kept?: Kept; /** And it’s pleased to see you. */ glad?: boolean;
  onDeath?: () => void;
  strike?: () => void; dashX = 0; dashY = 0; dashing = false; yielded = false; stop?: number; held = false; foeT = 0; queue: (() => void)[] = []; script?: { x: number; y: number; speed: number; done: () => void };
  constructor(team: Team, sprite: string, x: number, y: number) {
    this.team = team;
    this.sprite = sprite;
    this.x = this.homeX = x;
    this.y = this.homeY = y;
    this.t = (this.id * 0.37) % 3;
  }
  face(x: number, y: number): void {
    const dx = x - this.x, dy = y - this.y, m = Math.hypot(dx, dy);
    if (m > 1) { this.fx = dx / m; this.fy = dy / m; }
  }
  say(text: string, dur = 2.6, emote?: number): void { this.bubble = { text, t: 0, dur, emote }; }
  emote(icon: number, dur = 1.5): void { this.bubble = { text: '', t: 0, dur, emote: icon }; }
  start(a: Act, dur: number): void { this.act = a; this.actT = 0; this.actDur = dur; this.hitDone = false; }
}

/** Slides along walls one axis at a time, so nobody sticks to corners. */
export function move(m: GameMap, a: Actor, dx: number, dy: number): boolean {
  const fly = a.hover > 0, hw = Math.min(8, a.r * 0.7);
  let ok = true;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sy = dy / steps;
    if (sx) { if (!m.blocked(a.x + sx, a.y, hw, fly)) a.x += sx; else ok = false; }
    if (sy) { if (!m.blocked(a.x, a.y + sy, hw, fly)) a.y += sy; else ok = false; }
  }
  return ok;
}
