// The small lettering in the world, and the page that reminds you where you’d got to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lay } from '../src/engine/glyphs.ts';
import { ITEMS } from '../src/content/items.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { NEWS } from '../src/content/news.ts';
import { TUNES } from '../src/engine/tunes.ts';
import { soFar } from '../src/story/sofar.ts';
import { decode, newSave } from '../src/game/state.ts';
import { G, P, start } from './help/play.ts';

test('every name and number that can float over the game has been drawn', () => {
  start(P.CITADEL); const said = new Set<string>(['Blocked', 'Too much to fold', 'Saved one!', '“Mind the step…”', 'No, MY turn', '+25', '×2']);
  for (const q of [...Object.values(ITEMS), ...Object.values(WEAPONS), ...Object.values(ENEMIES)]) said.add(q.name);
  for (const n of [3, 47, 112, 808, 1000, 1004, 1006, 1008, 2600]) for (const p of P.roster(n)) { said.add(p.name); if (p.title) said.add(p.title); }
  for (const p of G.people) { said.add(p.name); if (p.title) said.add(p.title); } for (const q of G.map.props) if (q.label) said.add(q.label);
  for (const t of said) { const l = lay(t); assert.ok(l, `no letter for something in “${t}”`); assert.ok(l.w > 0 && l.on.length > 0, t); }
});
test('letters stay inside their line, with a gap between them', () => {
  for (const t of ['Anne', 'gypsy', 'Zoë', 'façade', 'Mrs Tibbs', '0123456789', 'Wham!']) { const l = lay(t)!; for (const [x, y] of l.on) assert.ok(x >= -1 && x <= l.w && y >= -1 && y <= 9, `${t}: ${x},${y}`); }
  assert.equal(lay('ii')!.w, lay('i')!.w * 2 + 1); assert.equal(lay('\u4e00'), null, 'and it says so when it can’t');
});
const FLAGS = ['gun', 'citadel', 'nine', 'digit2', 'digit3', 'digit4', 'blood', 'benchTalk', 'quietDone', 'route', 'ending', 'relight'];
test('the story so far tells you what you’ve seen, in order, and nothing you haven’t', () => {
  const s = newSave(0, 'Test', 'hero', 1); s.story = {}; assert.deepEqual(soFar(s), []); const seen: string[] = [];
  for (const f of FLAGS) { s.story[f] = f === 'ending' ? 'walk' : 1; const l = soFar(s).map((q) => q.title); assert.deepEqual(l.slice(0, seen.length), seen, f); assert.equal(l.length, seen.length + 1, f); seen.push(l[l.length - 1]!); for (const q of soFar(s)) { assert.match(q.text, /[.!]$/); assert.ok(!/undefined|NaN|\$\{/.test(q.text), q.text); } }
  const early = newSave(0, 'Test', 'hero', 1); early.story = { gun: 1, citadel: 1, nine: 1 }; const told = soFar(early).map((q) => q.text).join(' '); assert.ok(!/you, from another|Crumb|Juno|Seed Zero|Quiet/.test(told), 'gives it away');
});
test('it knows which way it ended, and a finished save has the whole of it', () => {
  const s = newSave(0, 'Test', 'hero', 1), last = (e: string) => { s.story = { gun: 1, ending: e, greyHome: 1 }; return soFar(s).pop()!.text; };
  assert.equal(new Set(['answered', 'walk', 'stay'].map(last)).size, 3); assert.match(last('answered'), /sofa/); assert.ok(!/sofa/.test(last('walk')));
  const old = decode(readFileSync(new URL('./fixtures/save-1.4.0.json', import.meta.url), 'utf8'))!; assert.ok(soFar(old).length >= 10, String(soFar(old).length));
});
test('the page about what’s new is about this version, and counts right', () => {
  const v = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }).version; assert.ok(v.startsWith(NEWS.v + '.'), `${NEWS.v} is not ${v}`);
  for (const [t, d] of NEWS.list) { assert.ok(t.length < 24, t); assert.ok(d.length < 160 && /\.$/.test(d), d); } assert.match(NEWS.list.find((q) => q[0] === 'Music')![1], new RegExp(`\\b${Object.keys(TUNES).length} songs`));
  for (const f of ['../android/app/build.gradle', '../README.md', '../desktop/package.json']) assert.ok(readFileSync(new URL(f, import.meta.url), 'utf8').includes(v), f);
});
