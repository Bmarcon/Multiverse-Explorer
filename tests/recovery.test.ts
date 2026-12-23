// What happens to a save when the disk only half works: every step of deleting, restoring and replacing is made to fail in turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import * as realFs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { G, P, S, disk, fillDisk, start } from './help/play.ts';
import { store } from '../src/engine/storage.ts';

const save = (name: string, credits = 0) => { const s = S.newSave(0, name, 'hero', 7); s.credits = credits; return S.encode(s); };
const BAD = '{"v":1,"na';
/** A phone or a computer whose files can each be made to refuse. `move` renames, as the real ones do, without reading. */
function device(files: Record<string, string>, no: { read?: string[]; write?: string[]; remove?: string[]; move?: string[]; noMove?: boolean } = {}) {
  const m = new Map(Object.entries(files)), w = globalThis as { window?: unknown };
  const d = {
    read: (k: string) => (no.read?.includes(k) ? '' : m.get(k) ?? ''), has: (k: string) => m.has(k), write: (k: string, v: string) => { if (no.write?.includes(k)) return false; m.set(k, v); return true; }, remove: (k: string) => { if (no.remove?.includes(k)) return false; m.delete(k); return true; },
    ...(no.noMove ? {} : { move: (a: string, b: string) => { if (no.move?.includes(a) || !m.has(a) || m.has(b)) return false; m.set(b, m.get(a)!); m.delete(a); return true; } }), vibrate: () => {}, quit: () => {},
  };
  w.window = { MVXNative: d }; return { m, no, off: () => { delete w.window; } };
}
test('deleting: if the copy will not go, the save has not gone either', () => {
  const d = device({ save0: save('Ann'), good0: save('Ann'), at0: '1' }, { remove: ['good0'] });
  try { assert.equal(G.erase(0), 'same'); assert.equal(G.slot(0).state, 'ok'); d.no.remove = ['save0']; assert.equal(G.erase(0), 'part'); assert.equal(G.slot(0).save!.name, 'Ann'); assert.ok(!d.m.has('good0')); d.no.remove = []; assert.equal(G.erase(0), 'gone'); assert.deepEqual([...d.m.keys()], []); assert.equal(G.slot(0).state, 'empty'); } finally { d.off(); }
});
test('deleting a damaged save: the copy that opens goes last, and is still offered if it stays', () => {
  for (const stuck of ['save0', 'bad0', 'good0']) {
    const d = device({ save0: BAD, good0: save('Ann', 5), bad0: 'older' }, { remove: [stuck] });
    try { assert.notEqual(G.erase(0), 'gone', stuck); const q = G.slot(0); assert.notEqual(q.state, 'empty', stuck); assert.equal(q.backup?.credits, 5, stuck); assert.equal(G.restore(0), true, stuck); assert.equal(G.loadSlot(0)!.credits, 5); d.no.remove = []; assert.equal(G.erase(0), 'gone'); assert.deepEqual([...d.m.keys()], []); } finally { d.off(); }
  }
});
test('a save that has gone missing beside a good copy is not a free slot', () => { const d = device({ good0: save('Ann', 9) }); try { const q = G.slot(0); assert.equal(q.state, 'missing'); assert.equal(q.backup!.credits, 9); assert.equal(G.restore(0), true); assert.equal(G.slot(0).save!.credits, 9); } finally { d.off(); } });
test('a copy that a newer version made is not written over because its save is missing', () => { const d = device({ good0: '{"v":9}' }); try { assert.equal(G.slot(0).state, 'missing'); assert.equal(G.slot(0).backup, undefined); assert.equal(G.restore(0), false); assert.equal(d.m.get('good0'), '{"v":9}'); } finally { d.off(); } });
test('restoring over a file that cannot be read keeps that file, byte for byte', () => {
  const d = device({ save0: 'bytes nobody can read', good0: save('Ann', 5) }, { read: ['save0'] });
  try {
    assert.equal(G.slot(0).state, 'unreadable'); d.no.write = ['save0']; assert.equal(G.restore(0), false); assert.equal(d.m.get('save0'), 'bytes nobody can read', 'not put back where it was'); assert.equal(G.slot(0).backup!.credits, 5);
    d.no.write = []; assert.equal(G.restore(0), false, 'it still cannot be read, so it has not worked'); assert.equal([...d.m.values()].filter((v) => v === 'bytes nobody can read').length, 1); assert.equal(G.slot(0).backup!.credits, 5, 'and can be tried again');
    d.no.read = []; d.no.move = ['save0']; assert.equal(G.restore(0), false, 'it could not be put aside, so it is not written over'); assert.equal(d.m.get('save0'), 'bytes nobody can read');
    d.no.move = []; assert.equal(G.restore(0), true); assert.equal(G.loadSlot(0)!.credits, 5); assert.equal(d.m.get('bad0'), 'bytes nobody can read');
  } finally { d.off(); }
});
test('with no way to put an unreadable file aside, it is left where it is', () => { const d = device({ save0: 'x', good0: save('Ann') }, { read: ['save0'], noMove: true }); try { assert.equal(G.restore(0), false); assert.equal(d.m.get('save0'), 'x'); assert.ok(!d.m.has('bad0')); } finally { d.off(); } });
test('a file put aside earlier is not lost to the next one', () => {
  const d = device({ save0: BAD, good0: save('Ann', 5), bad0: 'the first one' });
  try { assert.equal(G.restore(0), true); assert.equal(d.m.get('bad0'), 'the first one'); assert.ok([...d.m.values()].includes(BAD)); for (let i = 0; i < 6; i++) { d.m.set('save0', BAD + i); assert.equal(G.restore(0), true); assert.ok([...d.m.values()].includes(BAD + i)); } assert.equal(d.m.get('bad0'), 'the first one'); assert.equal(G.erase(0), 'gone'); assert.deepEqual([...d.m.keys()], []); } finally { d.off(); }
});
test('a full browser: nothing is lost by trying to restore, and a restart finds it all', () => {
  disk.clear(); disk.set('mvx.save0', BAD); disk.set('mvx.good0', save('Ann', 5)); fillDisk(true);
  try { assert.equal(G.restore(0), false); assert.equal(disk.get('mvx.save0'), BAD); assert.equal(G.slot(0).backup!.credits, 5); } finally { fillDisk(false); }
  assert.equal(G.restore(0), true); assert.equal(disk.get('mvx.bad0'), BAD); assert.equal(G.loadSlot(0)!.credits, 5);
});
test('only the write of the save itself fails, after the damaged file was put aside', () => {
  for (const noMove of [false, true]) { const d = device({ save0: BAD, good0: save('Ann', 5) }, { write: ['save0'], noMove }); try { assert.equal(G.restore(0), false); assert.equal(d.m.get('save0'), BAD); assert.equal(G.slot(0).backup!.credits, 5); d.no.write = []; assert.equal(G.restore(0), true); assert.equal(G.loadSlot(0)!.credits, 5); assert.ok([...d.m.values()].includes(BAD)); } finally { d.off(); } }
});
test('a new game over an old save: the old one can be gone back to until the new one is down', () => {
  disk.clear(); const old = save('Ann', 5); disk.set('mvx.save0', BAD); disk.set('mvx.good0', old); disk.set('mvx.bad0', 'x'); start(P.GARAGE); G.save.name = 'Ben'; G.fresh = true; fillDisk(true);
  try { assert.equal(G.persist(true, false), false); assert.equal(disk.get('mvx.good0'), old); assert.equal(G.slot(0).backup!.name, 'Ann'); } finally { fillDisk(false); }
  assert.equal(G.persist(), true); assert.equal(G.fresh, false); assert.equal(G.slot(0).save!.name, 'Ben'); assert.equal(S.decode(disk.get('mvx.good0')!)!.name, 'Ben'); assert.ok(!disk.has('mvx.bad0'), 'replacing a save takes all of it');
});
test('a new save that cannot be read back does not cost you the old copy', () => { const d = device({ good0: save('Ann') }, { read: ['save0'] }); try { start(P.GARAGE); G.fresh = true; G.persist(); assert.equal(S.decode(d.m.get('good0')!)!.name, 'Ann'); assert.equal(G.fresh, true); d.no.read = []; G.persist(); assert.equal(S.decode(d.m.get('good0')!)!.name, 'Test'); } finally { d.off(); } });
test('a new game whose copy will not fit does not keep the old one’s copy as its own', () => { const d = device({ save0: save('Ann'), good0: save('Ann') }, { write: ['good0'] }); try { start(P.GARAGE); G.save.name = 'Ben'; G.fresh = true; assert.equal(G.persist(), true); assert.equal(G.slot(0).save!.name, 'Ben'); assert.ok(!d.m.has('good0')); } finally { d.off(); } });
test('a copy is only ever made of a file that opens', () => { const d = device({ save0: BAD, good0: save('Ann', 5) }); try { assert.equal(G.backUp(0), false); assert.equal(S.decode(d.m.get('good0')!)!.credits, 5); assert.equal(store.move('save0', 'good0'), false, 'never onto a file that is there'); } finally { d.off(); } });

// ---- the desktop's own files -----------------------------------------------------------------------------------------
const files = createRequire(import.meta.url)('../desktop/files.cjs') as (dir: string, io?: unknown) => { read(k: string): string | null; has(k: string): boolean; write(k: string, v: string): boolean; move(a: string, b: string): boolean; remove(k: string): boolean };
test('desktop: a disk that takes a few bytes at a time still gets the whole save', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mvx-')), few = { ...realFs, writeSync: (h: number, b: Buffer, at: number, n: number) => realFs.writeSync(h, b, at, Math.min(n, 7)) }, f = files(dir, few), t = save('Zoë — 世界 🚪', 3);
  assert.equal(f.write('save0', t), true); assert.equal(f.read('save0'), t); assert.deepEqual(readdirSync(dir), ['save0.json']);
});
test('desktop: a write that stops half way leaves the old save where it was', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mvx-')); files(dir).write('save0', 'old');
  let left = 5; for (const io of [{ writeSync: (h: number, b: Buffer, at: number, n: number) => { const k = Math.min(n, left); left -= k; return k ? realFs.writeSync(h, b, at, k) : 0; } }, { writeSync: () => { throw Object.assign(new Error('full'), { code: 'ENOSPC' }); } }, { fsyncSync: () => { throw new Error('gone'); } }, { renameSync: () => { throw new Error('busy'); } }]) {
    assert.throws(() => files(dir, { ...realFs, ...io }).write('save0', 'a much longer new save')); assert.equal(files(dir).read('save0'), 'old'); assert.deepEqual(readdirSync(dir), ['save0.json']);
  }
});
test('desktop: a file is moved as it is, never onto another, and one that cannot be looked at is there', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mvx-')), f = files(dir), raw = Buffer.from([0xff, 0xfe, 0, 0x80]); writeFileSync(join(dir, 'save0.json'), raw);
  assert.equal(f.move('save0', 'bad0'), true); assert.deepEqual(readFileSync(join(dir, 'bad0.json')), raw); assert.equal(f.has('save0'), false); f.write('save0', 'x'); assert.equal(f.move('save0', 'bad0'), false); assert.equal(f.read('save0'), 'x'); assert.equal(f.move('nothing', 'save1'), false);
  assert.equal(files(dir, { ...realFs, statSync: () => { throw Object.assign(new Error('no'), { code: 'EACCES' }); } }).has('save0'), true); assert.equal(f.remove('save0'), true); assert.equal(f.has('save0'), false);
});
