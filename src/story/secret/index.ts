// Six numbers that go somewhere they shouldn't, and how anybody ever hears about them.
import { hash32 } from '../../engine/rng.ts';
import { later } from '../../game/combat.ts';
import { put, spot } from '../../game/echoes.ts';
import { manners } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { propHooks } from '../../game/interact.ts';
import { story } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { word } from '../../game/talk.ts';
import { more, type Task } from '../../game/track.ts';
import { CARD, HEARD, WALLS } from '../../content/secret.ts';
import { SECRET_SEEDS, secretOf, type Secret } from '../../world/profile.ts';
import { by, log, tell } from '../lib.ts';
import { EARNED } from '../square/museum.ts';
import { pinned } from '../square/board.ts';
import { after } from './after.ts';
import { beanTick, beanTopics, dogs, patBean } from './dogs.ts';
import { feast, feastTopics } from './feast.ts';
import { god, godTopics } from './god.ts';
import { past, setFlag, type Place } from './lib.ts';
import { moment, momentEnd, momentTick } from './moments.ts';
import { one } from './one.ts';
import { postcard, street } from './street.ts';

export const PLACES: Record<Secret, Place> = { one, dogs, street, god, after, feast };
const LIST = Object.values(PLACES);
const here = (): Place | undefined => ((G.kind === 'world' || G.kind === 'interior') && G.prof?.secret ? PLACES[G.prof.secret] : undefined);
/** Been there, whatever came of it. Nobody hints at a place you've seen. */
export const been = (id: Secret, s = G.save): boolean => !!s.codex.secret?.includes(id);
/** Never one that this save has made its own already. */
const open = (id: Secret, s = G.save): boolean => !been(id, s) && !SECRET_SEEDS.some((n) => secretOf(n) === id && s.plain?.includes(n));

function arrive(): void {
  if (G.kind !== 'world') return; moment(); wall();
  const r = here(); if (!r) return; const first = S.note(G.save, 'secret', r.id); r.lay(); G.map.rebuildSolid();
  if (first) { log(r.log); G.fame(3); }
  if (G.d!.visits === 1 && !G.resumed) later(3.6, () => { const a = G.actors.find((q) => q.ally && q.person && !q.hidden); if (a && !G.busy && here() === r) a.say(r.aside[a.person!.id] ?? r.aside['*']!, 4); });
  // From now on there's something to be getting on with.
  later(6, () => { if (here() === r && G.d) setFlag('sseen'); });
}

// ---- writing on walls -------------------------------------------------------------------------------------------------------
/** Somebody's been putting up notes. Most of them are nonsense, and the same wall always says the same thing. */
export const written = (seed: number, s = G.save): string | undefined => { const h = hash32(seed, 0x3c41); if (h % 6 || !s.story.gun) return undefined; const q = WALLS[(h >>> 4) % WALLS.length]!; return q.of && !open(q.of, s) ? WALLS.find((w) => !w.of)!.t : q.t; };
function wall(): void {
  const p = G.prof!; if (p.authored || p.rare || p.state === 'lonely' || G.map.buildings.length < 3) return; const t = written(G.seed); if (!t) return;
  const b = G.map.buildings[hash32(G.seed, 0x3c42) % G.map.buildings.length]!, q = spot(b.doorX + 58, b.doorY + 6, 26, 60); if (!q) return;
  const h = G.map.props[b.prop]; if (!h || h.sprite.startsWith('lm_')) return; (h.over ??= []).push({ s: 'keep_3', dx: 50, dy: -30, k: 0.9 }); put('', q, { label: 'A note, pasted up' }, () => tell(t));
}

// ---- word of mouth ----------------------------------------------------------------------------------------------------------
/** What Ladle's heard, about one of them at a time, and never the number. */
export function whisper(s = G.save): { id: Secret; t: string } | undefined {
  const n = Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length, told = HEARD.filter((h) => s.story['psst:' + h.id]).length; if (s.act < 2 || n < 10 + told * 8) return undefined;
  return HEARD.find((h) => open(h.id, s) && !s.story['psst:' + h.id]);
}
function tasks(): Task[] { const r = here(), q = r?.task?.(); return q ? [{ id: 'sec:' + r!.id, note: '', ready: false, seed: G.seed, ...q }] : []; }

export function initSecrets(): void {
  story.secret = (p, m) => PLACES[p.secret!].build(m, p); G.hooks.enter.push(arrive); more.push(tasks);
  G.hooks.tick.push((dt) => { if (G.kind === 'world') { here()?.tick?.(dt); momentTick(dt); } else if (G.kind === 'garage') postcard(); beanTick(); });
  G.hooks.end.push(() => { for (const r of LIST) r.end?.(); momentEnd(); });
  const room = story.room; story.room = (b, m) => { room(b, m); here()?.room?.(b, m); };
  const shut = story.shut; story.shut = (b) => (b.role === 'locked7' ? 'It’s locked. There’s a gnome watching you try it' : shut(b));
  const seen = manners.notice; manners.notice = (a) => { const l = G.kind === 'world' && a.person?.story?.startsWith('sec.') ? here()?.bark?.(a.person.id) : undefined; return l ? l[Math.floor(Math.random() * l.length)] : seen(a); };
  const was = word.topics; word.topics = (a, say) => {
    const w = a.person?.id === 'ladle' && G.kind === 'citadel' ? whisper() : undefined;
    return [...beanTopics(a), ...godTopics(a, say), ...feastTopics(a, say), ...(w ? [{ t: 'What’s the gossip?', tag: 'ask' as const, run: async () => { await by(a)(w.t); G.save.story['psst:' + w.id] = 1; log(`Overheard at the counter. “${w.t}”`); } }] : []), ...was(a, say)];
  };
  propHooks.push(async (p) => { if (p.tag !== 'sec:bean') return false; await patBean(); return true; });
  EARNED.s = (s, id) => past(s, id as Secret, 'sdone') > 0;
  pinned.push((s) => { const l = CARD.filter((c) => open(c.id, s)); if (s.act < 2 || !l.length) return []; const d = S.day(s); return d % 3 ? [] : [{ id: 'sec', t: l[Math.floor(d / 3) % l.length]!.t }]; });
}
