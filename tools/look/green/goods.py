# Makes the market's heaps (src/look/green/goods.webp, goods-form.webp, goods.json) out of a painted sheet of goods and its height map.
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 --with scipy --with scikit-image tools/look/green/goods.py <folder with goods.png, depth.png> src/look/green
# Each of the 8 painted cells becomes a square of half a metre at life size that repeats on all sides. Round fruit is cut out
# whole, one by one, and piled up in three layers. Leaves and fish are laid from many turned pieces of their cell: the higher covers the lower.
# goods-form.webp: slopes to the right (red) and up (green), 128 is level; blue is the height. goods.json: the same height for the shape.
# The game loads goods.ktx2: after a change, tools/look/catalogue/compress.py <basisu> flip src/look/green/goods.webp makes it anew.
import base64, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, rotate
from skimage.feature import peak_local_max
from skimage.segmentation import watershed

src, out = Path(sys.argv[1]), Path(sys.argv[2])
T, CW, CH = 512, 384, 512
face, deep = Image.open(src / 'goods.png').convert('RGB'), Image.open(src / 'depth.png').convert('L')
# name, how many metres its cell is wide, and how high its pieces stand out in metres
KINDS = [('oranges', .25, .055), ('tomatoes', .2, .045), ('mangoes', .24, .055), ('greens', .3, .05), ('garlic', .19, .04), ('limes', .19, .042), ('melon', 0, 0), ('fish', .24, .022)]
sheet, form, heights, info = np.zeros((2 * T, 4 * T, 3), np.float32), np.zeros((2 * T, 4 * T, 3), np.float32), [], {}


def heap(a, d, wide, r, turns):
    """a square of T x T, laid from pieces of the painting a and its heights d"""
    w = round(wide / .5 * T); h = round(w * a.height / a.width)
    a, d = np.asarray(a.resize((w, h), Image.LANCZOS), np.float32), np.asarray(d.resize((w, h), Image.LANCZOS), np.float32) / 255
    lo, hi = np.percentile(d, [2, 99.5]); d = np.clip((d - lo) / (hi - lo), 0, 1.05)
    tile, high, best = np.zeros((T, T, 3), np.float32), np.zeros((T, T), np.float32), np.full((T, T), -9, np.float32)
    # a piece counts for less towards its own edge, so that its cut fruits go under the whole ones of the next
    yy, xx = np.mgrid[:h, :w]; edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (w * .24)
    own = d - 1.3 * np.clip(1 - edge, 0, 1) ** 1.5; cols, rows = int(np.ceil(T / (w * .55))), int(np.ceil(T / (h * .6)))
    for j in range(rows):
        for i in range(cols):
            x = int((i + (j % 2) * .5) * T / cols + r.uniform(-.06, .06) * w); y = int(j * T / rows + r.uniform(-.06, .06) * h)
            q = slice(None, None, -1 if turns and r.random() < .5 else 1), slice(None, None, -1 if r.random() < .5 else 1)
            A, D, O = a[q], d[q], own[q] + r.uniform(-.04, .04); iy, ix = (yy + y) % T, (xx + x) % T
            win = O > best[iy, ix]; iy, ix = iy[win], ix[win]; best[iy, ix] = O[win]; tile[iy, ix] = A[win]; high[iy, ix] = D[win]
    # where one fruit goes under another there is shade
    gap = np.clip(gaussian_filter(high, 9, mode='wrap') - high, 0, .5)
    return tile * (1 - gap * 1.1)[..., None], high


def single(a, d, wide):
    """the whole fruits of a cell: picture, height and outline of each"""
    w = round(wide / .5 * T); h = round(w * a.height / a.width)
    a, d = np.asarray(a.resize((w, h), Image.LANCZOS), np.float32), np.asarray(d.resize((w, h), Image.LANCZOS), np.float32) / 255
    s = gaussian_filter(d, w * .035); top = peak_local_max(s, min_distance=round(w * .09), threshold_abs=.42, exclude_border=False); seeds = np.zeros((h, w), int)
    for k, (y, x) in enumerate(top): seeds[y, x] = k + 1
    parts, out = watershed(-s, seeds, mask=d > .27), []
    for k in range(1, len(top) + 1):
        ys, xs = np.nonzero(parts == k)
        if len(ys) and ys.min() > 1 and xs.min() > 1 and ys.max() < h - 2 and xs.max() < w - 2: out.append((ys, xs))
    size = np.median([len(ys) for ys, _ in out]); found = []
    for ys, xs in out:
        if not size * .5 < len(ys) < size * 2.2: continue
        m = 6; y0, x0, y1, x1 = ys.min() - m, xs.min() - m, ys.max() + m, xs.max() + m; box = np.zeros((y1 - y0, x1 - x0), np.float32); box[ys - y0, xs - x0] = 1
        yy, xx = np.clip(np.mgrid[y0:y1, x0:x1], 0, [[[h - 1]], [[w - 1]]]); found.append((a[yy, xx], np.clip((d[yy, xx] - .25) / .7, 0, 1), np.clip((gaussian_filter(box, 1.1) - .45) * 3, 0, 1)))
    return found, np.sqrt(size * 1.27)


def pile(found, wide, r):
    """the same square, of whole fruits: three layers, those above in the gaps of those below"""
    tile, high = np.zeros((T, T, 3), np.float32) + 18, np.zeros((T, T), np.float32)
    for layer, (gap, foot, tall, light) in enumerate(((.8, 0, .55, .62), (.8, .12, .6, .8), (1.06, .42, .58, 1))):
        cols = max(2, round(T / (wide * gap))); rows = max(2, round(T / (wide * gap * .88)) // 2 * 2); spots = [((i + (j % 2) * .5 + layer * .37 + r.uniform(-.13, .13)) * T / cols, (j + layer * .5 + r.uniform(-.13, .13)) * T / rows) for j in range(rows) for i in range(cols)]
        last = -1
        for k in r.permutation(len(spots)):
            n = int(r.integers(len(found))); n = (n + 1) % len(found) if n == last else n; last = n; a, d, m = found[n]; turn = r.uniform(0, 360)
            a, d, m = (rotate(q, turn, reshape=True, order=1, mode='nearest') for q in (a, d, m)); m = m * (rotate(np.ones(found[n][1].shape), turn, reshape=True, order=1, mode='constant') > .99)
            H = foot + d * tall; y, x = int(spots[k][1] - m.shape[0] / 2), int(spots[k][0] - m.shape[1] / 2); yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]; iy, ix = (yy + y) % T, (xx + x) % T
            m = m * np.clip((H - high[iy, ix]) / .03 + .5, 0, 1); high[iy, ix] = high[iy, ix] * (1 - m) + H * m; tile[iy, ix] = tile[iy, ix] * (1 - m[..., None]) + a * light * r.uniform(.9, 1.06) * m[..., None]
    gap = np.clip(gaussian_filter(high, wide * .16, mode='wrap') - high, 0, .5); return tile * np.clip(1 - gap * 1.5, .3, 1)[..., None], high


ROUND = ('oranges', 'tomatoes', 'mangoes', 'limes')
for n, (name, wide, up) in enumerate(KINDS):
    x, y = n % 4, n // 4; box = (x * CW + 3, y * CH + 3, x * CW + CW - 3, y * CH + CH - 3); a, d = face.crop(box), deep.crop(box)
    if name in ROUND: found, size = single(a, d, wide); print(name, len(found), 'whole ones, %.0f mm' % (size / T * 500)); tile, high = pile(found, size, np.random.default_rng(n + 5))
    elif wide: tile, high = heap(a, d, wide, np.random.default_rng(n + 5), name not in ('greens', 'fish'))
    else: tile, high = np.asarray(a.resize((T, T), Image.LANCZOS), np.float32), np.full((T, T), .5, np.float32)
    # slopes: of the heights in metres, with the painting's own grain for what the map leaves out
    grain = tile @ np.array((.3, .59, .11)); grain = (grain - gaussian_filter(grain, 4, mode='wrap')) / 255
    m = gaussian_filter(high, 1.4, mode='wrap') * up + gaussian_filter(grain, .7, mode='wrap') * .004; step = .5 / T
    sx, sy = (np.roll(m, -1, 1) - np.roll(m, 1, 1)) / (2 * step), -(np.roll(m, -1, 0) - np.roll(m, 1, 0)) / (2 * step)
    steep = np.hypot(sx, sy); hold = np.tanh(steep / 1.5) * 1.5 / np.maximum(steep, 1e-4)
    at = np.s_[y * T:y * T + T, x * T:x * T + T]; sheet[at] = tile; form[at] = np.dstack([sx * hold / 1.6 * 127 + 128, sy * hold / 1.6 * 127 + 128, high * 240])
    info[name] = {'at': [x / 4, (1 - y) / 2], 'high': up, 'form': len(heights) if wide else -1, 'mean': [round(float(v), 3) for v in tile.mean((0, 1)) / 255]}
    if wide:  # rows from the bottom up, as the sheet counts
        heights.append(np.clip(gaussian_filter(high, 3, mode='wrap')[4::8, 4::8] * 240, 0, 255).astype(np.uint8)[::-1].tobytes())

Image.fromarray(np.clip(sheet, 0, 255).astype(np.uint8)).save(out / 'goods.webp', quality=76, method=6)
Image.fromarray(np.clip(form, 0, 255).astype(np.uint8)).resize((2 * T, T), Image.LANCZOS).save(out / 'goods-form.webp', quality=82, method=6)
(out / 'goods.json').write_text(json.dumps({'side': .5, 'n': 64, 'kinds': info, 'out': [base64.b64encode(h).decode() for h in heights]}, indent=0) + '\n')
print(*(f'{q} {(out / q).stat().st_size // 1024} KB' for q in ['goods.webp', 'goods-form.webp', 'goods.json']))
