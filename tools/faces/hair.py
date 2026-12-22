"""Grow the hair: brows, beard and lashes hair by hair, and wet locks that fall and slide over the head.

    python tools/faces/hair.py people/x.json WORK x

Reads WORK/out/x-fit.npz and what paint.py wrote. Writes WORK/out/x/hair.npz: flat strips, each with a place across
(u) and along (v), a column of the lock picture, a shade, and the skin point its root rides on.
Brow and beard hairs stand where the painting has them, so the face keeps its own pattern.
"""
import json
import os
import sys

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from mesh import behind, ears, swept, load, normals, sample, weld
from shape import LINES, Head, at  # noqa: F401  (the slits are in the order of LINES)

person, work, name = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
z, k = np.load(f'{work}/out/{name}-fit.npz'), np.load(f'{work}/out/{name}/skin.npz')
P, T, UV = z['pos'], k['tri'], k['uv']
N = normals(P, z['tri'], weld(P))
colour, mask = load(f'{work}/out/{name}/color.png'), load(f'{work}/out/{name}/mask.png')
S = colour.shape[0]
eyes = z['eyes']
rng = np.random.default_rng(11)
used = np.unique(T)
tree = cKDTree(P[used])
SOLID = 7  # the picture's last column is one plain hair
strips = []


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


def push(q, off):
    """keep points `off` outside the skin"""
    d, i = tree.query(q)
    i = used[i]
    s = ((q - P[i]) * N[i]).sum(1)
    near = d < 40
    return q + N[i] * np.where(near, np.maximum(off - s, 0), 0)[:, None], N[i]


def grow(root, way, length, wide, column, rings=8, tip=.15, shade=None, **how):
    """one strip from each root"""
    L, F, ids = fall(root, way, length, rings, **how)
    lay(L, F, np.broadcast_to(wide, len(root)).astype(float), column, tip, shade, ids)


def bundle(root, way, length, wide, each, rings=12, loose=1.6, sway=4., tight=.30, stray_=.25, **how):
    """wet hair: hairs that start apart, run together into one strand, and part again at the tip. `tight`: how thick the strand (mm)"""
    L, F, ids = fall(root, way, length, rings, **how)
    n = len(root)
    v = np.linspace(0, 1, rings + 1)[None, None, :, None]
    apart = rng.normal(0, 1, (n, each, 1, 3)) * [1, .4, 1]
    stray = rng.normal(0, 1, (n, each, 1, 3)) * (rng.random((n, each, 1, 1)) < stray_)
    shape = (1 - v) ** 2 * loose + .30 + .9 * loose * np.clip((v - .6) / .4, 0, 1) ** 1.5 if np.isscalar(tight) else np.clip(1 - v / .35, 0, 1) ** 2 * loose + tight + .35 * loose * np.clip((v - .82) / .18, 0, 1) ** 1.5
    turn_ = rng.uniform(4, 9, (n, 1, 1, 3))
    wave = (np.sin(v * turn_ + rng.uniform(0, 6, (n, 1, 1, 3))) + (.35 if np.isscalar(tight) else .06) * np.sin(v * turn_ * 2.1 + rng.uniform(0, 6, (n, each, 1, 3)))) * [1, .2, 1]
    M = L[:, None] + apart * shape + wave * v ** 1.2 * sway + stray * v ** 1.5 * 9
    M[:, :, :, 1] += (rng.uniform(0, .25, (n, each, 1)) * length[:, None, None] * v[..., 0])
    lay(M.reshape(-1, rings + 1, 3), np.repeat(F, each, 0), rng.uniform(*wide, n * each), SOLID, .25, np.clip(np.repeat(rng.random(n), each) * .7 + rng.random(n * each) * .3, 0, 1), np.repeat(ids, each))


def fall(root, way, length, rings, gravity=.0, stiff=1., off=.6, curl=0., wander=0., lift=0., pull=None):
    """the line of each lock: every step bends toward gravity, wanders a little, and stays outside the head"""
    n = len(root)
    length = np.broadcast_to(length, n).astype(float)
    off = np.broadcast_to(off, n).astype(float)
    ids = used[tree.query(root)[1]]
    out = N[ids]
    d = unit(way * np.cos(lift) + out * np.sin(lift))
    p, line, face = root.copy(), [root.copy()], [out]
    phase, turn_ = rng.uniform(0, 6.28, (n, 3)), rng.uniform(.6, 1.6, (n, 3))
    many = rings * 3
    for s in range(1, many + 1):
        t = s / many
        g = np.array([0, -1., 0])
        d = unit(d + (g * gravity * np.sqrt(t) + wander * np.sin(phase + turn_ * t * 7) - out * curl) / many * 3 * (1 / stiff))
        if pull is not None:
            d = unit(d + pull(p, t) / many * 3)
        q = p + d * (length / many)[:, None]
        q, out = push(q, off * min(1, .25 + t * 4))
        d = unit(q - p)
        p = q
        if s % 3 == 0:
            line.append(p.copy())
            face.append(out)
    return np.stack(line, 1), np.stack(face, 1), ids


def lay(L, F, wide, column, tip, shade, ids, turned=.35):
    """flat strips along those lines, lying on the head"""
    if L.shape[1] > 9:  # wet hair has no corners
        L = L.copy()
        for _ in range(3):
            L[:, 1:-1] = L[:, 1:-1] * .5 + (L[:, :-2] + L[:, 2:]) * .25
    n, rings = len(L), L.shape[1] - 1
    along = unit(np.gradient(L, axis=1))
    side = unit(np.cross(along, F))
    twist = rng.normal(0, turned, n)[:, None, None]
    side = side * np.cos(twist) + unit(np.cross(side, along)) * np.sin(twist)
    v = np.linspace(0, 1, rings + 1)
    half = wide[:, None] / 2 * np.where(v < .15, .55 + 3 * v, 1) * (1 - (1 - tip) * np.clip((v - .3) / .7, 0, 1) ** 1.6)
    add(L, side, half, along, unit(np.cross(side, along)), v, column, shade, ids)


def add(L, side, half, along, out, v, column, shade, ids):
    n, r = L.shape[:2]
    pos = np.stack([L - side * half[..., None], L + side * half[..., None]], 2)
    i = np.arange(r - 1)[None, :] * 2 + np.arange(n)[:, None] * 2 * r
    quad = np.stack([i, i + 1, i + 2, i + 1, i + 3, i + 2], -1).reshape(-1, 3)
    both = lambda a: np.repeat(a[:, :, None], 2, 2)
    out = np.where((out * N[ids][:, None]).sum(-1, keepdims=True) < -.2, -out, out)
    column = np.broadcast_to(column, n)
    shade = rng.random(n) if shade is None else np.broadcast_to(shade, n)
    strips.append(dict(many=np.stack([np.arange(n) * 2 * r, np.full(n, r)], 1),
        pos=pos.reshape(-1, 3), nrm=both(out).reshape(-1, 3), tan=both(along).reshape(-1, 3), tri=quad,
        uv=np.stack([np.broadcast_to([0., 1.], (n, r, 2)), np.broadcast_to(v[None, :, None], (n, r, 2))], -1).reshape(-1, 2),
        kind=np.repeat(np.stack([column, shade], 1), 2 * r, 0), root=np.repeat(ids, 2 * r)))
    print(f'{n:5} strips, {len(quad):6} triangles')


# ---- brows and beard: many tries over the face, kept where the painting is dark
def roots(per_mm, where):
    a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
    c = P[T].mean(1)
    a = a * where(c)
    t = np.repeat(np.arange(len(T)), rng.poisson(a * per_mm))
    b = rng.dirichlet([1, 1, 1], len(t))
    return (P[T[t]] * b[..., None]).sum(1), sample(soft, (UV[T[t]] * b[..., None]).sum(1) * S)


light = np.log((colour @ [.3, .59, .11]).clip(.004))
dark = np.clip((gaussian_filter(light, 30) - light - .22) / .5, 0, 1)
soft = gaussian_filter(dark.astype(np.float32), 2.2)
brow_y = eyes[:, 1].mean() + person.get('brow', 17)
box = lambda x0, x1, y0, y1: (lambda c: (np.abs(c[:, 0]) > x0) & (np.abs(c[:, 0]) < x1) & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > -45))
hairs = person.get('hairs', {})

p, w = roots(hairs.get('brows', 3.), box(6, 62, brow_y - 13, brow_y + 14))
p = p[rng.random(len(p)) < w * 1.5]
if len(p):
    t = np.clip((np.abs(p[:, 0]) - 12) / 40, 0, 1)
    way = np.stack([np.sign(p[:, 0]) * (.35 + 1.1 * t), 1.0 - 1.35 * t, t * 0], 1) + rng.normal(0, .16, (len(p), 3))
    grow(p, unit(way), rng.uniform(4., 7.5, len(p)) * hairs.get('brow length', 1), rng.uniform(.10, .17, len(p)) * hairs.get('brow width', 1), SOLID, 2, off=.12, lift=.22, curl=.35, tip=.1)
if hairs.get('beard'):
    lip = at((z['pin_tri'], z['pin_bary']), P)
    seam, nose, chin = lip[13], lip[2], lip[152]
    p, w = roots(hairs['beard'], lambda c: (c[:, 1] < nose[1] - 1) & (c[:, 1] > chin[1] - 6) & (np.abs(c[:, 0]) < 44) & (c[:, 2] > -35))
    p, w = p[(k_ := rng.random(len(p)) < w * 1.4)], w[k_]
    over = p[:, 1] > seam[1] - 1
    x = p[:, 0] - seam[0]
    way = np.where(over[:, None], np.stack([np.sign(x) * (.3 + np.abs(x) * .035), -.9 + 0 * x, 0 * x], 1), np.stack([x * .02, -1 + 0 * x, .3 + 0 * x], 1))
    keep = ~((np.abs(p[:, 1] - seam[1]) < 7.5) & (np.abs(x) < 23))
    p, way, over = p[keep], way[keep], over[keep]
    grow(p, unit(way + rng.normal(0, .2, p.shape)), np.where(over, rng.uniform(3.2, 6.5, len(p)), rng.uniform(3, 7.5, len(p))), rng.uniform(.09, .15, len(p)), SOLID, 2, off=.12, lift=.42, curl=.5, tip=.1)

# ---- lashes, on the very edge of the lids
for eye in range(2):
    c = eyes[1 - eye]
    for up in (True, False):
        i = eye * 2 + (0 if up else 1)
        e = (P[z['slit_tri'][i]] * z['slit_bary'][i][..., None]).sum(1)
        n = 110 if up else 60
        s = np.sort(rng.random(n)) * .96 + .02
        root = np.stack([np.interp(s, np.linspace(0, 1, len(e)), e[:, a]) for a in range(3)], 1)
        root = root + unit(root - c) * .15
        x = (root[:, 0] - c[0]) / 15
        outer = np.clip(x * np.sign(c[0]), -1, 1)
        long = (hairs.get('lash', 5.) * (.75 + .35 * outer) if up else 2.6) * rng.uniform(.7, 1.1, n)
        way = np.stack([x * .75, np.full(n, .28 if up else -.5), np.full(n, .85)], 1) + rng.normal(0, .08, (n, 3))
        ids = used[tree.query(root)[1]]
        d = unit(way)
        L = [root]
        for q in range(3):
            L.append(L[-1] + d * (long / 3)[:, None])
            d = unit(d + np.array([0, .42 if up else -.05, 0]))
        L = np.stack(L, 1)
        along = unit(np.gradient(L, axis=1))
        out = unit(L - c)
        side = unit(np.cross(along, out))
        v = np.linspace(0, 1, 4)
        add(L, side, np.repeat((rng.uniform(.10, .15, n) / 2)[:, None], 4, 1) * (1 - .85 * v ** 1.5), along, out, v, SOLID, 0., ids)

# ---- the hair of the head
crown = P[used][:, 1].max()
line = person.get('hairline', 55)
plain = person.get('style') in ('tied', 'back', 'cropped', 'sides')  # people in the street
tied_cards = person.get('cards') and person.get('style') in ('tied', 'back')
bearded = person.get('cards') and person.get('style') == 'bald'
short_cards = person.get('cards') and person.get('style') in ('parted', 'short')
ear = ears(Head(f'{work}/out/{name}-body.npz').P) if plain and not tied_cards else np.zeros(len(P), bool)


def scalp(n, where):
    """evenly spread roots on the part of the skull that `where` picks"""
    c = P[T].mean(1)
    a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) * where(c) * ~ear[T].any(1)
    t = rng.choice(len(T), n, p=a / a.sum())
    b = rng.dirichlet([1, 1, 1], n)
    return (P[T[t]] * b[..., None]).sum(1)


def side_line(c):
    """how far a point lies behind the hairline, in mm: over the brow, round the temple, down before the ear"""
    if plain:
        return behind(c, line)
    if person.get('style') == 'swept':
        return swept(c)
    return np.minimum(c[:, 1] - line + np.clip(np.abs(c[:, 0]) - 38, 0, 40) * .75, 200) * (c[:, 2] > -45) + (c[:, 2] <= -45) * np.minimum(c[:, 1] + 25 - np.clip(-60 - c[:, 2], 0, 60) * .7, 80)


def down(p):
    """the way hair lies: away from the crown, along the skin"""
    ids = used[tree.query(p)[1]]
    n = N[ids]
    d = unit(p - np.array([0, crown - 4, -85.])) + np.array([0, -.25, 0])
    return unit(d - n * (d * n).sum(1, keepdims=True))


if person.get('style') == 'hat':  # long wet hair, loose, coming out from under a hat's brim
    root = scalp(250, lambda c: (side_line(c) > 6) & (c[:, 1] > -30) & (c[:, 2] < -95))
    grow(root, down(root), rng.uniform(110, 175, len(root)), rng.uniform(5, 9, len(root)), rng.integers(2, 6, len(root)), 8, gravity=1.1, off=rng.uniform(1, 6, len(root)), wander=.3, tip=.5)
    # The back is what a player sees most: those broad locks looked like cut paper there. They are drawn, so that the front stays
    # as it was approved, and replaced: a dense dark layer on the skin, and fine wet strands over it that end where the scarf begins.
    strips.pop()
    front, rng = rng, np.random.default_rng(23)
    root = scalp(200, lambda c: (side_line(c) > -4) & (c[:, 1] > -46) & (c[:, 1] < 40) & (c[:, 2] < -84))
    grow(root, down(root), np.clip(root[:, 1] + rng.uniform(56, 80, len(root)), 22, 130), rng.uniform(7, 11, len(root)), rng.integers(2, 6, len(root)), 5, gravity=1.6, off=rng.uniform(.6, 2.2, len(root)), wander=.25, tip=.35, shade=0.)
    root = scalp(120, lambda c: (side_line(c) > 2) & (c[:, 1] > -34) & (c[:, 1] < 62) & (c[:, 2] < -84))
    n = len(root)
    bundle(root, down(root), np.clip(root[:, 1] + rng.uniform(58, 98, n), 36, 160), (.6, 1.5), 4, 8, 4.6, rng.uniform(2, 6, (n, 1, 1, 1)), rng.uniform(.14, .40, (n, 1, 1, 1)), .05, gravity=1.8, off=rng.uniform(2.5, 9, n), wander=.45)
    rng = front
    for s, n in ((-1, 84), (1, 76)):  # the curtains beside the face, fine and wet, each side as thin as rain
        root = scalp(n, lambda c: (side_line(c) > 0) & (side_line(c) < 34) & (c[:, 0] * s > 50) & (c[:, 1] > 4) & (c[:, 2] > -80) & (c[:, 2] < (4 if s < 0 else -6)))
        way = np.stack([np.full(n, s * .18), np.full(n, -1.), np.full(n, .20)], 1)
        bundle(root, unit(way + rng.normal(0, .2, (n, 3))), rng.uniform(90, 215, n), (.36, .74), 5, 14, 3.4, rng.uniform(4, 9, (n, 1, 1, 1)), rng.uniform(.10, .26, (n, 1, 1, 1)), .03, gravity=3.4, off=rng.uniform(1.5, 9, n), wander=.55)
        m = 26  # flat locks behind them, for body
        root = scalp(m, lambda c: (side_line(c) > 8) & (c[:, 0] * s > 60) & (c[:, 1] > 0) & (c[:, 2] > -100) & (c[:, 2] < -48))
        grow(root, unit(np.stack([np.full(m, s * .15), np.full(m, -.9), np.full(m, -.1)], 1)), rng.uniform(80, 165, m), rng.uniform(4, 8, m), rng.integers(4, 7, m), 10, gravity=1.4, off=rng.uniform(1, 5, m), wander=.5, tip=.5)
    # wet strands across the brow, most of them over his right eye, crossing one another
    n = 30
    root = np.stack([np.where(rng.random(n) < .75, rng.uniform(-54, -4, n), rng.uniform(-4, 46, n)), np.full(n, line + 4.), np.full(n, 0.)], 1)
    root = P[used[tree.query(root)[1]]] + rng.normal(0, 1.5, (n, 3))
    bundle(root, unit(np.stack([rng.uniform(-.45, .45, n), np.full(n, -.8), np.full(n, .5)], 1)), rng.uniform(50, 150, n), (.24, .50), 5, 17, 2.6, rng.uniform(2, 6, (n, 1, 1, 1)), rng.uniform(.08, .18, (n, 1, 1, 1)), .04, gravity=1.8, off=rng.uniform(1.5, 8, n), wander=1.0)
    n = 36  # single hairs, everywhere loose
    root = scalp(n, lambda c: (side_line(c) > 0) & (side_line(c) < 22) & (c[:, 2] > -70) & (np.abs(c[:, 0]) > 30))
    s = np.sign(root[:, 0])
    grow(root, unit(np.stack([s * rng.uniform(.0, .6, n), np.full(n, -.8), np.full(n, .4)], 1)), rng.uniform(50, 170, n), rng.uniform(.10, .19, n), SOLID, 13, gravity=1.7, off=rng.uniform(1.5, 14, n), wander=.7, tip=.4)

def through(stops, many):
    """a smooth line through given points: (strips, stops, 3) to (strips, many, 3), evenly spaced"""
    from scipy.interpolate import CubicSpline
    far = np.concatenate([np.zeros((len(stops), 1)), np.cumsum(np.linalg.norm(np.diff(stops, axis=1), axis=2) + 1e-3, 1)], 1)
    return np.stack([CubicSpline(f, q)(np.linspace(0, f[-1], many)) for f, q in zip(far, stops)])


PART = np.array([[0, -11.], [-60, -13], [-110, -17]])  # her parting, a little to her right: z and x (mm)


def aside(p):
    """how far beside the parting, in mm: less than 0 to her right"""
    return p[..., 0] - np.interp(-p[..., 2], -PART[:, 0], PART[:, 1])


def tall(p):
    """how high her hair stands over the skin: next to nothing on the parting and at the brow, two unequal soft masses beside it,
    and at the back, where it is drawn up to the comb, a rise in uneven waves"""
    d, z_ = aside(p), p[..., 2]
    across = [np.interp(d, [-80, -60, -40, -20, -6, 0, 6, 20, 40, 60, 80], h) for h in (
        [13, 17, 17, 11, 4, 1, 5, 14, 19, 14, 8], [18, 26, 33, 29, 16, 9, 17, 31, 32, 17, 9], [15, 28, 44, 51, 47, 44, 48, 52, 40, 17, 8], [8, 14, 27, 38, 42, 42, 42, 38, 25, 10, 6])]
    k = np.interp(-z_, [15, 55, 100, 145], [0, 1, 2, 3])
    i = np.clip(k.astype(int), 0, 2)
    high = np.choose(i, across[:3]) * (1 - (k - i)) + np.choose(i, across[1:]) * (k - i)
    waves = np.sin(p[..., 0] * .11 + 1.3) * np.sin(z_ * .055 + .4) + .8 * np.sin(p[..., 0] * .21 + z_ * .03 + 2)
    return high * (1 + .09 * waves)


def lying(q, lift):
    """the same places, but `lift` over the skin"""
    shape, q, lift = q.shape, q.reshape(-1, 3), np.broadcast_to(lift, q.shape[:-1]).reshape(-1)
    for _ in range(3):
        i = used[tree.query(q)[1]]
        q = q + N[i] * (lift - ((q - P[i]) * N[i]).sum(1))[:, None]
    return q.reshape(shape)


def combed(root, share, rings, length, waist=1.):
    """away from the parting first, then back over the skull, gathered behind her left ear and down in front of her left shoulder.
    `share`: how high in the hair each one lies, 0 on the skin, 1 on top"""
    n = len(root)
    mid = np.array([0., 18., -88.])
    d0, tie = unit(root - mid), np.array([80., -30., -92.])
    right = np.clip((26 - root[:, 0]) / 60, 0, 1)[:, None]
    back = unit(np.array([.22, .34, -.95]) * right + np.array([.72, .50, -.42]) * (1 - right))
    out = np.sign(aside(root))[:, None] * np.exp(-np.abs(aside(root)) / 22)[:, None] * [.30, 0, 0]
    t = np.linspace(0, 1, 17)[None, :, None]
    way = unit((1 - t) ** 2 * d0[:, None] + 2 * t * (1 - t) * back[:, None] * 1.25 + t ** 2 * unit(tie - mid) + out[:, None] * np.sin(np.pi * np.clip(t * 2.2, 0, 1)))
    size = np.linalg.norm(root - mid, axis=1)
    q = mid + way * (size[:, None, None] * (1 - t) + np.linalg.norm(tie - mid) * t)
    high = tall(q) * share[:, None] * np.clip(t[..., 0] / .16, 0, 1) ** .7 + .5
    close = np.clip((.86 - t) / .22, 0, 1)
    q = push((lying(q, high) * close + q * (1 - close)).reshape(-1, 3), (high * close[..., 0]).reshape(-1) + .5)[0].reshape(n, 17, 3)
    # each hair keeps its own place in the tail: what grew in front lies outside
    spot = np.stack([rng.normal(0, 1, n), rng.normal(0, .6, n), rng.normal(0, 1, n)], 1).clip(-1.9, 1.9)
    q[:, 12:] += spot[:, None] * [4, 5, 4] * np.linspace(.2, 1, 5)[None, :, None]
    down_ = np.array([[92, -74, -74], [103, -122, -45], [106, -160, -12], [101, -205, 40], [94, -265, 84], [88, -350, 104]], float)
    wide = np.array([7, 9, 12, 15, 17, 18.])[None, :, None] * waist
    tail = down_[None] + spot[:, None] * wide * [1.25, .3, .8] + rng.normal(0, 2.2, (n, 6, 3))
    L = through(np.concatenate([q[:, :16], tail], 1), rings * 4 + 1)
    far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(L, axis=1), axis=2), 1)], 1)
    end = far[:, -1] * length
    # more steps where it goes round the skull than down in the tail
    L = np.stack([np.stack([np.interp(e * np.linspace(0, 1, rings + 1) ** 1.35, f, l[:, a]) for a in range(3)], 1) for e, f, l in zip(end, far, L)])
    # which way each strip faces: off the head, then out from the middle of the tail
    core = np.stack([np.interp(L[..., 1], down_[::-1, 1], down_[::-1, a]) for a in range(3)], -1)
    face = unit(np.where(L[..., 1:2] < -60, L - core + np.array([.3, 0, .8]) * 6, L - mid))
    return L, face


def clumped(L, own, first, much):
    """hairs drawn together into their lock's middle line, more in some places than in others"""
    v = np.linspace(0, 1, L.shape[1])
    k = np.clip(much * (.55 + .45 * np.sin(v[None] * rng.uniform(7, 13, (len(first), 1)) + rng.uniform(0, 6, (len(first), 1)))), 0, .9) * np.clip(v / .10, 0, 1) * np.clip((.62 - v) / .2, 0, 1)
    return L + (first[own] - L) * k[own][..., None]


front = P[used][(P[used][:, 2] > -62)]
flat = cKDTree(front[:, :2])


def guide(stops, off, rings, sideways=0.):
    """a hair's way through places given as seen from the front: it lies `off` over the skin there, or hangs beside the head"""
    q = np.array(stops, float)
    far, i = flat.query(q[:, :2])
    z_ = np.where(far < 6, front[i][:, 2], front[i][:, 2] - 2 + .12 * far)
    q = np.stack([q[:, 0], q[:, 1], z_], 1)
    q[1:] = push(q[1:], np.full(len(q) - 1, off))[0]
    L = through(q[None], rings + 1)
    for j in range(1, rings + 1):
        L[:, j] = push(L[:, j], np.full(1, min(off, .6 + j * .8)))[0]
    return L[0]


if person.get('style') == 'swept' and not person.get('cards'):  # wet and long, parted, combed back, bound at her left and down over that shoulder
    # the locks: a few dozen, unequal, each of several strips that run together and part again
    seed = np.concatenate([scalp(26, lambda c: (side_line(c) > 5) & (side_line(c) < 24) & (c[:, 1] > -30)), scalp(18, lambda c: (side_line(c) > 24) & (c[:, 1] > 0))])
    height = rng.uniform(.55, 1, len(seed))
    n = 180
    root = np.concatenate([scalp(80, lambda c: (side_line(c) > np.where(c[:, 1] < 50, 12, 6)) & (side_line(c) < 30) & (c[:, 1] > -52)), scalp(n - 80, lambda c: (side_line(c) > 26) & (c[:, 1] > -52) | (c[:, 2] < -92) & (c[:, 1] > -62) & (c[:, 1] < 0))])
    own = cKDTree(seed).query(root + rng.normal(0, 2.5, root.shape))[1]
    share = np.clip(height[own] + rng.normal(0, .10, n), .25, 1.05)
    long_ = rng.uniform(.60, 1, n)
    L, F = combed(root, share, 20, long_)
    Lc, _ = combed(seed, height, 20, np.full(len(seed), .85))
    L = clumped(L, own, Lc, .62)
    edge = np.clip((side_line(root) - 5) / 18, .2, 1)
    lay(L, F, rng.uniform(2.6, 4.8, n) * edge, rng.integers(1, 6, n), .5, np.clip(.5 + (height[own] - .78) * 1.1 + rng.normal(0, .14, n), 0, 1), used[tree.query(root)[1]], .20)
    # the outermost ones: narrow locks that fan out from the parting, each with a height, a bend and a length of its own, one over
    # the other, so that the crown is made of locks and not of one ribbed skin
    seed = np.concatenate([scalp(24, lambda c: (np.abs(aside(c)) > 2) & (np.abs(aside(c)) < 15) & (c[:, 1] > 55) & (c[:, 2] > -120)), scalp(24, lambda c: (side_line(c) > 7) & (side_line(c) < 40) & (c[:, 1] > 25) & (np.abs(aside(c)) > 14))])
    v = np.linspace(0, 1, 17)[None, :, None]
    for r0 in seed:
        k = rng.integers(3, 6)
        root = r0 + rng.normal(0, 1, (k, 3)) * [2.4, 1, 3.6]
        root = P[used[tree.query(root)[1]]] * .5 + root * .5
        long_ = np.clip(rng.uniform(.30, .72) + rng.normal(0, .07, k), .22, .8)
        L, F = combed(root, np.clip(rng.uniform(.94, 1.10) + rng.normal(0, .025, k), .9, 1.14), 16, long_, 1.2)
        aslant = np.cross(unit(np.gradient(L, axis=1)), F)
        L = L + aslant * (np.sin(np.pi * np.clip(v * rng.uniform(1.1, 2.1), 0, 1)) * rng.uniform(-13, 13) + np.sin(v * rng.uniform(5, 9) + rng.uniform(0, 6)) * v * 2.2)
        L = L + F * np.sin(v * rng.uniform(5, 10) + rng.uniform(0, 6)) * v * (1 - v) * rng.uniform(1, 3.5)
        L = L * (1 - .45 * np.sin(np.pi * v)) + (L.mean(0, keepdims=True)) * .45 * np.sin(np.pi * v)  # they run together and part again
        lay(L, F, rng.uniform(1.5, 3.1, k) * np.clip((side_line(root) + 3) / 14, .35, 1), rng.integers(2, 7, k), .12, np.clip(rng.uniform(.25, 1) + rng.normal(0, .08, k), .01, 1), used[tree.query(root)[1]], .30)
    n = 150  # before them, at the brow: fine tapered strips that begin on the bare skin at depths of their own
    root = scalp(n, lambda c: (side_line(c) > -1) & (side_line(c) < 15) & (c[:, 1] > 12) & (c[:, 2] > -60))
    s = np.tanh(aside(root) / 16)
    way = np.stack([s * rng.uniform(.5, 1.1, n), rng.uniform(.25, .7, n), np.full(n, -.7)], 1) + rng.normal(0, .16, (n, 3))
    grow(root, unit(way), rng.uniform(16, 46, n), rng.uniform(.9, 2.3, n), rng.integers(4, 7, n), 6, lift=.16, off=np.clip(side_line(root) * .12, .3, 2), wander=1.2, tip=.08)
    # the nape: no cut edge, but short hairs of every length that lie on the neck, and a few that have slipped out of the tie
    n = 120
    root = scalp(n, lambda c: (c[:, 2] < -84) & (c[:, 1] > -62) & (c[:, 1] < -22))
    grow(root, unit(np.stack([root[:, 0] * .012 + rng.normal(0, .3, n), np.full(n, -1.), rng.uniform(-.35, .05, n)], 1)), 9 + 34 * rng.random(n) ** 1.8, rng.uniform(.8, 2.6, n), rng.integers(4, 7, n), 6, lift=.10, gravity=.8, off=rng.uniform(.4, 2.4, n), wander=1.1, tip=.08)
    # locks that run from the parting over the ear and down in one piece, so that the crown has no lower edge: many at her right
    for s, many in ((-1, 13), (1, 5)):
        top = scalp(many, lambda c: (aside(c) * s > 6) & (aside(c) * s < 34) & (c[:, 1] > 60) & (c[:, 2] > -112) & (c[:, 2] < -22))
        for r0 in top:
            z0 = np.clip(r0[2] * .55 - 22, -78, -34) + rng.normal(0, 4)
            low = rng.uniform(-150, -45)
            q = np.array([r0, [s * 62, 74, (r0[2] + z0) / 2], [s * 82, 40, z0], [s * 88, 4, z0 + 2], [s * 86, -36, z0 + 6], [s * (84 + rng.uniform(-6, 9)), low, z0 + 14 + rng.normal(0, 5)]], float)
            q[1:, [0, 2]] += np.cumsum(rng.normal(0, 1.6, (5, 2)), 0)
            k = rng.integers(4, 7)
            each = q[None] + rng.normal(0, 1, (k, 6, 3)) * [2, 1.5, 4.5] * np.array([1.6, 1.3, .9, .7, .7, 1.3])[None, :, None]
            each[:, 0] = push(each[:, 0], np.full(k, 1.))[0]
            for j in (1, 2, 3):  # over the hair that lies there, never through it
                each[:, j] = push(each[:, j], tall(each[:, j]) * rng.uniform(.95, 1.1) * [0, 1, 1, .6][j] + 1.5)[0]
            L = through(each, 41)
            v = np.linspace(0, 1, 41)
            L = np.stack([np.stack([np.interp(np.linspace(0, e, 15), v, l[:, a]) for a in range(3)], 1) for e, l in zip(rng.uniform(.68, 1, k), L)])
            L[:, 1:] = push(L[:, 1:].reshape(-1, 3), np.tile(np.r_[np.linspace(4, 9, 7), np.full(7, 3.)], k))[0].reshape(k, 14, 3)
            lay(L, unit(L - np.array([0., 18, -88])), rng.uniform(2.6, 5, k), rng.integers(2, 7, k), .3, np.clip(rng.random() + rng.normal(0, .12, k), 0, 1), used[tree.query(L[:, 0])[1]], .25)
    n = 54  # the tail itself, from the tie down over her shoulder
    root = scalp(n, lambda c: (side_line(c) > 20) & (c[:, 0] > 10) & (c[:, 1] > -30))
    L, F = combed(root, rng.uniform(.1, .5, n), 40, rng.uniform(.72, 1, n), 1.25)
    L, F = L[:, 20:], F[:, 20:]
    lay(L, F, rng.uniform(3.4, 6, n), rng.integers(1, 6, n), .45, None, used[tree.query(root)[1]], .3)
    n = 26  # a few that cross the others
    root = scalp(n, lambda c: (side_line(c) > 8) & (side_line(c) < 45) & (c[:, 1] > 20))
    L, F = combed(root, rng.uniform(1.0, 1.2, n), 20, rng.uniform(.4, .8, n), 1.3)
    v = np.linspace(0, 1, 21)[None, :, None]
    L = L + np.sin(v * np.pi * 1.6) * np.cross(unit(np.gradient(L, axis=1)), F) * rng.choice([-1, 1], (n, 1, 1)) * rng.uniform(5, 12, (n, 1, 1)) * np.clip((.55 - v) / .2, 0, 1)
    lay(L, F, rng.uniform(1.2, 2.6, n), rng.integers(4, 7, n), .4, None, used[tree.query(root)[1]], .2)
    n = 78  # single hairs lying over them
    root = scalp(n, lambda c: (side_line(c) > 2) & (c[:, 1] > -45))
    L, F = combed(root, rng.uniform(.9, 1.35, n), 20, rng.uniform(.3, 1, n), 1.5)
    v = np.linspace(0, 1, 21)[None, :, None]
    lay(L + np.sin(v * rng.uniform(4, 12, (n, 1, 3)) + rng.uniform(0, 6, (n, 1, 3))) * v * rng.uniform(.5, 4, (n, 1, 1)), F, rng.uniform(.12, .28, n), SOLID, .3, None, used[tree.query(root)[1]])

    # the hairline: groups of hairs with skin between them, short ones first, then longer ones that run into the locks
    knots = scalp(60, lambda c: (side_line(c) > -3) & (side_line(c) < 7) & (c[:, 1] > 6) & (c[:, 2] > -45))
    for many, wide, long, ahead, lift, how in ((90, (.10, .14), (3, 10), -3, .16, .9), (130, (.12, .19), (9, 24), 0, .22, .45), (80, (.16, .24), (20, 45), 3, .28, .2)):
        root = knots[rng.integers(0, len(knots), many)] + rng.normal(0, 1, (many, 3)) * [2.6, 1.6, 0] + [0, ahead, 0]
        root = P[used[tree.query(root)[1]]] * .35 + push(root, np.full(many, .05))[0] * .65
        s = np.sign(aside(root))
        way = np.stack([s * rng.uniform(.35, 1., many), rng.uniform(.1, .8, many), np.full(many, -.55)], 1) + rng.normal(0, how * .5, (many, 3))
        grow(root, unit(way), rng.uniform(*long, many), rng.uniform(*wide, many), SOLID, 5, lift=lift, off=.4, wander=.8, tip=.1)

    # what frames her face: clumps of wet hairs with a way of their own, thinning out hair by hair, no two of one length
    clumps = [([(-32, 57), (-48, 24), (-54, -19), (-62, -59)], 9), ([(-44, 50), (-66, 17), (-72, -25), (-65, -91)], 14), ([(-53, 39), (-79, 8), (-83, -32), (-88, -68)], 9), ([(-58, 31), (-70, -12), (-64, -50), (-70, -112)], 12),
              ([(-61, 24), (-88, -5), (-94, -46)], 7), ([(-60, 28), (-82, -8), (-86, -60), (-80, -128)], 13), ([(-62, 22), (-78, -14), (-76, -66), (-84, -104)], 11), ([(-56, 35), (-74, 2), (-78, -48), (-92, -142)], 10), ([(-60, 26), (-86, -6), (-92, -70), (-88, -160)], 12), ([(-62, 20), (-90, -16), (-98, -72), (-102, -132)], 9),
              ([(32, 57), (48, 24), (55, -17), (50, -63)], 8), ([(44, 49), (60, 14), (65, -42), (72, -108)], 14), ([(54, 36), (72, 4), (77, -73), (91, -170)], 18), ([(50, 42), (68, 6), (72, -58), (84, -150)], 16),
              ([(58, 28), (76, -6), (82, -80), (96, -190)], 18), ([(60, 24), (80, -10), (90, -90), (100, -215)], 18)]
    for stops, many in clumps:
        for part in range(3):  # each is two or three strands that touch and part
            own_ = np.array(stops, float) + np.cumsum(rng.normal(0, 1, (len(stops), 2)) * [1.8, 2.2], 0)
            middle = guide(own_, rng.uniform(1.8, 4.5), 12)
            k, v = max(5, int(many * 1.1)), np.linspace(0, 1, 13)[None, :, None]
            core = rng.uniform(.45, 1.3)
            apart = rng.normal(0, 1, (k, 1, 3)) * [1, .5, .7] * (3.8 * (1 - v) ** 3 + core + 2.4 * np.clip((v - .62) / .38, 0, 1) ** 1.6)
            wave = np.sin(v * rng.uniform(5, 9) + rng.uniform(0, 6, 3)) * 1.6 * v + np.sin(v * rng.uniform(8, 16, (k, 1, 1)) + rng.uniform(0, 6, (k, 1, 3))) * .35
            L = middle[None] + apart + wave
            L = np.stack([np.stack([np.interp(np.linspace(0, e, 13), np.linspace(0, 1, 13), l[:, a]) for a in range(3)], 1) for e, l in zip(np.where(rng.random(k) < .5, rng.uniform(.55, .85, k), rng.uniform(.85, 1, k)), L)])
            L[:, 1:] = push(L[:, 1:].reshape(-1, 3), np.full(k * 12, .8))[0].reshape(k, 12, 3)
            ids = used[tree.query(L[:, 0])[1]]
            lay(L, np.repeat(unit(L - np.array([0., 18, -88])), 1, 0), rng.uniform(.20, .38, k), SOLID, .3, np.clip(rng.random() * .6 + rng.random(k) * .4, 0, 1), ids)
        if len(stops) == 4 and abs(stops[0][0]) > 40:  # one narrow lock behind it, for body
            m = 7 if abs(stops[0][0]) > 49 else 4
            L = np.stack([guide(np.array(stops, float) * [1.02, 1] + rng.normal(0, 3.2, (4, 2)), rng.uniform(2, 9), 12) for _ in range(m)])
            L = np.stack([np.stack([np.interp(np.linspace(0, e, 13), np.linspace(0, 1, 13), l[:, a]) for a in range(3)], 1) for e, l in zip(rng.uniform(.45, 1, m), L)])
            lay(L, unit(L - np.array([0., 18, -88])), rng.uniform(2.2, 4.6, m), rng.integers(3, 7, m), .25, None, used[tree.query(L[:, 0])[1]], .3)
    single = [[(-27, 59), (-43, 14), (-47, -33)], [(-35, 56), (-49, 8), (-56, -57)], [(-48, 45), (-62, -8), (-48, -73)], [(29, 58), (43, 12), (50, -41)], [(38, 54), (51, -6), (44, -52)], [(47, 46), (59, -16), (55, -77)]]
    L = np.stack([guide(np.array(q, float) + rng.normal(0, .8, (3, 2)) * (j > 0), rng.uniform(1.4, 3), 18) for q in single for j in range(3)])
    v = np.linspace(0, 1, 19)[None, :, None]
    L = L + np.sin(v * rng.uniform(5, 11, (len(L), 1, 1)) + rng.uniform(0, 6, (len(L), 1, 3))) * v * [.9, .2, .4]
    lay(L, unit(L - np.array([0., 18, -88])), rng.uniform(.20, .30, len(L)), SOLID, .35, None, used[tree.query(L[:, 0])[1]])
    n = 120  # and what has come loose everywhere
    root = scalp(n, lambda c: (side_line(c) > 4) & (c[:, 2] > -120))
    grow(root, unit(np.stack([np.sign(root[:, 0]) * .5, rng.uniform(-.3, .4, n), rng.uniform(-.7, .3, n)], 1)), rng.uniform(25, 85, n), rng.uniform(.14, .22, n), SOLID, 9, gravity=3., off=tall(root) + rng.uniform(1, 9, n), wander=1., tip=.3)

def drawn(root, tie, rings, off, length=1., rise=.5):
    """straight over the skull to where it is tied, or part of the way there"""
    n, mid = len(root), np.array([0., 18., -88.])
    a, b, t = unit(root - mid), unit(np.array(tie) - mid), np.linspace(0, 1, 13)[None, :, None]
    angle = np.arccos(np.clip(a @ b, -.98, .999))[:, None, None]
    way = unit((np.sin((1 - t) * angle) * a[:, None] + np.sin(t * angle) * b) / np.sin(angle))
    # right opposite the tie every way round is as short as the other, also the one over the face: those go over the crown
    over = unit(np.stack([a[:, 0] * .9, np.full(n, .85), np.full(n, -.25)], 1))[:, None]
    crown = unit((1 - t) ** 2 * a[:, None] + 2.4 * t * (1 - t) * over + t ** 2 * b)
    w = np.clip((angle - 1.75) / .55, 0, 1)
    way = unit(way * (1 - w) + crown * w)
    q = mid + way * (np.linalg.norm(root - mid, axis=1)[:, None, None] * (1 - t) + np.linalg.norm(np.array(tie) - mid) * t)
    lift = off[:, None] * np.sin(np.pi * np.clip(t[..., 0] * .9 + .04, 0, 1)) ** rise + .5
    near = q.reshape(-1, 3)  # it lies on the skull all the way, and leaves it only at the tie
    for _ in range(3):
        i = used[tree.query(near)[1]]
        near = near + N[i] * (lift.reshape(-1) - ((near - P[i]) * N[i]).sum(1))[:, None]
    free = np.clip((t - .72) / .28, 0, 1) ** 1.5
    q = push((near.reshape(n, 13, 3) * (1 - free) + q * free).reshape(-1, 3), lift.reshape(-1))[0].reshape(n, 13, 3)
    L = through(q, rings * 4 + 1)
    far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(L, axis=1), axis=2), 1)], 1)
    L = np.stack([np.stack([np.interp(np.linspace(0, e, rings + 1), f, l[:, a]) for a in range(3)], 1) for e, f, l in zip(far[:, -1] * length, far, L)])
    if ear.any():  # a hair that would cross an ear stays behind it
        clear = cKDTree(P[ear]).query(L.reshape(-1, 3))[0].reshape(n, -1).min(1) > 7
        L[~clear] = L[~clear][:, :1] + np.linspace(0, .5, rings + 1)[None, :, None] * unit(np.array(tie) - root[~clear])[:, None]
    return L, unit(L - mid)


# ---- people in the street: hair tied high, combed back, cropped, or only at the sides
if person.get('style') in ('tied', 'back') and not tied_cards:
    high = person['style'] == 'tied'
    tie, n = [0, 76, -152] if high else [0, -40, -186], 300
    root = np.concatenate([scalp(130, lambda c: (side_line(c) > 1) & (side_line(c) < 24)), scalp(n - 130, lambda c: side_line(c) > 20)])
    front = side_line(root) < 24
    L, F = drawn(root, tie, 12, np.where(front, rng.uniform(3.2, 4.4, n), rng.uniform(3, 3.8, n)) * (1 if high else 1.5), 1. if high else rng.uniform(.45, .95, n))
    lay(L, F, rng.uniform(3, 6, n) * np.clip((side_line(root) + 1) / 12, .35, 1), rng.integers(0, 5, n), .6, None, used[tree.query(root)[1]], .08)
    n = 130  # single hairs that lie over them
    root = scalp(n, lambda c: side_line(c) > 0)
    L, F = drawn(root, tie, 12, rng.uniform(3.4, 6, n) * (1 if high else 1.5), rng.uniform(.4, 1, n))
    v = np.linspace(0, 1, 13)[None, :, None]
    lay(L + np.sin(v * rng.uniform(4, 11, (n, 1, 3)) + rng.uniform(0, 6, (n, 1, 3))) * v * rng.uniform(.3, 3, (n, 1, 1)), F, rng.uniform(.14, .32, n), SOLID, .3, None, used[tree.query(root)[1]])
    n = 260  # the short soft hairs of the hairline, and at the nape
    root = np.concatenate([scalp(180, lambda c: (side_line(c) > -4) & (side_line(c) < 4) & (c[:, 2] > -80)), scalp(80, lambda c: (c[:, 2] < -80) & (side_line(c) > -4) & (side_line(c) < 5) & (c[:, 1] < -30))])
    grow(root, unit(np.array(tie) - root) + rng.normal(0, .25, (n, 3)), rng.uniform(8, 32, n), rng.uniform(.09, .19, n), SOLID, 4, lift=.3, off=.6, wander=.8, tip=.1)
    if high:  # a young woman's: no line, but fine tapered strips that begin on bare skin at depths of their own, and wisps that have come loose
        n = 190
        root = scalp(n, lambda c: (side_line(c) > -5) & (side_line(c) < 10) & (c[:, 2] > -75))
        way = unit(np.array(tie) - root) + np.stack([np.sign(root[:, 0]) * rng.uniform(0, .5, n), rng.uniform(-.1, .5, n), np.zeros(n)], 1) + rng.normal(0, .16, (n, 3))
        grow(root, unit(way), rng.uniform(14, 42, n), rng.uniform(.8, 2.4, n), rng.integers(4, 7, n), 5, lift=.14, off=np.clip((side_line(root) + 5) * .22, .3, 3.2), wander=1.2, tip=.08)
        for s, many in ((-1, 7), (1, 6)):  # before the ears and at the temples
            root = scalp(many, lambda c: (c[:, 0] * s > 38) & (side_line(c) > -3) & (side_line(c) < 9) & (c[:, 1] > 0) & (c[:, 2] > -62))
            grow(root, unit(np.stack([np.full(many, s * .7), rng.uniform(-.7, .1, many), rng.uniform(-.2, .55, many)], 1)), rng.uniform(38, 100, many), rng.uniform(1.6, 3.6, many), rng.integers(5, 7, many), 9, gravity=2.4, off=rng.uniform(1.5, 5, many), wander=1.6, tip=.1)
    if high:  # what sticks out behind the tie: the start of the tail
        n = 46
        a = rng.uniform(0, 2 * np.pi, n)
        ring = np.stack([np.cos(a), np.sin(a) * .8, np.sin(a) * .5], 1)
        root = np.array(tie) + ring * rng.uniform(2, 8, (n, 1))
        grow(root, unit(ring * .5 + np.array([0, .45, -1.])), rng.uniform(26, 48, n), rng.uniform(3, 7, n), rng.integers(1, 6, n), 7, gravity=2.6, off=1., wander=.5, tip=.4)
elif person.get('style') in ('cropped', 'sides'):
    if person['style'] == 'cropped':
        root = scalp(5600, lambda c: side_line(c) > 0)
        long_, up_ = rng.uniform(3.5, 6.5, len(root)) * person.get('hair_crop', 1), .95
    else:  # bald on top
        root = scalp(3600, lambda c: (side_line(c) > 0) & ((np.abs(c[:, 0]) > 46) & (c[:, 1] < 62) | (c[:, 2] < -92) & (c[:, 1] < 48)))
        long_, up_ = rng.uniform(6, 15, len(root)), .55
    grow(root, down(root) + rng.normal(0, .22, (len(root), 3)), long_, rng.uniform(.16, .26, len(root)), SOLID, 2, off=.1, lift=up_, curl=.25, tip=.25)

cap = None
if person.get('style') in ('tied', 'back') and not tied_cards:  # the shell under them
    c = P[T].mean(1)
    bare = (side_line(c) > -4) & ~ear[T].any(1)
    ids = np.unique(T[bare])
    q = P[ids]
    there = (side_line(q) + 1) / 19
    new = np.zeros(len(P), int)
    new[ids] = np.arange(len(ids))
    to = unit(np.array(tie) - q)
    cap = dict(pos=q + N[ids] * (np.clip(there, 0, 1) * (3.0 if high else 4.6) + .3)[:, None], nrm=N[ids], tan=unit(to - N[ids] * (to * N[ids]).sum(1, keepdims=True)), uv=np.stack([np.full(len(ids), .5), np.clip(there, 0, 1)], 1),
               kind=np.tile([SOLID, 0.], (len(ids), 1)), root=ids, tri=new[T[bare]])
if person.get('style') == 'swept' and not person.get('cards'):  # a dark shell under the locks, so that no sky shows between them
    c = P[T].mean(1)
    bare = (side_line(c) > -4) & (c[:, 1] > -20) | (c[:, 2] < -96) & (c[:, 1] > -58)
    ids = np.unique(T[bare])
    q = P[ids]
    far = side_line(q)
    ramp = np.clip((far - 6) / 20, 0, 1)
    high = np.maximum(tall(q) * .72 - 1.5, 0) * ramp * np.clip((q[:, 1] + 5) / 40, 0, 1) + .5
    near_ = cKDTree(q).query(q, k=8)[1]
    for _ in range(2):  # one soft surface, no point standing out
        high = high[near_].mean(1)
    new = np.zeros(len(P), int)
    new[ids] = np.arange(len(ids))
    # it is combed as the locks are: out from the parting, then back to the tie
    beside_ = np.exp(-np.abs(aside(q)) / 26)[:, None]
    to = unit(unit(np.array([80., -20, -95]) - q) * (1 - beside_) + np.stack([np.tanh(aside(q) / 14), 0 * far, -.8 + 0 * far], 1) * beside_)
    # how much of it is there: nothing at the brow, all of it two fingers behind; it thins out over the ears and at the nape
    there = np.maximum(np.minimum((far - 4) / 17, (q[:, 1] + 20) / 12), np.minimum((-86 - q[:, 2]) / 14, (q[:, 1] + 50 + 7 * np.sin(q[:, 0] * .23 + 1) + 4 * np.sin(q[:, 0] * .61)) / 24))
    cap = dict(pos=q + N[ids] * high[:, None], nrm=N[ids], tan=unit(to - N[ids] * (to * N[ids]).sum(1, keepdims=True)), uv=np.stack([np.full(len(ids), .5), np.clip(there, 0, 1)], 1),
               kind=np.tile([SOLID, 0.], (len(ids), 1)), root=ids, tri=new[T[bare]])

if short_cards:
    import short
    short.grow(strips, person, P, used, tree)
elif bearded:
    import beard
    beard.grow(strips, P, T, used, tree, at((z['pin_tri'], z['pin_bary']), P))
elif tied_cards:
    import tied
    tied.grow(strips, person, P, used, tree)
elif person.get('cards'):
    import cards
    cards.grow(strips, tree, used, P, N, push)

start = np.cumsum([0] + [len(s['pos']) for s in strips])
whole = {q: np.concatenate([s[q] for s in strips]) for q in ('pos', 'nrm', 'tan', 'uv', 'kind', 'root')}
whole['many'] = np.concatenate([s['many'] + [o, 0] for s, o in zip(strips, start)])  # each strip: its first point, its steps
whole['tri'] = np.concatenate([s['tri'] + o for s, o in zip(strips, start)])
if person.get('cards'):
    whole['across'] = np.concatenate([s.get('across', np.tile([2, 0, 0, 0], (len(s['many']), 1))) for s in strips])
    for key in ('pos', 'nrm', 'tan', 'uv', 'kind'):
        whole[key] = whole[key].astype(np.float32)
if tied_cards or short_cards or bearded:
    whole['fade'] = np.concatenate([s.get('fade', np.ones(len(s['pos']))) for s in strips])
if cap:  # comes last and is no strip; an even number of points, as the strips have
    odd = len(cap['pos']) % 2
    cap['tri'] = cap['tri'] + len(whole['pos'])
    for q in ('pos', 'nrm', 'tan', 'uv', 'kind', 'root'):
        whole[q] = np.concatenate([whole[q], cap[q], cap[q][:odd]])
    whole['tri'], whole['cap'] = np.concatenate([whole['tri'], cap['tri']]), cap['tri']
    print('shell', len(cap['tri']), 'triangles')
np.savez_compressed(f'{work}/out/{name}/hair.npz', **whole)
print('hair in all', len(whole['tri']), 'triangles', len(whole['pos']), 'points')


# ---- the picture of the locks: eight columns, r how bright the strand, g how deep in the lock, a the cover
def locks(W=128, H=1024, columns=8):
    big = np.zeros((H, W * columns, 4), np.float32)
    y = np.linspace(0, 1, H)
    X = np.arange(W) + .5
    r = np.random.default_rng(3)
    for c in range(columns):
        cover, bright, deep = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        many = [120, 100, 80, 60, 24, 15, 9, 0][c]
        thin = [1.4, 1.3, 1.2, 1.1, .95, .9, .85, 0][c]
        for j in range(many):
            u0, u1 = r.uniform(.06, .94), np.clip(r.normal(.5, .2), .05, .95)
            wave = r.uniform(.0, .035) * np.sin(y * r.uniform(4, 11) + r.uniform(0, 6)) + r.normal(0, .018) * y
            u = (u0 + (u1 - u0) * y ** r.uniform(.8, 2.2) * [.35, .45, .55, .65, .8, .85, .6, 0][c] + wave) * W
            end = r.uniform(.35, 1.02) if c > 2 else r.uniform(.6, 1.02)
            half = thin * r.uniform(.6, 1.25) * np.clip((end - y) / .3, 0, 1) ** .6 * np.clip(.4 + y * 8, 0, 1)
            half = half * (y > r.uniform(0, .07))
            a = np.clip(half[:, None] - np.abs(X[None] - u[:, None]) + .5, 0, 1) * (half[:, None] > 0)
            shine = r.uniform(.25, 1)
            z_ = j / many
            bright = bright * (1 - a) + a * shine * (1 - .5 * (np.abs(X[None] - u[:, None]) / (half[:, None] + .4)).clip(0, 1))
            deep = deep * (1 - a) + a * z_
            cover = np.maximum(cover, a)
        if c == columns - 1:
            cover[:], bright[:], deep[:] = 1, .7, 1
        else:  # carry the colour out past the edge, so far pictures do not go dark
            soft_a = gaussian_filter(cover, 3) + 1e-4
            bright = np.where(cover > .05, bright, gaussian_filter(bright * cover, 3) / soft_a)
            deep = np.where(cover > .05, deep, gaussian_filter(deep * cover, 3) / soft_a)
        big[:, c * W:(c + 1) * W] = np.stack([bright, deep, deep * 0, cover], 2)
    return big


if not os.path.exists(f'{work}/out/locks.png'):
    from PIL import Image
    Image.fromarray((locks().clip(0, 1) * 255 + .5).astype(np.uint8)).save(f'{work}/out/locks.png')
