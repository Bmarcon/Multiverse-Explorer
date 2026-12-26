// Touch, keyboard, mouse and controller all reduce to the same set of actions.
import { clamp } from './math.ts';

export type Btn =
  | 'light' | 'heavy' | 'special' | 'dodge' | 'shield' | 'item' | 'interact' | 'swap' | 'recall' | 'rift' | 'aid' | 'photo'
  | 'menu' | 'map' | 'pause' | 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'tabL' | 'tabR';

const KEYS: Record<string, Btn[]> = {
  KeyJ: ['light'], KeyK: ['heavy'], KeyL: ['special'], KeyQ: ['special'], Space: ['dodge', 'ok'], ShiftLeft: ['shield'], ShiftRight: ['shield'],
  KeyE: ['interact', 'ok'], Enter: ['interact', 'ok'], KeyF: ['item'], KeyX: ['swap'], KeyR: ['recall'], KeyV: ['rift'], KeyC: ['aid'],
  Tab: ['menu'], KeyI: ['menu'], KeyM: ['map'], KeyP: ['photo'], Escape: ['pause', 'back'], Backspace: ['back'],
  ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'],
  KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], BracketLeft: ['tabL'], BracketRight: ['tabR'], PageUp: ['tabL'], PageDown: ['tabR'],
};
// Standard mapping: A B X Y LB RB LT RT Back Start L3 R3 up down left right
const PAD: Btn[][] = [
  ['interact', 'ok'], ['dodge', 'back'], ['light'], ['heavy'], ['swap', 'tabL'], ['special', 'tabR'], ['shield'], ['item'],
  ['map'], ['pause'], ['recall'], ['menu'],
  // Any way you press it. In play the pad has nothing else to do, and a thumb that has left the stick is in a hurry.
  ['up', 'aid'], ['down', 'aid'], ['left', 'aid'], ['right', 'aid'],
];

const RIFT: Btn[] = ['rift'];
/** The fighting keys under the right hand. It can't be there and on the mouse as well. */
const RIGHT = /^Key[JKL]$/;

export interface TouchLayoutButton { id: Btn; x: number; y: number; r: number }

export class Input {
  move = { x: 0, y: 0 };
  aim = { x: 1, y: 0, active: false };
  /** `used` while the right hand is on it: a click says so, and J, K or L says it isn’t any more. Blows go where the hand is. */
  mouse = { x: 0, y: 0, used: false };
  /** They’ve fought with J, K or L at least once, so there’s no need to go on about the mouse. */
  typed = false;
  source: 'touch' | 'keyboard' | 'pad' = 'keyboard';
  stick = { active: false, ox: 0, oy: 0, x: 0, y: 0, id: -1 };
  buttons: TouchLayoutButton[] = [];
  leftHanded = false;
  /** When false (menus open) touches go to the DOM and movement is zeroed. */
  gameplay = false;
  onSource: (s: Input['source']) => void = () => {};
  private keysDown = new Set<string>();
  private srcDown = new Map<string, Set<Btn>>();
  private down = new Set<Btn>();
  private prev = new Set<Btn>();
  private latched = new Set<Btn>();
  private touchBtns = new Map<number, Btn>();

  attach(el: HTMLElement): void {
    window.addEventListener('keydown', (e) => {
      if (/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName ?? '')) return;
      const b = KEYS[e.code];
      if (b) {
        e.preventDefault();
        if (!e.repeat) {
          this.keysDown.add(e.code);
          if (RIGHT.test(e.code) && this.gameplay) { this.mouse.used = false; this.typed = true; }
          b.forEach((x) => this.latched.add(x));
        }
        this.setSource('keyboard');
      }
    });
    window.addEventListener('keyup', (e) => this.keysDown.delete(e.code));
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => document.hidden && this.releaseAll());
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => this.pointer(e, 'down'));
    window.addEventListener('pointermove', (e) => this.pointer(e, 'move'));
    window.addEventListener('pointerup', (e) => this.pointer(e, 'up'));
    window.addEventListener('pointercancel', (e) => this.pointer(e, 'up'));
  }

  private setSource(s: Input['source']): void {
    if (s !== this.source) {
      this.source = s;
      this.onSource(s);
    }
  }

  releaseAll(): void {
    this.keysDown.clear();
    this.srcDown.clear();
    this.touchBtns.clear();
    this.latched.clear();
    this.stick.active = false;
    this.stick.id = -1;
    this.move.x = this.move.y = 0;
  }

  /** Menus and tests can press a button directly. */
  tap(b: Btn): void {
    this.latched.add(b);
  }
  hold(b: Btn, on: boolean, src = 'virtual'): void {
    const s = this.srcDown.get(src) ?? new Set<Btn>();
    if (on) {
      s.add(b);
      this.latched.add(b);
    } else s.delete(b);
    this.srcDown.set(src, s);
  }

  private pointer(e: PointerEvent, phase: 'down' | 'move' | 'up'): void {
    if (e.pointerType === 'mouse') {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      if (phase === 'move' && !e.movementX && !e.movementY) return;
      if (phase === 'down') {
        this.mouse.used = true;
        this.setSource('keyboard');
      }
      if (phase === 'move') return;
      const b: Btn | undefined = e.button === 0 ? 'light' : e.button === 2 ? 'heavy' : e.button === 1 ? 'special' : e.button === 3 || e.button === 4 ? 'rift' : undefined;
      if (b && (this.gameplay || phase === 'up')) this.hold(b, phase === 'down', 'mouse');
      return;
    }
    if (phase === 'down') {
      this.setSource('touch');
      if (!this.gameplay) return;
      const hit = this.hitButton(e.clientX, e.clientY);
      if (hit) {
        this.touchBtns.set(e.pointerId, hit);
        this.hold(hit, true, 'touch');
        return;
      }
      const half = window.innerWidth / 2;
      const stickSide = this.leftHanded ? e.clientX > half : e.clientX < half;
      if (stickSide && this.stick.id === -1) {
        Object.assign(this.stick, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
      }
      return;
    }
    if (e.pointerId === this.stick.id) {
      if (phase === 'up') {
        this.stick.active = false;
        this.stick.id = -1;
        this.stick.x = this.stick.y = 0;
        return;
      }
      const R = STICK_R;
      let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
      const d = Math.hypot(dx, dy);
      if (d > R * 1.35) {
        // The base trails the thumb, so a drag never runs out of travel.
        const over = d - R * 1.35;
        this.stick.ox += (dx / d) * over;
        this.stick.oy += (dy / d) * over;
        dx = e.clientX - this.stick.ox;
        dy = e.clientY - this.stick.oy;
      }
      this.stick.x = clamp(dx / R, -1, 1);
      this.stick.y = clamp(dy / R, -1, 1);
      return;
    }
    const cur = this.touchBtns.get(e.pointerId);
    if (cur === undefined) return;
    if (phase === 'up') {
      this.touchBtns.delete(e.pointerId);
      this.hold(cur, false, 'touch');
      return;
    }
    const over = this.hitButton(e.clientX, e.clientY);
    if (over && over !== cur) {
      this.hold(cur, false, 'touch');
      this.touchBtns.set(e.pointerId, over);
      this.hold(over, true, 'touch');
    }
  }

  private hitButton(x: number, y: number): Btn | undefined {
    let best: Btn | undefined, bd = Infinity;
    for (const b of this.buttons) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < b.r * 1.22 && d < bd) {
        best = b.id;
        bd = d;
      }
    }
    return best;
  }

  poll(): void {
    this.prev = this.down;
    const d = new Set<Btn>(this.latched);
    this.latched.clear();
    for (const c of this.keysDown) KEYS[c]?.forEach((b) => d.add(b));
    for (const s of this.srcDown.values()) s.forEach((b) => d.add(b));
    let mx = 0, my = 0;
    const k = this.keysDown;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
    this.aim.active = false;
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const dz = (v: number) => (Math.abs(v) < 0.22 ? 0 : v);
      const px = dz(p.axes[0] ?? 0), py = dz(p.axes[1] ?? 0);
      const rx = dz(p.axes[2] ?? 0), ry = dz(p.axes[3] ?? 0);
      if (px || py) {
        mx = px;
        my = py;
        this.setSource('pad');
        if (!this.gameplay) {
          if (py < -0.6) d.add('up');
          if (py > 0.6) d.add('down');
          if (px < -0.6) d.add('left');
          if (px > 0.6) d.add('right');
        }
      }
      if (rx || ry) {
        this.aim.active = true;
        this.aim.x = rx;
        this.aim.y = ry;
      }
      p.buttons.forEach((b, i) => {
        if (b.pressed) {
          // Left trigger and X together is the portal gun. The forcefield could not have swung anything anyway.
          (i === 2 && p.buttons[6]?.pressed ? RIFT : PAD[i])?.forEach((x) => d.add(x));
          this.setSource('pad');
        }
      });
      break;
    }
    if (this.stick.active) {
      mx = this.stick.x;
      my = this.stick.y;
      if (Math.hypot(mx, my) < 0.16) mx = my = 0;
    }
    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    this.move.x = this.gameplay ? mx : 0;
    this.move.y = this.gameplay ? my : 0;
    this.down = d;
  }
  held(b: Btn): boolean {
    return this.down.has(b);
  }
  pressed(b: Btn): boolean {
    return this.down.has(b) && !this.prev.has(b);
  }
  released(b: Btn): boolean {
    return !this.down.has(b) && this.prev.has(b);
  }
  /** Swallow a press so the button that closes a menu does not also swing a wrench. */
  consume(...bs: Btn[]): void {
    for (const b of bs) this.prev.add(b);
  }
}
export const STICK_R = 54;
export const input = new Input();
