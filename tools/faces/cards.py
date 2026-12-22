"""Grow Zhen's parted hair. Distances are in millimetres."""

import numpy as np
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.spatial.transform import Rotation

from strands import FULL, BODY, FINE, LOOSE, WISP, BABY, FILL, SOLID, WET, ROOT, STRAY


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-8)


def curve(points, t):
    q = np.array(points, float)
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return CubicSpline(length / length[-1], q, bc_type='natural')(t)


def resample(line, segments):
    """Space rows by arc length, more closely where the tangent turns."""
    ds = np.linalg.norm(np.diff(line, axis=0), axis=1)
    arc = np.r_[0, np.cumsum(ds)]
    tangent = unit(np.gradient(line, axis=0))
    turn = np.linalg.norm(np.diff(tangent, axis=0), axis=1)
    cost = np.r_[0, np.cumsum(ds * np.sqrt(1 + 140 * turn / ds))]
    t = np.interp(np.linspace(0, cost[-1], segments + 1), cost, arc)
    return CubicSpline(arc, line, bc_type='natural')(t), t / arc[-1]


# Work in the plane of the silver leaf so the lower point has hair behind both rims.
COMB = Rotation.from_euler('XYZ', [-.10, .95, -.16]).as_matrix()


def under_leaf(p, kind):
    q = (p - [82, 55, -48]) @ COMB / 1.3
    x, y, z = q.transpose(2, 0, 1)
    v = .5 + np.arctan2(-y, x + 43) / 1.75
    radius = np.hypot(y, x + 43)
    width = 12.5 * np.sin(np.pi * (.93 * v + .05).clip(.05, .98)) ** .75 * (.65 + .6 * v)
    weight = np.clip((width + 13 - abs(radius - 43)) / 10, 0, 1)
    weight *= np.clip((v - .48) * 6, 0, 1) * np.clip((1.22 - v) * 6, 0, 1)
    if kind == BABY:
        weight *= np.clip((-p[:, :, 2] - 19) / 7, 0, 1)
    weight[0] = 0
    back = -17 * (2 * v.clip(0, 1) - 1) ** 2 - 3.5
    p -= (1.3 * weight * np.logaddexp(0, z - back))[..., None] * COMB[:, 2]


def round_sweep(p):
    """Follow the rounded side of the skull as the broad locks turn away."""
    x, y, z = p.transpose(2, 0, 1)
    side = np.clip((-x - 36) / 25, 0, 1)
    side *= np.clip((y + 16) / 17, 0, 1) * np.clip((127 - y) / 18, 0, 1)
    side *= np.clip((-z - 9) / 27, 0, 1)
    r = np.sqrt((x / 90) ** 2 + ((z + 70) / 118) ** 2 + ((y - 31) / 122) ** 2)
    # Ease the high spots in and the hollows out without disturbing the roots.
    pull = .019 * np.logaddexp(0, (r - 1) / .019)
    pull -= .45 * np.clip(1 - r, 0, .09) * np.clip((r - .81) / .1, 0, 1)
    p -= (p - [0, 31, -70]) * (side * pull / np.maximum(r, .1))[..., None]


def turn_forelock(p, kind):
    """Round the two front corners where the sweeps turn away from the forehead."""
    x, y, z = p.transpose(2, 0, 1)
    front = np.clip((z + 41) / 24, 0, 1) * np.clip((y - 28) / 24, 0, 1)
    front *= np.clip((134 - y) / 15, 0, 1)
    radius = np.sqrt((x / 90) ** 2 + ((y - 36) / 115) ** 2 + ((z + 65) / 99) ** 2)
    rim = 1.046 - (.043 if kind in (LOOSE, WISP) else 0)
    rim -= .07 * np.exp(-((y - 43) / 16) ** 2) * np.clip((abs(x) - 43) / 17, 0, 1)
    excess = .022 * np.logaddexp(0, (radius - rim) / .022) * front
    p -= np.stack([.45 * x, .65 * (y - 20), 1.24 * (z + 65)], -1) * excess[..., None]
    # Roll the exposed ends back into the crown above the part.
    roof = 147 - .006 * (x + 1) ** 2 - .003 * (z + 72) ** 2
    high = np.clip((y - 112) / 23, 0, 1) * np.clip((z + 123) / 28, 0, 1)
    bend = 1.8 * np.logaddexp(0, (y - roof) / 1.8) * high
    p -= bend[..., None] * [0, 1, .46]


def grid(rows, cols):
    a = rows[:-1, None] + cols[None, :-1]
    b = rows[1:, None] + cols[None, :-1]
    step = np.diff(cols)[None]
    return np.stack([a, a + step, b, a + step, b + step, b], -1).reshape(-1, 3)


MID = np.array([0, 19, -65])
# Each row traces a sweep from a temple or the part to the gathering behind the comb.
RIGHT = [
    [(-63, 12, -14), (-71, 19, -40), (-78, 25, -68), (-75, 18, -109), (-54, 2, -142), (-8, -17, -153), (48, -26, -137), (80, -32, -94)],
    [(-59, 20, 2), (-74, 31, -16), (-83, 38, -61), (-78, 40, -112), (-47, 20, -157), (4, 2, -166), (57, -17, -134), (80, -31, -94)],
    [(-42, 43, 11), (-59, 56, 7), (-77, 60, -26), (-86, 56, -75), (-68, 48, -142), (-16, 26, -174), (48, -2, -154), (82, -30, -98)],
    [(-19, 62, 12), (-44, 77, 16), (-72, 78, -9), (-84, 71, -58), (-73, 63, -120), (-23, 47, -171), (42, 11, -161), (83, -28, -97)],
    [(-19, 76, 9), (-42, 95, 10), (-69, 96, -27), (-78, 88, -72), (-56, 78, -139), (-7, 53, -178), (51, 14, -156), (84, -29, -98)],
    [(-21, 93, -1), (-43, 114, -6), (-64, 114, -49), (-62, 106, -101), (-36, 92, -149), (8, 59, -175), (62, 10, -146), (83, -28, -97)],
    [(-21, 111, -21), (-38, 127, -32), (-49, 128, -72), (-40, 120, -121), (-10, 96, -156), (33, 53, -168), (71, 6, -135), (83, -28, -94)],
    [(-19, 127, -46), (-26, 139, -62), (-23, 137, -103), (-6, 120, -141), (24, 90, -160), (55, 46, -155), (78, 8, -127), (84, -28, -92)],
    [(-17, 137, -68), (-6, 143, -88), (14, 133, -122), (41, 106, -141), (62, 72, -142), (74, 34, -135), (82, 5, -117), (85, -26, -95)]
]
LEFT = [
    [(63, 11, -15), (71, 19, -32), (77, 22, -55), (82, 17, -75), (83, -20, -91)],
    [(56, 22, 3), (66, 32, -11), (71, 35, -43), (79, 22, -73), (83, -21, -91)],
    [(39, 46, 13), (58, 52, 3), (69, 50, -31), (76, 36, -68), (81, 15, -85), (82, -24, -92)],
    [(10, 59, 15), (35, 68, 16), (58, 66, -2), (68, 58, -34), (77, 42, -72), (83, -25, -92)],
    [(-16, 62, 12), (10, 81, 22), (39, 86, 13), (61, 79, -12), (70, 66, -43), (79, 41, -78), (83, -24, -95)],
    [(-17, 76, 9), (8, 100, 15), (42, 103, 3), (64, 90, -22), (72, 76, -53), (81, 48, -82), (84, -21, -94)],
    [(-18, 93, -1), (7, 118, 1), (40, 118, -12), (65, 102, -40), (76, 79, -72), (82, 48, -96), (84, -24, -96)],
    [(-18, 111, -21), (6, 134, -22), (38, 131, -36), (65, 111, -62), (78, 79, -96), (82, 45, -109), (84, -26, -96)],
    [(-16, 127, -46), (6, 144, -54), (33, 138, -71), (61, 115, -99), (76, 77, -118), (82, 40, -121), (84, -25, -95)],
    RIGHT[-1]
]
NAPE = [
    [(-69, -18, -95), (-76, 7, -114), (-59, 26, -148), (-21, 35, -169), (20, 29, -170), (62, 6, -144), (82, -28, -95)],
    [(-60, -35, -102), (-68, -7, -127), (-48, 11, -157), (-10, 17, -173), (34, 10, -162), (69, -9, -134), (83, -30, -95)],
    [(-42, -44, -113), (-49, -21, -139), (-28, -4, -158), (9, 2, -166), (49, -3, -151), (76, -20, -123), (82, -32, -95)],
    [(-18, -48, -122), (-14, -30, -143), (8, -17, -156), (40, -13, -152), (70, -20, -129), (82, -33, -95)],
    [(8, -50, -124), (20, -34, -142), (43, -26, -144), (66, -25, -130), (81, -34, -95)],
    [(36, -45, -116), (46, -36, -130), (62, -32, -130), (79, -34, -99)],
    [(60, -35, -100), (69, -34, -114), (78, -35, -111), (83, -37, -97)]
]

BROW = [(-64, 11, -12), (-57, 30, -1), (-48, 45, 8), (-34, 56, 12),
        (-18, 62, 13), (-9, 64, 14), (6, 63, 15), (26, 58, 14),
        (41, 51, 10), (53, 36, 4), (61, 21, -5), (64, 11, -13)]


def drop(x, amount=11.5):
    """Lower the centre of the hairline and leave both temples fixed."""
    return amount * np.clip(1 - (x / 51) ** 2, 0, 1) ** 2


def root_coverage(pos, kind, hanging, side):
    """Measure the distance inwards from the forehead and the nape, before posing."""
    x, y, z = pos.T
    bx, by, _ = curve(BROW, np.linspace(0, 1, 240)).T
    brow = (y - np.interp(x, bx, by)) / np.sqrt(1 + np.interp(x, bx, np.gradient(by, bx)) ** 2)
    brow += np.maximum(abs(x) - 64, 0) + np.maximum(-z - 17, 0) * .8
    nape = y + 54 - (abs(x) / 65) ** 3 * 22
    inset = np.where(z < -78, nape, brow)
    start = np.choose(kind.astype(int).clip(0, 6), [6, 4, 2, 0, 0, 0, 15])
    fade = np.clip((inset - start) / 13, 0, 1)
    # The side locks cross the nape edge on their way behind the ears.
    fade = np.where(side, np.clip((-z - 9) / 22, 0, 1), fade)
    return np.where(hanging | (kind == BABY) | (kind == WISP) | (kind > FILL), 1, fade)


def forehead_depth(skin, x, y):
    """Intersect forward rays with the triangles actually worn at this distance."""
    from scipy.spatial import cKDTree
    q = np.stack([x, y], axis=-1)
    tree = cKDTree(q)
    depth = np.full(len(q), -100.)
    lo, hi = skin.min(1), skin.max(1)
    front = (hi[:, 2] > -65) & (hi[:, 1] > y.min()) & (lo[:, 1] < y.max())
    for a, b, c in skin[front]:
        tri = np.array([a, b, c])
        centre = tri[:, :2].mean(0)
        radius = np.linalg.norm(tri[:, :2] - centre, axis=1).max()
        i = tree.query_ball_point(centre, radius + 1e-5)
        if not i:
            continue
        basis = np.stack([b - a, c - a])
        if abs(np.linalg.det(basis[:, :2])) < 1e-8:
            continue
        uv = (q[i] - a[:2]) @ np.linalg.inv(basis[:, :2])
        inside = (uv.min(1) >= -1e-6) & (uv.sum(1) <= 1.000001)
        hit = np.asarray(i)[inside]
        depth[hit] = np.maximum(depth[hit], a[2] + uv[inside] @ basis[:, 2])
    return depth


def fit_forehead(pos, normals, along, strip, many, layout, skin, size):
    """Keep the short hairs on the forehead and roll the sweeps back from the old brow."""
    group = np.repeat(layout[:, 3], many[:, 1] * layout[:, 0])
    kind = np.rint(strip[:, 2] * 255).astype(int) // 16
    x, y, z = pos.T
    front = (group == 0) & (kind != SOLID) & (abs(x) < 54) & (z > -47) & (y > 27) & (y < 117)
    ids = np.flatnonzero(front)
    x, y, z = pos[ids].T
    k = kind[ids]
    bx, by, _ = curve(BROW, np.linspace(0, 1, 240)).T
    brow = np.interp(x, bx, by)
    inset = y - brow
    short = (k == BABY) | (k == ROOT)
    weight = np.clip((54 - abs(x)) / 12, 0, 1) * np.clip((z + 47) / 26, 0, 1)
    weight *= np.clip((117 - y) / 10, 0, 1)
    _, v, code, shade = strip[ids].T
    # Keep a row at the old line so a long chord cannot lift the baby hairs off the skin.
    if size != 'close':
        contact = (k == BABY) & (abs(x) < 47)
        if size == 'far':
            contact &= np.isclose(v, .41)
        else:
            contact &= np.isclose(v, 1 / 3) | np.isclose(v, .6)
        y[contact] = brow[contact] + .2 + .75 * shade[contact]
        v[contact] = .34 + .08 * shade[contact]
        if size == 'play':
            height = np.clip((abs(x) - 13) / 13, 0, 1)
            y[contact] += height[contact] * 1.6
        strip[ids[contact], 1] = v[contact]
    bridge = (k == FILL) & (shade == 1)
    if size == 'far':
        # The long chords at the bottom of the part expose more of the scalp.
        y -= bridge * 5 * np.clip((26 - inset) / 11, 0, 1)
    # Keep the first row of each sweep behind the old line, including the corners.
    onset = np.choose(k.clip(0, 6), [3, 2, 1, 0, 0, 0, 8]) + 3 * shade
    if size == 'far':
        onset[(k == FILL) & ~bridge] = 12
    lift = 2 * np.logaddexp(0, (onset - inset) / 2)
    y += weight * np.where(short, 0, lift)
    pos[ids, 1] = y
    inset = y - brow
    skin_z = forehead_depth(skin, x, y)
    start_z = forehead_depth(skin, x, brow)
    # The short hairs stay within two millimetres of the skin.
    height = (1.45 + .4 * shade) * np.sin(np.minimum(v * 6, np.pi / 2))
    if size == 'far':
        # Leave room for the crease crossed by the long central triangles.
        height *= .81 - .34 * np.exp(-((x - 4) / 9) ** 4)
    depth = np.where(skin_z > -80, skin_z + height, z)
    # Allow the outer surface to rise gradually before rolling back into the crown.
    d = np.maximum(inset, 0)
    slope = {'close': .23, 'play': .32, 'far': .94}[size]
    rise = start_z + 1.65 + slope * d
    arch = 16.65 - .003 * x ** 2 - .012 * np.maximum(y - 77, 0) ** 2
    if size == 'far':
        # Limit the whole profile as the widest locks rise from the lower corners.
        rise = np.minimum(rise, 5.2 + .55 * (y - 60) + .31 * np.maximum(y - 66, 0))
        # The outer chords sit behind the high points of the curved locks.
        arch += 1.7 * np.exp(-((y - 80) / 10) ** 2)
    ceiling = rise - .8 * np.logaddexp(0, (rise - arch) / .8)
    if size == 'far':
        # Ease the tops of the rising locks into the bases of the wet strands.
        blend = np.clip((y - 67) / 15, 0, 1) * np.clip((99 - y) / 13, 0, 1)
        ceiling += np.minimum(3, np.maximum(0, arch - ceiling)) * blend
    lift = np.clip((d - 4) / 6, 0, 1) * np.clip(shade * 1.8, .1, 1)
    if size == 'far':
        lift = np.maximum(lift, np.clip((d - 4) / 10, 0, 1))
    depth += (k == BABY) * lift * np.maximum(0, ceiling - depth)
    thick = z - 2.5 * np.logaddexp(0, (z - ceiling) / 2.5)
    if size != 'close':
        spread = .94 if size == 'far' else .32
        thick += np.clip((92 - y) / 12, 0, 1) * (ceiling - thick) * spread
    thick -= (k == FILL) * 3
    thick = np.where(bridge, np.minimum(ceiling - 2, np.maximum(z, skin_z + 3.5)), thick)
    fitted = np.where(short, depth, thick)
    pos[ids, 2] = z + weight * (fitted - z)
    density = np.clip((inset - onset) / 8, 0, 1)
    density[bridge] = 1
    previous = np.rint(code * 255) - 16 * k
    fade = previous + weight * (15 * density - previous)
    strip[ids, 2] = (16 * k + np.where(short, previous, np.rint(fade))) / 255

    # Recompute directions along the bent portions only.
    for index in np.unique(np.searchsorted(many[:, 0], ids, side='right') - 1):
        start, rows = many[index]
        cols = layout[index, 0]
        end = start + rows * cols
        p = pos[start:end].reshape(rows, cols, 3)
        tangent = unit(np.gradient(p, axis=0)).reshape(-1, 3)
        active = front[start:end]
        along[start:end][active] = tangent[active]
        if kind[start] in (ROOT, BABY):
            normal = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))).reshape(-1, 3)
            normal *= np.where(normal[:, 2:] < 0, -1, 1)
            normals[start:end][active] = normal[active]


def grow(strips, tree, used, skin, normals, push):
    rng = np.random.default_rng(53)
    rand = rng.uniform

    def nearest(q):
        return used[tree.query(q)[1]]

    def surface(q, off):
        i = nearest(q)
        return q + normals[i] * (off - ((q - skin[i]) * normals[i]).sum(-1))[..., None]

    def append(p, n, uv, kind, shade, play, far, hangs, wrap=False, ear=False):
        rows, cols = p.shape[:2]
        # Tuck the sweep beneath the curved edge of the comb.
        x, y, z = p.transpose(2, 0, 1)
        under = np.exp(-((y - 61) / 37) ** 4) * np.clip((z + 67) / 24, 0, 1)
        rim = 76 - .012 * (y - 61).clip(-30, 30) ** 2
        p[:, :, 0] -= under * np.logaddexp(0, (x - rim) / 5) * 4.4
        if wrap:
            round_sweep(p)
        if not hangs and kind in (FULL, BODY, FINE, LOOSE, WISP, FILL):
            turn_forelock(p, kind)
            if ear:
                # Keep the temple ends of the ear sweeps at their original height.
                weight = np.clip((104 - y) / 33, 0, 1) * np.clip((z + 18) / 17, 0, 1)
                shift = drop(x) * weight * weight * (3 - 2 * weight)
                z += shift * np.clip((y - 29) / 60, .25, .88)
                y -= shift
        if hangs == 1:
            # Lift only the buried roots that run under the side locks at the left ear.
            helix = np.interp(-z, [36, 49, 62, 73, 96, 110, 124], [60, 69, 78, 80, 80, 72, 56])
            weight = np.clip((43 - y) / 10, 0, 1) * np.clip((y + 66) / 20, 0, 1)
            weight *= np.clip((x - 42) / 12, 0, 1) * np.clip((-z - 32) / 17, 0, 1)
            x += weight * np.logaddexp(0, helix - x)
        if hangs >= 2:
            # Keep the loose lengths off the cheek and the projecting rim of the ear.
            p = np.ascontiguousarray(p)
            q = p.reshape(-1, 3)
            clearance = np.clip((42 - q[:, 1]) / 17, 0, 1) * 5.4
            for step in range(3):
                moved, _ = push(q, clearance)
                shift = (moved - q).reshape(rows, cols, 3)
                shift[clearance.reshape(rows, cols) == 0] = 0
                p += shift
                if step < 2:
                    p[1:-1] += .18 * (p[2:] + p[:-2] - 2 * p[1:-1])
        if not ear and not hangs and kind not in (ROOT, STRAY) and np.any((x > 40) & (z < -23)):
            under_leaf(p, kind)
        if ear:
            # The outer rim projects beyond the scalp. Smooth across the hollow inside it.
            sign = np.sign(x[0, 0])
            if sign > 0:
                # Keep the sweep below the point of the leaf.
                high = 10 + .85 * np.logaddexp(0, z + 39)
                y -= 1.6 * np.logaddexp(0, (y - high) / 1.6)
            edge = np.interp(-z, [0, 13, 27, 43, 54, 63, 75, 96, 104, 116, 130],
                             [57, 62, 68, 71, 74, 76.5, 78.7, 79, 73, 67, 59])
            shell = edge + .6 * np.sin(np.pi * uv[:, :, 1]) + 1.6 * shade
            drape = shell + np.logaddexp(0, sign * x - shell) * .62
            x += (sign * drape - x) * np.maximum(np.clip((-z - 1) / 21, 0, 1), np.clip((32 - y) / 16, 0, 1))
            n = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
            n *= np.where(sign * n[:, :, :1] < 0, -1, 1)
        along = unit(np.gradient(p, axis=0))
        ids = nearest(p) if kind == FILL else np.full((rows, cols), nearest(p[0, cols // 2]))
        strips.append(dict(many=np.array([[0, rows]]), across=[[cols, play, far, -1 if ear else int(hangs)]],
                           pos=p.reshape(-1, 3), nrm=n.reshape(-1, 3), tan=along.reshape(-1, 3),
                           uv=uv.reshape(-1, 2), kind=np.tile([kind, shade], (rows * cols, 1)),
                           tri=grid(np.arange(rows) * cols, np.arange(cols)), root=ids.ravel()))

    def card(line, width, kind, play=0, far=0, face=None, taper=.52, hangs=False, segments=None, wrap=False, inner=False, ear=False):
        if segments:
            line, v = resample(line, segments)
            if np.ndim(face) == 2:
                face = CubicSpline(np.linspace(0, 1, len(face)), face)(v)
        else:
            v = np.linspace(0, 1, len(line))
        along = unit(np.gradient(line, axis=0))
        out = unit(line - MID) if face is None else face
        side = unit(np.cross(along, out))
        for i in range(1, len(side)):
            if side[i] @ side[i - 1] < 0:
                side[i] *= -1
        angle = (rand(-.21, .21) + rand(.12, .38) * np.sin(v * rand(3, 8) + rand(0, 6)))[:, None]
        side = side * np.cos(angle) + np.cross(side, along) * np.sin(angle)
        out = np.cross(side, along)
        radius = width * .5 * (.62 + .38 * np.clip(v * 7, 0, 1)) * (1 - taper * v ** 3)
        if kind == WET:
            radius = width * .5 * (.96 + .04 * np.sin(np.pi * v)) * (1 - .83 * v ** 2.1)
        if hangs >= 2 and kind != WET:
            radius *= 1 - .33 * v
        if hangs and kind != WET:
            # Stagger the first full cross section under the overlying hair.
            s = np.clip(v / (.10 + .06 * np.sin(line[0, 2]) ** 2), 0, 1)
            radius *= .08 + .92 * s * s * (3 - 2 * s)
        radius *= 1 + .13 * np.sin(v * rand(5, 12) + rand(0, 6))
        x = np.array([-1., 0., 1.])[None, :, None]
        bend = rand(.12, .30)
        p = line[:, None] + radius[:, None, None] * (x * side[:, None] - bend * x * x * out[:, None])
        n = unit(out[:, None] + 2 * bend * x * side[:, None])
        u = [.0, .5, 1.] if rng.random() < .5 else [1., .5, .0]
        uv = np.stack(np.meshgrid(u, v), -1)
        if inner:
            p, n, uv = p[:, ::2], n[:, ::2], uv[:, ::2]
        append(p, n, uv, kind, rand(.025, .995), play, far, hangs, wrap, ear)

    def thread(line, width, kind, play=0, hangs=False, ear=False):
        t = np.linspace(0, 1, len(line))
        along = unit(np.gradient(line, axis=0))
        side = unit(np.cross(along, unit(line - MID)))
        radius = .5 * width * (.62 + .38 * np.clip(5 * t, 0, 1)) * (1 - .96 * t ** 1.7)
        p = line[:, None] + side[:, None] * radius[:, None, None] * np.array([-1, 1])[None, :, None]
        n = np.repeat(np.cross(side, along)[:, None], 2, axis=1)
        uv = np.stack(np.meshgrid([0, 1], t), -1)
        if kind == STRAY:
            # Store the signed radius in units of 1/640 mm for the vertex shader.
            uv[:, :, 0] = (128 + radius[:, None] * [-640, 640]) / 255
        append(p, n, uv, kind, rand(.04, .98), play, 0, hangs, ear=ear)

    for guides, count, steps in [(RIGHT, 40, 24), (LEFT, 38, 17), (NAPE, 22, 13)]:
        # The inner loft follows the same guides as the cards above it.
        t = np.linspace(0, 1, steps + 1)
        across = np.linspace(0, 1, count + 1)
        fan = CubicSpline(np.linspace(0, 1, len(guides)), [curve(g, t) for g in guides], bc_type='natural')
        q = fan(across).transpose(1, 0, 2)
        n = unit(q - MID)
        u, v = np.meshgrid(across, t)
        distance = np.cumsum(np.linalg.norm(np.gradient(q, axis=0), axis=2), axis=0)
        fade = np.minimum(np.minimum(u, 1 - u) * 12, (distance - distance[:1] - 14) / 17)
        p = q - n * (2 + 5 * np.sin(v * np.pi))[:, :, None]
        # Thin the hidden loft across the fan. Keep its full length around the skull.
        if guides is not NAPE:
            p, n, u, fade = (a[:, ::2] for a in (p, n, u, fade))
        append(p, n, np.stack([u, fade.clip(0, 1)], -1), FILL, 0, 2, 4, False, wrap=guides is RIGHT)
        for layer, many in enumerate([count, count, count // 2]):
            for j in range(many):
                s = (j + rand(.04, .96)) / many
                line = fan(s)
                side = unit(np.cross(np.gradient(line, axis=0), line - MID))
                lift = [rand(-4, 0), rand(0, 5), rand(4, 10)][layer]
                across_lock = [4, 9, 20][layer] * np.sin(t * rand(4, 7) + rand(0, 6))
                depth = lift + 2.5 * np.sin(12 * t + 25 * s)
                if guides is NAPE:
                    across_lock *= .48
                    depth *= .58
                line += (side * across_lock[:, None] + unit(line - MID) * depth[:, None]) * np.sin(t * np.pi)[:, None] ** .67
                if guides is RIGHT:
                    # Bury the bottom of the long sweep under hair rising from the nape.
                    line += np.array([0, 0, 13]) * (np.clip(1 - s * 4, 0, 1) * np.exp(-((t - .6) / .21) ** 2))[:, None]
                if guides is NAPE:
                    line[0, 1] += 3 + 4 * np.sin(j * 31.4 + layer * 4 + s * 26)
                    line[0] = surface(line[0], .05)
                if layer == 2:
                    reach = rand(.48, 1)
                    if guides is RIGHT and s < .8:
                        reach = .72 + .28 * reach
                        line -= unit(line - MID) * (13 * t ** 4)[:, None]
                    line = curve(line, t * reach)
                kind = rng.choice([[FULL, FULL, BODY], [BODY, FINE, FINE], [LOOSE, WISP, WISP]][layer])
                width = rand(*[(21, 31), (12, 21), (7, 19)][layer])
                if guides is NAPE and layer < 2:
                    kind = BODY if layer == 0 else FINE
                if guides is not NAPE and s < .46:
                    kind = max(kind, BODY if layer == 0 else FINE)
                    width *= .84
                card(line, width, kind, 2 if layer == 0 or (layer == 1 and j % 2 == 0) else 0,
                     3 if not layer and j % 2 == 0 else 0, taper=.36, wrap=guides is RIGHT)

    # A narrow tongue of the filling layer bridges the part behind the first hairs.
    u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 11))
    x = -15 + 24 * u
    bx, by, _ = curve(BROW, np.linspace(0, 1, 240)).T
    slope = np.interp(x, bx, np.gradient(by, bx))
    start = np.interp(x, bx, by) + 12 * np.sqrt(1 + slope ** 2)
    y = start + (112 - start) * v ** 1.85
    z = CubicSpline([64, 72, 82, 95, 115], [11, 6, -3, -21, -41])(y)
    p = np.stack([x, y, z + 2.5 * (1 - v) ** 2 - .008 * (x + 8) ** 2], -1)
    fade = np.minimum((1 - abs(u)) * 5, np.minimum((y - start) / 4, (1 - v) * 7))
    append(p, unit(p - MID), np.stack([.5 + .5 * u, fade.clip(0, 1)], -1), FILL, 1, 2, 3, False)

    # Short overlapping locks close the valley between the two fans.
    part = [(-17, 63, 13), (-19, 78, 10), (-21, 98, -3), (-18, 119, -28), (-16, 134, -61)]
    for j in range(52):
        sign = 1 if j % 2 else -1
        u = (j // 2 + rand(0, .9)) / 26
        root = curve(part, u)
        root[0] += rand(-2, 2) - sign * (7 if j % 4 < 2 else 1)
        t = np.linspace(0, 1, 11)
        reach = rand(28, 55)
        h = rand(11, 24) if j % 4 >= 2 else rand(7, 14)
        q = root + np.stack([t * sign * reach, np.sin(t * 2.2) * h - t ** 2 * 9,
                              np.sin(t * 3) * 6 - t ** 2 * (8 + 31 * u)], 1)
        q[:, 2] += 1.5 * np.sin(9 * t + j)
        if sign < 0:
            # Turn the ends down and back before they reach the silhouette.
            turn = np.clip((-q[:, 0] - 46) / 24, 0, 1) ** 2
            q += turn[:, None] * [10, -7, -21]
        card(q, rand(12, 20), FINE if u < .14 else FULL if j % 4 < 2 else FINE, 2 if j % 4 < 2 else 0,
             3 if j % 8 < 2 else 0)

    # Fan out the short hairs along the brow. The final depth follows each size of skin.
    def front_hairs(strip, j, x):
        cols = strip['across'][0][0]
        p = strip['pos'].reshape(-1, cols, 3)
        uv = strip['uv'].reshape(-1, cols, 2)
        v = uv[:, :, 1]
        seed = strip['kind'][0, 1]
        bunch = j % 5 in (0, 2)
        if bunch:
            strip['kind'][:, 0] = BABY
            strip['across'][0][1] = 2 if cols == 3 else 3
            strip['across'][0][2] = 3 if j % 10 == 0 else 0
        direction = np.tanh((x + 15) / 11)
        length = 26 + 6 * seed if bunch else 10 + 13 * seed
        flow = direction * (.29 + .25 * seed) * v + .21 * np.sin(4 * v + j) * v
        flow += .23 * v * (1 - v) * np.exp(-(x / 22) ** 2)
        if bunch:
            width = 6 + 3.3 * np.sin(j * 1.73) ** 2
            v = v ** 1.15
        else:
            width = (.1 + .08 * seed) * (1 - .93 * v ** 2) * np.minimum(.28 + v * 3, 1)
        p[:, :, 0] = x + length * flow + (uv[:, :, 0] - .5) * width
        offset = 3.6 * np.sin(2.13 * j) ** 2 if bunch else 9 * np.sin(4.1 * j) ** 2
        by = np.interp(p[:, :, 0], bx, brow_y)
        p[:, :, 1] = by - drop(p[:, :, 0], 10) + offset + v * length
        p[:, :, 2] = surface(p, 0)[:, :, 2]
        strip['root'][:] = nearest(surface(p[0, cols // 2], 0))
        strip['tan'][:] = unit(np.gradient(p, axis=0)).reshape(-1, 3)

    bx, brow_y, _ = curve(BROW, np.linspace(0, 1, 240)).T
    # Short hairs rise off the skin before joining larger groups on the same path.
    for back, edge, count in [(False, BROW, 310), (True, [g[0] for g in NAPE], 146)]:
        for j in range(count):
            u = (j + rand(.05, .95)) / count
            root = curve(edge, u)
            x = root[0]
            grouped = j % 5 == 0
            root[1] += rand(-3, 8) if grouped else rand(-7, 5)
            root[1] += 1.3 * np.sin(x * .27)
            if back:
                root[1] -= 6
                d = [.54 - x * .004, 1, -.7]
            else:
                root[1] -= drop(x)
                root[2] += .5 * drop(x)
                side = np.sign(x + 18 + rand(-3, 3))
                d = [side * rand(.4, 1.2), rand(.45, 1.1), -.5 - abs(x) / 41]
            t = np.linspace(0, 1, 7 if grouped else 6)
            root = surface(root, .03)
            direction = unit(np.array(d) + rng.normal(0, .22, 3))
            length = rand(24, 42) if grouped else rand(8, 25)
            line = root + t[:, None] * direction * length
            line += np.sin(np.pi * t)[:, None] * rng.normal(0, 1.25, 3)
            height = (.18 + np.sin(t * 2.4) * rand(.55, 2.6)) * (1.7 if grouped else 1)
            line = surface(line, height)
            line[1:-1] = (line[:-2] + 2 * line[1:-1] + line[2:]) / 4
            if grouped:
                card(line, rand(5, 10), BABY, 2 if j % 15 == 0 else 0)
            else:
                thread(line, rand(.105, .21), ROOT, 3 if j % 9 == 0 else 0)

            if not back and abs(x) < 41:
                front_hairs(strips[-1], j, x)

    # Each pair gathers near the brow before separating beside the cheek.
    tendrils = [
        [(-20, 78, 13), (-37, 56, 19), (-45, 28, 19), (-48, -3, 15),
         (-51, -30, 10), (-58, -58, 4), (-64, -103, 6)],
        [(-42, 68, 4), (-55, 42, 8), (-60, 14, 5), (-64, -9, 2),
         (-69, -37, -5), (-70, -70, -6), (-64, -110, -3)],
        [(21, 80, 15), (40, 55, 18), (48, 31, 17), (52, 6, 12),
         (55, -24, 6), (61, -52, -1), (58, -94, -3)]
    ]
    for i, guide in enumerate(tendrils):
        t = np.linspace(0, 1, 141)
        for j in range(2):
            sign = 1 if i == 2 or (i == 1 and j) else -1
            axis = curve(guide, t * (1 - j * .14))
            axis[:, 0] = sign * abs(axis[:, 0])
            fan = (j - .5) * (2.7 + 3.1 * np.sin(9 * t + i) + 5 * t)
            line = axis + fan[:, None] * [sign, .1, -.62]
            card(line, 3.55 if not j else 2.65, WET, 2, 4 if not j else 0,
                 np.array([sign * .67, 0, 1]), hangs=2 if sign < 0 else 4, segments=25)
        for j in range(5):
            sign = 1 if i == 2 or (i == 1 and j == 1) else -1
            v = t * [.81, 1.01, .19, .22, .27][j]
            offset = (.5 + 4 * v) * np.sin(v * rand(6, 12) + j) + (j - 2) * (v + .35)
            line = curve(guide, v)
            line[:, 0] = sign * abs(line[:, 0])
            line += offset[:, None] * [sign, .1, -.7]
            thread(resample(line, 18 if j < 2 else 6)[0], rand(.14, .23), STRAY,
                   3 if j == 1 else 0, 2 if sign < 0 else 4)

    # The locks behind the comb pass beneath its point and fall forward over the ear.
    for j in range(34):
        a = (j + rand(0, 1)) / 34
        q = np.array([(47, 94, -47 - a * 22), (65, 46, -58 - a * 25), (76, 0, -47 - a * 32),
                      (82, -37, -24 - a * 41), (78, -83, -3 - a * 37),
                      (78, -150, 25 - a * 29), (83, -230, 75), (82, -335, 112)], float)
        q += rng.normal(size=q.shape) * [3.7, 2, 3.6]
        line = curve(q, np.linspace(0, rand(.84, 1.02), 161))
        card(line, rand(11, 21), rng.choice([BODY, FINE, LOOSE]), 2 if j % 4 == 0 else 0,
             4 if j % 8 == 0 else 0, np.array([1., 0, .85]), hangs=True, segments=25)

    tail = [(57, 57, -77), (73, 17, -88), (84, -26, -96), (87, -72, -75), (91, -120, -43),
            (92, -164, -6), (89, -210, 43), (86, -265, 84), (85, -360, 108)]
    spread = CubicSpline([0, .15, .43, .75, 1], [13, 17, 31, 37, 46], bc_type='natural')
    for j in range(145):
        t = np.linspace(0, 1, 181)
        v = t * rand(.82, 1.08)
        line = curve(tail, v)
        a = j * 2.4 + np.sin(5 * v + rand(0, 6)) * rand(.1, .51) + .6 * v
        radius = np.sqrt(rand(.01, 1)) if j < 78 else rand(.93, 1.15) if j < 102 else rand(1.12, 1.32)
        ring = np.stack([np.cos(a), .5 * np.sin(a), np.sin(a)], 1)
        opening = np.clip((47 - line[:, 1]) / 98, 0, 1)
        thickness = spread((v - .09) / .91) * (.27 + .73 * opening)
        line += ring * radius * thickness[:, None] * [1, .55, .68]
        line[:, 1] += 7 * np.sin(j * 1.63) * (1 - opening)
        line += np.sin(t[:, None] * rand(6, 14) + rand(0, 6, 3)) * [3, 2, 3]
        if j >= 102:
            thread(resample(line, 27)[0], rand(.15, .27), STRAY, hangs=True)
            continue
        kind = [FULL, BODY, BODY, FINE][j % 4] if j < 78 else rng.choice([FINE, LOOSE, WISP])
        segments = 14 if radius < .70 else 20 if radius < .90 else 28
        play = (2 if radius >= .9 else 3) if j % 2 == 0 else 0
        far = 4 if j % 5 == 0 or (j < 78 and j % 5 == 3) else 0
        card(line, rand(18, 28) if j < 78 else rand(8, 17), kind, play, far,
             ring + [0, 0, .45], taper=.39, hangs=True, segments=segments, inner=radius < .9)

    # Loose hairs climb out of the crown and turn back into neighbouring locks.
    for j in range(43):
        fan = RIGHT if j % 2 else LEFT
        k = rng.integers(len(fan) - 6, len(fan))
        t = np.linspace(0, 1, 15)
        line = curve(fan[k], rand(.02, .28) + t * rand(.24, .56))
        side = unit(np.cross(np.gradient(line, axis=0), line - MID))
        line += np.sin(t[:, None] * np.pi) * (unit(line - MID) * rand(5, 13) + side * rand(-18, 18))
        tucked = line - unit(line - MID) * np.clip((line[:, 2:3] + 82) / 40, 0, 1) * 5
        card(tucked, rand(4, 11), WISP, wrap=fan is RIGHT)
        if j % 2 == 0:
            thread(line, rand(.17, .29), STRAY)

    # Sweep down from each temple onto the helix, then tuck into the nape or tail.
    def sweep(sign, a, jitter, reach=1.):
        q = np.array([(53, 47 + 11 * a, -4), (61, 22 + 19 * a, -12),
                      (67, 1 + 31 * a, -27), (73, -12 + 35 * a, -46),
                      (78, -22 + 39 * a, -66), (79, -26 + 41 * a, -85),
                      (75, -20 + 38 * a, -104), (61, -8 + 30 * a, -130)])
        if sign > 0:
            q[-2:] = [(81, -31 + 32 * a, -94), (85, -51 + 22 * a, -89)]
        q += jitter
        q[:, 0] *= sign
        return curve(q, np.linspace(0, reach, 111))

    def side_lock(sign, j, count):
        a = .09 + .91 * j / (count - 1)
        line = sweep(sign, a, rng.normal(0, 1.7, (8, 3)))
        card(line, rand(14, 21), BODY if j % 3 else FINE, 2 if j % 2 == 0 else 0,
             3 if j % 4 == 0 else 0, face=np.array([sign, .12, .23]), segments=14, ear=True)

    def side_hair(sign, j):
        a = rand(-.39, .2)
        line = sweep(sign, a, np.sin(np.arange(24).reshape(8, 3) * 1.7 + j) * rand(1, 4), rand(.54, .97))
        line[:, 1] += rand(2, 7) * np.sin(np.linspace(0, rand(5, 9), len(line)) + j)
        thread(resample(line, 12)[0], rand(.15, .32), STRAY, ear=True)

    for j in range(19):
        side_lock(-1, j, 19)
    for j in range(32):
        side_hair(-1, j)

    # Cast-off strands cross the outer locks on her right.
    for j in range(32):
        x = rand(-7, 3)
        q = [(-56, 84, -33), (-78, 53, -41), (-85, 15, -48), (-92, -21, -50),
             (-79, -63, -38), (-90, -116, -23)]
        q = q + rng.normal(size=(len(q), 3)) * [3.5, 4, 4] + [x, 0, (j % 3 - 1) * 17]
        q[2:5, 0] += 7 * np.sin(2.4 * j + np.arange(3) * 1.6)
        q[-2:, 0] += rand(-15, 10)
        line = resample(curve(q, np.linspace(0, rand(.60, 1.13), 120)), 16)[0]
        thread(line, rand(.14, .32), STRAY, 4 if j % 5 == 0 else 0, True)

    # The lower point of the leaf disappears under a sweep that skirts its front rim.
    for j in range(12):
        a = j / 11
        q = [(27, 94, -12), (56, 50, -7 - 8 * a), (63 + 4 * a, 26, -14 - 10 * a),
             (68 + 6 * a, 6, -20 - 16 * a), (76 + 6 * a, -16, -32 - 17 * a),
             (79, -53, -24 - 17 * a), (76, -94, -13), (83, -155, 20)]
        line = curve(q + rng.normal(0, 1.3, (len(q), 3)), np.linspace(0, 1, 140))
        card(line, rand(8, 12), FINE if j % 2 else BODY, 2 if j % 2 == 0 else 0,
             4 if j % 4 == 0 else 0, np.array([1., 0, .4]), hangs=True, segments=18)

    # Fine hairs bridge neighbouring sweeps and break the outline above the ear.
    for j in range(18):
        h = rand(22, 90)
        q = [(-62, h + 9, -19), (-81, h + 7, -39), (-92, h, -67),
             (-89, h - 9, -96), (-76, h - 17, -124), (-53, h - 21, -140)]
        q = q + rng.normal(0, 2.5, (len(q), 3)) + [max(h - 42, 0) ** 2 * .005, 0, 0]
        thread(curve(q, np.linspace(0, 1, 17)), rand(.15, .25), STRAY)

    # The inner locks pass behind the comb and join the tail below the earlobe.
    for j in range(9):
        a = j / 8
        q = [(47, 91, -55), (63, 36, -62 - 19 * a), (76 + 12 * a, 5, -42 - 35 * a),
             (85 + 5 * a, -28, -43 - 38 * a), (83, -65, -31 - 34 * a),
             (82, -118, -3 - 33 * a), (85, -171, 19 - 24 * a), (84, -249, 73)]
        line = curve(q + rng.normal(0, 1.4, (len(q), 3)), np.linspace(0, 1, 141))
        card(line, rand(14, 19), BODY, 2 if j % 2 == 0 else 0, 4 if j % 3 == 0 else 0,
             np.array([1., 0, .25]), hangs=True, segments=21)

    # Short locks arc around the lower rim.
    for j in range(4):
        q = [(33, 93, -13), (59, 47, -21), (70, 31, -26 - .35 * j),
             (75, 18, -29 - j), (79, 6, -36 - 2 * j),
             (82, -21, -46 - j), (81, -63, -31)]
        line = curve(q + rng.normal(0, .7, (len(q), 3)), np.linspace(0, 1, 101))
        card(line, 12, FULL if j % 2 else BODY, 2, 4 if j == 1 else 0, np.array([1., 0, .45]), hangs=True, segments=17)

    # Cross the join above the ear diagonally, catching the longer locks underneath.
    for j in range(6):
        a = j / 5
        q = [(48, 80, -79), (70, 44, -64 - 16 * a), (82, 20, -62 - 17 * a),
             (88, -3, -65 - 24 * a), (91, -29, -62 - 26 * a), (90, -62, -54 - 15 * a),
             (87, -102, -34), (89, -140, -8)]
        line = curve(q + rng.normal(0, 1.5, (len(q), 3)), np.linspace(0, 1, 141))
        card(line, rand(15, 21), BODY if j % 2 else FINE, 3 if j % 3 == 0 else 0,
             4 if j % 3 == 0 else 0, np.array([1., 0, 0]), hangs=True, segments=17)

    # Each wet bunch separates into a lighter ribbon and a single trailing hair.
    # The three chains carry the cheek edge, the outer curtain and the comb side.
    # Rows give x and z beside the cheek, length, width, sideways swing and end drift.
    curtains = {
        2: [(56, 7, 132, 3.6, -3, 5), (61, -1, 178, 4.7, -6, 10),
            (65, -12, 87, 3.1, 3, 6), (70, -24, 184, 4.8, 3, -4),
            (73, -32, 144, 3.6, -2, 7)],
        3: [(77, -39, 167, 5.1, 5, -5), (80, -44, 117, 3.1, 5, 9),
            (82, -50, 161, 4.9, -4, 13), (85, -57, 82, 4, 4, 3),
            (89, -65, 184, 4.2, 2, 4), (88, -71, 146, 3.2, 4, -7)],
        4: [(59, 1, 117, 3.3, 1, 6), (63, -6, 142, 4.2, -3, 8),
            (65, -10, 174, 4.9, 2, 10), (69, -16, 129, 3.9, -4, 8)]
    }
    for group, locks in curtains.items():
        sign = 1 if group == 4 else -1
        face = np.array([sign * .86, 0., 1.])
        for j, (x, z, length, width, swing, drift) in enumerate(locks):
            high = 43 + 5 * np.sin(2.3 * j)
            root = (x - 12, high, z - 10)
            fall = 12 * np.sin(j * 2.6) if group == 3 else 4 * np.sin(j * 2.6) - 5
            q = [root, (x - 4, 26, z - 3), (x, 4, z),
                 (x + swing, -31, z + fall * .5), (x - .5 * swing + .5 * drift, -75, z + fall),
                 (x + drift, -117, z + fall + 3), (x + drift - swing, -151, z + fall + 9)]
            t = np.linspace(0, 1, 121)
            line = curve(q, t * length / np.linalg.norm(np.diff(q, axis=0), axis=1).sum())
            line[:, 0] *= sign
            line += np.sin(t[:, None] * rand(6, 10) + rand(0, 6, 3)) * [1.8, 0, 2]
            steps = 10 + int(length / 17)
            card(line, width, FINE if j % 3 != 2 else LOOSE, 3 if j % 2 == 0 else 0,
                 4 if j % 3 == 0 else 0, face, taper=.95, hangs=group, segments=steps)
            s = np.sin(t * rand(6, 10) + j) * (.4 + 2.9 * t)
            split = line + s[:, None] * [sign, .1, -.7]
            card(split, width * .30, WET, face=face, hangs=group, segments=steps, inner=True)
            loose = split + (s * 1.4 + t * (j % 3 - 1) * 5)[:, None] * [sign, 0, .5]
            thread(resample(loose, steps)[0], rand(.19, .31), STRAY, hangs=group)

    # A recessed panel keeps daylight out between the locks at small sizes.
    u, v = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 13))
    p = np.stack([sweep(-1, a, np.zeros((8, 3)))[np.linspace(0, 110, 13).astype(int)]
                  for a in u[0]], axis=1)
    p[:, :, 0] += 3
    p[:, :, 1] += 4 * (1 - u)
    fade = np.minimum(np.minimum(u, 1 - u) * 5, np.minimum(v, 1 - v) * 6)
    append(p, unit(p - MID), np.stack([u, fade.clip(0, 1)], -1), FILL, .02, 2, 3, False, ear=True)

    for j in range(15):
        side_lock(1, j, 15)
    for j in range(16):
        side_hair(1, j)
    for sign in (-1, 1):
        for j in range(10):
            line = sweep(sign, rand(-.32, .09), rng.normal(0, 2.6, (8, 3)), rand(.53, .98))
            t = np.linspace(0, 1, len(line))
            line[:, 1] -= (5 + 8 * np.sin(2.4 * j)) * t ** 2
            line[:, 2] += (4 + 12 * np.cos(2.4 * j)) * t ** 3
            card(line, rand(5, 11), FINE if j % 3 == 1 else LOOSE, 3 if j % 3 == 0 else 0, 4 if j % 4 == 0 else 0,
                 face=np.array([sign, 0, .32]), taper=.82, segments=11, inner=True, ear=True)


def nape(image, p, tri, uv):
    """Remove the old painted tufts under the baby hairs."""
    from mesh import raster
    from scipy.ndimage import gaussian_filter

    x, y, z = p[tri].mean(1).T
    region = tri[(z < -75) & (y < -15) & (y > -90)]
    at, bary, _ = raster(uv * image.size, -p[:, 2], region, *image.size)
    inside = at >= 0
    x, y, z = (p[region[at[inside]]] * bary[inside, :, None]).sum(1).T
    colour = np.asarray(image).astype(float)
    bare = (y < -65) & (z < -102)
    tone = np.median(colour[inside][bare], 0)
    mix = np.zeros(at.shape, np.float32)
    mix[inside] = np.clip((-z - 85) / 14, 0, 1) * np.clip((y + 72) / 11, 0, 1) * np.clip((-y - 26) / 13, 0, 1)
    mix = gaussian_filter(mix, 2)
    shade = 1 - .72 * np.clip((y + 57 - .11 * abs(x)) / 24, 0, 1)
    colour[inside] += (shade[:, None] * tone - colour[inside]) * mix[inside, None]
    return Image.fromarray(np.rint(colour).astype('uint8'))
