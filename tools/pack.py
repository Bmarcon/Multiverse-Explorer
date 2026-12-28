#!/usr/bin/env python3
"""Packs art/raw into web/assets: sprite atlases, tile sheets and painted backgrounds.

Usage: python3 tools/pack.py [raw_dir]
Needs Pillow and numpy. Missing walk frames fall back to the still pose, so a partial
set of art still gives a playable build.
"""
import json, os, sys, glob, re
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'raw')
OUT = os.path.join(ROOT, 'web', 'assets')
PAGE = 2048
os.makedirs(os.path.join(OUT, 'bg'), exist_ok=True)

A = 'ilse pip bram ott sable oom thessaly juno grey magda saurian1 oculi1 corvid1 tide1 lithic1 dot'.split()
B = 'farmerw farmerm hunter miner guard priest mechanic nomad sailor punk scholar oldman gunner bruiser raider herof'.split()
C = 'oculi2 saurian2 moth2 myco2 myco3 auto1 auto2 tide2 corvid2 lithic2 goblin2 imp2 greyopen hollow astronaut masked'.split()
D = 'neona cyber idol axol1 axol2 axol3 vulp1 vulp2 vulp3 avi1 avi2 avi3 flor1 flor2 oss1 oss2'.split()
E = 'corin nela tolland hobb posy aurel bettany wrenkid wren ines odile oake finch tansy glassface smith'.split()
F = 'toll pell vesper bodkin quill sabine teague eleven gale marn collie dachs shaggy pug'.split()                # A Thousand Lights
F += 'sister reader guardw nomadw'.split()                                                                                     # more of the neighbours
REF = 'granny goblin imp merc suit robot'.split()
CREA_A = 'frostcrab wisp slagbeetle ashbat lurker golem puffer slime scorpion skimmer tidecrab eel sentinel drone shade hushhound'.split()
CREA_B = 'wolf cinderhound boar stag shadeling turret icegolem jelly worm deer bird rabbit mothlet snail lizard gull'.split()
CREA_C = 'hounder adbot angler urchin kitsune chochin griffling cloudram beeknight flytrap skelhound ribspider koi redfox sheep ladybird'.split()
BEAST = 'marrow bigmoth'.split()
BOSS_A, BOSS_B = 'rimeback warden wyrm quiet'.split(), 'choirmother colossus slagking anchorcrab'.split()
BOSS_C, BOSS_D = 'leviathan mascot stormroc honeyqueen'.split(), 'onilord ossuary clockwork mirror'.split()
LMX = {'a': 'ruins arena balloon statue', 'b': 'skull wreck train circus', 'c': 'observatory clock treehouse dish', 'd': 'arch fireside market hand'}
PO_D = 'biscuit crumb greycry quiet hero_sad hero_angry hero_smile herof_sad herof_angry herof_smile machine radio computer mask ilse_smile pip_scared'.split()
DIRS = {'s': 'south', 'e': 'east', 'n': 'north', 'w': 'west', 'se': 'south-east', 'sw': 'south-west', 'ne': 'north-east', 'nw': 'north-west'}
BIOMES = 'frost ash verdant fungal glass drowned meadow crystal city neon reef autumn sky bloom bone citadel zero deep ice fire water roots works crypt loft'.split()
LAND = [b for b in BIOMES if b not in ('citadel', 'zero', 'deep', 'ice', 'fire', 'water', 'roots', 'works', 'crypt', 'loft')]

sprites, anims, missing = {}, {}, []
def load(name):
    p = os.path.join(RAW, name + '.png')
    if not os.path.exists(p): return None
    im = Image.open(p).convert('RGBA'); a = np.array(im); a[a[..., 3] < 40] = 0
    return Image.fromarray(a)
def put(name, im, foot=None, box=None):
    """Stores a trimmed sprite. foot is the anchor in source pixels; default is bottom centre."""
    if im is None: missing.append(name); return False
    b = box or im.getbbox()
    if not b: return False
    ax, ay = foot or ((b[0] + b[2]) / 2, b[3])
    sprites[name] = (im.crop(b), round(ax - b[0]), round(ay - b[1])); return True
def anim(name, frames, foot):
    frames = [f for f in frames if f is not None and f.getbbox()]
    if not frames: return False
    for i, f in enumerate(frames): put(f'{name}#{i}', f, foot)
    anims[name] = len(frames); return True

def still(n, d):
    if n == 'hero': return load(f't_hero_{DIRS[d]}') or load(f'rot_hero_{DIRS[d]}')
    return load(f'rot_{n}_{DIRS[d]}')
for n in ['hero'] + A + B + C + D + [n for n in E if n not in ('ines', 'glassface', 'smith')] + F + REF + ['biscuit', 'crumb']:
    if n == 'hero' and 'hero' in sprites: continue
    south = still(n, 's')
    if south is None:
        src = next((f'{p}_{l.index(n)}' for p, l in (('t_cast', A), ('cast_b', B), ('cast_c', C), ('cast_d', D)) if n in l), None)
        south = load(src) if src else None
    for d in DIRS:
        im = still(n, d) or south
        if im is None: missing.append(f'ch_{n}_{d}'); continue
        put(f'ch_{n}_{d}', im)
    for d in ('s', 'e', 'n', 'se', 'ne'):
        base = load(f'walk_{n}_{d}_0')
        if base is None: continue
        b = base.getbbox(); foot = ((b[0] + b[2]) / 2, b[3])
        anim(f'wk_{n}_{d}', [load(f'walk_{n}_{d}_{i}') for i in range(1, 9)], foot)
    if n in ('biscuit', 'crumb'):
        base = load(f'sit_{n}_s_0')
        if base: b = base.getbbox(); anim(f'sit_{n}', [load(f'sit_{n}_s_{i}') for i in range(9)], ((b[0] + b[2]) / 2, b[3]))
for h in ('hero', 'herof'):
    for d in ('s', 'e', 'n'):
        for k in ('atk', 'aim'):
            base = load(f'{k}_{h}_{d}_0')
            if base: b = base.getbbox(); anim(f'{k}_{h}_{d}', [load(f'{k}_{h}_{d}_{i}') for i in range(1, 9)], ((b[0] + b[2]) / 2, b[3]))

for pre, L in (('crea_a', CREA_A), ('crea_b', CREA_B), ('crea_c', CREA_C), ('boss_a', BOSS_A), ('boss_b', BOSS_B), ('boss_c', BOSS_C), ('boss_d', BOSS_D), ('cr', BEAST)):
    for i, n in enumerate(L):
        im = load(f'{pre}_{i}' if pre != 'cr' else f'cr_{n}'); put(f'cr_{n}', im)
        if im is None: continue
        b = im.getbbox(); foot = ((b[0] + b[2]) / 2, b[3])
        for k in ('mv', 'at'):
            fr = [load(f'{k}_{n}_{q}') for q in range(0, 9)]
            anim(f'cr_{n}_{k}', fr, foot)

for b in LAND:
    for i in range(3): put(f'bd_{b}_{i}', load(f'bd_{b}_{i}_0')); put(f'tr_{b}_{i}', load(f'tr_{b}_{i}_0'))
    for i in range(16): put(f'pr_{b}_{i}', load(f'pr_{b}_{i}'))
for i in range(16): put(f'pr_common_{i}', load(f'pr_common_{i}')); put(f'pr_deep_{i}', load(f'pr_deep_{i}'))
for k in 'ice fire water roots works crypt loft'.split():                                     # one set of furniture for each kind of underground
    for i in range(16): put(f'pr_{k}_{i}', load(f'pr_{k}_{i}'))
for k, L in LMX.items():
    for i, n in enumerate(L.split()): put(f'lm_{n}', load(f'lmx_{k}_{i}'))
for f in sorted(glob.glob(os.path.join(RAW, 'lm_*_0.png'))):
    k = os.path.basename(f)[:-6]; put(k, load(k + '_0'))
put('lm_hillup', load('lm_hill_1'))   # the same one, with its eye open
for k in ('lm_den', 'lm_fountain'):
    if k + '2' in sprites: sprites[k] = sprites.pop(k + '2')
def centred(name, im):
    if im is None: missing.append(name); return
    b = im.getbbox(); put(name, im, ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2))
for i in range(64): centred(f'icons_{i}', load(f'icons_{i}')); centred(f'icons_{64 + i}', load(f'icons2_{i}')); centred(f'icons_{128 + i}', load(f'icons3_{i}')); centred(f'icons_{192 + i}', load(f'icons4_{i}'))
for i in range(16): centred(f'weapons_{16 + i}', load(f'weapons2_{i}')); centred(f'weapons_{32 + i}', load(f'weapons3_{i}')); put(f'pr_extra_{i}', load(f'pr_extra_{i}'))
for i in range(16): put(f'pr_echo_{i}', load(f'pr_echo_{i}')); put(f'pr_home_{i}', load(f'pr_home_{i}')); put(f'pr_tale_{i}', load(f'pr_tale_{i}'))
for i in range(32): put(f'pr_myst_{i}', load(f'pr_myst_{i}'))
for i in range(1, 9): put(f'pr_idea_{i}', load(f'pr_idea_{i}'))                                                         # What They Know
for i in (1, 2, 5, 6, 7): put(f'pr_tide_{i}', load(f'pr_tide_{i}'))                                                       # Flooded
for i in range(1, 5): put(f'pr_road_{i}', load(f'pr_road_{i}'))                                                         # Endless Road
for i in range(26): put(f'pr_life_{i}', load(f'pr_life_{i}'))
for i in range(88): centred(f'keep_{i}', load(f'keep_{i}'))
for i in range(16): centred(f'weapons_{i}', load(f'weapons_{i}')); centred(f'fx_{i}', load(f'fx_{i}'))
p0 = load('portal_an_0') or load('portal_0')
if p0:
    b = p0.getbbox(); c = ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
    anim('portal', [load(f'portal_an_{i}') for i in range(1, 9)] if load('portal_an_1') else [p0], c)

def whole(name, im):
    if im is None: missing.append(name); return
    sprites[name] = (im, im.width // 2, im.height)
for pre, L in (('po_a', A), ('po_b', B), ('po_c', C), ('po_d', PO_D), ('po_e', D), ('po_f', E)):
    for i, n in enumerate(L): whole(f'po_{n}', load(f'{pre}_{i}'))
for n in F: whole(f'po_{n}', load(f'po_{n}'))
# The same people in another mood. Whoever has one of these shows it when a line of theirs carries that sign: see MOODS in src/ui/core.ts.
for f in sorted(glob.glob(os.path.join(RAW, 'po_*_*.png'))):
    k = os.path.basename(f)[:-4]
    if re.search(r'_(glad|smile|sad|angry|shock|worry)$', k): whole(k, load(k))
def cut(im):
    """Some of the first portraits were drawn on a flat grey card. This takes the card away, from the edges inwards."""
    a = np.array(im); h, w = a.shape[:2]
    if a[0, 0, 3] < 200 or a[0, -1, 3] < 200 or np.abs(a[0, 0, :3].astype(int) - a[0, -1, :3]).sum() > 12: return im
    near = np.abs(a.astype(int) - a[0, 0])[..., :3].sum(2) <= 14; seen = np.zeros((h, w), bool)
    todo = [(x, 0) for x in range(w)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    while todo:
        x, y = todo.pop()
        if 0 <= x < w and 0 <= y < h and near[y, x] and not seen[y, x]: seen[y, x] = True; todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    a[seen] = 0; return Image.fromarray(a)
for n in ['hero'] + REF:
    f = next((os.path.join(RAW, x) for x in (f'port_{n}.png',) if os.path.exists(os.path.join(RAW, x))), None)
    whole(f'po_{n}', cut(Image.open(f).convert('RGBA')).resize((64, 64), Image.LANCZOS if Image.open(f).width > 130 else Image.NEAREST) if f else None)

# ---- tiles: one 512x64 strip per biome, liquid row then path row, index NW8 NE4 SW2 SE1
for b in BIOMES:
    strip = Image.new('RGBA', (512, 64)); ok = 0
    for row, kind in enumerate(('liq', 'path')):
        stem = next((s for s in (f'tl_{b}_{kind}', 't_tilepro' if (b, kind) == ('frost', 'path') else '') if s and os.path.exists(os.path.join(RAW, s + '_sheet.png'))), None)
        if not stem: missing.append(f'tiles {b} {kind}'); continue
        sheet = Image.open(os.path.join(RAW, stem + '_sheet.png')).convert('RGBA'); meta = json.load(open(os.path.join(RAW, stem + '_meta.json')))
        T = meta.get('tileset_data', meta).get('tiles') or meta['tiles']
        for t in T:
            c = t['corners']; bb = t['bounding_box']
            i = sum(w for k, w in (('NW', 8), ('NE', 4), ('SW', 2), ('SE', 1)) if c[k] == 'lower')
            strip.paste(sheet.crop((bb['x'], bb['y'], bb['x'] + bb['width'], bb['y'] + bb['height'])), (i * 32, row * 32)); ok += 1
    sprites[f'tiles_{b}'] = (strip, 0, 0)
sprites['tiles_bed'] = (Image.open(os.path.join(RAW, 'tl_bed.png')).convert('RGBA'), 0, 0)                                  # what's under the water

# ---- shelf packing
pages, table = [], {}
order = sorted(sprites, key=lambda k: (-sprites[k][0].height, k)); x = y = shelf = 0; page = None
for k in order:
    im, ax, ay = sprites[k]; w, h = im.size
    if page is None or x + w + 2 > PAGE:
        x = 0; y += shelf
        if page is None or y + h + 2 > PAGE: page = Image.new('RGBA', (PAGE, PAGE)); pages.append(page); x = y = 0
        shelf = h + 2
    page.paste(im, (x + 1, y + 1)); table[k] = [len(pages) - 1, x + 1, y + 1, w, h, ax, ay]; x += w + 2
# Things that hang on the wall at home are the same pictures, under another name.
for i in range(64):
    if f'icons_{128 + i}' in table: table[f'keep_{64 + i}'] = table[f'icons_{128 + i}']
names = []
for f in glob.glob(os.path.join(OUT, 'atlas*.png')): os.remove(f)
for i, p in enumerate(pages):
    b = p.getbbox(); p.crop((0, 0, PAGE, b[3])).save(os.path.join(OUT, f'atlas{i}.png'), optimize=True); names.append(f'atlas{i}.png')
json.dump({'pages': names, 's': table, 'f': anims}, open(os.path.join(OUT, 'atlas.json'), 'w'), separators=(',', ':'))

# ---- painted backgrounds
def bg(name, im): im.convert('RGB').save(os.path.join(OUT, 'bg', name + '.png'), optimize=True)
for f in glob.glob(os.path.join(RAW, 'in_*_0.png')) + glob.glob(os.path.join(RAW, 'c_*_0.png')) + glob.glob(os.path.join(RAW, 'title_0.png')):
    k = re.sub(r'_0$', '', os.path.basename(f)[:-4])
    if os.path.exists(os.path.join(RAW, k + '2_0.png')): continue   # a redrawn version replaces the first
    bg(re.sub(r'2$', '', k), Image.open(f))
g = os.path.join(RAW, 'garage.png')
if os.path.exists(g):
    im = Image.open(g).convert('RGB').resize((512, 384), Image.BOX); a = np.array(im).astype(np.float32)
    # The concept picture has the hero and the dog painted in. The game draws both itself.
    def patch(dst, src, feather=5):
        x0, y0, x1, y1 = dst; sx, sy = src; h, w = y1 - y0, x1 - x0
        P = a[sy:sy + h, sx:sx + w].copy(); Q = a[y0:y1, x0:x1]
        ring = np.ones((h, w), bool); ring[feather:-feather, feather:-feather] = False
        P += Q[ring].mean(0) - P[ring].mean(0)
        yy, xx = np.mgrid[0:h, 0:w]; m = np.clip(np.minimum.reduce([xx, yy, w - 1 - xx, h - 1 - yy]) / feather, 0, 1)[..., None]
        a[y0:y1, x0:x1] = Q * (1 - m) + P * m
    patch((240, 164, 276, 222), (276, 164))
    rng = np.random.default_rng(3); by0, by1, bx0, bx1 = 310, 345, 420, 465
    cream = np.array([205, 178, 142], np.float32)
    for yy in range(by0, by1):
        for xx in range(bx0, bx1):
            d = ((xx - 441) / 23) ** 2 + ((yy - 328) / 15) ** 2
            if d < 1: a[yy, xx] = cream * (0.86 + 0.14 * (1 - d)) - (18 if (xx * 3 + yy * 5) % 23 < 2 else 0) + rng.normal(0, 3)
    bg('garage', Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
size = sum(os.path.getsize(f) for f in glob.glob(os.path.join(OUT, '**'), recursive=True) if os.path.isfile(f))
print(f'{len(sprites)} sprites, {len(anims)} animations, {len(pages)} pages, {size / 1e6:.1f} MB')
if missing: print(f'missing {len(missing)}:', ', '.join(missing[:40]))
