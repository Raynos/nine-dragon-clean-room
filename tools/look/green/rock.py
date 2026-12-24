# Makes the gorge's rock (src/look/green/rock.webp, rock-form.webp, rock-form.json) out of two painted walls and their depth maps.
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 --with scipy tools/look/green/rock.py <folder with face, depth, face2, depth2 .png> src/look/green
# The sheet is 14 m wide and repeats sideways. Its upper half is the top of the wall with roots and leaves, its lower half the bare
# wall below, which repeats downwards too. The pictures are joined along the line where they differ least, never by a straight cut.
# rock-form.webp: slopes to the right (red) and down (green), 128 is level; blue is how wet it is. rock-form.json: how far it stands out.
# The game loads rock.ktx2 and rock-form.ktx2: after a change, tools/look/catalogue/compress.py <basisu> flip src/look/green/rock.webp src/look/green/rock-form.webp makes them anew.
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

src, out = Path(sys.argv[1]), Path(sys.argv[2])
W, H, SIDE, LAP = 1586, 992, 186, 128  # one picture, and how much of it lies over the next one
def load(face, depth):
    f = np.asarray(Image.open(src / face).convert('RGB').resize((W, H), Image.LANCZOS), np.float32); d = np.asarray(Image.open(src / depth).convert('L').resize((W, H), Image.LANCZOS), np.float32)
    return np.dstack([f, d])
def cut(a, b):
    """Lay strip b over the end of strip a (both rows x lap x 4), along the way from top to bottom where they differ least: 0 is a, 1 is b"""
    e = gaussian_filter((np.abs(a - b) * (1, 1, 1, 1.4)).sum(2), 1.5); n, w = e.shape; best = e.copy()
    e += 60 * np.abs(np.linspace(-1, 1, w)) ** 6; best[0] = e[0]
    for y in range(1, n): p = np.pad(best[y - 1], 1, constant_values=1e9); best[y] = e[y] + np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    at = np.zeros(n, int); at[-1] = best[-1].argmin()
    for y in range(n - 2, -1, -1): lo = max(0, at[y + 1] - 1); at[y] = lo + best[y, lo:at[y + 1] + 2].argmin()
    m = (np.arange(w)[None] > at[:, None]).astype(np.float32); return gaussian_filter(m, 1.6)[..., None]
def round_side(p):  # the right end goes over into the left end
    a, b = p[:, -SIDE:], p[:, :SIDE]; m = cut(a, b); q = p[:, SIDE:].copy(); q[:, -SIDE:] = a * (1 - m) + b * m; return q
def under(p, q):  # q goes on below p
    a, b = p[-LAP:].swapaxes(0, 1), q[:LAP].swapaxes(0, 1); m = cut(a, b); return np.concatenate([p[:-LAP], (a * (1 - m) + b * m).swapaxes(0, 1), q[LAP:]])

one, two = load('face.png', 'depth.png'), load('face2.png', 'depth2.png')
for k in range(3): two[..., k] *= one[H // 2:, :, k].mean() / two[..., k].mean() * .5 + .5
two[..., 3] += one[H // 2:, :, 3].mean() - two[..., 3].mean()
one, two = round_side(one), round_side(two)
# the lower one goes over into itself, and the upper one into the lower: both end on the same rows of it
# (rows: the top, where it goes over into the loop, the loop from there on, and its beginning at the very end: what follows then is row H again)
loop = under(two, two)[H - LAP:2 * (H - LAP)]; both = under(one, two); own = np.linspace(0, 1, LAP)[:, None, None] ** .5
sheet = np.concatenate([both[:H - LAP], both[H - LAP:H] * (1 - own) + loop[:LAP] * own, loop[LAP:], loop[:LAP]])
rows, cols = sheet.shape[:2]; print('sheet', cols, rows)
size = (1280, 1600); face, deep = np.clip(sheet[..., :3], 0, 255), sheet[..., 3] / 255
Image.fromarray(face.astype(np.uint8)).resize(size, Image.LANCZOS).save(out / 'rock.webp', quality=74, method=6)

# slopes: of the depth map, with the painting's own grain for what the map leaves out. One step of grey is 6 mm here
metres = 14 / cols; grain = face @ np.array((.3, .59, .11)); grain = (grain - gaussian_filter(grain, 5, mode='wrap')) / 255
high = gaussian_filter(deep, 1.0, mode='wrap') * 1.1 + gaussian_filter(grain, .7, mode='wrap') * .05
sx = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) / (2 * metres); sy = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) / (2 * metres); steep = np.hypot(sx, sy); hold = np.tanh(steep / 1.6) * 1.6 / np.maximum(steep, 1e-4); sx *= hold; sy *= hold
# wet: dark or rust-brown, not green, and drawn out from top to bottom (what is dark and lies level is only the shade of a ledge)
light = gaussian_filter(face @ np.array((.3, .59, .11)), 3, mode='wrap'); green = gaussian_filter(face[..., 1] - face[..., 0], 5, mode='wrap'); rust = gaussian_filter(face[..., 0] - face[..., 2], 4, mode='wrap')
dark = np.maximum(np.clip((74 - light) / 30, 0, 1), np.clip((rust - 40) / 25, 0, 1)) * np.clip(1 - green / 12, 0, 1); run = gaussian_filter(dark, (70, 5), mode='wrap')
wet = np.clip((run - .36) / .16, 0, 1) * np.clip(.35 + dark, 0, 1); print('wet: %.1f in 100' % (100 * (wet > .5).mean()))
form = np.dstack([sx / 1.7 * 127 + 128, sy / 1.7 * 127 + 128, wet * 255]); Image.fromarray(np.clip(form, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(out / 'rock-form.webp', quality=80, method=6)

assert rows == 58 * 32
# how far it stands out, for the shape: a number every 25 cm along and 32 cm down, 0 to 99. Leaves and thin roots are not rock
rock = gaussian_filter(np.minimum(deep, gaussian_filter(deep, 14, mode='wrap') + .12), 7, mode='wrap'); nx, ny = 56, 59; # (a row every 32 points: the 31st is where the loop begins, the last is the same again)
lo, hi = np.percentile(rock, [1, 99]); px = ((np.arange(nx) + .5) / nx * cols).astype(int); py = np.arange(ny) * 32; py[-1] = H
grid = np.clip((rock[np.ix_(py, px)] - lo) / (hi - lo) * 99, 0, 99).round().astype(int); (out / 'rock-form.json').write_text(json.dumps({'wide': 14, 'high': round(rows * metres, 3), 'half': 31 / 58, 'nx': nx, 'ny': ny, 'out': [' '.join(map(str, r)) for r in grid]}, indent=0) + '\n')
print(*(f'{q} {(out / q).stat().st_size // 1024} KB' for q in ['rock.webp', 'rock-form.webp', 'rock-form.json']))
