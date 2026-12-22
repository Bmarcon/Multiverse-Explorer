// Every task and every tip in thousands of people's mouths must be possible to finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import { profile } from '../src/world/profile.ts';
import { generate } from '../src/world/gen.ts';
import { makePeople } from '../src/world/people.ts';

test('nobody asks for something that cannot be done', () => {
  const bad: string[] = []; let tasks = 0;
  for (let i = 0; i < 160; i++) {
    const n = 1000 + i * 61, p = profile(n); if (p.authored || !p.people) continue;
    const m = generate(p), all = makePeople(p, m), ids = new Set(all.map((q) => q.id));
    for (const q of all) {
      const t = q.quest, poi = (k?: string) => m.pois.find((o) => o.tag === k), at = `${n} ${q.id} ${t?.kind}`;
      if (q.tip.kind === 'poi' && !poi(q.tip.poi)) bad.push(`${n} ${q.id} tip`);
      if (q.home >= 0 && m.buildings.length && !m.buildings[q.home]) bad.push(`${n} ${q.id} has no home`);
      if (q.dispute && !ids.has(q.dispute.other)) bad.push(`${n} ${q.id} argues with nobody`);
      for (const x of q.ties) if (!ids.has(x.to)) bad.push(`${n} ${q.id} tie`);
      if (!t) continue; tasks++;
      if (t.kind === 'hunt' && !m.groups.some((g) => g.enemy === t.enemy)) bad.push(`${at} ${t.enemy}`);
      if (t.kind === 'deliver' && (!t.to || !ids.has(t.to) || t.to === q.id)) bad.push(at);
      if (t.kind === 'find' && !poi(t.poi)) bad.push(at);
      if (t.kind === 'clear') { const c = poi(t.poi); if (!c || !m.groups.some((g) => g.tag === 'camp' && Math.hypot(g.x - c.x, g.y - c.y) < 320)) bad.push(at); }
      if (t.kind === 'courier') { const w = profile(t.seed!); if (!w.people || !makePeople(w, generate(w)).length) bad.push(at); }
      if (t.kind === 'thief' && !(t.suspects!.length === 3 && t.suspects!.includes(t.culprit!) && t.suspects!.every((x) => ids.has(x)))) bad.push(at);
    }
  }
  assert.ok(tasks > 200, `only ${tasks}`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} of ${tasks}`);
});
