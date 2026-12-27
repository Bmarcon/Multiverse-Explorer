#!/usr/bin/env python3
"""Draws the frames round the menus, buttons and boxes: small pictures whose corners stay put while the middle stretches.

Usage: python3 tools/frames.py        writes web/ui/*.png, which tools/build.mjs puts inside the stylesheet.
Needs Pillow. Everything is drawn here, a pixel at a time, so there is no source art to keep.
"""
import os
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web', 'ui')
os.makedirs(OUT, exist_ok=True)
def rgb(c, a=255): c = c.lstrip('#'); return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)
INK, SEAM = rgb('#140e18'), rgb('#1d1422')
BRASS = [rgb(c) for c in ('#4a2a22', '#7a4a30', '#b0713c', '#e2a552', '#ffe0a0')]          # shadow to shine
PLUM, PLUM2, PLUM3 = rgb('#2b1e2e'), rgb('#3a2a3c'), rgb('#4d394f')
CLEAR = (0, 0, 0, 0)

def ring(n, cut, colours, fill):
    """A square box, one colour per pixel in from the edge. cut is how many pixels each corner steps back; colours may be (top-left, bottom-right) pairs."""
    im = Image.new('RGBA', (n, n), CLEAR); p = im.load()
    for y in range(n):
        for x in range(n):
            l, t, r, b = x, y, n - 1 - x, n - 1 - y; d = min(l, t, r, b)
            # A stepped corner is a straight edge laid across it at forty-five degrees.
            k = min(l + t, r + t, l + b, r + b) - cut; d = min(d, k)
            if d < 0: continue
            if d < len(colours):
                c = colours[d]
                if isinstance(c[0], tuple): c = c[0] if (min(t, l) < min(b, r) or (min(t, l) == min(b, r) and x + y < n)) else c[1]
                p[x, y] = c
            else: p[x, y] = fill
    return im
def save(name, im): im.save(os.path.join(OUT, name + '.png'), optimize=True)
def dots(im, pts, c):
    p = im.load()
    for x, y in pts: p[x, y] = c
def four(im, pts, c):
    """The same marks in all four corners."""
    n = im.width - 1; dots(im, [q for x, y in pts for q in ((x, y), (n - x, y), (x, n - y), (n - x, n - y))], c)

# The big frame: dark leather, a brass rail, and a riveted plate on each corner.
f = ring(36, 3, [INK, (BRASS[2], BRASS[0]), (BRASS[1], BRASS[1]), INK, SEAM], PLUM)
plate = [(x, y) for y in range(1, 11) for x in range(1, 11) if x + y >= 4 and x + y <= 12 and (x > 0 and y > 0)]
four(f, plate, BRASS[1])
four(f, [(x, y) for x, y in plate if x + y == 4 or (x == 1 and y >= 3) or (y == 1 and x >= 3)], BRASS[2])
four(f, [(x, 13 - x) for x in range(1, 13)], INK)
four(f, [(x, 12 - x) for x in range(2, 11)], BRASS[0])
four(f, [(4, 4), (5, 4), (4, 5), (5, 5)], BRASS[0]); four(f, [(4, 4)], BRASS[4]); four(f, [(5, 4), (4, 5)], BRASS[3])
p = f.load()
for x, y in [(x, y) for x, y in plate if (x == 1 and 3 <= y <= 11) or (y == 1 and 3 <= x <= 11)]: p[x, y] = BRASS[3]     # the light comes from the top left
save('frame', f)

# The page inside it: set in, so the top edge is in shadow.
save('page', ring(16, 1, [(rgb('#1a121d'), rgb('#54405a')), (rgb('#2a1d2d'), PLUM2)], PLUM2))
# A well for reading or for things laid in a tray.
save('well', ring(12, 1, [(rgb('#17101a'), rgb('#4d394f')), (rgb('#1d1420'), rgb('#241929'))], rgb('#241929')))
save('cell', ring(12, 1, [(rgb('#150e18'), rgb('#54405a')), (rgb('#1a121d'), rgb('#2a1d2e'))], rgb('#241a29')))
save('cell_on', ring(12, 1, [INK, (BRASS[4], BRASS[3]), (rgb('#5a3a2a'), rgb('#5a3a2a'))], rgb('#382535')))
save('row', ring(12, 1, [rgb('#1a121d'), (rgb('#4a3650'), rgb('#241829'))], rgb('#30222f')))
save('row_on', ring(12, 1, [INK, (BRASS[4], BRASS[3])], rgb('#4a3340')))

def btn(name, hi, face, lo, edge=INK):
    im = ring(14, 1, [edge, (hi, face)], face); p = im.load()
    for x in range(1, 13):
        for y, c in ((12, lo), (11, lo)): 
            if p[x, y][3] and p[x, y] != edge: p[x, y] = c
    save(name, im)
btn('btn', rgb('#d08a58'), rgb('#96573a'), rgb('#5c3125')); btn('btn_over', rgb('#eaa66c'), rgb('#b26a45'), rgb('#6e3c2c'))
btn('btn_lit', rgb('#7df0dc'), rgb('#2f9a89'), rgb('#1a5a54')); btn('btn_lit_over', rgb('#b0fff0'), rgb('#3bb5a1'), rgb('#22706a'))
btn('btn_off', rgb('#55435a'), rgb('#43344a'), rgb('#352839')); btn('key', rgb('#3f6f72'), rgb('#25454a'), rgb('#142a2e')); btn('key_dn', rgb('#1a5a54'), rgb('#2f8a80'), rgb('#2f8a80'))
dn = ring(14, 1, [INK, (rgb('#5c3125'), rgb('#96573a')), (rgb('#7a4530'), rgb('#96573a'))], rgb('#8a4f36')); save('btn_dn', dn)

# A notebook tab. It has no bottom edge, and the one you are on runs into the page.
def tab(name, edge, hi, face):
    im = ring(14, 2, [INK, (hi, edge)], face); p = im.load()
    for y in (12, 13):
        for x in range(14):
            q = p[x, 10]; p[x, y] = q
    save(name, im)
tab('tab', rgb('#4a3428'), rgb('#7a5a44'), rgb('#2a1c2c')); tab('tab_on', rgb('#a8703c'), BRASS[4], PLUM2)

# Over the world: see-through, so it never hides much.
save('plate', ring(12, 2, [rgb('#0e0912', 190), (rgb('#8a6248', 200), rgb('#4a3030', 200))], rgb('#1d1522', 178)))
save('plate_on', ring(12, 2, [rgb('#0e0912', 220), (BRASS[4], BRASS[3])], rgb('#4a3340', 225)))
save('bar', ring(12, 2, [INK, (BRASS[3], BRASS[1]), INK], CLEAR))
# What is said, and who is saying it.
s = ring(24, 3, [INK, (BRASS[3], BRASS[1]), (BRASS[1], BRASS[0]), INK, rgb('#34253a')], PLUM); four(s, [(4, 3), (3, 4), (4, 4)], BRASS[2]); four(s, [(5, 5)], BRASS[1]); save('say', s)
save('name', ring(12, 2, [INK, (BRASS[4], BRASS[1])], rgb('#6a3f30')))
save('face', ring(12, 1, [INK, (BRASS[1], BRASS[3]), INK], CLEAR))
# A lit screen: the dial, the scanner, the radio.
save('screen', ring(20, 3, [INK, (rgb('#5a7a78'), rgb('#2c4246')), (rgb('#33504f'), rgb('#33504f')), INK, rgb('#0a1a1c')], rgb('#0f2628')))
save('screen_on', ring(20, 3, [INK, (rgb('#7df0dc'), rgb('#2f9a89')), (rgb('#33504f'), rgb('#33504f')), INK, rgb('#0a1a1c')], rgb('#0f2628')))
# Paper, for anything somebody wrote.
save('paper', ring(12, 1, [rgb('#8a6a4a'), (rgb('#fff3d0'), rgb('#cfae7c'))], rgb('#ecd8ac')))
# A row with a coloured edge, for a goal, a task that is ready, a mystery, or the sort of answer you are about to give.
def stripe(name, colour, face=rgb('#30222f')):
    im = ring(14, 1, [rgb('#1a121d'), (rgb('#4a3650'), rgb('#241829'))], face); p = im.load(); hi = tuple(min(255, c + 45) for c in colour[:3]) + (255,)
    for y in range(1, 13):
        for x in (1, 2, 3): p[x, y] = colour if x < 3 else rgb('#1a121d')
    p[1, 1] = p[2, 1] = hi; save(name, im)
for n, c in (('amber', '#ffb45e'), ('teal', '#35c4ae'), ('violet', '#8a6fd0'), ('red', '#d9434f'), ('wood', '#a8683c'), ('grey', '#6b5a72')): stripe('row_' + n, rgb(c))
for n, c in (('amber', '#ffb45e'), ('teal', '#35c4ae'), ('red', '#ff6a6a'), ('wood', '#e2a552')): stripe('pick_' + n, rgb(c), rgb('#5a3c48'))
btn('btn_red', rgb('#ff9a8a'), rgb('#c0414a'), rgb('#74232f'))

def disc(name, n, rim, face, low, alpha):
    """A round button: a dark edge, a lit rim, and a face that is darker at the foot."""
    im = Image.new('RGBA', (n, n), CLEAR); p = im.load(); c = (n - 1) / 2; R = n / 2
    for y in range(n):
        for x in range(n):
            d = ((x - c) ** 2 + (y - c) ** 2) ** .5
            if d > R - .2: continue
            if d > R - 1.3: p[x, y] = INK[:3] + (min(255, alpha + 50),)
            elif d > R - 3: p[x, y] = (rim[0] if (x - c) + (y - c) * 1.5 < 0 else rim[1])[:3] + (min(255, alpha + 60),)
            elif d > R - 4: p[x, y] = INK[:3] + (alpha,)
            else: p[x, y] = (low if y - c > R * .42 else face)[:3] + (alpha,)
    save(name, im)
GOLD = (BRASS[3], BRASS[1])
disc('disc', 40, (rgb('#c79a72'), rgb('#6b4a3c')), rgb('#33253a'), rgb('#271b2c'), 188)
disc('disc_red', 48, GOLD, rgb('#a83e42'), rgb('#7c2a34'), 200)
disc('disc_teal', 40, (rgb('#8fe8dc'), rgb('#2f7a76')), rgb('#1f5f62'), rgb('#164649'), 194)
disc('disc_amber', 40, (rgb('#fff3d0'), BRASS[3]), rgb('#c98232'), rgb('#9c5c22'), 235)
disc('pad', 60, (rgb('#f4e3c1'), rgb('#a89078')), rgb('#f4e3c1'), rgb('#f4e3c1'), 34)
disc('nub', 28, (rgb('#fff6e0'), rgb('#a8764e')), rgb('#e2c79c'), rgb('#c49a6c'), 205)

def glyph(name, rows, pal):
    """A little picture written out by hand."""
    im = Image.new('RGBA', (len(rows[0]), len(rows)), CLEAR); p = im.load()
    for y, r in enumerate(rows):
        assert len(r) == len(rows[0]), (name, y)
        for x, c in enumerate(r):
            if c != '.': p[x, y] = pal[c]
    save(name, im)
P = {'#': INK, 'o': rgb('#ffd98c'), 'O': rgb('#ffb45e'), 'w': rgb('#fff6e0'), 's': rgb('#c9d6e8'), 'S': rgb('#8fa3c4'), 'r': rgb('#ff6a6a'), 'R': rgb('#c03a48'), 't': rgb('#7df0dc'), 'T': rgb('#2f9a89')}
glyph('sun', ['....#....', '.#.#O#.#.', '#O#OOO#O#', '.#OoooO#.', '#OOowoOO#', '.#OoooO#.', '#O#OOO#O#', '.#.#O#.#.', '....#....'], P)
glyph('moon', ['..####...', '.#ssS#...', '#ssS#....', '#ssS#....', '#ssS#..#.', '#sssS##s#', '.#ssssS#.', '..#SSS#..', '...###...'], P)
glyph('heart', ['.##...##.', '#rr#.#rr#', '#rwr#rrR#', '#rrrrrrR#', '.#rrrrR#.', '..#rrR#..', '...#R#...', '....#....'], P)
glyph('bolt', ['....###', '...#tt#', '..#tt#.', '.#ttt##', '#tttTT#', '##tTT#.', '.#tT#..', '#tT#...', '#T#....', '.#.....'], P)
# What the buttons under your thumb do. A roll is a turn that ends in an arrow; a heavy blow is one big one; a special is a star.
glyph('roll', [
'......#####.......', '....##wwwww##.....', '...#wwwwwwwww#....', '..#www#####www#...', '.#www#.....#www#..', '.#ww#.......#ww#..', '#www#.......#ww#..', '#ww#......##.#ww##', '#ww#.....#ww#ww#w#', '#ww#.....#wwwwwww#', '#www#.....#wwwww#.', '.#ww#......#www#..', '.#www#......#w#...', '..#www###....#....', '...#wwwww#........', '....##www#........', '......###.........'], P)
print('frames written')
