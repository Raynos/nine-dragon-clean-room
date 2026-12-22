# Makes the sheet that ages the awnings (src/look/green/wear.webp) out of one painted piece of old plain canvas.
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 tools/look/green/wear.py <folder with wear.png> src/look/green
# 1024 x 680 for 4 x 2.7 m. Its alpha is full where a patch is sewn on, and half everywhere else. It prints its mean colour for leaf-material.ts.
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = Path(sys.argv[1]), Path(sys.argv[2])
# the corners of the three patches in the painting, in parts of its width and height
PATCHES = [[(.272, .09), (.384, .115), (.368, .287), (.252, .266)], [(.081, .735), (.177, .724), (.178, .866), (.082, .873)], [(.798, .701), (.904, .672), (.924, .825), (.812, .859)]]
a = Image.open(src / 'wear.png').convert('RGB').resize((1024, 680), Image.LANCZOS); W, H = a.size
mask = Image.new('L', (W * 2, H * 2), 128); d = ImageDraw.Draw(mask)
for q in PATCHES: d.polygon([(x * W * 2, y * H * 2) for x, y in q], fill=255)
rgba = a.copy(); rgba.putalpha(mask.resize((W, H), Image.LANCZOS)); rgba.save(out / 'wear.webp', quality=72, method=6, exact=True)
p = np.asarray(a, np.float32) / 255; lin = np.where(p <= .04045, p / 12.92, ((p + .055) / 1.055) ** 2.4)
print('mean, linear:', *(round(float(v), 3) for v in lin.reshape(-1, 3).mean(0)), f"{(out / 'wear.webp').stat().st_size // 1024} KB")
