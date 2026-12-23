"""Bend the free person to a face sheet: front, three-quarter and side.

    python tools/faces/shape.py people/x.json sheet.png body.npz fit.npz

It compares like with like: the same face finder looks at the sheet and at a plain picture of our own head turned
the same way, so its habits cancel out. Depth comes from the profile's outline and a few marks made by hand,
because the finder is lost in a true profile. The lids are then laid exactly on the painted lid lines.

Stacking MPFB's own shaping targets first was tried and is worse: they fight each other and leave a trough beside
the nose. One smooth bend of the plain head keeps a believable face.

Set FACE_MODEL to MediaPipe's face_landmarker.task and MPFB_DATA to MPFB's user data folder.
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

from mesh import Rbf, islands, join, load, normals, raster, sample, spread, srgb, turn, weld
from points import points

MODEL = os.environ['FACE_MODEL']
VIEWS = ('front', 'quarter', 'side')
# The hand marks on the side view: one of the finder's own points, then four on the ear by their place in the mesh.
# A fifth, 'cornea', is the front of the eye: the corners of a painted eye sit deeper than an eyeball allows.
MARKS = {'wing': 129, 'ear top': 468, 'ear low': 469, 'ear back': 470, 'ear front': 471}
EAR = [2165, 2180, 12670, 12728]
LID_UP = [246, 161, 160, 159, 158, 157, 173], [466, 388, 387, 386, 385, 384, 398]
LID_LOW = [7, 163, 144, 145, 153, 154, 155], [249, 390, 373, 374, 380, 381, 382]
CORNERS = [33, 133, 263, 362, 61, 291]
LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 78, 191, 80, 81, 82, 13, 312,
        311, 310, 415, 308, 95, 88, 178, 87, 14, 317, 402, 318, 324]
RIM = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172,
       58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
# the lid lines from corner to corner, upper then lower, for his own right eye and then his left
LINES = (([33, 246, 161, 160, 159, 158, 157, 173, 133], [33, 7, 163, 144, 145, 153, 154, 155, 133]),
         ([362, 398, 384, 385, 386, 387, 388, 466, 263], [362, 382, 381, 380, 374, 373, 390, 249, 263]))


def ball(q):
    """a ball through the white of the eye, leaving out the raised cornea"""
    for _ in range(5):
        A = np.concatenate([2 * q, np.ones((len(q), 1))], 1)
        s = np.linalg.lstsq(A, (q ** 2).sum(1), rcond=None)[0]
        c, r = s[:3], np.sqrt(s[3] + s[:3] @ s[:3])
        far = np.linalg.norm(q - c, axis=1)
        q = q[(np.abs(far - r) < .6) & ((q - c)[:, 2] / far < .86)]
    return c, r


class Head:
    """the body file in millimetres about the middle of the eyes"""

    def __init__(self, path):
        self.d = d = np.load(path)
        self.P, self.T, self.U, self.loop = join(d, 'head')
        E = join(d, 'eye')[0]
        (left, r1), (right, r2) = ball(E[E[:, 0] > 0]), ball(E[E[:, 0] < 0])
        self.O = (left + right) / 2 * [0, 1, 1]
        self.eyes, self.radius = np.array([left, right]) - self.O, (r1 + r2) / 2
        self.P = self.P - self.O
        self.W = weld(self.P)

    def slit(self, P, eyes, steps=15):
        """the edges of the lids: for each eye, pinned points along the upper and the lower edge, corner to corner"""
        s, out = 12., []
        for c in (eyes[1], eyes[0]):
            W = 480
            xy = np.stack([(P[:, 0] - c[0]) * s + W / 2, W / 2 - (P[:, 1] - c[1]) * s], 1)
            tri, bary, deep = raster(xy, P[:, 2], self.T, W, W)
            g = (np.arange(W) + .5 - W / 2) / s
            r2 = (self.radius + .1) ** 2 - g[None] ** 2 - g[:, None] ** 2
            eye = (r2 > 0) & (np.sqrt(np.maximum(r2, 0)) + c[2] > deep) & (np.sqrt(np.maximum(r2, 0)) > self.radius * .25)
            wide = np.nonzero(eye.sum(0) > 1)[0]
            wide = wide[np.abs(wide - np.median(wide)) < 190]
            for up in (True, False):
                tris, barys = [], []
                for x in np.linspace(wide[0] + 3, wide[-1] - 3, steps).astype(int):
                    ys = np.nonzero(eye[:, x])[0]
                    if not len(ys):  # a fold of old skin hides the ball there: the nearest place that shows it
                        ys = np.nonzero(eye[:, wide[np.abs(wide - x).argmin()]])[0]
                    y = ys[0] - 2 if up else ys[-1] + 2
                    while tri[y, x] < 0:
                        y += -1 if up else 1
                    tris.append(self.T[tri[y, x]])
                    barys.append(bary[y, x])
                out.append((np.array(tris), np.array(barys)))
        return out

    def delta(self, k):
        return self.d[k][self.loop] * 1000.


def picture(H, P, eyes, deg, skin, s=5., W=1000, HH=1200):
    """a plain picture of the head for the face finder: free skin, a drawn iris, soft light from the front"""
    n = 40
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, n), np.linspace(0, np.pi * .6, n // 2))
    unit = np.stack([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)], -1).reshape(-1, 3)
    i = np.arange(n * (n // 2 - 1)).reshape(-1, n)[:, :-1].ravel()
    BT = np.concatenate([np.stack([i, i + n, i + 1], 1), np.stack([i + 1, i + n, i + n + 1], 1)])
    A = np.concatenate([P] + [c + unit * (H.radius - .3) for c in eyes])
    AT = np.concatenate([H.T, BT + len(P), BT + len(P) + len(unit)])
    Q, N = turn(A, deg), turn(np.concatenate([normals(P, H.T, H.W), unit, unit]), deg)
    tri, bary, _ = raster(np.stack([Q[:, 0] * s + W / 2, HH * .45 - Q[:, 1] * s], 1), Q[:, 2], AT, W, HH)
    m, eye = tri >= 0, tri >= len(H.T)
    u = spread(np.concatenate([H.U, np.zeros((len(unit) * 2, 2))]), AT, tri, bary)
    c = sample(skin, np.stack([u[..., 0] * skin.shape[1], (1 - u[..., 1]) * skin.shape[0]], -1))
    front = spread(np.concatenate([np.zeros(len(P)), unit[:, 2], unit[:, 2]]), AT, tri, bary)
    c = np.where(eye[..., None], np.where(front[..., None] > np.cos(np.arcsin(6. / H.radius)), .02, .45), c)
    nn = spread(N, AT, tri, bary)
    out = np.full((HH, W, 3), .2, np.float32)
    out[m] = (c * (.55 + .45 * nn[..., 2] + .12 * nn[..., 1]).clip(.1, 1.2)[..., None])[m]
    im = Image.fromarray((srgb(out) * 255).astype(np.uint8))
    return im, lambda q: np.stack([(q[:, 0] - W / 2) / s, (HH * .45 - q[:, 1]) / s], 1)


def pin(H, P, xy):
    """the surface points under places on the front of the head: triangles and weights"""
    s, W, HH = 8., 2400, 2800
    tri, bary, _ = raster(np.stack([P[:, 0] * s + W / 2, HH * .45 - P[:, 1] * s], 1), P[:, 2], H.T, W, HH)
    ys, xs = np.nonzero(tri >= 0)
    _, i = cKDTree(np.stack([xs + .5, ys + .5], 1)).query(np.stack([xy[:, 0] * s + W / 2, HH * .45 - xy[:, 1] * s], 1))
    corner = np.concatenate([H.T[tri[ys[i], xs[i]]], np.repeat(np.array(EAR)[:, None], 3, 1)])
    return corner, np.concatenate([bary[ys[i], xs[i]], np.full((len(EAR), 3), 1 / 3)])


def at(pins, V):
    return (V[pins[0]] * pins[1][..., None]).sum(1)


class Cams:
    """one scale for the whole sheet; a turn, a place and a tilt for each view"""
    NAMES = {'front': (None, 1, 2, 3), 'quarter': (4, 5, 6, 7), 'side': (8, 9, 10, 11)}

    def __init__(self, s):
        self.v = np.array([s, 0, 0, 0, 40, 0, 0, 0, 90, 0, 0, 0.])

    def deg(self, view):
        t = self.NAMES[view][0]
        return 0. if t is None else self.v[t]

    def put(self, view, P, v=None):
        v = self.v if v is None else v
        t, x, y, r = self.NAMES[view]
        q = turn(P, 0 if t is None else v[t])
        c, k = np.cos(v[r]), np.sin(v[r])
        return np.stack([v[x] + v[0] * (q[:, 0] * c - q[:, 1] * k), v[y] - v[0] * (q[:, 1] * c + q[:, 0] * k)], 1)

    def rows(self, view):
        """how a move in millimetres changes x and y on the sheet"""
        o = self.put(view, np.zeros((1, 3)))
        return np.concatenate([self.put(view, np.eye(3)[[k]]) - o for k in range(3)]).T

    def solve(self, X, seen, got, weight):
        def off(v):
            r = [((self.put(k, X, v) - got[k])[seen[k]] * weight[seen[k], None]).ravel() for k in VIEWS]
            return np.concatenate(r + [[v[3] * 200, v[7] * 200, v[11] * 400, (v[8] - 90) * 20, (v[4] - 40) * .15]])
        self.v = least_squares(off, self.v, loss='soft_l1', f_scale=3, x_scale='jac').x


def weights():
    w = np.full(472, .7)
    w[RIM] = .25  # the finder guesses along the rim, more so where hair covers it
    w[CORNERS + LIPS] = 1.2
    for a in LID_UP + LID_LOW:
        w[a] = 1.4
    return w


def seen_by(H, P, pins):
    n, out = at(pins, normals(P, H.T, H.W)), {}
    for view, deg, least in (('front', 0, .1), ('quarter', 40, .3)):
        out[view] = turn(n, deg)[:, 2] > least
        out[view][468:] = False
    return out


class Task:
    """a sheet, a head and the cameras between them"""

    def __init__(self, person, sheet, body):
        self.person, self.H = person, Head(body)
        H, im = self.H, Image.open(sheet)
        self.skin = load(os.path.join(os.environ['MPFB_DATA'], 'skins', person['skin'], person['skin_file']))
        self.lids = {}
        found = {v: points(MODEL, im, tuple(person['views'][v])) for v in VIEWS[:2]}
        self.iris = found['front'][[473, 468]]
        self.raw = {v: np.concatenate([found[v][:468], np.zeros((4, 2))]) for v in VIEWS[:2]}
        self.raw['side'] = np.zeros((472, 2))
        self.marked = sorted(MARKS.values())
        for name in MARKS:
            self.raw['side'][MARKS[name]] = person['marks'][name]
        self.got = {k: v.copy() for k, v in self.raw.items()}
        pic, back = picture(H, H.P, H.eyes, 0, self.skin)
        self.pins = pin(H, H.P, back(points(MODEL, pic)[:468]))
        X = at(self.pins, H.P)
        f = self.raw['front']
        self.C = Cams(np.linalg.norm(f[33] - f[263]) / np.linalg.norm(X[33] - X[263]))
        for k, i in zip(VIEWS, (168, 168, 129)):
            x, y = Cams.NAMES[k][1:3]
            self.C.v[[x, y]] = self.raw[k][i] - self.C.put(k, X[[i]])[0]
        self.wt = weights()
        self.wt[self.marked] = np.where(np.array(self.marked) < 468, 1.2, .6)
        # the profile's edge: for each row the furthest right pixel that is not background
        box = person['views']['side']
        a = np.asarray(im.convert('RGB').crop(box), float)
        far = np.abs(a - np.median(np.concatenate([a[:20].reshape(-1, 3), a[:, -12:].reshape(-1, 3)]), 0)).max(2) > 26
        x = np.where(far.any(1), a.shape[1] - np.argmax(far[:, ::-1], 1), np.nan)
        self.edge = x + box[0], np.arange(a.shape[0]) + box[1] + .5

    def seen(self, P):
        out = seen_by(self.H, P, self.pins)
        out['side'] = np.zeros(472, bool)
        out['side'][self.marked] = True
        return out

    def aim(self, P):
        """set the cameras; the side view stands where its marks and its outline agree best"""
        self.C.solve(at(self.pins, P), self.seen(P), self.got, self.wt)
        for _ in range(3):
            e, gap = self.lip(P)
            self.C.v[9] += np.median(gap) * self.C.v[0]

    def look(self, P, eyes):
        """see our head as the finder sees it, and take its habits off the sheet's points"""
        self.aim(P)
        for k in VIEWS[:2]:
            pic, back = picture(self.H, P, eyes, self.C.deg(k), self.skin)
            q = back(points(MODEL, pic)[:468])
            slip = q - turn(at(self.pins, P), self.C.deg(k))[:468, :2]
            self.got[k][:468] = self.raw[k][:468] - slip * [self.C.v[0], -self.C.v[0]]

    def profile(self):
        """heights and depths of the sheet's profile in millimetres, where no beard hides the skin"""
        C, (x, y) = self.C, self.edge
        c, k = np.cos(C.v[11]), np.sin(C.v[11])
        a, b = (x - C.v[9]) / C.v[0], (C.v[10] - y) / C.v[0]
        z, h = a * c + b * k, b * c - a * k
        low, high = self.person['profile']
        ok = np.isfinite(z) & (h > low) & (h < high)
        h, z = h[ok][::-1], gaussian_filter1d(z[ok][::-1], 1.2)
        beard = np.array(self.person.get('beard', [[-300, 0], [300, 0]]), float)  # height, millimetres of hair
        return h, z - np.interp(h, beard[:, 0], beard[:, 1])

    def lip(self, P):
        """our own profile, one pinned point for each millimetre of height, and how far each is from the sheet's"""
        s, W, HH = 4., 480, 720
        q = turn(P, 90)
        tri, bary, _ = raster(np.stack([(q[:, 0] + 50) * s, (55 - q[:, 1]) * s], 1), q[:, 2], self.H.T, W, HH)
        rows = np.arange(2, HH, 4)
        some = (tri[rows] >= 0).any(1)
        rows = rows[some]
        x = W - 1 - np.argmax(tri[rows][:, ::-1] >= 0, 1)
        pins = self.H.T[tri[rows, x]], bary[rows, x]
        X = at(pins, P)
        h, z = self.profile()
        ok = (X[:, 1] > h.min()) & (X[:, 1] < h.max()) & (np.abs(X[:, 0]) < 12)
        X = X[ok]
        return (pins[0][ok], pins[1][ok]), np.interp(X[:, 1], h, z) - X[:, 2]

    def report(self, P):
        X, seen = at(self.pins, P), self.seen(P)
        for k in VIEWS:
            g = np.linalg.norm(self.got[k] - self.C.put(k, X), axis=1)[seen[k]] / self.C.v[0]
            print(f'{k:8} left over: middle {np.median(g):.2f} mm, worst tenth {np.percentile(g, 90):.2f} mm')
        print(f'profile  left over: middle {np.median(np.abs(self.lip(P)[1])):.2f} mm;  three-quarter turn {self.C.v[4]:.1f}, '
              f'side turn {self.C.v[8]:.1f} degrees;  {self.C.v[0]:.2f} pixels a millimetre')


def turn_and_grow(a, b, most=.16):
    """the move, size and lean that best take the points a to b; the lean is held to `most` radians"""
    ca, cb = a.mean(0), b.mean(0)
    z = np.vdot((a - ca) @ [1, 1j], (b - cb) @ [1, 1j]) / (np.abs((a - ca) @ [1, 1j]) ** 2).sum()
    z = np.clip(np.abs(z), .8, 1.3) * np.exp(1j * np.clip(np.angle(z), -most, most))
    R = np.array([[z.real, -z.imag], [z.imag, z.real]])
    return lambda q: (q - ca) @ R.T + cb


def outside(H, P, eyes, was, gap=0.):
    """keep the lids on the outside of the eyeball and its raised cornea"""
    P = P.copy()
    bulge = np.arcsin(6. / H.radius)
    for c, c0 in zip(eyes, H.eyes):
        d = P - c
        r, first = np.linalg.norm(d, axis=1), np.linalg.norm(was - c0, axis=1)
        lid = (first < H.radius * 1.3) & (first > H.radius * .97) & (d[:, 2] > H.radius * .2)
        over = .55 * np.clip(1 - (np.arccos(np.clip(d[:, 2] / r, -1, 1)) / bulge) ** 2, 0, 1)
        need = H.radius + over + np.clip(first - H.radius, .18, 1.2) + gap
        P += d / r[:, None] * np.where(lid, np.maximum(need - r, 0), 0)[:, None]
    return P


def turned_over(first, P, twin):
    """the person's right side on both sides; the middle line is laid into the middle before, or the face would split there"""
    P = P.copy()
    middle = np.abs(first[:, 0]) < .2
    P[:, 0] -= P[middle, 0][cKDTree(first[middle]).query(first)[1]] * np.exp(-(first[:, 0] / 14) ** 2)
    left = first[:, 0] >= .2
    P[left] = P[twin[left]] * [-1, 1, 1]
    return P


def nearer(person, lip):
    """the last small step from the sheet to the approved picture, which outranks it: how much narrower the mouth is, and
    how many millimetres higher the under side of the nose, the lips and the chin stand. Measured, not guessed"""
    to = {'mouth': 1, 'nose': 0, 'lips': 0, 'chin': 0, 'temple': 0, 'cheek': 0, 'inner': 0, 'thin': 0, 'upper': 0, 'full': 0, 'broad': 0, 'jowl': 0, 'ears': 1, 'lug': 74, 'large': 1, 'out': 0, 'top': 0, 'dome': 0, 'back': 0, 'fold': 0, 'wings': 0} | person.get('nearer', {})
    ys = [-230, -165, lip[152][1], lip[13][1], lip[2][1], lip[168][1], 200]
    up = [0, to['chin'], to['chin'], to['lips'], to['nose'], 0, 0]

    def go(q):
        q = q.copy()
        front = np.clip((q[:, 2] + 95) / 60, 0, 1)
        x = q[:, 0] - lip[13][0]
        near = np.exp(-((q[:, 1] - lip[13][1]) / 17) ** 2) * np.clip((62 - np.abs(x)) / 34, 0, 1) * front
        q[:, 0] -= x * (1 - to['mouth']) * near
        above = q[:, 1] - (lip[13][1] - 1.5)
        q[:, 1] -= above * to['thin'] * np.exp(-(above / 11) ** 4) * near  # thinner lips
        q[:, 1] -= np.clip(above, 0, 9) * to['upper'] * near * np.clip((13 - above) / 5, 0, 1)  # the upper one alone
        q[:, 1] += np.interp(q[:, 1], ys, up) * front
        q[:, 0] += np.sign(q[:, 0]) * to['inner'] * np.exp(-((np.abs(q[:, 0]) - 17) / 7) ** 2 - (q[:, 1] / 9) ** 2) * front  # the inner corners of the eyes
        # the hollow over the end of the brow, which no view of the sheet shows bare
        full = to['temple'] * np.exp(-((np.abs(q[:, 0]) - 55) / 18) ** 2 - ((q[:, 1] - 50) / 21) ** 2) * front
        q[:, 0] += np.sign(q[:, 0]) * full * .75
        q[:, 2] += full * .66
        q[:, 0] += np.sign(q[:, 0]) * to['cheek'] * np.exp(-((np.abs(q[:, 0]) - 64) / 18) ** 2 - ((q[:, 1] + 30) / 48) ** 2) * front
        # the soft line from the cheekbone to the jaw, which the plain head has hollow
        soft = to['full'] * np.exp(-((np.abs(q[:, 0]) - 55) / 15) ** 2 - ((q[:, 1] - lip[13][1] - 8) / 17) ** 2) * front
        q[:, 0] += np.sign(q[:, 0]) * soft
        q[:, 2] += soft * .5
        # the whole face so much broader, but not what lies inside the eyes' outer corners and the mouth's
        inside = np.interp(q[:, 1], [lip[13][1] - 16, lip[13][1], lip[2][1], lip[168][1]], [6, 27, 34, 45])
        q[:, 0] += q[:, 0] * to['broad'] * np.clip((np.abs(q[:, 0]) - inside) / 14, 0, 1) * np.interp(q[:, 1], [-165, lip[152][1] - 12, 60, 90], [0, 1, 1, 0]) * np.clip((q[:, 2] + 125) / 45, 0, 1)
        # the underside of the jaw beside the chin hangs so many millimetres lower: a broad chin or an old one, where the plain head comes to a point
        beside = np.exp(-((np.abs(q[:, 0]) - 31) / 20) ** 2) * np.clip((q[:, 2] + 75) / 45, 0, 1) * np.clip((lip[13][1] - 14 - q[:, 1]) / 22, 0, 1) * np.clip((q[:, 1] - lip[152][1] + 45) / 25, 0, 1)
        q[:, 1] -= to['jowl'] * beside
        q[:, 0] += np.sign(q[:, 0]) * to['jowl'] * .35 * beside
        # the wings of the nose so much narrower
        q[:, 0] -= q[:, 0] * to['wings'] * np.exp(-((q[:, 1] - lip[2][1] - 6) / 12) ** 2) * np.clip((30 - np.abs(q[:, 0])) / 12, 0, 1) * front
        # the fold from the wing of the nose to the corner of the mouth, so many millimetres deep
        for wing, corner, s in ((129, 61, -1), (358, 291, 1)) if to['fold'] else ():
            a, b = lip[wing] + [s * 2., 3, -1], lip[corner] + [s * 6., 1, -2]
            far = np.linalg.norm(q[:, None] - (a + (b - a) * np.linspace(0, 1, 40)[:, None] + np.sin(np.linspace(0, np.pi, 40))[:, None] * [s * 2.5, 1.5, 0]), axis=2).min(1)
            beyond = np.exp(-((far - 5) / 3.5) ** 2) * (s * (q[:, 0] - (a[0] + b[0]) / 2) > 0)
            q[:, 2] += to['fold'] * front * (.45 * beyond - np.exp(-(far / 2.4) ** 2))
        # a skull so much lower and shorter, for heads whose hair is cropped
        q[:, 1] -= to['top'] * np.clip((q[:, 1] - 45) / 60, 0, 1)
        q[:, 0] *= 1 - to['dome'] * np.clip((q[:, 1] - 40) / 95, 0, 1) ** 2  # and rounder over the ears, seen from behind
        q[:, 2] += to['back'] * np.clip((-q[:, 2] - 80) / 90, 0, 1) * np.clip((q[:, 1] + 90) / 60, 0, 1)
        # ears that stand out less, from `lug` mm beside the middle on
        x = np.abs(q[:, 0])
        q[:, 0] = np.sign(q[:, 0]) * np.where((x > to['lug']) & (q[:, 2] < -45) & (q[:, 1] > -75) & (q[:, 1] < 35), to['lug'] + (x - to['lug']) * to['ears'], x)
        if to['large'] != 1:  # ears so many times as high and deep, and the skin round them gives way
            x = np.abs(q[:, 0])
            ear = (x > to['lug'] + 4) & (q[:, 2] < -45) & (q[:, 1] > -75) & (q[:, 1] < 35)
            if ear.sum() > 20:
                low, high = q[ear, 1:].min(0), q[ear, 1:].max(0)
                far = np.linalg.norm((q[:, 1:] - (low + high) / 2) / ((high - low) / 2 * 1.15), axis=1)
                much = np.clip((2.3 - far) / 1.3, 0, 1) * np.clip((x - 45) / 15, 0, 1)
                q[:, 1:] += (much * (to['large'] - 1))[:, None] * (q[:, 1:] - (low + high) / 2)
        if to['out']:  # and as broad all along: no tip stands out further than so many mm
            x = np.abs(q[:, 0])
            on = (x > to['lug']) & (q[:, 2] < -45) & (q[:, 1] > -95) & (q[:, 1] < 50)
            q[on, 0] = np.sign(q[on, 0]) * (to['lug'] + to['out'] * np.tanh((x[on] - to['lug']) / to['out']))
        return q
    return go


def warp(person, sheet, body, out):
    t = Task(person, sheet, body)
    # the lids open as far as in the approved picture; the lower lid stays
    for up, low in LINES:
        a, b = t.raw['front'][up], t.raw['front'][low]
        a[:, 1] = np.interp(a[:, 0], np.sort(b[:, 0]), b[np.argsort(b[:, 0]), 1]) * (1 - (k_ := person.get('open', 1.))) + a[:, 1] * k_
        t.lids[tuple(up)], t.lids[tuple(low)] = a, b
    H, C = t.H, t.C
    P, eyes = H.P.copy(), H.eyes.copy()
    still = H.P[(H.P[:, 2] < -115) | (H.P[:, 1] < -165) | (H.P[:, 1] > 75)]
    still = still[np.random.default_rng(1).choice(len(still), 160, replace=False)]
    chain = []

    def through(q):
        for f in chain:
            q = q + f(q)
        return q
    ear = np.nonzero((H.P[:, 0] < -78) & (H.P[:, 1] > -60) & (H.P[:, 1] < 20))[0][::4]
    _, twin = cKDTree(H.P).query(H.P * [-1, 1, 1])
    for step in range(8):
        # first the depth: the profile, the marks on the side view and the ears, the same on both sides
        t.look(P, eyes)
        X = at(t.pins, P)
        m = np.array(t.marked)
        gap = ((t.raw['side'][m] - C.put('side', X[m])) / C.v[0]).clip(-10, 10)
        go = np.stack([gap[:, 0] * 0, np.where(m < 468, 0, -gap[:, 1]), gap[:, 0]], 1) * person.get('wing', .3)
        # the ear goes as one piece: moved, grown and leant, never bent
        if step < 2:
            a = turn_and_grow(X[468:, [2, 1]], X[468:, [2, 1]] + np.stack([gap[-4:, 0], -gap[-4:, 1]], 1) if m[-1] == 471 else X[468:, [2, 1]])
        one = P[ear]
        ears = np.zeros_like(one)
        ears[:, [2, 1]] = a(one[:, [2, 1]]) - one[:, [2, 1]] if step == 0 else 0
        e, lip = t.lip(P)
        lip = gaussian_filter1d(lip, 1.5)[::3].clip(-10, 10)
        front = (person['marks']['cornea'][0] - C.put('side', eyes)[:, 0].mean()) / C.v[0] - H.radius - .55
        near = np.concatenate([X[:468][np.linalg.norm(X[:468] - c, axis=1) < H.radius * 1.2] for c in eyes])[::3]
        w = m < 468
        A = np.concatenate([X[m][w], X[m][w] * [-1, 1, 1], at(e, P)[::3], near, still, one, one * [-1, 1, 1]])
        B = np.concatenate([go[w], go[w], np.stack([lip * 0, lip * 0, lip], 1), np.tile([0, 0, front], (len(near), 1)), np.zeros((len(still), 3)), ears / .8, ears / .8])
        f = Rbf(A, B * .8, core=30., ease=4.)
        chain.append(f)
        P, eyes = P + f(P), eyes + [0, 0, .8 * front]
        # then the face from the front, helped by the three-quarter view
        X, seen = at(t.pins, P), t.seen(P)
        M, R = np.tile(np.diag([.02, .02, .4]) * C.v[0] ** 2, (len(X), 1, 1)), np.zeros((len(X), 3))
        for k in VIEWS[:2]:
            J, j = C.rows(k), seen[k]
            gap = t.got[k] - C.put(k, X)
            far = np.linalg.norm(gap, axis=1)
            trust = np.where(j, t.wt * {'front': 1., 'quarter': .7}[k], 0) / (1 + (far / (4 * C.v[0])) ** 2)
            M += trust[:, None, None] * (J.T @ J)
            R += trust[:, None] * (gap @ J)
        move = np.linalg.solve(M, R[..., None])[..., 0]
        use = np.setdiff1d(np.arange(468), RIM if step < 2 else [])
        _, first = np.unique(np.round(X[use] / 1.5), axis=0, return_index=True)
        use = use[first]
        A = np.concatenate([X[use], P[ear], P[twin[ear]], still])
        B = np.concatenate([move[use], np.zeros((2 * len(ear) + len(still), 3))])
        f = Rbf(A, B * .8, core=8., ease=person.get('ease', 6.))
        chain.append(f)
        P = P + f(P)
        if person.get('mirror'):  # her left is not in the three-quarter view: it lies as deep as the right, which is
            left = H.P[:, 0] > 2
            P[left, 2] = P[twin[left], 2]
        if person.get('mirror') == 'whole':  # the view hides that eye altogether: the whole side is the other one, turned over
            P = turned_over(H.P, P, twin)
        for i, c in enumerate(eyes):
            lids = np.linalg.norm(X[:468] - c, axis=1) < H.radius * 1.35
            eyes[i] = c + .8 * move[:468][lids].mean(0) * [1, 1, 0]
        P = outside(H, P, eyes, H.P)
        # the eyeballs stand behind the painted irises, and the lids lie on the painted lid lines
        if step >= 2:
            eyes[:, 0] += .7 * ((t.iris - C.put('front', eyes))[:, 0] / C.v[0]).clip(-3, 3)
            A, B = [], []
            for line, pins in zip([i for eye in LINES for i in eye], H.slit(P, eyes)):
                q, goal = at(pins, P), t.lids[tuple(line)]
                along = np.linspace(0, 1, len(q))
                x = goal[0, 0] + (goal[-1, 0] - goal[0, 0]) * (.03 + .94 * along)
                y = np.interp(x, goal[:, 0], goal[:, 1])
                gap = (np.stack([x, y], 1) - C.put('front', q)) / C.v[0] * [1, -1]
                A.append(q)
                B.append(np.concatenate([gap, np.zeros((len(q), 1))], 1))
            A, B = np.concatenate(A), np.concatenate(B).clip(-4, 4)
            lidded = np.abs(B[:, :2]).mean()
            X = at(t.pins, P)[:468]
            calm = X[np.min(np.linalg.norm(X[:, None] - A[None], axis=2), 1) > 7]
            f = Rbf(np.concatenate([A, calm, still]), np.concatenate([B * .8, np.zeros((len(calm) + len(still), 3))]), core=2.5, ease=.5)
            chain.append(f)
            P = P + f(P)
            if person.get('mirror') == 'whole':
                P = turned_over(H.P, P, twin)
                eyes[np.argmax(eyes[:, 0])] = eyes[np.argmin(eyes[:, 0])] * [-1, 1, 1]
            P = outside(H, P, eyes, H.P)
    t.look(P, eyes)
    t.report(P)
    lip = at(t.pins, P)
    last = nearer(person, lip)
    P = last(P)
    print(f'lids stand {lidded:.2f} mm from the painted lines, before the last step')
    moved = np.linalg.norm(P - H.P, axis=1)[np.linalg.norm(H.P, axis=1) < 110]
    print(f'the warp moved the face {moved.mean():.2f} mm on average, {moved.max():.1f} at most; eyes {np.round(eyes - H.eyes, 1).tolist()}')
    if 'forehead' in person:
        before, P = P, brow(P, H.T, *person['forehead'], person['profile'][1])
    if 'burnt' in person:
        P = burnt(P, H.T, *person['burnt'])
    if person.get('lids'):
        P, eyes = lids_home(P, eyes, H.radius, H.slit(P, eyes))
    keep = {'pos': P, 'pos_before': before if 'forehead' in person else P, 'tri': H.T, 'uv': H.U, 'eyes': eyes, 'radius': H.radius, 'origin': H.O, 'cams': C.v, 'scale': C.v[0],
            'pin_tri': t.pins[0], 'pin_bary': t.pins[1], 'sheet_front': t.got['front'], 'sheet_quarter': t.got['quarter'],
            'raw_front': t.raw['front'], 'raw_quarter': t.raw['quarter'],
            'slit_tri': np.array([a for a, _ in H.slit(P, eyes)]), 'slit_bary': np.array([b for _, b in H.slit(P, eyes)])}
    for k in H.d.files:
        if k.startswith('move_'):
            keep[k] = (outside(H, P + H.delta(k), eyes, H.P, .05) - P).astype(np.float32)
    for part in ('lash', 'teeth'):
        q, tri, uv, _ = join(H.d, part)
        q = q - H.O
        shift = eyes.mean(0) - H.eyes.mean(0)
        keep[part + '_pos'], keep[part + '_tri'], keep[part + '_uv'] = last(through(q)) if part == 'lash' else q, tri, uv
        if part == 'teeth':  # teeth never bend: they go where the lips went, as one piece
            lips = np.setdiff1d(LIPS, CORNERS)
            go = (at(t.pins, P) - at(t.pins, H.P))[lips].mean(0) * [0, 0, 1]
            # and the edge of the upper row shows 2.5 mm under the line where the lips meet, as soon as they part
            w = weld(q)
            tooth = islands(w[tri], w.max() + 1)[w]
            middle = [q[tooth == i] for i in np.unique(tooth) if (tooth == i).sum() < 200 and abs(q[tooth == i][:, 0].mean()) < 7]
            go[1] = at(t.pins, P)[13][1] - 2.5 - max(middle, key=lambda a: a[:, 1].mean())[:, 1].min()
            keep['teeth_pos'] = q + go
            print('teeth moved', np.round(go, 1), 'eyes', np.round(shift, 1))
    np.savez(out, **keep)


def burnt(P, T, side, deep, top=0):
    """An ear that was burnt long ago: its rim thick, lumpy and drawn in, `deep` mm at most, so that it reads as a shape. `side`: -1 her right.
    With `top` its whole upper part has shrunk by that much more, which is what shows from some steps away: this ear is shorter than the other"""
    w = weld(P)
    first = np.unique(w, return_index=True)[1]
    q = P[first].astype(float)
    n = normals(P, T, w)[first]
    out = side * q[:, 0]
    ear = (q[:, 2] < -45) & (q[:, 2] > -125) & (q[:, 1] > -60) & (q[:, 1] < 42)
    head = np.percentile(out[(q[:, 2] < -60) & (q[:, 2] > -100) & (q[:, 1] > 45) & (q[:, 1] < 60) & (out > 0)], 90)  # the skull just over it
    ear &= out > head + 3
    c = np.median(q[ear], 0)
    d = q[:, 1:] - c[1:]
    angle, far = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1)  # 0 to the front, up is a quarter turn
    bins = np.linspace(-np.pi, np.pi, 49)
    edge = np.array([far[ear & (np.abs(np.angle(np.exp(1j * (angle - b)))) < .16)].max(initial=1) for b in bins])
    k = far / np.interp(angle, bins, edge)
    around = lambda at, wide: np.exp(-(np.angle(np.exp(1j * (angle - at))) / wide) ** 2)
    loose = np.clip((out - head - 5) / 7, 0, 1) * ear  # what stands off the skull
    dent = (around(2.05, .55) + .55 * around(3.35, .5) if top >= 0 else around(2.05, 1.05)) * np.clip((k - .3) / .7, 0, 1) * loose  # the top corner and a part of the back have shrunk
    step = np.zeros_like(q)
    step[:, 1:] -= d / far.clip(1)[:, None] * (deep * dent)[:, None]
    step[:, 0] += side * deep * .3 * np.clip((k - .6) / .25, 0, 1) * loose * around(2.7, .8)  # and the rim there is swollen
    print(f'burnt ear: {(dent > .2).sum()} points, {np.linalg.norm(step, axis=1).max():.1f} mm at most')
    P = P + step[w]
    return burnt(P, T, side, top, -1) if top > 0 else P


def lids_home(P, eyes, radius, slits):
    """Lids that stand too far before their eyeballs go back onto them, and the eyeballs come forward to the outer corners.

    Where only the front view was painted well the inner corner of a small face can end as far ahead as the bridge of the nose: then the red
    inside of the lids shows from the side, and the game, which puts a head on by its eyes, sets the whole head too far ahead over the collar."""
    q = np.concatenate([(P[t] * b[..., None]).sum(1) for t, b in slits])
    eyes = np.array(eyes, float)
    own = np.argmin(np.linalg.norm(q[:, None] - eyes[None], axis=2), 1)
    side = np.abs(q[:, 0])
    u = (side - side.min()) / (side.max() - side.min())  # 0 at the nose, 1 at the temple
    want = radius + np.interp(u, [0, .15, .5, .85, 1], [4.6, 4.2, 3.4, 2, 1.5])
    outer, ahead = u > .82, 0.
    while ahead < 12 and np.linalg.norm(q[outer] - eyes[own[outer]] - [0, 0, ahead], axis=1).mean() > want[outer].mean():
        ahead += .1
    eyes = eyes + [0, 0, ahead]
    d = q - eyes[own]
    go = (np.sqrt((want ** 2 - d[:, 0] ** 2 - d[:, 1] ** 2).clip(1)) - d[:, 2]).clip(-10, 0)
    far = np.min(np.linalg.norm(P[:, None] - q[None, ::3], axis=2), 1)
    calm = np.unique(np.round(P[(far > 12) & (far < 45) & (P[:, 2] > -40)] / 5), axis=0) * 5
    f = Rbf(np.concatenate([q, calm]), np.concatenate([go, np.zeros(len(calm))])[:, None], core=3., ease=1.5)
    near = np.clip((26 - far) / 10, 0, 1)
    print(f'lids home: eyes {ahead:.1f} mm forward, lids {-go.min():.1f} mm back at most, {-go.mean():.1f} on average')
    return P + np.stack([far * 0, far * 0, f(P)[:, 0].clip(-10, 2) * near], 1), eyes


def brow(P, T, low, high, profile):
    """The forehead between `low` and `high` (mm over the eyes) spanned anew, without a kink at either end.

    The faces are matched to the painting up to the brows; where the forehead does not follow, a ridge stands over them."""
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import spsolve
    w = weld(P)
    first = np.unique(w, return_index=True)[1]
    q = P[first].astype(float)
    n = normals(P, T, w)[first]
    e = np.unique(np.sort(np.concatenate([w[T][:, k] for k in ([0, 1], [1, 2], [2, 0])]), axis=1), axis=0)
    e = e[e[:, 0] != e[:, 1]]
    near = 1 / np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1).clip(.05)
    A = coo_matrix((np.r_[near, near], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(q),) * 2).tocsr()
    much = np.asarray(A.sum(1)).ravel().clip(1e-9)
    L = diags(np.ones(len(q))) - diags(1 / much) @ A
    x, y, z = q.T
    line = low + np.clip((np.abs(x) - 30) / 30, 0, 1) * -22  # the brows fall towards the temples
    free = (y > line) & (y < high) & (z > -52) & (n[:, 2] > -.2)
    free &= ~((np.abs(x) < 3) & (y < profile))  # the middle is fitted to the painted profile up to there
    B = (L.T @ L).tocsr()
    new = q.copy()
    new[free] = np.stack([spsolve(B[free][:, free].tocsc(), -B[free][:, ~free] @ q[~free][:, i]) for i in range(3)], 1)
    go = new - q  # (freely: the points are crowded at the ridge, and along their normals alone it stays)
    print(f'forehead: {free.sum()} points, {np.linalg.norm(go, axis=1).max():.1f} mm at most')
    return P + go[np.unique(w, return_inverse=True)[1]].astype(P.dtype)


if __name__ == '__main__':
    warp(json.load(open(sys.argv[1])), *sys.argv[2:5])
