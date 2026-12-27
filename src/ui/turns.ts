/**
 * One box, one speaker at a time. Two scenes can want it at once, and the second used to write over the first, which then waited for ever for an answer to
 * something nobody could see. Now it waits until whoever has the box has finished, not only paused between two lines.
 */
export class Turns {
  #taken = false;
  #next: (() => void)[] = [];
  /** `show` puts it on the screen and calls back once it has been answered. */
  take<T = void>(show: (done: (v: T) => void) => void): Promise<T> {
    return new Promise<T>((ok) => {
      const go = (): void => { this.#taken = true; let said = false; show((v) => { if (said) return; said = true; this.#taken = false; ok(v); this.#soon(); }); };
      if (this.#taken) this.#next.push(go); else go();
    });
  }
  /** The box has been shut. Anybody waiting can have it. */
  drop(): void { this.#taken = false; if (this.#next.length) this.#soon(); }
  /** A scene with more to say says it straight away, so by the time this comes round the box is only free if it is really free. */
  #soon(): void { setTimeout(() => { if (!this.#taken) this.#next.shift()?.(); }); }
}
