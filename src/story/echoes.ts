// The five worlds with stories in them, some days after you have been. Each one remembers exactly how you left it.
import { since, step, type Change } from '../game/deeds.ts';
import { OWN, chatter, daytime, meet, notice, put, roam, seat, spot, stranger, type Own } from '../game/echoes.ts';
import { G } from '../game/game.ts';
import { caravanStock } from '../game/interact.ts';
import { regard } from '../game/talk.ts';
import { boarded } from '../world/houses.ts';
import { HOLLOW } from './hollowmere.ts';
import { ARCHIVE } from './after.ts';
import { CHOIR, CINDER, HALDEN } from './names.ts';
import { lives, st, tell } from './lib.ts';

const ch = (x: string, days: number): Change => ({ k: 'story', x, lvl: step(days), days });
const lv = (l: Change[], x: string): number => l.find((c) => c.x === x)?.lvl ?? 0;
const seen = (x: string, lvl: number, at: { x: number; y: number }, note: string) => notice(`story:${x}:${lvl}`, at, note);
const home = (seed: number, id: string): boolean => { const m = G.save.worlds[seed]?.people[id]; return !m?.dead && !m?.away && !m?.moved; };
const b = (i: number) => G.map.buildings[i]!;
const pin = (i: number, s: string, dx: number, dy: number, k = 1) => { const p = G.map.props[b(i).prop]; if (p) (p.over ??= []).push({ s, dx, dy, k }); };
const board = (at: { x: number; y: number } | null, label: string, t: string) => { if (at) put('pr_echo_4', at, { bw: 20, bh: 8, label }, t); return at; };

// ================================ 3: HOLLOWMERE ===============================================================
let flurry = 0;
const hollow: Own = {
  changes(s, t) {
    const warm = since(s, HOLLOW, 'boiler', t), loud = since(s, HOLLOW, 'quiet', t), out: Change[] = [];
    if (warm >= 0) out.push(ch(s.worlds[HOLLOW]?.flags.quiet ? 'hush' : 'boiler', warm));
    if (loud >= 0) out.push(ch('quiet', loud));
    return out;
  },
  show(l) {
    const s = st(), c = G.map.centre, d = b(0), W = lv(l, 'boiler'), Q = lv(l, 'quiet'), H = lv(l, 'hush'), day = daytime(), door = { x: d.doorX, y: d.doorY };
    const yard = spot(c.x + 30, c.y + 96, 70) ?? c, shy = s.pipHow === 'fear' && !s.pipSorry && !s.pipSnow;
    if (H >= 2) {
      put(H >= 3 ? 'pr_echo_5' : 'pr_tale_14', yard, { bw: 24, bh: 10, label: 'Snowman' }, H >= 3 ? 'He’s still smiling. Nobody’s told him.' : 'Two snowballs and a bucket. The hand marks stop halfway round.');
      const q = spot(yard.x + 70, yard.y + 10, 44); if (q) put('pr_echo_6', q, { bw: 26, bh: 10, label: 'Sledge' }, 'On its side. The rope’s frozen in the shape of the hand that was holding it.');
      return;
    }
    if (W) {
      put('', { x: d.x - 64, y: d.y + 8 }, { label: 'Clinic window' }, W === 1 ? 'Somebody’s wiped a circle in the frost from the inside. It’s about as high as a boy’s nose.' : 'No frost. There’s a row of nose prints, all at one height, and one a good deal higher.');
      if (W === 1) seen('boiler', 1, door, 'There’s smoke over the red cross in Hollowmere now. Every chimney’s got one.');
    }
    if (W === 2) {
      seen('boiler', 2, door, 'Tam’s out on the clinic step in two coats. He’s telling people about the wall.');
      const q = spot(door.x + 96, door.y + 44, 44); if (q) put('pr_tale_14', q, { bw: 28, bh: 10, label: 'Most of a snowman' }, 'Two snowballs and a bucket. Work has stopped while they talk about noses.');
      const k = spot(door.x + 40, door.y + 78, 40); if (k) put('pr_echo_6', k, { bw: 26, bh: 10, label: 'Sledge' }, 'One runner’s been mended with a spoon.');
      const T = day ? seat('tam', door.x + 44, door.y + 26, 1, 0) : undefined, P = day && !shy ? seat('pip', door.x + 74, door.y + 30, -1, 0) : undefined;
      if (T && P) chatter(P, ['He hasn’t got a nose.', 'He can borrow mine. It’s been blocked since autumn.', 'You can’t BORROW a nose.', 'You can if you’re a doctor.', 'Do the knock again.', 'He only does it when I’m not showing off.'], T, 6);
      else if (T) chatter(T, ['Pip says he’s busy. He’s behind the curtain. You can see his boots.'], undefined, 14);
    }
    if (W === 3) {
      seen('boiler', 3, yard, 'Pip and Tam are out in the square. Nobody’s told them to come in and nobody’s going to.');
      put('pr_echo_5', yard, { bw: 24, bh: 10, label: 'Snowman' }, 'A bucket for a hat, and Dr. Maren’s good scarf. She’s been told it’s on loan.');
      const q = spot(yard.x + 74, yard.y + 6, 44); if (q) { if (s.pipHow === 'truth') put('pr_tale_0', q, { bw: 22, bh: 10, label: 'Dog made of snow' }, 'Sitting up very straight. Her ears are two odd mittens. Somebody’s worn the snow smooth on top of her head.'); else if (s.pipHow === 'none') put('pr_echo_12', q, { bw: 26, bh: 8, label: 'Green hoop' }, 'A barrel hoop, painted the right green. The snow’s trodden flat on both sides, in exactly the same boots.'); else put('pr_echo_6', q, { bw: 26, bh: 10, label: 'Sledge' }, 'One runner’s been mended with a spoon. It steers to the left now. They’ve decided that’s better.'); }
      const T = day ? seat('tam', yard.x - 40, yard.y + 24, 1, 0) : undefined, P = day ? seat('pip', shy ? yard.x : yard.x + 34, shy ? yard.y - 9 : yard.y + 26, shy ? 0 : -1, 1) : undefined;
      if (T) roam(T, yard, 92, 98);
      if (P && !shy) roam(P, yard, 92, 106);
      if (T && P && !shy) chatter(P, s.pipHow === 'none' ? ['DOOR! IN THE AIR!', 'I’m the air. Do me.', 'Go through backwards. Then I can see your face.', 'It’s the same face!'] : s.quietDone ? ['Ninety-one, ninety-two. Coming!', 'I’ve been in here since breakfast. Count faster.', 'You have to knock back or it doesn’t count.', 'Two! That was two! I win!'] : ['Shut your eyes or it isn’t fair.', 'I had them shut all autumn.', 'Did you see it? It nearly hit the doctor!', 'It did hit the doctor.'], T, 5);
      else if (T) chatter(T, ['He’s behind the snowman. He says he isn’t.', 'You have to stand still. That’s how you do it with birds.'], undefined, 9);
    }
    if (W >= 2) fuel(W, door);
    if (Q) {
      for (const h of G.map.buildings) pin(h.i, 'keep_9', h.doorX - h.x + 27, -34, 0.5);
      const q = spot(c.x - 96, c.y + 30, 60);
      if (q) { put('pr_tale_1', q, { bw: 56, bh: 8, label: 'Every pan in Hollowmere' }, 'Biggest to smallest, on one rope. There’s a gap in the middle. Somebody’s having eggs.'); if (Q === 1) seen('quiet', 1, q, 'There’s a pan on a hook by every door in Hollowmere. If you knock, somebody knocks back.'); }
      if (s.doorLost) put('', { x: door.x + 56, y: door.y + 6 }, { label: 'New clinic door' }, 'New planks. They’ve kept the old handle. It’s got dents in it the size of fingers.');
      const O = day ? seat('osk', c.x - 60, c.y + 74, 1, 0) : undefined, L = day ? seat('linnea', c.x + 6, c.y + 76, -1, 0) : undefined;
      if (O && L) chatter(O, ['Knock knock.', 'Who’s there?', 'Everybody, by the sound of it.', 'You’ve been saving that one.'], L, 9);
      if (Q >= 2) { const k = board(spot(c.x - 40, c.y - 20, 44), 'Chalkboard', '“KNOCKING PRACTICE. SEVEN SHARP. BRING YOUR OWN SPOON.” Somebody has drawn the spoon.'); if (k && Q === 2) seen('quiet', 2, k, 'Hollowmere has knocking practice. Seven sharp. They’ve got it up to a waltz.'); }
      if (Q >= 3) { const k = spot(d.x - 70, d.y + 34, 40); if (k) { put('pr_frost_14', k, { bw: 30, bh: 10, label: 'Bench under the window' }, 'A spoon on a string at each end. People sit here to wait for the doctor. Most of them aren’t ill.'); seen('quiet', 3, k, 'There’s a bench outside the clinic in Hollowmere for people who are perfectly well.'); } }
      if (s.ending) { const k = spot(d.x + 216, d.y + 20, 60); if (k) put('lm_boiler', k, { bw: 40, bh: 18, label: 'Second boiler', light: { r: 110, c: '#ff9a4a', dy: -30, flicker: true } }, 'Somebody’s chalked a smile on it. Somebody else has chalked one on the first, so that it won’t feel left out.'); }
    }
  },
  room(role, l) {
    if (role !== 'clinic' || lv(l, 'boiler') !== 1 && !lv(l, 'hush')) return;
    const hush = !!lv(l, 'hush'), a = stranger('pip', { x: 200, y: 110 }, { hue: 205, scale: 0.86, fx: hush ? 1 : 0, fy: hush ? 0 : 1 });
    meet(a, 'Tam', async () => { if (hush) { a.face(260, 70); await tell('Tam has one hand flat on the pipe. He holds the other one up. Wait. He knocks. He waits. He breathes out.'); } else { await G.ui.say({ name: 'Tam', portrait: 'pip', pitch: 1.42, actor: a }, 'I’m allowed as far as the end of the bed. This is the end of the bed.'); await tell('He’s got a coat on, and another coat on. The other two are folded over the rail. He taps the rail and tips his head to listen.'); } });
  },
  tick(dt, l) {
    if (lv(l, 'boiler') !== 3 || G.busy || (flurry -= dt) > 0) return;
    flurry = 1.6 + Math.random() * 2.4;
    const t = G.person('tam'), p = G.person('pip'); if (!t || !p || t.hidden || p.hidden || t.ally) return;
    const [x, y] = Math.random() < 0.5 ? [t, p] : [p, t], dx = y.x - x.x, dy = y.y - x.y; if (Math.hypot(dx, dy) > 190) return;
    x.act = 'light'; x.actT = 0; for (let i = 0; i < 3; i++) G.addFx({ x: x.x + i * 2, y: x.y - 24 + i, vx: dx * 1.5, vy: dy * 1.5 - 46, g: 130, dur: 0.66, size: 4 - i, color: '#f4fbff' });
  },
  call(c) {
    const s = st(), ilse = (t: string[]) => ({ who: 'ilse', from: 'Dr. Maren, Hollowmere', p: 'ilse', pitch: 1, t }), shy = s.pipHow === 'fear' && !s.pipSorry;
    if (c.x === 'boiler' && c.lvl === 2) return ilse(['I’ve a patient who won’t stay in bed. Two coats, out on my step, telling people about the wall.', 'I thought you might like to see that with your own eyes. Shut the door after you.']);
    if (c.x === 'boiler' && c.lvl === 3) return shy ? ilse(['There’s a snowman in the square. It’s wearing my scarf.', 'Pip wanted to know if you’d be coming back. I couldn’t tell from his face which answer he was after.']) : { who: 'pip', from: 'Pip, Hollowmere', p: 'pip', pitch: 1.55, t: ['It’s Pip. We made a man. He’s taller than Doctor Ilse if you count the bucket.', 'Tam was sick, but only from spinning. Come quick. It’s going to be Tuesday.'] };
    if (c.x === 'quiet' && c.lvl === 2 && lives(HOLLOW, 'osk')) return { who: 'osk', from: 'Granny Osk, Hollowmere', p: 'granny', pitch: 1.1, t: ['Knocking practice, seven sharp. The doctor says it’s medicinal. I say it’s a band.', 'You needn’t bring a spoon. We’ve kept yours.'] };
    if (c.x === 'quiet' && c.lvl === 3) return ilse(['There’s a bench outside my window now. Most of the people on it are perfectly well.', 'I’ve given up sending them home. Come and be well on it yourself.']);
    return undefined;
  },
  rumour: (c) => (c.x === 'boiler' ? '“{p}. Two lads hit me with a snowball. I’ve never been so pleased to be cold.”' : c.x === 'quiet' ? '“I knocked on a door in {p} and the whole street answered.”' : undefined),
};
/** How the clinic came by its warmth, and who was asked for it. */
function fuel(W: number, door: { x: number; y: number }): void {
  const s = st(), h = b(3), at = (dx: number, dy: number) => spot(h.doorX + dx, h.doorY + dy, 34, 120), tin = lives(HOLLOW, 'bram');
  if (s.bramEmber === 'theft') { const q = at(-54, 16); if (q) put('keep_13', q, { label: 'Flour tin' }, 'Scrubbed, dried and stood upside down on the step. It’s so that everybody can see there’s nothing in it.'); }
  if (s.bramEmber === 'gift') { const q = at(-54, 16); if (q) put('keep_1', q, { label: 'Mitten' }, 'One red mitten on the step, to dry. The other’s on Tam. So is the hat.'); }
  if (s.bramEmber === 'paid') { const q = at(66, 14); if (q) put('pr_tale_2', q, { bw: 34, bh: 14, label: 'Woodpile' }, 'Sixty credits’ worth, stacked so straight you could hang a door in it.'); }
  if (s.bramEmber === 'crab') { const q = at(66, 14); if (q) put('keep_18', q, { scale: 1.5, label: 'Claw' }, 'One of Rimeback’s, as long as your arm. A net’s been hung on it to mend.'); }
  if (s.bramEmber === 'fear') { const q = at(-46, 10); if (q) put('', q, { label: 'New bolt' }, 'You can still see bright metal in the slot of every screw.'); }
  const k = spot(door.x - 78, door.y + 30, 40, 140); if (!k) return;
  if (s.fuel === 'store') board(k, 'Fuel book', tin ? '“IN, 9. OUT, 4. LEFT, 5.” And underneath, in fish scales and pencil, “COUNTED IT. 5. B.H.”' : '“IN, 9. OUT, 4. LEFT, 5.” Dr. Maren has signed it twice, once for each side.');
  if (s.fuel === 'own') put('pr_tale_2', k, { bw: 34, bh: 14, scale: 0.8, label: 'Somebody’s firewood' }, W < 3 ? 'Three logs on the clinic step. There’s no note. Three doors have a gap in the pile.' : 'Eleven logs on the clinic step. There’s still no note. Everybody’s pile has a gap in it now.');
  if (s.fuel === 'ice') board(k, 'Boat list', tin ? '“NORTH ICE, THURSDAY. BRAM. EDDA. DR. MAREN (SITS STILL).”' : '“NORTH ICE, THURSDAY. EDDA. DR. MAREN (SITS STILL).”');
}

// ================================ 47: CINDER KEY ================================================================
const cinder: Own = {
  changes(s, t) {
    const free = since(s, CINDER, 'vancedead', t), out: Change[] = [];
    if (free >= 0) { out.push(ch('free', free)); if (free >= 9) out.push({ k: 'story', x: 'common', lvl: 2, days: free }); return out; }
    for (const x of ['paid', 'fear', 'bluff']) { const n = since(s, CINDER, x, t); if (n >= 0) { out.push(ch(x, n)); const p = since(s, CINDER, 'page', t); out.push(ch(p >= 0 ? 'page' : 'debt', p >= 0 ? p : n)); break; } }
    return out;
  },
  show(l) {
    const m = G.map, c = m.centre, s = st(), h = b(0), door = { x: h.doorX, y: h.doorY }, F = lv(l, 'free'), day = daytime(), ruk = home(CINDER, 'ruk');
    if (F) {
      const q = spot(door.x + 70, door.y + 34, 44); if (q) board(q, 'Warehouse sign', lv(l, 'common') ? '“COMMON ROOM. WIPE YOUR FEET. WE’VE ONLY JUST GOT THE FLOOR BACK.”' : F === 1 ? '“UNDER NO MANAGEMENT.”' : '“UNDER NO MANAGEMENT.” The “NO” has been gone over again, in case anybody was hoping.');
      if (q && F === 1) seen('free', 1, q, 'Somebody’s put a sign up on Vance’s warehouse. “Under no management.”');
      const g = spot(m.spawn.x + 70, m.spawn.y - 30, 56), wet = ruk ? 'Ruk' : 'Mirela';
      if (g) { put(F === 1 ? 'pr_extra_12' : F === 2 ? 'pr_tale_4' : 'pr_echo_3', g, { bw: F === 1 ? 0 : 34, bh: F === 1 ? 0 : 12, label: F === 1 ? 'Dug earth' : 'Beans' }, F === 1 ? 'Two rows of wet earth, dead straight. A label on every stick. Every label says BEAN.' : F === 2 ? `Three shoots. ${wet} has built each one a little fence out of cartridge cases.` : 'Up past your waist. A sign says HELP YOURSELF. A smaller one says DARO, ASK.'); if (F === 3) seen('free', 3, g, 'You can’t see the gate at Cinder Key for beans.'); }
      if (F >= 2) {
        const k = spot(c.x - 40, c.y + 110, 56);
        if (k) {
          put('pr_tale_10', k, { bw: 20, bh: 10, label: 'Mooring post' }, 'The number’s been filed off. Someone’s hung a lifebelt on it.'); seen('free', 2, k, 'Vance’s gunmen are the harbour watch now. They say good evening.');
          if (day) { const A = stranger('gunner', { x: k.x - 34, y: k.y + 12 }, { hue: 150, fx: 1, fy: 0 }), B = stranger('gunner', { x: k.x + 34, y: k.y + 14 }, { hue: 190, fx: -1, fy: 0 }); chatter(A, ['Who goes there? No. That’s the old one.', 'Good evening.', 'Good evening! What if they don’t say it back?', 'Then we say it again.'], B, 7); let i = 0; meet(A, 'Harbour watch', async () => { const w = [['Mooring’s free. I’m to say that before anybody asks.', 'We used to watch the people. Now we watch the water. It’s a lot less upset about it.'], ['He’s learning to swim. I’m holding the rope.'], ['Nobody’s shot at me in a week. I keep ducking anyway. It’s good for the back.']][i++ % 3]!; for (const t of w) await G.ui.say({ name: 'Harbour watch', portrait: 'gunner', pitch: 0.9, actor: A }, t); }); }
        }
      }
      if (F >= 3) {
        const k = spot(c.x + 150, c.y + 20, 70, 380); if (k) { put('lm_stall_curio', k, { bw: 104, bh: 30, kind: 'stall', light: { r: 90, c: '#ff9a4a', dy: -50 } }); if (day) { const a = stranger('nomad', { x: k.x, y: k.y + 18 }, { hue: 40 }); chatter(a, ['Pitch is free. I asked twice.', 'First stall on the quay since he had them burned for firewood.'], undefined, 16); meet(a, 'Quay stall', async () => { await G.ui.open('shop', { stock: caravanStock(), factor: 1 * regard.price(), who: 'Quay stall', buys: true, portrait: 'nomad', seed: G.seed, id: 'quay' }); }); } }
        const k2 = spot(c.x + 20, c.y + 30, 44), sable = lives(CINDER, 'sable') && !!s.sable, gone = sable && !home(CINDER, 'sable');
        board(k2, 'Harbour tariff', sable ? `“ONE GOOD STORY PER NIGHT. NO CHARGE IN BAD WEATHER.” Underneath, in four different hands, “BAD WEATHER.”${gone ? ' It’s signed S. QUIN, AT SEA.' : ''}` : '“ONE GOOD STORY PER NIGHT. NO CHARGE IN BAD WEATHER.” Old Wick’s spelling. He’s left a gap at the bottom for a name.');
      }
      return;
    }
    const wick = home(CINDER, 'wick') ? G.person('wick') : undefined, P = lv(l, 'paid'), A = lv(l, 'fear'), B = lv(l, 'bluff'), near = spot(door.x + 74, door.y + 36, 44);
    if (P && near) { board(near, 'Fees', ['“MOORING, 4. STANDING, 2.”', '“MOORING, 4. STANDING, 2. LEANING, 3.”', '“MOORING, 4. STANDING, 2. LEANING, 3. SIGHING, SEE OVER.” You look over. It’s 5.'][P - 1]!); seen('paid', P, near, ['Vance has a new board of fees up at Cinder Key.', 'You pay to lean on things at Cinder Key now. I paid for the chalk.', 'Sighing’s five credits at Cinder Key. I gave that man two hundred and twenty.'][P - 1]!); if (wick && P >= 2) chatter(wick, ['Fresh paint on his door. We bought the brushes.', 'I sigh at home now. It’s cheaper.'], undefined, 15); }
    if (A) {
      if (near) { put(A >= 2 ? 'pr_echo_15' : 'pr_meadow_14', near, { bw: 40, bh: 12, label: A >= 2 ? 'Sandbags' : 'New bench' }, A >= 2 ? 'Filled by the day and charged for by the sack. The people who fill them pay for them.' : 'It’s facing the wrong way. Whoever sits here is watching the door from the outside.'); seen('fear', A, near, ['Vance has started sitting with his back to the wall.', 'Vance has bricked himself up in Cinder Key. I did that, and everybody else is paying for the sand.', 'There are boards over Vance’s windows. He can’t see out, either.'][A - 1]!); }
      if (A >= 3) for (const [dx, dy] of boarded(h.sprite)) pin(0, 'pr_echo_2', dx, dy + 17, 0.8);
      if (A >= 2) { const a = stranger('gunner', { x: door.x - 46, y: door.y + 26 }), q = stranger('gunner', { x: door.x - 78, y: door.y + 34 }); chatter(a, ['Is that him?', 'Which him?', 'Either him.', 'I’m going to look at the sea until he’s gone past.'], q, 9); }
    }
    if (B && near) {
      put('pr_meadow_14', near, { bw: 40, bh: 12, label: 'Reserved bench' }, 'A cushion, a blanket and a card. “RESERVED FOR THE GENTLEMAN.” There are three other people on the quay, all standing up.'); seen('bluff', B, near, ['There’s a bench kept for me at Cinder Key. For him, I mean.', 'Vance has sent me a bottle. He thinks I’m sleeping well.', 'They salute me at Cinder Key. I’ve started doing it back. I’ll have to watch that.'][B - 1]!);
      const q = B >= 2 ? spot(near.x + 54, near.y + 8, 36) : null; if (q) { const had = () => !!G.d!.opened['compliments'], p = put('pr_echo_8', q, { bw: 22, bh: 10, label: had() ? 'Empty basket' : 'Basket' }, async () => { if (had()) { await tell('“COMPLIMENTS OF M. VANCE.” The card’s been turned over, ready to be used again.'); return; } await tell('“COMPLIMENTS OF M. VANCE.” A bottle, two glasses, and a bill for the second glass.'); if (G.gain('whisky', 1)) { G.toast('No room in your bag', 49); return; } G.sfx('open'); G.toast('A bottle, with compliments', 36); G.d!.opened['compliments'] = 1; p.label = 'Empty basket'; }); }
      if (B >= 3) { const a = stranger('gunner', { x: door.x - 46, y: door.y + 26 }); chatter(a, ['Sleeping well, sir?', 'I told my brother you know my name. You don’t have to. It’s Colm.'], undefined, 11); }
    }
    const pg = lv(l, 'page'), debt = lv(l, 'debt');
    if (pg) { const q = spot(c.x - 30, c.y - 30, 44); if (q) { board(q, 'Poster', '“LOST. ONE PAGE. REWARD AT MY DISCRETION.” Somebody’s drawn a boat on it, sailing off the edge.'); seen('page', pg, q, 'Vance has put a poster up for Sable’s page.'); } }
    if (debt && s.sable && lives(CINDER, 'sable')) { const h4 = b(4), q = spot(h4.doorX - 50, h4.doorY + 20, 34, 140); if (q) { put('pr_tale_10', q, { bw: 18, bh: 10, label: 'Tag on a mooring post' }, '“QUIN, S. OVERDUE.” There’s a line for the reason. Somebody has filled in “EXISTING”.'); seen('debt', debt, q, 'Vance still has Sable’s page. There’s a tag on her mooring now.'); } }
  },
  room(role, l) {
    if (role !== 'base') return;
    if (lv(l, 'page') >= 2) { const a = stranger('gunner', { x: 172, y: 146 }, { fx: 1, fy: 0 }); meet(a, 'Guard', async () => { const say = (t: string) => G.ui.say({ name: 'Guard', portrait: 'gunner', pitch: 0.85, actor: a }, t); await say('I’m not to take my eyes off it.'); await say('It’s a gap. Where the page was. In case it comes back.'); }); }
    if (!lv(l, 'common')) return;
    put('pr_echo_0', { x: 156, y: 168 }, { bw: 40, bh: 10, label: 'Long table', light: { r: 100, c: '#ffc36b', dy: -24, flicker: true } }, async () => { await tell('Beans, bread, and a jug with a price tag still on it. The price has been crossed out and nobody’s written another one.'); if (G.player.hp < G.player.maxHp) { G.player.hp = G.player.maxHp; G.sfx('heal'); } });
    if (daytime()) return;
    const a = stranger('gunner', { x: 118, y: 162 }, { hue: 150, fx: 1, fy: 0 }), q = stranger('nomad', { x: 196, y: 166 }, { hue: 40, fx: -1, fy: 0 }); chatter(a, ['And THEN he says, whose boat is it?', 'I’ve heard this one. You were in it.'], q, 8);
  },
  call(c) {
    const wick = home(CINDER, 'wick') && { who: 'wick', from: 'Old Wick, Cinder Key', p: 'oldman', pitch: 0.95 }, mir = home(CINDER, 'mirela') && { who: 'mirela', from: 'Mirela, Cinder Key', p: 'mechanic', pitch: 1.1 }, s = st(), sab = s.sable && home(CINDER, 'sable') && { who: 'sable', from: 'Sable, Cinder Key', p: 'sable', pitch: 1.12 }, by = (w: false | 0 | undefined | '' | true | string | { who: string; from: string; p: string; pitch: number }, ...t: string[]) => (w && typeof w === 'object' ? { ...w, t } : undefined);
    if (c.x === 'free' && c.lvl === 2) return by(wick, 'Two of his lads came and asked me what a harbour watch does. I said, watch the harbour.', 'They’ve been stood there since six. One of them waved at a gull.');
    if (c.x === 'free' && c.lvl === 3) return by(sab, 'I’ve written a tariff. People keep reading it out loud and laughing. It’s very bad for discipline.', 'You owe one story. I’ve been keeping your berth open.') ?? by(mir, 'There’s a stall on the quay. An actual one, with things on it. Wick’s bought a spoon. He’s got a spoon.', 'Come and see it before the weather does.');
    if (c.x === 'common') return by(mir, 'We’ve got the floor up in the warehouse and it’s a rather nice floor. So we’ve put a table on it.', 'It’s nobody’s table. Bring something.');
    if (c.x === 'paid' && c.lvl === 3) return by(wick, 'He’s charging for sighs now. I let one go before I’d read the board.', 'I’m not after money. I only wanted to do it down the telephone, where it’s free.');
    if (c.x === 'fear' && c.lvl === 2) return by(mir, 'Whatever you said to him, he’s stacking sandbags. We’re stacking sandbags.', 'I’m not saying you shouldn’t have. I’m saying my back hurts.');
    if (c.x === 'bluff' && c.lvl === 2) return by(wick, 'There’s a bench out on the quay with a cushion on it, and it’s for you. Only it isn’t, is it?', 'I sat on it for a minute. Don’t tell yourself.');
    return undefined;
  },
  rumour: (c) => (c.x === 'free' ? '“They’ve got a harbour watch in {p} that says good evening. I didn’t know where to look.”' : c.x === 'common' ? '“Had my supper off Marrow Vance’s floor in {p}. There was a table on it.”' : c.x === 'paid' ? '“Leant on a wall in {p}. Three credits.”' : c.x === 'fear' ? '“They’re buying a lot of sand in {p}.”' : c.x === 'bluff' ? '“There’s a bench in {p} nobody’s allowed to sit on. Nice cushion.”' : undefined),
};

// ================================ 112: MOSS CHOIR ================================================================
let thump = 0;
const choir: Own = {
  changes(s, t) {
    for (const x of ['third', 'thessaly', 'oom']) { const n = since(s, CHOIR, x, t); if (n < 0) continue; const dead = since(s, CHOIR, 'mother', t); return [x === 'thessaly' && dead >= 0 ? ch('open', Math.min(n, dead)) : ch(x === 'thessaly' ? 'awake' : x, n)]; }
    return [];
  },
  show(l) {
    const m = G.map, c = m.centre, t = b(0), at = spot(c.x + 20, c.y + 90, 66) ?? c, day = daytime(), O = lv(l, 'oom'), A = lv(l, 'awake'), P = lv(l, 'open'), T = lv(l, 'third'), th = home(CHOIR, 'thessaly');
    const row = (ids: string[], y: number): number => ids.map((id, i) => (day ? seat(id, at.x - 62 + i * 42, at.y + y, 0, 1) : undefined)).filter(Boolean).length;
    if (O) {
      put('pr_tale_3', at, { bw: 52, bh: 10, label: 'Stools' }, ['Three stools, swept. Nobody’s sat on them long enough to leave a dip in the moss.', 'Three empty stools. The others have been moved up, so that the row looks full.', 'There’s a hymn sheet on each empty stool, open at today’s page. Somebody turns them.'][O - 1]!);
      seen('oom', O, at, ['They’ve put three stools out for the ones who’ve stopped singing at Moss Choir.', 'Oom conducts with his hands now. They all watch. There’s nothing to hear.', 'Someone still turns the pages for them at Moss Choir. I left that box on.'][O - 1]!);
      if (O >= 2 && day) { seat('oom', at.x, at.y + 46, 0, -1); row(['sporrel', 'bolete', 'morel', 'vell'], 14); }
      if (O >= 2) { const q = spot(b(2).doorX + 60, b(2).doorY + 30, 44); if (q) put('pr_tale_12', q, { bw: 26, bh: 10, label: 'Tuning stand' }, th ? 'Turned round to face the road. Forty lines on the page. She’s ruled through them one at a time, very neatly, down to one.' : 'Turned round to face the road. The page has forty lines on it and nobody’s name.'); }
      return;
    }
    if (A) {
      const q = spot(t.doorX + 74, t.doorY + 40, 48), k = spot(t.doorX - 84, t.doorY + 44, 48);
      if (q) put('pr_echo_15', q, { bw: 50, bh: 14, label: 'Barricade' }, 'Pews, mostly. One hymn board. The numbers still add up.');
      if (k && A >= 2) board(k, 'Shifts', '“FIRST SHIFT, HIGH VOICES. SECOND SHIFT, LOW VOICES. THIRD SHIFT, ANYBODY WITH A STICK.”');
      seen('awake', A, q ?? at, ['They’ve got their voices back at Moss Choir. They’ve also got the pews up against the door.', 'Moss Choir sings in shifts. Half of them keep time and the other half keep watch.', 'They still haven’t stopped singing at Moss Choir. They still haven’t moved the pews.'][A - 1]!);
      if (A >= 3) { const g = spot(at.x, at.y, 40); if (g) put('pr_echo_9', g, { bw: 50, bh: 14, light: { r: 90, c: '#ffb45e', dy: -30, flicker: true } }); }
      return;
    }
    if (P) {
      put(P >= 2 ? 'pr_tale_12' : 'pr_tale_3', { x: at.x, y: at.y + 40 }, { bw: 26, bh: 10, label: P >= 2 ? 'Podium' : 'Stools, outdoors' }, P >= 2 ? 'The music’s blank. “MAKE SOMETHING UP” is written across the top, and under it, “WITHIN REASON. OOM.”' : 'Three stools, carried out of the temple. The moss has already started on the legs.');
      seen('open', P, at, ['They’ve carried the stools outdoors at Moss Choir.', 'There’s singing in the open air at Moss Choir. They keep having to stop and start again. It’s the laughing.', 'You can hear Moss Choir from the landing now.'][P - 1]!);
      if (P >= 2) { row(['sporrel', 'bolete', 'ivy', 'morel', 'vell'], -4); const s = G.person('sporrel'); if (s && day) chatter(s, ['LAAAAA. That was the top one. There’s one above it.', 'Oom, you’re late. OOM. You’re late.', 'Do the start again! I was laughing!'], undefined, 8); }
      if (P >= 3) for (const k of [-1, 1]) put('pr_fungal_12', { x: at.x + k * 104, y: at.y + 6 }, { bw: 10, bh: 6, light: { r: 90, c: '#ffcf75', dy: -44, flicker: true } });
      return;
    }
    if (T) {
      put('pr_tale_13', at, { bw: 20, bh: 8, label: T >= 2 ? 'Reserved cushion' : 'Cushion on the moss' }, async () => { G.shake(1.5); await tell(['The moss is humming. You can feel it in your back teeth.', '“RESERVED. BASS.” You put your hand flat beside it. Somewhere a long way under you, she’s holding the bottom note for everybody.', '“RESERVED. BASS.” Somebody’s left a pastry. It has been moving, very slightly, towards the edge of the plate, in time.'][T - 1]!); });
      seen('third', T, at, ['The ground hums at Moss Choir. They hum back.', 'They’ve put a cushion out for the bass at Moss Choir.', 'The whole hill comes in on the third verse at Moss Choir. I had to sit down.'][T - 1]!);
      if (T >= 2) { row(['sporrel', 'bolete', 'ivy', 'morel'], -26); if (day) { seat('oom', at.x + 8, at.y + 44, 0, -1); const s = G.person('sporrel'); if (s) chatter(s, ['LAAAAA. Did she hear that one?', 'She’s in G. Everybody get in G!', 'Stand here! It goes right up your legs!'], undefined, 8); } }
      if (T >= 3) for (const k of [-1, 1]) put('pr_tale_3', { x: at.x + k * 92, y: at.y + 30 }, { bw: 46, bh: 8 });
    }
  },
  tick(dt, l) {
    if (!lv(l, 'third') || G.busy || (thump -= dt) > 0) return;
    thump = 3.1; const c = G.map.centre;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; G.addFx({ x: c.x + 20 + Math.cos(a) * 60, y: c.y + 90 + Math.sin(a) * 34, vx: Math.cos(a) * 22, vy: Math.sin(a) * 12 - 8, dur: 1.1, size: 3, color: i % 2 ? '#c69bff' : '#7fdfc0' }); }
  },
  call(c) {
    const s = st(), oom = home(CHOIR, 'oom') && { who: 'oom', from: 'Prior Oom, Moss Choir', p: 'oom', pitch: 0.7 }, th = s.thessaly && home(CHOIR, 'thessaly') && { who: 'thessaly', from: 'Thessaly, Moss Choir', p: 'thessaly', pitch: 1.3 };
    if (c.x === 'third' && c.lvl === 2) return oom ? { ...oom, t: ['I’ve been asked to invite you to a concert. I should explain that it was the floor that asked.', 'We’ve kept you a stool. Do take your boots off. You’ll want to feel it.'] } : undefined;
    if (c.x === 'open' && c.lvl === 2) return th ? { ...th, t: ['We’re singing outside. It’s dreadful. The wind takes the top line and nobody can count for laughing.', 'Come tonight. I want somebody there who knows what it sounded like before.'] } : oom ? { ...oom, t: ['We are giving a concert out of doors. I’m told I’m conducting it.', 'They won’t look at my hands. It’s the happiest I’ve been in years.'] } : undefined;
    if (c.x === 'awake' && c.lvl === 2) return th ? { ...th, t: ['We’re singing in shifts. I’m on nights. She’s awake, she’s cross, and she’s listening to every word.', 'I haven’t slept. I haven’t shut up, either. If you’re passing, bring something heavy.'] } : undefined;
    if (c.x === 'oom' && c.lvl === 2) return oom ? { ...oom, t: ['I’d put them on to say hello, but… well. I’ll hold the receiver up. They’re all here.', '(A lot of sleeves, moving through the air together. Up, and down, and across.)', 'There. Wasn’t that good?'] } : undefined;
    return undefined;
  },
  rumour: (c) => (c.x === 'third' ? '“My teapot’s been humming ever since {p}. It’s a good note.”' : c.x === 'open' ? '“You can hear {p} three fields off. Somebody’s flat. Nobody minds.”' : c.x === 'oom' ? '“Very quiet customers in {p}. They point.”' : c.x === 'awake' ? '“{p}? I sold them nine sticks.”' : undefined),
};

// ================================ 808: HALDEN ===================================================================
// Nobody comes out here, whatever you do. The lights stay on.
const halden: Own = {
  changes(s, t) { const n = since(s, HALDEN, 'tape', t); if (n < 0) return []; const w = since(s, HALDEN, 'crumb', t); return [ch('lamps', n), w >= 0 ? ch('gone', w) : ch('kept', n)]; },
  show(l) {
    const m = G.map, L = lv(l, 'lamps'), g = m.buildings.find((q) => q.role === 'garage') ?? b(0), step = spot(g.doorX - 58, g.doorY + 16, 34, 140);
    m.buildings.forEach((q, i) => { if (i % 2 && L < 2) return; const k = spot(q.doorX + 74, q.doorY + 24, 40, 100); if (k) put('pr_city_12', k, { bw: 10, bh: 6, light: { r: 120, c: '#ffe2a6', dy: -50 } }); });
    // The city's own posts, vines and all: the ones by a door first, then every street.
    if (L) for (const q of m.props) if (!q.light && (q.sprite === 'tr_city_1' || q.sprite === 'pr_city_12') && (L > 1 || m.buildings.some((d) => Math.hypot(d.doorX - q.x, d.doorY - q.y) < 260))) q.light = { r: 104, c: '#ffe2a6', dy: q.sprite === 'tr_city_1' ? -108 : -44 };
    seen('lamps', L, { x: g.doorX, y: g.doorY }, ['The street lamps are on in Halden. Nobody’s under them.', 'All the street lamps are on in Halden. From the hill it looks like people.', 'I went back to Halden to see if the lamps were still on. They were.'][L - 1]!);
    if (step && lv(l, 'gone')) put('pr_tale_8', step, { bw: 18, bh: 8, label: 'Bowl and lead' }, lv(l, 'gone') < 3 ? 'Her bowl, turned over to keep the rain out. The dirt’s still got her fan swept in it. Nothing’s walked across it.' : 'The wind’s had most of the fan. You can still find the place where she sat. It’s warmer than the rest. It can’t be.');
    if (step && lv(l, 'kept')) put('pr_common_10', step, { bw: 16, bh: 8, label: 'Saucepan' }, ['The saucepan’s been licked so clean you can see the street in it.', 'The pan’s been pushed right to the edge of the step, where you couldn’t miss it.', 'Beside the pan, half a slipper. It’s the better half. She must have been saving it.'][lv(l, 'kept') - 1]!);
    if (L >= 3) { const k = spot(m.centre.x + 40, m.centre.y + 60, 40); if (k) put('pr_tale_9', k, { bw: 14, bh: 6, label: 'Something growing' }, 'It’s come up through the crack outside the fruit shop. Two leaves. It might be a pear.'); }
  },
  call: () => undefined,
  rumour: (c) => (c.x === 'lamps' ? '“All the lamps on in {p}. I went up and down shouting my prices. I’ve never felt such a fool.”' : undefined),
};

// ================================ 2600: THE LONG ARCHIVE ============================================================
const archive: Own = {
  changes(s, t) { const r = since(s, ARCHIVE, 'route', t), w = since(s, ARCHIVE, 'wyrm', t); return [...(r >= 0 ? [ch('open', r)] : []), ...(w >= 0 ? [ch('scales', w)] : [])]; },
  show(l) {
    const s = st(), d = b(0), R = lv(l, 'open'), X = lv(l, 'scales'), juno = lives(ARCHIVE, 'juno'), away = juno && !home(ARCHIVE, 'juno');
    if (R) {
      const q = spot(d.doorX + 80, d.doorY + 40, 44);
      if (q) { if (juno) put('pr_tale_7', q, { bw: 18, bh: 8, label: 'Rifle on a hook' }, R === 1 ? 'Unloaded. The shell’s standing on the sill, in the light, where anybody could count it.' : 'Someone’s put a daisy down the barrel. Someone else has been watering it.'); else put('pr_echo_13', q, { bw: 18, bh: 8, label: 'Flowers', light: { r: 40, c: '#ffb45e', dy: -10, flicker: true } }, 'A pair of goggles, polished. Index changes the flowers when they stop being accurate.'); seen('open', R, q, juno ? ['Juno’s hung her rifle up outside the archive.', 'There’s a daisy in Juno’s rifle.', 'There’s a visitors’ book at the archive. People come in by the front door.'][R - 1]! : 'Somebody keeps flowers by Juno’s door.'); }
      const k = R >= 2 ? spot(d.doorX - 86, d.doorY + 36, 44) : null;
      if (k) board(k, 'Notice', away ? '“JUNO IS OUT. SHE SAYS THAT IS THE WHOLE MESSAGE.” It’s in type, and signed INDEX, ACTING.' : juno ? '“KNOCK. SAY WHO YOU ARE. SAY WHO YOU AREN’T. COME IN.”' : '“OPEN. SHE WOULD HAVE CHECKED YOUR SLEEVES. PLEASE CHECK YOUR OWN.” It’s signed INDEX.');
      const v = R >= 3 ? spot(d.doorX - 30, d.doorY + 84, 44) : null;
      if (v) put('pr_tale_11', v, { bw: 22, bh: 8, label: 'Visitors’ book' }, `Four names. One of them has filled in “purpose of visit” with “was asked to come”. ${s.ending ? 'The last one’s just an address, with a tick beside it.' : 'There’s a space, and a pencil. The pencil’s sharp.'}`);
    }
    if (X) { const q = spot(d.x + d.w / 2 + 60, d.y + 20, 48); if (q) { put('pr_tale_6', q, { bw: 26, bh: 8, label: 'Glass scales' }, 'Strung up where the wind can get at them. They sound like somebody laying a table in the next room.'); if (X >= 2 || !R) seen('scales', X, q, 'They’ve hung the wyrm’s scales up at the archive. It sounds like supper.'); } }
  },
  call(c) {
    const s = st(); if (c.x !== 'open' || !s.route) return undefined; const juno = home(ARCHIVE, 'juno');
    if (c.lvl === 2 && juno) return { who: 'juno', from: 'Juno, 2600', p: 'juno', pitch: 1, t: ['Azar. Somebody has put a flower in my rifle. I’ve dusted it for prints. The prints are mine.', 'I don’t remember doing it. I thought someone should know. That’s all.'] };
    if (c.lvl === 3 && home(ARCHIVE, 'index')) return { who: 'index', from: 'Index, 2600', p: 'auto1', pitch: 0.85, t: ['This is Index. The archive has received four visitors by the front door. None of them wished to be interrogated.', 'We gave them a book to sign. You are not in it. This has been noted as an error.'] };
    return undefined;
  },
  rumour: (c) => (c.x === 'open' ? '“That archive at {p}’s letting people in the front. I signed a book. I put a false name. It thanked me for my honesty.”' : undefined),
};
Object.assign(OWN, { [HOLLOW]: hollow, [CINDER]: cinder, [CHOIR]: choir, [HALDEN]: halden, [ARCHIVE]: archive });
