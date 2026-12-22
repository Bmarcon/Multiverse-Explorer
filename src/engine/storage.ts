// One tiny key/value interface over three hosts: Android file bridge, Electron preload, browser.
interface NativeStore {
  read(key: string): string | null;
  write(key: string, value: string): boolean | void;
  remove(key: string): void;
}
interface HostWindow {
  MVXNative?: { read(k: string): string; write(k: string, v: string): boolean; remove(k: string): void; vibrate(ms: number): void; quit(): void };
  mvxDesktop?: NativeStore & { quit(): void; fullscreen(on?: boolean): void };
}
const host = (): HostWindow => (typeof window === 'undefined' ? {} : (window as unknown as HostWindow));
const memory = new Map<string, string>();

export const platform = (): 'android' | 'desktop' | 'web' => (host().MVXNative ? 'android' : host().mvxDesktop ? 'desktop' : 'web');

export const store: NativeStore = {
  read(key) {
    const h = host();
    try {
      if (h.MVXNative) return h.MVXNative.read(key) || null;
      if (h.mvxDesktop) return h.mvxDesktop.read(key);
      const v = localStorage.getItem('mvx.' + key);
      if (v !== null) return v;
    } catch { /* storage blocked: fall through to memory */ }
    return memory.get(key) ?? null;
  },
  write(key, value) {
    memory.set(key, value);
    const h = host();
    try {
      if (h.MVXNative) return h.MVXNative.write(key, value);
      if (h.mvxDesktop) return h.mvxDesktop.write(key, value);
      localStorage.setItem('mvx.' + key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    memory.delete(key);
    const h = host();
    try {
      if (h.MVXNative) h.MVXNative.remove(key);
      else if (h.mvxDesktop) h.mvxDesktop.remove(key);
      else localStorage.removeItem('mvx.' + key);
    } catch { /* nothing to remove */ }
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
