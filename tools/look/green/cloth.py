#!/usr/bin/env python3
# From a painted sheet of twelve pieces of washing on blue to what the game loads (row L12):
#   uv run --with numpy==2.5.5 --with pillow==13.0.0 --with scipy tools/look/green/cloth.py <cloth.png> src/look/green
# cloth.webp: 1,024 x 768, each piece in a cell of 256, its colour bled out past its edge. cloth.json: where each lies, how wide it
# is for its height, and two meshes inside its own outline, a fine one that can fold and a coarse one for far away.
# The game loads cloth.ktx2: after a change, tools/look/catalogue/compress.py <basisu> flip src/look/green/cloth.webp makes it anew.
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import ConvexHull, Delaunay

NAMES = ['shirt', 'check', 'vest', 'blouse', 'trousers', 'dress', 'shorts', 'black', 'sheet', 'towel', 'quilt', 'jacket']
CELL, W, H, FULL = 256, 1024, 768, 240
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
h, w, _ = src.shape
out = np.zeros((H, W, 3))
pieces = {}


def mesh(m, step):
    """points and triangles inside the outline of `m`, about `step` of its longer side apart"""
    hh, ww = m.shape
    s = step * max(hh, ww)
    m = ndimage.binary_erosion(np.pad(m, 1), iterations=2)[1:-1, 1:-1]
    ys, xs = np.where(m & ~ndimage.binary_erosion(m))
    edge = np.stack([xs, ys], 1).astype(float)
    hull = edge[ConvexHull(edge).vertices]
    picked = []
    # corners first (they lie farthest from the middle), then the rest of the edge
    middle = edge.mean(0)
    order = [*sorted(hull.tolist(), key=lambda p: -np.hypot(*(np.array(p) - middle))), *edge[np.lexsort((edge[:, 0], edge[:, 1]))].tolist()]
    for p in order:
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > (s * .8) ** 2 for q in picked):
            picked.append(p)
    deep = ndimage.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]
    for j, y in enumerate(np.arange(s / 2, hh, s * .9)):
        for x in np.arange(s / 2 + (j % 2) * s / 2, ww, s):
            if deep[int(y), int(x)] > s * .5:
                picked.append([x, y])
    p = np.array(picked)
    near = ndimage.binary_dilation(m, iterations=max(2, int(s * .12)))
    keep = []
    for t in Delaunay(p).simplices:
        a, b, c = p[t]
        tests = [(a + b + c) / 3, (a + b) / 2, (b + c) / 2, (c + a) / 2, (a * 2 + b + c) / 4, (a + b * 2 + c) / 4, (a + b + c * 2) / 4]
        if sum(near[min(hh - 1, int(y)), min(ww - 1, int(x))] for x, y in tests) >= 6:
            u, v = b - a, c - a
            keep.append([int(k) for k in (t if u[0] * v[1] - u[1] * v[0] < 0 else t[[0, 2, 1]])])
    used = sorted({k for t in keep for k in t})
    at = {k: i for i, k in enumerate(used)}
    return {'p': [round(float(c), 3) for k in used for c in (p[k][0] / ww, 1 - p[k][1] / hh)], 't': [at[k] for t in keep for k in t]}


for i, name in enumerate(NAMES):
    c, r = i % 4, i // 4
    a = src[r * h // 3:(r + 1) * h // 3, c * w // 4:(c + 1) * w // 4]
    # (blue cloth is never as pure a blue as the ground it lies on)
    m = ~((a[..., 2] > 190) & (a[..., 0] < 70) & (a[..., 1] < 70))
    lab, n = ndimage.label(ndimage.binary_opening(m, iterations=1))
    m = ndimage.binary_fill_holes(lab == 1 + np.argmax(ndimage.sum(m, lab, range(1, n + 1)))) & m
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    a, m = a[y0:y1, x0:x1], m[y0:y1, x0:x1]
    hh, ww = m.shape
    k = FULL / max(hh, ww)
    size = (round(ww * k), round(hh * k))
    pad = int(np.ceil(CELL / k)) + 8
    core = np.pad(ndimage.binary_erosion(m, iterations=2), pad)
    b = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
    near = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    b = b[near[0], near[1]]
    big = np.asarray(Image.fromarray(b.astype(np.uint8)).resize((round(b.shape[1] * k), round(b.shape[0] * k)), Image.LANCZOS))
    p, left, top = round(pad * k), (CELL - size[0]) // 2, (CELL - size[1]) // 2
    out[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = big[p - top:p - top + CELL, p - left:p - left + CELL]
    cell = [(c * CELL + left) / W, 1 - (r * CELL + top + size[1]) / H, size[0] / W, size[1] / H]
    pieces[name] = {'cell': [round(t, 5) for t in cell], 'wide': round(ww / hh, 4), 'top': [round(1 - float(np.where(m[:, min(ww - 1, max(0, int(u * (ww - 1))))])[0].min()) / hh, 3) for u in np.linspace(.02, .98, 13)], 'near': mesh(m, .085), 'far': mesh(m, .26)}
out[:8, :8] = 255
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(f'{sys.argv[2]}/cloth.webp', quality=88, method=6)
with open(f'{sys.argv[2]}/cloth.json', 'w') as file:
    json.dump({'plain': [4 / W, 1 - 4 / H], 'pieces': pieces}, file, separators=(',', ':'))
for name, q in pieces.items():
    print(name, q['wide'], len(q['near']['t']) // 3, len(q['far']['t']) // 3)
