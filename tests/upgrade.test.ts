// Everywhere you knew before some numbers turned out to be strange stays as you knew it, however many that is and however many versions you skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, disk, reload, start } from './help/play.ts';
import { mend } from '../src/game/session.ts';
import { standing } from '../src/game/deeds.ts';
import { RARES, odd, profile, rareOf, secretOf } from '../src/world/profile.ts';

/** Strange in the three ways there were to begin with. The newer ones have a test of their own, in strange.test.ts. */
const first = (n: number): boolean => { const k = rareOf(n); return !!k && RARES.indexOf(k) < 3; };
const RARE: number[] = []; for (let n = 1000; RARE.length < 90; n++) if (first(n) && !secretOf(n)) RARE.push(n);
const SECRET = 2468, LAST = 13594, SIXTIETH = 13466;
/** What a version before 1.3 left behind: marks on the dial, and no word of anything being strange. */
function before(l: number[]): S.Save { const s = start(P.GARAGE); for (const n of l) s.marks[n] = 'Been here'; delete s.plain; delete s.codex.secret; G.forget(); return s; }
/** What 1.3 made of it on the way through. It had not heard of secrets. */
const through13 = (s: S.Save): S.Save => { const known = [...Object.keys(s.marks), ...Object.keys(s.worlds), ...s.dialled].map(Number); s.plain = [...new Set(known)].filter((n) => rareOf(n)).slice(0, 60); delete s.codex.secret; return S.decode(S.encode(s))!; };
const ordinary = (n: number) => { const p = G.profile(n); assert.equal(p.rare, undefined, `${n} is strange now`); assert.equal(p.secret, undefined, `${n} is a secret now`); assert.deepEqual(p, profile(n, G.save.zero)); };
async function settled(l: number[]): Promise<void> { for (let i = 0; i < 3; i++) { for (const n of l) ordinary(n); const was = [...G.save.plain!]; await reload(); G.forget(); assert.deepEqual(G.save.plain, was, 'a reload changed the list'); } }

test('the numbers in the audit are the ones it means', () => { assert.equal(RARE[60], LAST); assert.equal(RARE[59], SIXTIETH); assert.ok(secretOf(SECRET)); });
test('sixty-one of them, straight from before 1.3', async () => { const l = RARE.slice(0, 61), s = before(l); mend(s); G.forget(); await settled(l); assert.equal(G.save.plain!.length, 61); });
test('ninety and a secret, straight from before 1.3', async () => { const l = [...RARE, SECRET], s = before(l); mend(s); G.forget(); await settled(l); });
test('sixty and a secret, by way of 1.3', async () => { const l = [...RARE.slice(0, 60), SECRET]; before(l); const s = G.save = through13(G.save); G.forget(); ordinary(SIXTIETH); mend(s); G.forget(); await settled(l); });
test('a strange place found on purpose since then is still strange', async () => {
  const l = RARE.slice(0, 60); before([...l, SECRET]); const s = G.save = through13(G.save), found = RARE[70]!; S.delta(s, found).visits = 2; s.marks[RARE[71]!] = 'Heard of it'; s.codex.rare.push(rareOf(found)!); G.forget(); mend(s); G.forget();
  for (let i = 0; i < 2; i++) { assert.equal(G.profile(found).rare, rareOf(found)); assert.equal(G.profile(RARE[71]!).rare, rareOf(RARE[71]!)); assert.ok(!G.save.plain!.includes(found)); await reload(); G.forget(); } await settled([...l, SECRET]);
});
test('a list with rubbish in it is tidied and not cut short', () => { const s = start(P.GARAGE); s.plain = [...RARE, ...RARE, 1.5, 'x' as never, null as never]; assert.deepEqual(S.decode(S.encode(s))!.plain, RARE); });

// ---- whole saves, from every version that has been let out ----------------------------------------------------------------
const file = (v: string) => readFileSync(new URL(`./fixtures/save-${v}.json`, import.meta.url), 'utf8');
for (const [v, worlds, been] of [['1.1.0', 12, 11], ['1.3.0', 89, undefined], ['1.4.0', 10, 10]] as const) test(`a ${v} save opens, is counted right, and is the same after two more reloads`, async () => {
  start(P.GARAGE); disk.clear(); disk.set('mvx.save0', file(v)); const q = G.slot(0); assert.equal(q.state, 'ok'); assert.equal(disk.get('mvx.save0'), file(v)); const s = G.save = q.save!, n = Object.values(s.worlds).filter((w) => w.seed >= 0); assert.equal(n.length, worlds); assert.equal(S.visited(s), n.filter((w) => w.visits > 0).length); if (been) assert.equal(S.visited(s), been);
  G.forget(); mend(s); const keep = () => ({ c: G.save.credits, bag: G.save.bag, k: G.save.locker, w: Object.keys(G.save.worlds).length, f: S.friends(G.save), crew: G.save.crew.map((x) => x.name), lit: G.save.lit, links: G.save.links, end: G.save.story.ending }), was = keep(); for (let i = 0; i < 2; i++) { P.enterGarage(); assert.equal(G.persist(), true); await reload(); assert.deepEqual(keep(), was); }
  for (const x of Object.values(G.save.worlds)) if (x.seed >= 1000 && x.visits && odd(x.seed) && G.save.plain!.includes(x.seed)) ordinary(x.seed);
});
test('a finished 1.4.0 save keeps its ending, its tasks, its promises and its good name', async () => {
  start(P.GARAGE); disk.clear(); disk.set('mvx.save0', file('1.4.0')); const raw = JSON.parse(file('1.4.0')) as S.Save, s = G.save = G.slot(0).save!; G.forget(); mend(s);
  const see = (q: S.Save) => ({ story: { ...q.story, crewfix: 1, v15: 1, v16: 1, kinds: RARES.length }, digits: q.digits, zero: q.zero, act: q.act, up: q.up, quests: q.quests.map((x) => [x.kind, x.state, x.seed]), marks: q.marks, evidence: q.evidence, weapons: q.weapons, pledged: S.pledgedWorlds(q), names: Object.values(q.worlds).map((w) => [w.seed, standing(w.deeds ?? []), w.deeds?.length ?? 0]), people: Object.values(q.worlds).map((w) => Object.entries(w.people).map(([id, m]) => [id, m.rel, m.anchor, m.dead])) });
  assert.equal(raw.story.ending, 'answered'); assert.equal(raw.quests.length, 4); assert.equal(S.pledgedWorlds(raw), 6); const was = see(raw);
  for (let i = 0; i < 3; i++) { assert.deepEqual(see(G.save), was); P.enterGarage(); assert.equal(G.persist(), true); await reload(); }
});
