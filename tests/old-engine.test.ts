// The build promises Chrome 87. Nothing newer than that may be needed to open a save or to win a fight, and an engine that falls short is not a damaged file.
import './help/chrome87.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, disk, reload, stand, start } from './help/play.ts';
import { frame, frames } from './help/walk.ts';
import { isDeed } from '../src/game/deeds.ts';
import { reflection } from '../src/game/rare/mirror.ts';
import { mend } from '../src/game/session.ts';

const old = readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8');
test('the old engine really is old', () => { assert.equal((Object as { hasOwn?: unknown }).hasOwn, undefined); assert.equal(([] as { at?: unknown }).at, undefined); });
test('a 1.3 save opens, plays, is saved and opens again, and the file is not touched by looking at it', async () => {
  disk.clear(); disk.set('mvx.save0', old); const q = G.slot(0); assert.equal(q.state, 'ok'); assert.equal(disk.get('mvx.save0'), old, 'looking changed the file');
  start(P.GARAGE); G.save = q.save!; G.forget(); mend(G.save); P.enterWorld(20006); frames(0.5); const n = Object.keys(G.save.worlds).length, deeds = JSON.stringify(G.save.worlds[20006]!.deeds);
  assert.equal(G.persist(), true); assert.equal(G.slot(0).state, 'ok'); const t = await reload(); assert.equal(Object.keys(t.worlds).length, n); assert.equal(JSON.stringify(t.worlds[20006]!.deeds), deeds); assert.deepEqual(S.decode(S.encode(t)), S.decode(S.encode(S.decode(S.encode(t))!)));
});
test('a deed has to be one of the kinds there are, not something every object has', () => { assert.ok(isDeed({ k: 'raid', d: 1 })); for (const k of ['toString', 'constructor', 'hasOwnProperty', '__proto__']) assert.ok(!isDeed({ k, d: 1 }), k); });
test('two attacks on your reflection, and the fight goes on after a reload', async () => {
  const s = start(1066); S.addWeapon(s, 'wrench', 1); s.hand = 0; const q = G.map.props.find((x) => x.label === 'Standing mirror')!; assert.ok(q);
  const face = () => { stand({ x: q.x + 60, y: q.y + 40 }); G.map.groups.length = 0; for (const a of G.actors) if (a.team === 'foe' && a.tag !== 'reflection') a.gone = true; G.look = null; frame(); G.look = null; assert.ok(reflection(), 'nobody came out'); };
  const swing = () => { const p = G.player; for (let i = 0; i < 2; i++) { p.start('light', 0.3); frames(0.4); p.act = 'idle'; frames(0.1); } };
  face(); swing(); assert.ok(reflection()!.did.length >= 1 || reflection()!.open > 0); frames(2); await reload(); face(); swing(); frames(2); assert.ok(reflection()!.fought);
});
test('a save this engine cannot get through is not called damaged, and is left alone', () => {
  disk.clear(); disk.set('mvx.save0', old); disk.set('mvx.good0', S.encode(S.newSave(0, 'Ann', 'hero', 5)));
  const real = Object.fromEntries; let r; delete (Object as { fromEntries?: unknown }).fromEntries;
  try { r = G.slot(0); } finally { Object.fromEntries = real; }
  assert.equal(r.state, 'failed'); assert.equal(r.backup, undefined, 'the copy cannot be opened here either'); assert.equal(disk.get('mvx.save0'), old); assert.equal(G.slot(0).state, 'ok');
});
