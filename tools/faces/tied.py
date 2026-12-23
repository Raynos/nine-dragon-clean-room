"""Comb a fitted scalp into a knot. All distances are in millimetres."""

import numpy as np
from scipy.interpolate import CubicSpline, LinearNDInterpolator, RectBivariateSpline
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

from cards import grid, unit
from strands import FULL, BODY, FINE, LOOSE, WISP, BABY, FILL, ROOT, STRAY


MID = np.array([0., 6., -65.])


def polar(d):
    """Unroll directions about the crown so the surface has no seam at the nape."""
    xz = d[..., ::2]
    angle = np.arctan2(np.linalg.norm(xz, axis=-1), d[..., 1])
    return unit(xz) * angle[..., None]


def scalp(points):
    # Bridge the ear from the surrounding skin. Projecting to the nearest vertex
    # here would pull locks onto the projecting rim.
    x, y, z = points.T
    ear = (abs(x) > 45) & (y < 12) & (z < -55) & (z > -88)
    d = points[(y > -95) & ~ear] - MID
    radius = LinearNDInterpolator(polar(d), np.linalg.norm(d, axis=1))
    axis = np.linspace(-2.9, 2.9, 321)
    r = radius(*np.meshgrid(axis, axis, indexing='ij'))
    near = distance_transform_edt(np.isnan(r), return_distances=False, return_indices=True)
    r = RectBivariateSpline(axis, axis, gaussian_filter(r[tuple(near)], 1.15))

    def surface(q):
        a, b = np.moveaxis(polar(q - MID), -1, 0)
        return MID + r.ev(a, b)[..., None] * unit(q - MID)

    def project(q):
        side = unit(np.cross(q - MID, [0, 0, 1]))
        up = unit(np.cross(q - MID, side))
        n = unit(np.cross(surface(q + side) - surface(q - side),
                          surface(q + up) - surface(q - up)))
        return surface(q), n

    return project


def comb(hairline, centre, messy=False, peak=0, round_ear=0):
    """Each guide goes from the edge, over the head, to the base of the knot."""
    h = hairline - 71
    low = 0 if messy else np.clip((90 - centre[1]) / 125, 0, 1)
    edge = np.array([
        [0, 62 + h, 11], [21, 65 + h, 9], [39, 54 + h, 6], [50, 43 + .7 * h, 2],
        [53, 29 + .4 * h, -8], [54, 14, -18], [54, -7, -38], [57, -2, -55],
        [65, 10, -68], [66, 7, -83], [63, -8, -87], [55, -31, -86],
        [38, -49, -105], [20, -58, -115], [0, -65, -119]])
    # a small head: the hair comes this many mm nearer to the ear from above and from behind
    edge += round_ear * np.array([[0, 0, 0]] * 6 + [[0, 0, .2], [0, -.25, .3], [0, -.55, .45], [0, -.5, .8], [.05, -.35, 1], [.1, -.3, 1], [.1, -.2, .6], [0, -.1, .2], [0, 0, 0]])
    high = np.array([
        [0, 99, -51], [25, 94, -51], [43, 86, -48], [54, 76, -50],
        [60, 65, -56], [64, 50, -65], [65, 39, -75], [65, 35, -88],
        [62, 33, -105], [56, 31, -117], [50, 24, -125], [43, 13, -134],
        [27, 8, -144], [15, 5, -147], [0, 3, -149]])
    neck = np.array([
        [0, 96, -84], [24, 92, -83], [43, 84, -82], [56, 70, -80],
        [62, 56, -80], [65, 40, -80], [66, 27, -85], [65, 21, -96],
        [60, 18, -111], [53, 13, -123], [46, 2, -130], [36, -16, -132],
        [25, -31, -132], [14, -39, -129], [0, -44, -128]])
    middle = high + low * (neck - high)
    # Space guides by their separation on both rings, keeping the two sides continuous.
    spacing = np.linalg.norm(np.diff(edge, axis=0), axis=1) + np.linalg.norm(np.diff(middle, axis=0), axis=1)
    s = np.r_[0, np.cumsum(spacing)] / spacing.sum()
    rings = np.stack([edge, middle], axis=1)
    rings = np.concatenate([rings[:0:-1] * [-1, 1, 1], rings])
    fan = CubicSpline(np.r_[-s[:0:-1], s], rings, bc_type='periodic')

    def boundary(u):
        root, mid = np.moveaxis(fan(u), -2, 0)
        along = fan(u, 1)[..., 0, :]
        inward = unit(np.cross(root - MID, along))
        # Recess the corners above the temples and break the arch into smaller bays.
        bay = 4.6 * np.exp(-((abs(u) - .20) / .047) ** 2)
        drift = 1.65 * np.sin(39 * u + .6) + 1.25 * np.sin(72 * u) + .75 * np.sin(115 * u - .2)
        free = np.clip((abs(abs(u) - .6) - .09) / .1, 0, 1)
        shift = bay + drift * free * np.clip((1 - abs(u)) * 19, 0, 1)
        if peak:
            shift -= peak * np.exp(-(u / .036) ** 2)
        return root + inward * shift[..., None], mid

    def path(u, t):
        start, mid = boundary(u)
        # The low tie needs a second turn over the back of the skull.
        back = np.array([0., 2., -152.]) + (mid - [0, 96, -84]) * [.75, .56, .3]
        back[1] = max(back[1], centre[1] - 12)
        bend = .5 * (mid + centre)
        bend += low * np.clip((mid[1] + 35) / 100, 0, 1) * (back - bend)
        return CubicSpline([0, .46, .73, 1], [start, mid, bend, centre], bc_type='natural')(t)

    return path, boundary


def grow(strips, person, skin, used, tree):
    seed = person.get('hair_seed', 37)
    rng = np.random.default_rng(seed)
    rand = rng.uniform
    knot = person.get('knot', {})
    messy = knot.get('messy', False)
    high = person['style'] == 'tied'
    centre = np.array(knot.get('centre', [0, 91, -124] if high else [0, -36, -151]), float)
    radius = knot.get('width', 62) / 2
    depth = knot.get('depth', 50) / 2
    height = person.get('hair_height', 5.3)
    project = scalp(skin[used])
    path, boundary = comb(person.get('hairline', 69), centre, messy, knot.get('peak', 0), knot.get('round', 0))
    edge, _ = project(boundary(np.linspace(-1, 1, 1025))[0])
    border = cKDTree(edge)
    scatter = np.random.default_rng([seed, 1]).uniform

    grey = knot.get('grey', 0)

    def append(p, n, v, kind, play=0, far=0, fade=1., width=None):
        rows, cols = p.shape[:2]
        uv = np.empty((rows, cols, 2))
        uv[..., 0] = np.linspace(0, 1, cols)[::rng.choice([-1, 1])]
        uv[..., 1] = np.broadcast_to(v, (rows, cols))
        if kind == STRAY:
            uv[..., 0] = (128 + width[:, None] * [-320, 320]) / 255
        ids = used[tree.query(p if kind == FILL else p[0, cols // 2])[1]]
        shade = rand(.05, 1)
        if grey:
            # Keep the thick locks dark. Select whole wisps by their roots,
            # favouring the rim above the brow and the temples.
            x, _, z = p[0].mean(0)
            rim = np.clip((z + 73) / 43, 0, 1)
            temple = rim * np.clip((abs(x) - 32) / 20, 0, 1)
            chance = grey * (.055 + .59 * rim + .36 * temple)
            if kind in (FULL, BODY, FILL, CORD):
                chance = 0
            elif kind in (FINE, LOOSE, WISP):
                chance *= .17
            shade = .92 + .08 * shade if shade > 1 - chance else .025 + .15 * shade
        strips.append(dict(many=np.array([[0, rows]]), across=[[cols, play, far, 0]],
                           pos=p.reshape(-1, 3), nrm=n.reshape(-1, 3),
                           tan=unit(np.gradient(p, axis=0)).reshape(-1, 3),
                           uv=uv.reshape(-1, 2), kind=np.tile([kind, shade], (rows * cols, 1)),
                           tri=grid(np.arange(rows) * cols, np.arange(cols)),
                           fade=np.broadcast_to(fade, (rows, cols)).ravel(),
                           root=np.broadcast_to(ids, (rows, cols)).ravel()))

    def around_ear(p):
        # Slide the hairs away from the nearest side of the helix.
        x, y, z = np.moveaxis(p, -1, 0)
        dy, dz = y + 14, z + 72 + .13 * (y + 10)
        r = np.hypot(dy / 26, dz / 17.4)
        outward = unit(np.stack([0 * x, dy / 26 ** 2, dz / 17.4 ** 2], -1))
        travel = np.logaddexp(0, (1 - r) * 23) * np.clip((abs(x) - 44) / 8, 0, 1)
        return p + outward * travel[..., None]

    def ribbon(line, out, width, kind, play=0, far=0, fade=1., cols=2, bend=0.):
        t = np.linspace(0, 1, len(line))
        along = unit(np.gradient(line, axis=0))
        side = unit(np.cross(along, out))
        out = np.cross(side, along)
        if kind in (STRAY, ROOT):
            width = width * (.64 + .36 * np.minimum(t * 5, 1)) * (1 - .94 * t ** 2)
        x = np.linspace(-1, 1, cols)[None, :, None]
        cross = x * side[:, None] - bend * x ** 2 * out[:, None]
        p = line[:, None] + (.5 * np.asarray(width))[..., None, None] * cross
        n = unit(out[:, None] + 2 * bend * x * side[:, None])
        if kind == BABY:
            p = around_ear(p)
        append(p, n, t[:, None], kind, play, far, fade, width)

    def sides(p):
        x, y, _ = p.T
        above = np.clip((68 - y) / 27, 0, 1)
        if messy:
            fullness = 1 - .47 * np.clip((16 - y) / 60, 0, 1)
            return fullness * (1 - .42 * above * np.clip((abs(x) - 42) / 17, 0, 1))
        return 1 - .51 * above * np.clip((abs(x) - 42) / 17, 0, 1)

    def edge_weight(u):
        return np.clip((abs(u) - .21) / .1, 0, 1)

    def sweep(u, steps, start, layer, reach=1., lift=0., phase=0., rate=0.):
        # A comb path can run almost parallel to the ear. Measure across the
        # hairline there, since even a long path may still be on the rim.
        t = np.linspace(0, .99, 81)
        q = path(u, t)
        wave = np.sin(rate * t + phase)
        side = unit(np.cross(np.gradient(q, axis=0), q - MID))
        swing = np.sin(np.pi * t) * wave * [2.2, 5, 10, 0][layer]
        p, _ = project(q + side * swing[:, None])
        distance = border.query(p)[0]
        # A short wisp over the ear may reach its inset late on the way to a low knot.
        first = min(.83, np.interp(start, np.maximum.accumulate(distance), t))
        last = min(.99, max(first + .1, reach))
        v = np.linspace(first, last, steps + 1)
        if not high:
            # The long sweep to a low knot needs more rows over the convex crown.
            arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
            lo, hi = np.interp([first, last], t, arc)
            if layer != 3:
                steps = int(np.clip(np.ceil((hi - lo) / 14), 5, 22))
            v = np.interp(np.linspace(lo, hi, steps + 1), arc, t)
        p, n = project(CubicSpline(t, p)(v))
        d = border.query(p)[0]
        rise = np.clip((d - start) / max(6, 28 - start), 0, 1)
        if layer == 3:
            loft = height * (.51 if high else .31) + 1.7 * np.sin(np.pi * v)  # (clear of the skull: seen from afar its few triangles cut the corners)
        else:
            loft = lift + .58 * np.cos(41 * u + v * 6) + .42 * np.sin(rate * v + phase)
        if messy:
            rise *= .45 + .55 * np.clip((d - 12) / 38, 0, 1)
            loft += 2.1 * np.sin(44 * u + 14 * v) + 1.55 * np.sin(71 * u - 18 * v)
        if layer != 3:
            # Bury the tips where a loose card ends on the exposed sweep.
            loft *= np.clip((last - v) / .12, 0, 1)
        p += n * (.08 + sides(p) * rise * loft)[:, None]
        gather = np.clip((v - .81) / .19, 0, 1) ** 2
        p += (centre - p) * gather[:, None]
        return p, n, v, d

    across = np.linspace(-1, 1, 57)
    # how far behind the hairline the closed hair begins; light hair hides no bare band there
    begin = knot.get('begin', 18.5)
    # and past the temples: hair drawn up to a high knot leaves the skin over the ear bare, unless it begins sooner there
    later = knot.get('ears', begin + 8) - begin

    def delayed(u, much):
        # sooner only at the ear itself: at the temples the fine hairs make the edge
        return much * (edge_weight(u) if much > 0 else np.clip((abs(u) - .43) / .09, 0, 1))
    setback = delayed(across, later)
    fill = [sweep(u, 14, begin + delay + 1.3 * np.cos(12 * np.pi * u), 3, .98)
            for u, delay in zip(across, setback)]
    p, n, _, inset = [np.stack(a, axis=1) for a in zip(*fill)]
    append(p, n, np.clip((inset - begin + .5 - setback) / 13, 0, 1), FILL, 2, 3)

    for layer, count in enumerate([96, 96, 60]):
        for j in range(count):
            u = 2 * (j + rand(.22, .78)) / count - 1
            reach = .98 if layer < 2 else rand(.52, .99)
            rate, phase = rand(4, 10), rand(0, 6.28)
            lift = height + [-.35, .9, 2.3][layer] + rand(-.65, .65)
            kind = rng.choice([(FULL, FULL, BODY), (BODY, FINE, FINE), (LOOSE, WISP)][layer])
            width = rand(*[(14, 19), (9, 15), (6, 12)][layer])
            start = scatter(16, 24) if not layer else scatter(6, 18)
            if not layer:
                start += begin - 18.5
            start += delayed(u, later if not layer or kind == BODY else min(later, 4))
            p, n, v, d = sweep(u, 14 if layer < 2 else 12, start, layer, reach, lift, phase, rate)
            spread = np.clip((d - start) / 13, 0, 1)
            taper = np.clip((v[-1] - v) / .12, 0, 1)
            width *= (.06 + .94 * spread) * (1 - .71 * v ** 3) * (.06 + .94 * taper)
            fade = np.clip((d - start) / 11, 0, 1) * taper
            fade[0] = 0
            play = 2 if not layer and j % 3 else 0
            curved = not layer and (high or len(v) > 12)
            bend = rand(.06, .15) if not layer else .025
            if play and len(v) >= 17:
                play = 1
            ribbon(p, n, width, kind, play, 4 if not layer and j % 2 == 0 else 0,
                   fade[:, None], 3 if curved else 2, bend if curved else .025)
            if not np.any(fade):
                strips.pop()

    def fringe(grouped, count, keep, extra=False, outer=False):
        for j in range(count):
            u = (j + rand(.15, .85)) * 2 / count - 1
            if outer:
                u = np.sign(u) * (.29 + .71 * abs(u))
            elif extra:
                u = np.sign(u) * np.interp(abs(u), [0, .34, .76, 1], [0, .48, .75, 1])
            root, ahead = path(u, [0, .075])
            start, normal = project(root)
            # Follow the comb rather than the local waviness of the hairline.
            a = abs(u)
            direction = ahead - root
            turn = np.clip((a - .22) / .13, 0, 1)
            up = np.interp(a, [.32, .4, .46, .51, .6, .68, .78, .92, 1],
                           [.5, .84, 1.32, 1.9, .93, 1.25, 2.5, 3.5, 5.])
            combed = np.array([0., up, -1.])
            aim = (1 - turn) * unit(direction) + turn * unit(combed)
            along = unit(aim - normal * (aim @ normal))
            side = np.cross(along, normal)
            play = j % keep == 0
            t = np.linspace(0, 1, 6 if grouped else 5)
            reach = rand(28, 38 if play else 41) if grouped else rand(14, 35)
            # Spread roots through the depth of the fringe as well as along its length.
            depth = (j * .309 + rand(0, .26) + (.39 if extra else 0)) % 1
            if grouped and play:
                depth = .45 * depth + (.43 if extra else .09)
            shift = -4 + 22 * depth ** (.9 if grouped else .74)
            if a > .78:
                shift = max(-4, shift - rand(0, 2))
            if outer:
                shift = 3 + 18 * depth
            offset = along
            if .42 < a < .79:
                tangent = boundary(u + .04)[0] - boundary(u - .04)[0]
                inward = unit(np.cross(normal, tangent))
                offset = unit(along + 1.3 * inward)
                if .5 < a < .74:
                    shift = .83 * max(shift, 0)
            bend = rand(-.17, .17) * t * reach + rand(-1.8, 1.8) * np.sin(np.pi * t)
            bend += .9 * np.sin(31 * u) * np.sin(2 * np.pi * t)
            q = start + shift * offset + reach * t[:, None] * along + bend[:, None] * side
            p, n = project(around_ear(q))
            lift = rand(2.7 if play else 1.9, 4.4) if grouped else rand(.6, 2.2)
            if not grouped and j % 21 == 0:
                lift = rand(3, 5)
            rise = np.sin(t * 2.2) * np.clip((shift + t * reach + 4) / 23, .18, 1)
            p += n * (.12 + sides(p) * lift * rise)[:, None]
            if grouped:
                width = rand(10, 14) * (.86 + .14 * np.sin(np.pi * t))
                fade = np.clip((shift + reach * t + 4) / 19, .22, 1)
                weight = edge_weight(u)
                width *= 1 - weight * (.48 - .22 * t)
                fade *= 1 - weight * np.clip((24 - shift - reach * t) / 26, 0, .72)
                fade[[0, -1]] = 0
                stride = 3 if outer or (extra and j % 6) else 2
                ribbon(p, n, width, BABY, stride if play else 0, fade=fade[:, None])
            else:
                diameter = rand(.10, .16) * (1 - edge_weight(u) * .24 * (1 - t))
                ribbon(p, n, diameter, ROOT if play else STRAY, 2 if play else 0)

    fringe(True, 140, 2)
    fringe(False, 380, 11)

    for sign in (-1, 1):
        for j in range(44):
            t = np.linspace(0, 1, 9 if j < 2 else 6)
            z = rand(-46, -35)
            y = rand(0, 13)
            length = y + (rand(23, 27) if j < 2 else rand(11, 22))
            q = np.stack([sign * (56 - 4 * t), y - length * t,
                          z - rand(1, 6) * t + rand(-3, 3) * np.sin(t * 4)], 1)
            p, n = project(around_ear(q))
            p += n * (.14 + np.sin(t * 2.6) * (2.5 if j < 2 else rand(.45, 1.45)))[:, None]
            if 2 <= j < 8:
                ribbon(p, n, 5.4 * (1 - t * .7), BABY, 2, fade=np.sin(np.pi * t[:, None]) ** .6)
            else:
                ribbon(p, n, rand(.13, .18) if j < 2 else rand(.085, .145), STRAY if j < 2 or j % 3 else ROOT)

    for j in range(21):
        u = 2 * (j + rand(.1, .9)) / 21 - 1
        t = np.linspace(0, 1, 18)
        v = rand(.02, .29) + t * rand(.38, .66)
        bow = np.sin(np.pi * t)
        lift = height - 1 + bow * (rand(4, 8) + 1.2 * np.sin(9 * t + j))
        q = path(u, v)
        side = unit(np.cross(np.gradient(q, axis=0), q - MID))
        p, n = project(q + side * (bow * rand(-13, 13))[:, None])
        p += n * (sides(p) * lift * np.clip(border.query(p)[0] / 26, 0, 1))[:, None]
        ribbon(p, n, rand(.12, .19), STRAY)

    if grey:
        # Narrow streaks run from the fringe into the top layer of the sweep.
        for j in range(66):
            u = (1 if j % 2 else -1) * rand(.005, .43)
            v = np.linspace(.005, rand(.28, .59), 11)
            q = path(u, v)
            across = unit(np.cross(np.gradient(q, axis=0), q - MID))
            drift = np.sin(9 * v) * rand(-6, 6) + np.sin(21 * v) * rand(-1, 1)
            p, n = project(q + across * drift[:, None])
            rise = np.clip(border.query(p)[0] / 31, 0, 1)
            loft = height + 2.8 + 1.25 * np.sin(18 * v + j)
            p += n * (sides(p) * rise * loft)[:, None]
            ribbon(p, n, rand(1.1, 2.75), LOOSE, 2 if j % 4 == 0 else 0)
            strips[-1]['kind'][:, 1] = rand(.93, 1)

    if messy:
        # Loops lift away from the same comb paths as the larger locks.
        for j in range(160):
            u = rand(-1, 1)
            t = np.linspace(0, 1, 12)
            v = rand(.09, .64) + t * rand(.12, .32)
            q = path(u, v)
            across = unit(np.cross(np.gradient(q, axis=0), q - MID))
            wave = np.sin(np.pi * t)
            wiggle = wave * (rand(-10, 10) + 4 * np.sin(10 * t + j))
            p, n = project(q + across * wiggle[:, None])
            lift = height - 5 + wave * (rand(9, 17) + 4 * np.sin(11 * t + j))
            p += n * (sides(p) * lift * np.clip(border.query(p)[0] / 30, 0, 1))[:, None]
            ribbon(p, n, rand(.12, .19), STRAY)

    for k, points in enumerate(person.get('loose', [])):
        # Locks that have come out of the tie and hang beside the face, through these points on the skin.
        line = CubicSpline(np.linspace(0, 1, len(points)), np.array(points, float), bc_type='natural')
        pick = np.random.default_rng([seed, 7, k])
        fine = person.get('locks') == 'fine'  # three narrow locks and more single hairs, each ending somewhere else
        for j in range(15 if fine else 13):
            t = np.linspace(0, 1, 12)
            strand = j > (2 if fine else 5)
            shift = pick.uniform(-1, 1, 3) * ([7, 5, 6] if fine else [4, 3, 4] if strand else [2.6, 2, 3])
            wave = np.sin(np.pi * t * pick.uniform(1.2, 2.2) + pick.uniform(0, 2)) * t * pick.uniform(1.5, 4)
            q = line(t * pick.uniform(.45 if fine else .72, 1.06)) + shift * (.3 + t)[:, None] + wave[:, None] * [.4, 0, 1]
            p, n = project(q)
            p += n * (1.2 + 5.5 * np.sin(np.pi * np.minimum(t * .62, 1)) + .35 * j)[:, None]
            if strand:
                ribbon(p, n, pick.uniform(.14, .2), STRAY)
            else:
                ribbon(p, n, pick.uniform(*((1.8, 3.4) if fine else (5, 8))) * (1 - .6 * t ** 2), [BODY, FINE, BODY, FINE, LOOSE, LOOSE][j], [2, 2, 2, 0, 0, 0][j], [4, 0, 0, 0, 0, 0][j])

    if 'plait' in knot:
        first = len(strips)
        plait(knot, rng, append, ribbon, strips)
        anchor = used[tree.query(centre)[1]]
        for strip in strips[first:]:
            strip['across'][0][3] = PLAIT
            strip['root'] = np.full(len(strip['pos']), anchor)
    elif 'tail' in knot:
        first = len(strips)
        ponytail(knot, rng, append, ribbon, strips)
        anchor = used[tree.query(centre)[1]]
        for strip in strips[first:]:
            strip['root'] = np.full(len(strip['pos']), anchor)
    else:
        wind(centre, radius, depth, rng, append, ribbon, messy)

    # Add the finer hairs after winding so changes in their number leave the knot intact.
    fringe(True, 172, 2, extra=True)
    fringe(False, 510, 11, extra=True)
    fringe(True, 112, 5, outer=True)
    fringe(False, 228, 14, outer=True)


PLAIT = -2
CORD = 11


TAIL = -3


def tail_path(knot, t):
    """Rest curve shared by the cards and the chain, starting inside the band."""
    centre = np.array(knot['centre'], float)
    length = knot['tail']
    if centre[1] > 0:
        arc = CubicSpline([0, .21, .43, .68, 1],
                          [[0, 0, 0], [1, 9, -23], [2, -1, -45],
                           [2, -28, -56], [-2, -70, -46]], bc_type='natural')
        return centre + arc(t) * (length / 120)
    drop = t * length
    back = CubicSpline([0, 28, 75, 145, 235, 350, 420], [0, 7, 16, 35, 47, 54, 57], bc_type="natural")(drop)
    return centre + np.stack([3 * np.sin(5 * t), -drop, -back], -1)


def ponytail(knot, rng, append, ribbon, strips):
    high = knot['centre'][1] > 0
    radius = knot['width'] / 2
    rand = rng.uniform
    right = np.array([1., 0., 0.])
    tau = 2 * np.pi
    steps = 16 if high else 22

    def frame(t):
        p = tail_path(knot, t)
        along = unit(tail_path(knot, t + .001) - tail_path(knot, t - .001))
        return p, unit(np.cross(along, right))

    def shell(p, up, r, kind, play, far):
        a = np.linspace(0, tau, 17)
        n = right * np.cos(a[:, None]) + up[:, None] * np.sin(a)[None, :, None]
        append(p[:, None] + n * r[:, None, None], n, 1., kind, play, far)

    # Fan out towards the skull on the inner side of the tie.
    centre, up = frame(np.zeros(1))
    axis = np.cross(right, up)
    d = np.linspace(-30, 0, 9)
    line = centre + d[:, None] * axis
    if not high:
        line[:, 2] += -.52 * d
    r = np.interp(d, [-30, -17, -6, 0], [1.35, 1.16, .86, .8]) * radius
    shell(line, np.repeat(up, len(d), 0), r * .83, FILL, 2, 4)
    for j in range(30):
        a = tau * j / 30 + d * rand(-.013, .013)
        n = right * np.cos(a[:, None]) + up * np.sin(a[:, None])
        ribbon(line + n * r[:, None], n, r * .9, FULL, 2 if j % 3 == 0 else 0,
               4 if j % 5 == 0 else 0, bend=.18)
    d = np.linspace(-6, 5, 9)
    shell(centre + d[:, None] * axis, np.repeat(up, len(d), 0),
          radius * (.94 + .035 * np.cos(1.38 * d) - .46 * (abs(d + .5) / 5.5) ** 8), CORD, 2, 4)

    # Close the tie inside both lips, including at the coarsest detail.
    d = np.linspace(-4, 4, 5)
    shell(centre + d[:, None] * axis, np.repeat(up, len(d), 0),
          radius * np.array([.76, .89, .9, .89, .76]), FILL, 2, 2)
    first = len(strips)
    t = np.linspace(0, .9, steps + 1)
    p, up = frame(t)
    shell(p, up, radius * np.interp(t, [0, .12, .4, .68, .9],
                                  [.87, .84, .86, .51, .02] if high else [.71, .81, .86, .67, .02]),
          FILL, 2, 4)

    for layer, count in enumerate([68, 66, 42, 96]):
        for j in range(count):
            single = layer == 3
            s = np.linspace(0, 1, (12 if single else steps) + 1)
            end = rand(.79, 1.05) if layer == 0 or not high else rand(.56, 1.04)
            t = s * end
            p, up = frame(t)
            a = tau * (j + rand(.1, .9)) / count + t * rand(-.48, .48)
            a += rand(.025, .12) * np.sin(t * rand(6, 12) + j)
            n = right * np.cos(a[:, None]) + up * np.sin(a[:, None])
            spread = np.clip((t - .025) / .27 if high else t / .095, 0, 1)
            root = rand(.35, .76)
            outer = rand(*[(.64, 1.12), (.94, 1.34), (1.14, 1.52), (1.12, 1.62)][layer])
            loft = root + spread * (outer - root + .07 * np.sin(12 * t + j))
            if high:
                loft *= 1.0 + .17 * np.sin(np.pi * t) - .58 * t ** 2
            else:
                loft *= 1 - .31 * t ** 3
            p += n * (loft * radius)[:, None]
            p += s[:, None] ** 3 * rand(-1, 1, 3) * ([7, 5, 11] if high else [13, 6, 8])
            if high and layer >= 2:
                # The shorter outside hairs break away on the back of the arc.
                p[:, 2] -= s ** 3 * np.clip(-n[:, 2], 0, 1) * rand(2, 22)
            if single:
                ribbon(p, n, rand(.1, .18), STRAY)
            else:
                width = rand(*[(12, 18), (8, 14), (5, 10)][layer])
                taper = np.clip((1 - s) * 4, 0, 1)
                width *= (.45 + .55 * spread) * (.06 + .94 * taper)
                play = 2 if (layer == 0 and j % 2 == 0) or (layer == 1 and j % 4 == 0) else 0
                far = 4 if layer == 0 and j % 3 == 0 else 0
                ribbon(p, n, width, [FULL, BODY, FINE][layer], play, far, taper[:, None], bend=.12)
                if not high:
                    # The start of each lock is hidden inside the band.
                    strips[-1]['uv'][:, 1] = .09 + .91 * strips[-1]['uv'][:, 1]
    for strip in strips[first:]:
        strip['across'][0][3] = TAIL


def over(knot, drop):
    """The braid's way over the shoulder: its middle at each length, and the two directions across it.

    `over` lists the places it passes after the knot. It leaves the knot downwards."""
    way = np.array([knot['centre'], *knot['over']], float)
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(way, axis=0), axis=1))]
    line = CubicSpline(u, way, bc_type=((1, [0., -1., 0.]), (2, [0., 0., 0.])))(np.linspace(0, u[-1], 600))
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    end = unit(line[-1] - line[-2])
    line = np.r_[[line[0] + [0, 80, 0]], line, [line[-1] + 160 * end]]
    d = np.r_[-80, d, d[-1] + 160]
    along = unit(np.gradient(line, d, axis=0))
    across = np.empty_like(along)
    a = np.array([1., 0., 0.])
    for i, t in enumerate(along):  # carried along without a twist of its own
        a = across[i] = unit(a - (a @ t) * t)
    third = np.cross(along, across)
    drop = np.asarray(drop, float)
    return [np.stack([np.interp(drop, d, q[:, k]) for k in range(3)], -1) for q in (line, across, third)]


def bent(knot, p, n):
    """A weave made straight down, laid along that way."""
    middle, a, b = over(knot, -p[..., 1])
    up = np.cross(b, a)
    n = np.broadcast_to(n, p.shape)
    return middle + p[..., :1] * a + p[..., 2:] * b, unit(n[..., :1] * a + n[..., 1:2] * up + n[..., 2:] * b)


def spine(knot, drop):
    """The same centre line guides the weave and the joints down the back."""
    if 'over' in knot:
        return np.stack([0 * drop, -drop, 0 * drop], -1)
    origin = np.array(knot['centre'], float)
    back = np.interp(drop, [0, 26, 65, 135, 220, 340, 480], [0, 8, 19, 43, 55, 64, 67])
    return origin + np.stack([0 * drop, -drop, -back], -1)


def plait(knot, rng, append, ribbon, strips):
    length = knot['plait']
    radius = knot['width'] / 2
    depth = knot['depth'] / knot['width']
    tau = 2 * np.pi
    rand = rng.uniform
    if 'over' in knot:
        flat, card = append, ribbon

        def append(p, n, *a, **k):
            flat(*bent(knot, p, n), *a, **k)

        def ribbon(p, n, *a, **k):
            card(*bent(knot, p, n), *a, **k)

    def tube(line, r, sides, play, far, kind=FILL):
        angle = np.linspace(0, tau, sides + 1)
        normal = np.stack([np.cos(angle), 0 * angle, np.sin(angle)], 1)
        p = line[:, None] + r[:, None, None] * normal
        along = np.gradient(p, axis=0)
        n = unit(np.cross(np.cross(along, normal), along))
        append(p, n, 1., kind, play, far)

    # A narrow continuous core closes the spaces between the three lobes.
    d = np.r_[np.linspace(-36, 0, 5), np.linspace(0, length, 37)[1:], length + np.array([5, 11, 17, 23])]
    core = spine(knot, d)
    core[:, 2] += np.interp(d, [-36, -18, 0, 16], [26, 17, 4, 0])
    r = np.interp(d, [-36, -18, 0, 18, length, length + 23], [12, radius * .86, .72 * radius, .52 * radius, 6, .2])
    tube(core, r, 8, 2, 4)

    t = np.linspace(0, 1, 97)
    d = length * t
    axis = spine(knot, d)
    size = radius * (1 - .41 * t)
    bind = np.clip((length - d) / 16, 0, 1)
    taper = np.clip(d / 12, 0, 1) * np.clip((length - d) / 5, 0, 1)
    for j in range(3):
        # Each lock traces a figure eight. At successive crossings the
        # approaching outside lock passes behind the other one in head space.
        a = tau * (knot.get('turns', 4) * t + j / 3)
        x = .57 * np.sin(a)
        z = .39 * depth * np.sin(2 * a)
        line = axis + np.stack([x, 0 * t, z], 1) * (size * (.46 + .54 * bind))[:, None]
        r = size * (.47 + .025 * np.cos(6 * a)) * (.78 + .22 * bind)
        tube(line, (.65 + .29 * taper) * r, 8, 2, 3)
        for k in range(12):
            angle = tau * k / 12 + .28 * np.sin(a + j) + rand(-.09, .09)
            n = np.stack([np.cos(angle), 0 * t, np.sin(angle)], 1)
            loft = r * (1.14 + .055 * np.sin(3 * a + k))
            p = line + n * (loft * (.64 + .36 * taper))[:, None]
            ribbon(p, n, r * (1.66 * taper + .28), BODY if k % 3 == 1 else FULL,
                   2 if k % 3 == 0 else 0, 4 if k == 9 else 0, fade=taper[:, None], bend=.11)
            # The exposed length of the card has neither a cut root nor a bare tip.
            strips_uv = strips[-1]['uv']
            strips_uv[:, 1] = .09 + .79 * strips_uv[:, 1]
        for k in range(5):
            angle = tau * k / 5 + .48 * np.sin(a + k)
            n = np.stack([np.cos(angle), 0 * t, np.sin(angle)], 1)
            p = line + n * (r + np.sin(np.pi * t) * (1 + 1.7 * np.sin(a * 2 + k)))[:, None]
            ribbon(p[::2], n[::2], rand(.12, .18), STRAY)

    # Blend the three shoulders into the sweep above the first crossing.
    for j in range(20):
        t = np.linspace(0, 1, 11)
        a = tau * j / 20 + .45 * t
        n = np.stack([np.cos(a), 0 * t, np.sin(a)], 1)
        d = -33 + 57 * t + 6 * np.sin(13 * j) * (1 - t)
        p = spine(knot, d) + n * (radius * (1.6 - .97 * t))[:, None]
        p[:, 2] += np.interp(t, [0, .28, .52, 1], [33, 13, 2, 0]) + 3 * np.cos(5 * j) * (1 - t)
        ribbon(p, n, 17 * (1 - .65 * t), BODY, 2 if j % 2 == 0 else 0, 3 if j % 4 == 0 else 0, bend=.24)

    # Fan a few more locks over the back of the gather.
    for j in range(11):
        t = np.linspace(0, 1, 12)
        d = -43 + 68 * t + 7 * np.sin(4 * j)
        p = spine(knot, d)
        p[:, 0] += (j - 5) * (6 - 4.5 * t) + 2 * np.sin(t * 6 + j)
        p[:, 2] += np.interp(t, [0, .26, .54, .8, 1], [8, -9, -16, -12, -5]) + .34 * (j - 5) ** 2
        n = np.broadcast_to([(j - 5) * .11, 0., -1.], p.shape)
        ribbon(p, n, 14 - 6 * t, FULL, 3 if j % 3 == 1 else 0, bend=.16)

    for j in range(70):
        t = np.linspace(0, 1, 10)
        a = tau * j / 70 + .29 * np.sin(t * 4 + j)
        n = np.stack([np.cos(a), 0 * t, np.sin(a)], 1)
        d = length - 2 + t * rand(37, 53)
        p = spine(knot, d) + n * (rand(1, 6) + t * rand(0, 7) + 2 * np.sin(t * 5))[:, None]
        if j < 32:
            ribbon(p, n, rand(5, 10) * (1 - .96 * t), BODY if j % 2 else FULL,
                   2 if j % 3 == 0 else 0, 3 if j % 5 == 0 else 0)
        else:
            ribbon(p, n, rand(.11, .19), STRAY)

    # Two turns of fine cord at the waist.
    d = length + np.linspace(-2, 2, 9)
    tube(spine(knot, d), 7.3 + .45 * np.sin(np.linspace(0, 2 * np.pi, 9)) ** 2, 16, 2, 4, CORD)


def wind(centre, radius, depth, rng, append, ribbon, messy):
    """Wind the locks from the base around a filled oval, tucking the ends across its pole."""
    axis = unit(centre - MID)
    right = unit(np.cross(axis, [0, 1, 0]))
    up = np.cross(right, axis)
    rand = rng.uniform

    def oval(a, b, lift):
        radial = np.cos(a)[..., None] * up + np.sin(a)[..., None] * right
        ring = radial * np.sin(b)[..., None]
        pole = np.cos(b)[..., None] * axis
        n = unit(ring / radius + pole / depth)
        p = centre + radius * ring + depth * pole
        return p + n * np.asarray(lift)[..., None], n

    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 25), np.linspace(0, np.pi, 13))
    p, n = oval(a + b, np.pi - b, -2.5)
    append(p, n, 1, FILL, 2, 3)
    for j in range(12):
        phase = j * np.pi / 6 + rand(-.08, .08)
        twist = rand(2.9, 4.3)
        for k, kind in enumerate([FULL, BODY, FINE, WISP, STRAY]):
            t = np.linspace(0, 1, 21)
            b = 2.94 - 3.2 * t
            a = phase + twist * t + .14 * np.sin(7 * t + j) + [0, -.13, .12, .23, -.2][k]
            lift = np.sin(np.pi * t) * ([3.6, 4.1, 4.6, 5.3, 8][k] + .95 * np.sin(10 * t + j)) - 3
            if messy:
                lift += 3.8 * np.sin(8 * t + j) * np.sin(np.pi * t)
                a += .24 * np.sin(11 * t + j)
            p, n = oval(a, b, lift)
            width = radius * [.84, .46, .48, .36, 0][k] * (.51 + .49 * np.sin(np.pi * t))
            if kind == STRAY:
                ribbon(p, n, rand(.11, .17), STRAY)
            else:
                ribbon(p, n, width, kind, 2 if not k or (k == 1 and j % 4 == 0) else 0, 4 if not k else 0,
                       cols=3 if k < 2 else 2, bend=.21 if k < 2 else .04)

    # A loose turn binds the bottom of the knot and disappears under the next wrap.
    for j in range(8):
        t = np.linspace(0, 1, 22)
        a = .55 - 5.9 * t + rand(-.18, .18)
        b = 1.98 + .36 * np.cos(a + .3) + .049 * (j - 4) + .07 * np.sin(7 * t + j)
        lift = -4 + (7 + .29 * j) * np.sin(np.pi * t)
        p, n = oval(a, b, lift)
        if j < 6:
            ribbon(p, n, radius * .42, BODY if j < 3 else LOOSE, 3 if j < 3 else 0, cols=3, bend=.12)
        else:
            ribbon(p, n, .14, STRAY)


    if messy:
        # A tuft curls back over the top of the fastening.
        for j in range(27):
            t = np.linspace(0, 1, 10)
            p = centre + (t * rand(-14, 14) + rand(-6, 6))[:, None] * right
            p += (radius * (.39 + t * rand(.76, 1.24)))[:, None] * up
            p += (depth * (.05 + t ** 2 * rand(1.06, 1.69)))[:, None] * axis
            if j % 3:
                ribbon(p, np.broadcast_to(axis, p.shape), rand(.1, .17), STRAY)
            else:
                ribbon(p, np.broadcast_to(axis, p.shape), 9 * (1 - .9 * t), BODY, 3)
        # Ends slip out together at the top and sides of the turn.
        for j in range(7):
            angle = j * .94
            for k in range(10):
                t = np.linspace(0, 1, 10)
                a = angle + rand(-.15, .15) + t * rand(.34, .91)
                b = 2.16 - rand(.93, 1.74) * t
                p, n = oval(a, b, -5 + t * rand(10, 19) + 3 * np.sin(4 * t))
                p += (t ** 2)[:, None] * rand(-6, 6, 3)
                if k < 4:
                    ribbon(p, n, (1 - .95 * t) * rand(7, 12), BODY if k == 0 else FINE,
                           2 if k == 0 else 0)
                else:
                    ribbon(p, n, rand(.1, .17), STRAY)


def clear_ears(image, p, tri, uv):
    """Replace the square corners of the painted scalp behind each ear with a soft shadow."""
    from PIL import Image
    from mesh import raster

    x, y, z = p[tri].mean(1).T
    region = tri[(abs(x) > 27) & (z < -42) & (z > -124) & (y < 31) & (y > -71)]
    at, bary, _ = raster(uv * image.size, -p[:, 2], region, *image.size)
    inside = at >= 0
    x, y, z = (p[region[at[inside]]] * bary[inside, :, None]).sum(1).T
    colour = np.array(image)
    skin = colour[inside].astype(float)
    neck = (y < -44) & (z < -83) & (z > -101)
    tone = np.median(skin[neck], axis=0)
    behind = np.clip((-z - 79) / 9, 0, 1) * np.clip((z + 109) / 12, 0, 1)
    front = np.clip((z + 63) / 6, 0, 1) * np.clip((-z - 45) / 8, 0, 1)
    blend = np.maximum(behind, .74 * front) * np.clip((y + 44) / 15, 0, 1)
    blend *= np.clip((15 - y) / 12, 0, 1) * np.clip((69 - abs(x)) / 7, 0, 1)
    shadow = .84 - .48 * np.clip((y + 22) / 34, 0, 1)
    skin += blend[:, None] * np.maximum(shadow[:, None] * tone - skin, 0)
    colour[inside] = np.round(skin).astype('uint8')
    return Image.fromarray(colour)
