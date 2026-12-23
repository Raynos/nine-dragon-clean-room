#!/usr/bin/env python3
# From a painted sheet of twelve leaves on blue to what the game loads (row L12):
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 --with scipy tools/look/green/cut.py <leaves.png> src/look/green
# leaves.webp: 1,024 x 768, each leaf upright in a cell of 256, its colour bled out past its edge, so that no blue shows and no
# see-through picture is needed. leaves.json: where each lies, and its outline from stem to tip, for the mesh.
# The game loads leaves.ktx2: after a change, tools/look/catalogue/compress.py <basisu> flip src/look/green/leaves.webp makes it anew.
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage

NAMES = ['pothos', 'young', 'old', 'rubber', 'small', 'long', 'heart', 'ivy', 'bract', 'pale', 'dry', 'yellow']
UPSIDE = {'heart'}  # painted with its tip down
F = [0, .06, .16, .3, .45, .6, .75, .89, 1]
CELL, W, H, FULL = 256, 1024, 768, 236
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
h, w, _ = src.shape
out = np.zeros((H, W, 3))
leaves = {}


def lowest(half, off):
    """the lowest point of one side of a leaf, in heights of the leaf"""
    y, x = np.where(half)
    return float((x[y == y.min()].mean() + off) / hh), float(y.min() / hh)


for i, name in enumerate(NAMES):
    c, r = i % 4, i // 4
    a = src[r * h // 3:(r + 1) * h // 3, c * w // 4:(c + 1) * w // 4]
    m = ~((a[..., 2] > 130) & (a[..., 0] < 110) & (a[..., 1] < 110) & (a[..., 2] - np.maximum(a[..., 0], a[..., 1]) > 60))
    lab, n = ndimage.label(m)
    m = lab == 1 + np.argmax(ndimage.sum(m, lab, range(1, n + 1)))
    if name in UPSIDE:
        a, m = a[::-1], m[::-1]
    # where the painted stem ends, so that the fold runs along the painted rib
    end = np.where(m)[0].max() - 2
    stalk = np.where(m[end])[0].mean()
    if name == 'ivy':  # its stem hangs down between two lobes: what is thin there goes
        thin = m & ~ndimage.binary_opening(m, np.ones((1, 15)))
        thin[:, :int(stalk) - 14] = thin[:, int(stalk) + 14:] = thin[:len(m) * 6 // 10] = False
        lab, n = ndimage.label(m & ~thin)
        m = lab == 1 + np.argmax(ndimage.sum(m, lab, range(1, n + 1)))
    # the stem comes off where the leaf is still thinner than a tenth of its width
    wide = m.sum(1)
    m = m.copy()
    m[np.where(wide > .1 * wide.max())[0][-1] + 1:] = False
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    a, m = a[y0:y1, x0:x1], m[y0:y1, x0:x1]
    hh, ww = m.shape
    k = FULL / max(hh, ww)
    size = (round(ww * k), round(hh * k))
    # colour from three points inside the edge, bled outwards over the whole cell
    pad = int(np.ceil(CELL / k)) + 8
    core = np.pad(ndimage.binary_erosion(m, iterations=3), pad)
    a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
    near = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    a = a[near[0], near[1]]
    big = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((round(a.shape[1] * k), round(a.shape[0] * k)), Image.LANCZOS))
    p, left, top = round(pad * k), (CELL - size[0]) // 2, (CELL - size[1]) // 2
    out[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = big[p - top:p - top + CELL, p - left:p - left + CELL]
    # the outline, in heights of the leaf from its lowest point
    q = m[::-1]
    row = lambda v: q[min(hh - 1, max(0, int(round(v * (hh - 1)))))]
    tip = np.where(row(.985))[0].mean() / hh
    # a heart's stem meets it above its two lobes: the first row that is whole across the middle
    whole = [j for j in range(hh // 2) if q[j, 2 * ww // 5:3 * ww // 5].all()]
    foot = whole[0] / hh if name in UPSIDE or name == 'ivy' else 0.0
    stem = (.5 * ww if name in UPSIDE else stalk - x0) / hh
    table = []
    for f in F:
        v = foot + (1 - foot) * f
        x = np.where(row(min(v, .985)))[0]
        mid = stem + (tip - stem) * f
        table.append([round(float(t), 4) for t in (v, min(mid, x.min() / hh + .012), mid, max(mid, x.max() / hh - .012))])
    s = max(1, int(stem * hh))
    l, rr = lowest(q[:, :s], 0), lowest(q[:, s:], s)
    lobes = [l[0], l[1] + .012, rr[0], rr[1] + .012] if foot else [table[0][1], table[0][0], table[0][3], table[0][0]]
    cell = [(c * CELL + left) / W, 1 - (r * CELL + top + size[1]) / H, size[0] / W, size[1] / H]
    leaves[name] = {'cell': [round(t, 5) for t in cell], 'rows': table, 'lobes': [round(float(t), 4) for t in lobes]}
# a white corner, for stems: there the tint is the whole colour
out[:8, :8] = 255
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(f'{sys.argv[2]}/leaves.webp', quality=90, method=6)
with open(f'{sys.argv[2]}/leaves.json', 'w') as file:
    json.dump({'shape': H / W, 'plain': [4 / W, 1 - 4 / H], 'leaves': leaves}, file, separators=(',', ':'))
for name, leaf in leaves.items():
    print(name, leaf['rows'][0], leaf['rows'][3], leaf['lobes'])
