// One tiny key/value interface over three hosts: Android file bridge, Electron preload, browser.
interface Disk { read(k: string): string | null; has?(k: string): boolean; write(k: string, v: string): boolean | null | void; remove(k: string): boolean | null | void; move?(from: string, to: string): boolean | null }
interface HostWindow {
  MVXNative?: Disk & { vibrate(ms: number): void; quit(): void };
  mvxDesktop?: Disk & { quit(): void; fullscreen(on?: boolean): void };
}
const host = (): HostWindow => (typeof window === 'undefined' ? {} : (window as unknown as HostWindow));
const disk = (): Disk | undefined => host().MVXNative ?? host().mvxDesktop;
/** Only for a page that may not keep files at all, such as a private window. Never a stand-in for a write that failed. */
const memory = new Map<string, string>();
const web = (): Storage | null => { try { return localStorage ?? null; } catch { return null; } };

export const platform = (): 'android' | 'desktop' | 'web' => (host().MVXNative ? 'android' : host().mvxDesktop ? 'desktop' : 'web');
export type Look = { state: 'ok'; text: string } | { state: 'empty' } | { state: 'unreadable' };

export const store = {
  /** False when nothing outlives this visit. */
  lasting: (): boolean => !!disk() || !!web(),
  /** Tells a file that is not there from one that is there and cannot be read. */
  look(key: string): Look {
    try {
      const d = disk();
      if (d) { const t = d.read(key); return t ? { state: 'ok', text: t } : d.has?.(key) ? { state: 'unreadable' } : { state: 'empty' }; }
      const w = web(), t = w ? w.getItem('mvx.' + key) : memory.get(key) ?? null;
      return t === null ? { state: 'empty' } : { state: 'ok', text: t };
    } catch { return { state: 'unreadable' }; }
  },
  read(key: string): string | null { const q = this.look(key); return q.state === 'ok' ? q.text : null; },
  /** True only when the words are safely down. */
  write(key: string, value: string): boolean {
    try {
      const d = disk(); if (d) return d.write(key, value) === true;
      const w = web(); if (w) w.setItem('mvx.' + key, value); else memory.set(key, value);
      return true;
    } catch { return false; }
  },
  /** Puts a file aside under a name nothing else has. A phone or a computer renames it, so it need not be readable; a browser can only copy what it can read, and leaves the first where it is. True only when it is safely there. */
  move(from: string, to: string): boolean {
    try {
      if (this.look(to).state !== 'empty') return false;
      const d = disk(); if (d?.move) return d.move(from, to) === true;
      const q = this.look(from); return q.state === 'ok' && this.write(to, q.text) && this.read(to) === q.text;
    } catch { return false; }
  },
  /** True only when it is gone. */
  remove(key: string): boolean {
    try { const d = disk(), w = web(); if (d) d.remove(key); else if (w) w.removeItem('mvx.' + key); else memory.delete(key); } catch { return false; }
    return this.look(key).state === 'empty';
  },
};

let hapticsOn = true;
export const setHaptics = (on: boolean) => { hapticsOn = on; };
export function vibrate(ms: number): void {
  if (!hapticsOn) return;
  const h = host();
  if (h.MVXNative) h.MVXNative.vibrate(ms);
  else if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
}
export function quitApp(): void {
  const h = host();
  if (h.MVXNative) h.MVXNative.quit();
  else if (h.mvxDesktop) h.mvxDesktop.quit();
}
export function toggleFullscreen(): void {
  const h = host();
  if (h.mvxDesktop) h.mvxDesktop.fullscreen();
  else if (typeof document !== 'undefined') {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }
}
