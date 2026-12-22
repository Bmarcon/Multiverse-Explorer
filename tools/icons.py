"""App icons for Android and Windows, cut from the title picture. Needs Pillow."""
import os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
t = Image.open(os.path.join(root, 'web/assets/bg/title.png')).convert('RGB')
# Android masks the outer sixth on every side, so its picture is cut wider than the Windows one.
wide, tight = t.crop((104, 0, 360, 256)), t.crop((146, 66, 334, 254))
for name, px in (('mdpi', 108), ('hdpi', 162), ('xhdpi', 216), ('xxhdpi', 324), ('xxxhdpi', 432)):
    d = os.path.join(root, 'android/app/src/main/res/mipmap-' + name); os.makedirs(d, exist_ok=True)
    wide.resize((1024, 1024), Image.NEAREST).resize((px, px), Image.LANCZOS).save(os.path.join(d, 'ic_scene.png'), optimize=True)
os.makedirs(os.path.join(root, 'desktop'), exist_ok=True)
big = tight.resize((1504, 1504), Image.NEAREST)
big.resize((256, 256), Image.LANCZOS).save(os.path.join(root, 'desktop/icon.ico'), sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
big.resize((512, 512), Image.LANCZOS).save(os.path.join(root, 'desktop/icon.png'), optimize=True)
print('icons written')
