# Makes the awnings' two sheets (src/look/green/awnings.webp and creases.webp) out of four painted cloths.
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 --with scipy tools/look/green/awnings.py <folder with red, teal, rose, side .png> src/look/green
# awnings.webp: 2048 x 1536, four cloths of 1024 x 768: red | teal over rose | side. Each has its seam over the bar at 85% of its height.
# creases.webp: 512 x 512, repeats every 2 m: how the cloth's small creases slope, along (red) and down (green), 128 is level, and how far they stand out from what is within 3 cm (blue).
# The game loads awnings.ktx2: after a change, tools/look/catalogue/compress.py <basisu> flip src/look/green/awnings.webp makes it anew.
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, out = Path(sys.argv[1]), Path(sys.argv[2])
W, H, SEAM = 1024, 768, .85
# where the painter put the seam, in parts of the height; what turns his yellow cream into chalk; and what the dyed stripes are
# multiplied with, as the street's sun bleaches them: crimson, turquoise, dusty pink
CLOTHS = {'red': (.848, (.92, 1.0, 1.1), (1.04, .74, .8)), 'teal': (.857, (.95, 1.0, 1.14), (.68, .93, .9)), 'rose': (.848, (1.0, 1.02, 1.1), (1.0, .86, .92)), 'side': (.853, (.98, .96, .98), None)}
sheet = Image.new('RGB', (2 * W, 2 * H))
for i, (name, (seam, gain, dye)) in enumerate(CLOTHS.items()):
    a = Image.open(src / f'{name}.png').convert('RGB'); w, h = a.size; cut = round(h * seam); edge = round(H * SEAM)
    tile = Image.new('RGB', (W, H)); tile.paste(a.crop((0, 0, w, cut)).resize((W, edge), Image.LANCZOS), (0, 0)); tile.paste(a.crop((0, cut, w, h)).resize((W, H - edge), Image.LANCZOS), (0, edge))
    # (the painter's threads would be 2 cm thick on a cloth of 3.9 m: they go, the chips and scratches stay)
    p = np.asarray(tile, np.float32); soft = np.dstack([gaussian_filter(p[..., k], 1.6) for k in range(3)]); rest = p - soft; p = (soft + rest * np.clip((np.abs(rest) - 14) / 22, .12, 1)) * np.array(gain, np.float32)
    if dye: chroma = np.clip(((p[..., 2] - p[..., 0] + 14) / 34 if name == 'teal' else (p.max(2) - p.min(2) - 58) / 55), 0, 1)[..., None]; p = p * (1 - chroma + chroma * np.array(dye, np.float32))
    else: p = p + np.clip(rest.max(2) - 9, 0, 40)[..., None] * np.array((2.2, 2.1, 1.8), np.float32) # (its pale scratches, clearer)
    if not dye: # and long pale runs, where water has washed the dye out from top to bottom
        dice = np.random.default_rng(5); y = np.arange(H); x = np.arange(W)
        for _ in range(26): at = dice.uniform(0, W) + np.cumsum(gaussian_filter(dice.standard_normal(H), 30)) * .5; w = dice.uniform(1.5, 9); k = dice.uniform(12, 46) * np.clip(gaussian_filter(dice.standard_normal(H), 60) * 9 + .7, 0, 1); p += (k[:, None] * np.exp(-((x[None] - at[:, None]) / w) ** 2))[..., None] * np.array((.92, 1, .94), np.float32)
    sheet.paste(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)), (W * (i % 2), H * (i // 2)))
sheet.save(out / 'awnings.webp', quality=66, method=6)

# creases: a net of lines pressed in, as in cloth that was folded away wet, and single sharp ones, most of them across the stripes
N, METRES = 512, 2.0
rng = np.random.default_rng(11); f = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(f, f)
def waves(size, stretch=1.0):  # smooth noise that repeats, its waves about `size` metres
    k = METRES / size; q = np.hypot(fx * stretch, fy / stretch); band = np.exp(-((q - k) / (k * .35)) ** 2)
    n = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * band)); return n / n.std()
net = sum(a * np.abs(waves(s, st)) for s, a, st in [(.55, 1.0, .8), (.28, .55, .75), (.14, .26, .85), (.07, .1, 1)])
lines = np.zeros((N, N)); yy, xx = np.mgrid[0:N, 0:N] / N * METRES
for _ in range(190):
    x, y = rng.uniform(0, METRES, 2); a = rng.normal(0, .45); L = rng.uniform(.05, .35) / 2; w = rng.uniform(.005, .016)
    dx = (xx - x + METRES / 2) % METRES - METRES / 2; dy = (yy - y + METRES / 2) % METRES - METRES / 2
    along = dx * np.cos(a) + dy * np.sin(a); across = -dx * np.sin(a) + dy * np.cos(a) + .02 * np.sin(along * 14 + x * 9)
    lines += rng.choice([-1, -1, 1]) * w * np.exp(-(across / w) ** 2) * np.clip(1 - (along / L) ** 2, 0, 1)
high = gaussian_filter(net, .8, mode='wrap') * .0085 + lines * .42
fine = high - gaussian_filter(high, 7, mode='wrap'); fine = np.clip(.5 + fine / (np.percentile(np.abs(fine), 97) * 2), 0, 1)
step = METRES / N; sx = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) / (2 * step); sy = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) / (2 * step)
print('slopes, degrees: half under %.1f, 95 in 100 under %.1f' % tuple(np.degrees(np.arctan(np.percentile(np.hypot(sx, sy), [50, 95])))))
Image.fromarray(np.dstack([np.clip(sx * 127 / .6 + 128, 0, 255), np.clip(sy * 127 / .6 + 128, 0, 255), fine * 255]).astype(np.uint8)).save(out / 'creases.webp', quality=90, method=6)
print(*(f'{q.name} {q.stat().st_size // 1024} KB' for q in [out / 'awnings.webp', out / 'creases.webp']))
