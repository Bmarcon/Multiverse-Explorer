"""App icons for Android and Windows, cut from the title picture. Needs Pillow."""
import os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
t = Image.open(os.path.join(root, 'web/assets/bg/title.png')).convert('RGB')
tight = t.crop((146, 66, 334, 254))
# Android only ever shows the middle two thirds of its picture, so that part has to hold the ring, the dog and both feet.
# The picture is not tall enough for the rest. Below its floor, where nobody looks, the last rows are mirrored.
SIDE, CX, CY = 300, 236, 158
wide = Image.new('RGB', (SIDE, SIDE)); x0, y0 = CX - SIDE // 2, CY - SIDE // 2
for y in range(SIDE):
    q = y + y0; q = q if q < t.height else 2 * t.height - 1 - q
    wide.paste(t.crop((x0, q, x0 + SIDE, q + 1)), (0, y))
for name, px in (('mdpi', 108), ('hdpi', 162), ('xhdpi', 216), ('xxhdpi', 324), ('xxxhdpi', 432)):
    d = os.path.join(root, 'android/app/src/main/res/mipmap-' + name); os.makedirs(d, exist_ok=True)
    wide.resize((1200, 1200), Image.NEAREST).resize((px, px), Image.LANCZOS).save(os.path.join(d, 'ic_scene.png'), optimize=True)
os.makedirs(os.path.join(root, 'desktop'), exist_ok=True)
big = tight.resize((1504, 1504), Image.NEAREST)
big.resize((256, 256), Image.LANCZOS).save(os.path.join(root, 'desktop/icon.ico'), sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
big.resize((512, 512), Image.LANCZOS).save(os.path.join(root, 'desktop/icon.png'), optimize=True)
print('icons written')
