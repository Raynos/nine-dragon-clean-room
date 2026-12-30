"""Pack a finished head for the page: three sizes of skin (close, play, and far for a figure seen whole), how it moves, hair, lashes, teeth and three pictures.

    python tools/faces/pack.py people/x.json WORK x [folder to write]

Places are whole numbers in 16 bits, moves are kept only where the skin moves, and the page works the normals of a
moved face out for itself. By default it writes src/faces/heads/x/.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import compress
from mesh import normals, weld
from neck import neck, one_skin
from strands import FILL

person, work, name = json.load(open(sys.argv[1])), Path(sys.argv[2]), sys.argv[3]
here = Path(__file__).resolve()
to = Path(sys.argv[4]) if len(sys.argv) > 4 else here.parents[2] / 'src' / 'faces' / 'heads' / name
to.mkdir(parents=True, exist_ok=True)
z, skin, hair = np.load(work / f'out/{name}-fit.npz'), np.load(work / f'out/{name}/skin.npz'), np.load(work / f'out/{name}/hair.npz')
P, T, UV = z['pos'], skin['tri'], skin['uv']
chin = (P[z['pin_tri'][152]] * z['pin_bary'][152][:, None]).sum(0)
# under the jaw the neck keeps its width: shoulders would stand out through whatever is worn round it
ring = P[np.unique(T)]
ring = ring[(np.abs(ring[:, 1] - chin[1] + 17) < 5) & (ring[:, 2] < -20)]
centre, half = (ring.max(0) + ring.min(0))[[0, 2]] / 2, np.minimum((ring.max(0) - ring.min(0))[[0, 2]] / 2, 64)
off = P[:, [0, 2]] - centre
wide = np.linalg.norm(off / half, axis=1).clip(1e-6)
k = np.clip((chin[1] - 14 - P[:, 1]) / 22, 0, 1)
k = (k * k * (3 - 2 * k))[:, None]
slim = np.where(wide > 1, (1 + (wide - 1) * .05) / wide, 1)[:, None]
P = P.copy()
P[:, [0, 2]] = centre + off * (1 + (slim - 1) * k)
# a heavy man's neck widens from the jaw down, and his body's own neck has room inside it
bull = person.get('bull', 1.)
P[:, [0, 2]] = centre + (P[:, [0, 2]] - centre) * (1 + (bull - 1) * np.clip((chin[1] + 12 - P[:, 1]) / 44, 0, 1) * (P[:, 2] < chin[2] - 28))[:, None]
# a child's collar lies close: the throat goes back by so many mm on its way down, the nape stays
if 'throat' in person:
    down = np.clip((chin[1] - 6 - P[:, 1]) / 24, 0, 1)
    P[:, 2] -= person['throat'] * down * down * (3 - 2 * down) * np.clip((P[:, 2] - centre[1] + half[1] * .4) / half[1], 0, 1)
print('neck', (half * 2).round(), 'mm wide and deep, its middle', centre.round())
mid = P[T].mean(1)
T = T[(mid[:, 1] > chin[1] - 8) | (mid[:, 1] > chin[1] - person.get('neck', 90)) & (wide[T].max(1) < 2.6)]  # the clothes begin there
W = weld(P)
N = normals(P, z['tri'], W)
moves = {k: z[f'move_{k}'] for k in person['moves']}
shade_ = skin['shade'].clip(0, 1)

# ---- the neck goes on under the clothes: from the open edge down, a little closer in, so that no one looks into it
E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
pair = {(a, b) for a, b in W[E].tolist()}
rim = np.array([e for e in E.tolist() if W[e[0]] != W[e[1]] and (W[e[1]], W[e[0]]) not in pair and max(P[e[0], 1], P[e[1], 1]) < chin[1] - 12])
edge = np.unique(rim)
at, last = np.full(len(P), -1), edge
at[edge] = np.arange(len(edge))
axis, low = np.array([centre[0], 0., centre[1]]), P[edge][:, 1].min()
for down, close in ((14, .94), (34, .88), (62, .84)) if bull == 1 else ((14, 1), (34, 1), (62, .97)):
    more = P[edge].copy()
    more[:, [0, 2]] = axis[[0, 2]] + (more[:, [0, 2]] - axis[[0, 2]]) * close
    more[:, 1] = low - down
    new = np.arange(len(edge)) + len(P)
    a, b = at[rim[:, 0]], at[rim[:, 1]]
    T = np.concatenate([T, np.stack([last[b], last[a], new[a]], 1), np.stack([last[b], new[a], new[b]], 1)])
    out_ = (P[edge] - axis) * [1, 0, 1]
    P, UV = np.concatenate([P, more]), np.concatenate([UV, UV[edge]])
    N = np.concatenate([N, out_ / np.linalg.norm(out_, axis=1, keepdims=True)])
    shade_ = np.concatenate([shade_, shade_[edge]])
    moves = {k: np.concatenate([d, np.zeros((len(edge), 3))]) for k, d in moves.items()}
    last = new
print('neck', len(rim), 'open edges carried down to', round(float(low - 62 - chin[1])), 'mm from the chin')
blobs, head = {k: [] for k in ('close', 'play', 'hair', 'far')}, {'eyes': z['eyes'].round(3).tolist(), 'radius': round(float(z['radius']), 3), 'moves': list(moves), 'parts': {}}
into = 'close'


def put(a, kind):
    blob = blobs[into]
    size = sum(map(len, blob))
    raw = np.ascontiguousarray(a, dtype=kind).tobytes()
    raw += b'\0' * (-len(raw) % 4)
    blob.append(raw)
    return [size, int(np.asarray(a).size)]


def places(a, reach=None):
    """16-bit whole numbers and the one size that turns them back into millimetres"""
    reach = reach or float(np.abs(a).max()) or 1.
    return put(np.round(a / reach * 32767), '<i2') + [reach]


def simplify(p, n, files, jobs):
    tmp = work / 'out' / name / 'tmp'
    tmp.mkdir(exist_ok=True)
    p.astype('<f4').tofile(tmp / 'p.f32')
    n.astype('<f4').tofile(tmp / 'n.f32')
    for k, t in files.items():
        t.astype('<u4').tofile(tmp / k)
    print(subprocess.run(['node', str(here.parent / 'simplify.mjs'), str(tmp), *jobs], capture_output=True, text=True, check=True).stdout.strip())
    out = {j.split('=')[0]: np.fromfile(tmp / (j.split('=')[0] + '.out'), '<u4').reshape(-1, 3) for j in jobs}
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()
    return out


def part(p, n, uv, tri, move, extra=None):
    """one mesh: only the points its triangles use"""
    u = np.unique(tri)
    new = np.zeros(len(p), int)
    new[u] = np.arange(len(u))
    same = np.unique(np.round(p[u] * 100).astype(int), axis=0, return_inverse=True)[1].reshape(-1)
    first = np.full(same.max() + 1, len(u))
    np.minimum.at(first, same, np.arange(len(u)))
    if len(u) > 65535:
        raise SystemExit(f'{len(u)} points: a piece may have 65,535 at most. Grow less hair')
    m = {'file': into, 'points': len(u), 'triangles': len(tri), 'index': put(new[tri], '<u2'), 'place': places(p[u]), 'normal': put(np.round(n[u] * 127), 'i1'), 'moves': {}}
    if uv is not None:
        m |= {'uv': put(np.round(uv[u].clip(0, 1) * 65535), '<u2'), 'same': put(first[same], '<u2')}
    for k, d in move.items():
        d = d[u]
        far = np.nonzero(np.linalg.norm(d, axis=1) > .05)[0]
        if len(far):
            m['moves'][k] = {'at': put(far, '<u2'), 'by': places(d[far])}
    for k, a in (extra or {}).items():
        m[k] = put(np.round(a[u] * (255 if a.min() >= 0 else 127)), 'u1' if a.min() >= 0 else 'i1')
    return m, u


# ---- skin
c = P[T].mean(1)
front = (c[:, 2] > -55) & (c[:, 1] > -128) & (c[:, 1] < 45)
eye = np.min([np.linalg.norm(c - e, axis=1) for e in z['eyes']], 0) < 27
got = simplify(P, N, {'eye': T[eye & front], 'face': T[front & ~eye], 'rest': T[~front]},
               ['close=eye:6000,face:10000,rest:4000', 'play=eye:1900,face:2900,rest:1100', 'far=eye:560,face:820,rest:520'] if person.get('style') != 'bald' else
               # no hair covers this skull: it needs a rounder outline
               ['close=eye:5400,face:9000,rest:5600', 'play=eye:1700,face:2300,rest:1900', 'far=eye:470,face:730,rest:700'])
shade = {'shade': shade_}
for k, t in got.items():
    into = k
    at = P
    if k == 'far' and person.get('cards') and 'knot' in person:
        # the few triangles of the closed hair cut across the round skull: under them it lies a little deeper
        closed = np.nonzero((hair['kind'][:, 0] == FILL) & (np.repeat(hair['across'][:, 3], hair['across'][:, 0] * hair['many'][:, 1]) == 0))[0]
        away, which = cKDTree(hair['pos'][closed]).query(P)
        sink = hair['fade'][closed][which] * np.clip((18 - away) / 6, 0, 1) * np.clip((P[:, 1] - 20) / 15, 0, 1)
        at = P - N * 4.5 * sink[:, None]
    head['parts'][k], _ = part(at, N, UV, t, moves, shade)

# ---- hair rides the skin point its root stands on
root = hair['root']
spots = {k: np.unique(t) for k, t in got.items()}
cards = person.get('cards', False)
short_cards = cards and person.get('style') in ('parted', 'short')
swept = person.get('style') == 'swept'
bearded = cards and person.get('style') == 'bald'
plait = bearded or (cards and 'plait' in person.get('knot', {}))
tail = cards and 'tail' in person.get('knot', {})
if plait or tail:
    from tied import over, PLAIT, spine, TAIL, tail_path
kind = hair['kind'][:, 0]
if cards:
    from cards import grid, root_coverage, fit_forehead
    from strands import atlas, BABY, FINE, LOOSE, SOLID, WET
    head['cards'] = True
    layout = hair['across']
    group = np.repeat(layout[:, 3], layout[:, 0] * hair['many'][:, 1])
    # The high four bits identify the lock. The low four fade its roots into the scalp.
    coverage = hair['fade'] if 'fade' in hair else root_coverage(hair['pos'], kind, group > 0, group < 0)
    fade = np.rint(15 * coverage)
    # The bridge inside the part has its own feathered boundary.
    fade[(kind == FILL) & (hair['kind'][:, 1] == 1)] = 15
    column = (16 * kind + fade) / 255
else:
    column = kind / 7
kinds = np.stack([column, hair['kind'][:, 1]], 1)
strip = np.concatenate([hair['uv'], kinds], 1)
SMALLER = {'play': ((1, 2), (1, 6), 2, 1.45), 'far': ((1, 5), (1, 30), 3, 2.3)}  # of the locks, of the single hairs, steps left out, wider


def fewer(first, r, one, k, size):
    """in the smaller sizes: some of the locks and of the single hairs, each in fewer steps"""
    keep, of = SMALLER[size][1 if one else 0]
    if k % of >= keep:
        return []
    by = SMALLER[size][2]
    at = np.unique(np.r_[np.arange(0, r, by if r > 2 * by else 1), r - 1]) * 2 + first
    a, b = at[:-1], at[1:]
    return np.stack([a, a + 1, b, a + 1, b + 1, b], -1).reshape(-1, 3)


single = kind[hair['many'][:, 0]] == 7
nth = np.empty(len(single), int)  # each kind counted by itself
for q in (True, False):
    nth[single == q] = np.arange((single == q).sum())


def samples(count, stride):
    return np.r_[np.arange(0, count - 1, stride), count - 1]


def reduced_cards(size):
    pos, uv = hair['pos'].copy(), strip.copy()
    triangles = []
    if bearded:
        from beard import MOUSTACHE
    if short_cards:
        from short import reduce
        directions = hair['nrm']
    for (start, rows), (cols, play, far, group), k in zip(hair['many'], layout, nth):
        end = start + rows * cols
        p = pos[start:end].reshape(rows, cols, 3)
        if kind[start] == SOLID:
            tri = fewer(start, rows, True, k, size)
            if len(tri):
                triangles.append(tri)
                p += (p - p.mean(1, keepdims=True)) * (SMALLER[size][3] - 1)
            continue
        step = play if size == 'play' else far
        if not step:
            continue
        across = 2 if kind[start] == WET else step
        if plait and group == PLAIT:
            across = 4 if cols > 9 and step == 4 else 2
            # With most outer cards gone, the round bundles carry the hair colour.
            if size == 'far' and kind[start] == FILL and not (bearded and cols == 17):
                uv[start:end, 2] = (16 * SOLID + 15) / 255
        elif bearded and size == 'far' and kind[start] == FILL:
            # The jaw lining is exposed between the last few chin locks.
            uv[start:end, 2] = (16 * SOLID + 15) / 255
            uv[start:end, 3] = .18 + .65 * np.clip(1 - abs(p[:,:,0].ravel()) / 48, 0, 1)
        elif not bearded and 'knot' in person and group == 0 and size == 'far' and kind[start] <= FILL:
            # Keep the longer chords outside the simplified crown.
            lift = np.clip((p[:, :, 1] - 10) / 50, 0, 1)
            p += 2.8 * hair['nrm'][start:end].reshape(p.shape) * lift[:, :, None]
            # No fine locks lie over its edge here, so the closed hair itself begins nearer the hairline and closes sooner.
            if kind[start] == FILL:
                ahead = p[0] - p[1]
                p[0] += ahead / np.linalg.norm(ahead, axis=1, keepdims=True).clip(1e-6) * 7 * np.clip((p[0, :, 1:2] - 25) / 20, 0, 1)
                uv[start:end, 2] = (16 * FILL + np.minimum(15, 4 + np.rint(3 * fade[start:end]))) / 255
        elif not bearded and (plait or tail) and step == 1:
            across = 2
            overlap = .58 * np.sin(np.linspace(0, np.pi, rows))
            p += (p - p.mean(1, keepdims=True)) * overlap[:, None, None]
        indices = start + cols * samples(rows, step)
        tri = grid(indices, samples(cols, across))
        if swept and kind[start] == BABY and abs(p[0, :, 0].mean()) < 41 and p[0, :, 2].mean() > 0:
            x = p[:, :, 0]
            if size == 'far':
                x += (x - x.mean(1, keepdims=True)) * 1.1
                # Run the diagonal along the fold in the simplified forehead.
                if abs(x[rows // 2].mean() + 6) < 3:
                    tri = grid(indices, np.arange(cols))
                elif x[0, 0] > x[0, -1]:
                    a, b = indices[:2]
                    tri[:2] = [[a, a + cols - 1, b + cols - 1], [a, b + cols - 1, b]]
                p[rows // 2] = .45 * p[rows // 2 - 1] + .55 * p[rows // 2]
                p[-1] = .8 * p[-2] + .2 * p[-1]
                uv[start:end, 1] *= .82
            elif step == 3:
                # Limit sideways drift as the second row comes down to the old line.
                x[step] = .5 * (x[0] + x[step])
            # Keep a denser slice of the short hairs after dropping rows.
            uv[start:end, 0] = .5 + (uv[start:end, 0] - .5) * (.93 if size == 'play' else .64)
        triangles.append(tri)
        if group < 2 and kind[start] <= LOOSE:
            if not bearded or group != MOUSTACHE:
                p += (p - p.mean(1, keepdims=True)) * (.17 if size == 'play' else .28)
            fuller = max(0, kind[start] - (1 if size == 'play' else 2))
            if kind[start] == LOOSE:
                fuller = FINE
            uv[start:end, 2] = (16 * fuller + fade[start:end]) / 255
        if short_cards and kind[start] <= FILL:
            reduce(p, uv[start:end], directions[start:end], size == 'far', person['style'] == 'parted')
        # Longer chords between the remaining rows need clearance at the ear.
        x, y, z = p.transpose(2, 0, 1)
        if swept and group < 0 and kind[start] == FILL:
            x -= 1.35 * np.exp(-((z + 88) / 18) ** 2)
        if swept and group == 1 and x.max() > 40:
            roots = (z < -54) & (y > -52) & (y < 69)
            edge = np.interp(-z, [54, 64, 74, 99, 109, 123], [68, 77.5, 79, 79, 73, 60])
            edge -= np.clip((y - 15) / 44, 0, 1) * (.35 if size == 'far' else 3.3)
            x[roots] = np.maximum(x[roots], edge[roots])
    return np.concatenate(triangles), pos, uv


def smaller(size):
    if cards:
        return reduced_cards(size)
    long_ = np.zeros(len(hair['pos']), bool)
    long_[:int((hair['many'][:, 0] + 2 * hair['many'][:, 1]).max())] = True
    tri = np.concatenate([q for k, (first, r), one in zip(nth, hair['many'], single) if len(q := fewer(first, r, one, k, size))] + ([hair['cap']] if 'cap' in hair.files else []))
    pos, half = hair['pos'].copy(), (hair['pos'][1::2] - hair['pos'][0::2]) / 2 * (SMALLER[size][3] - 1)
    on = long_[0::2][:, None]
    pos[0::2] -= half * on  # what is left is wider, so that the hair stays as full
    pos[1::2] += half * on
    return tri, pos, strip


# ---- long hair hangs on a few chains of joints; each lock follows the chain nearest its end
from scipy.cluster.vq import kmeans2  # noqa: E402

STEP, hold = 36., person.get('hold', -20)
many = hair['many'][:, 1]
if cards:
    # A whole cross section follows one pair of joints.
    widths = np.repeat(layout[:, 0], many)
    mids = np.add.reduceat(hair['pos'], np.cumsum(widths) - widths, axis=0) / widths[:, None]
    first = np.cumsum(many) - many
else:
    widths = 2
    mids = (hair['pos'][0::2] + hair['pos'][1::2]) / 2
    first = hair['many'][:, 0] // 2
last = mids[first + many - 1]
long = np.nonzero(last[:, 1] < hold - 25)[0]
if cards:
    long = long[layout[long, 3] == 1]
centre, own = kmeans2(last[long] * [1, .35, 1], person.get('chains', 6), seed=4, minit='++') if len(long) > 30 else ([], None)
chains, bone, share = [], np.zeros((len(mids), 2), int), np.zeros(len(mids))
groups = [long[own == c] for c in range(len(centre))]
sweeps = []
if cards:
    # The two sections over the ear and the one before the tail move independently.
    sweeps = [np.flatnonzero(layout[:, 3] == g) for g in np.unique(layout[:, 3]) if g >= 2]
limits = {}
for c, mine in enumerate(groups + sweeps):
    curtain = c >= len(groups)
    anchor, spacing = (10., 26.) if curtain else (hold, STEP)
    if len(mine) < 3:
        continue
    lines = [mids[first[q]:first[q] + many[q]] for q in mine]
    low = np.percentile(last[mine][:, 1], 12)
    joints, fat = [], []
    for y in np.arange(anchor, low, -spacing):
        at = np.array([[np.interp(-y, -np.minimum.accumulate(l[:, 1]), l[:, a]) for a in (0, 2)] for l in lines if l[:, 1].min() < y])
        if len(at) < 3:
            break
        m = np.median(at, 0)
        joints.append([m[0], y, m[1]])
        fat.append(np.percentile(np.linalg.norm(at - m, axis=1), 70))
    if len(joints) < 2:
        continue
    o = 1 + sum(len(j) for j, _ in chains)
    if curtain:
        # Stay inside the clearance baked into the lengths beside the ear.
        limits[len(chains)] = np.interp(np.array(joints)[:, 1], [-130, -94, -68, -42, 10], [29, 14, 4, 2, 0]).round(2).tolist()
    chains.append((joints, fat))
    for q in mine:
        i = np.arange(first[q], first[q] + many[q])
        f = np.clip((anchor - np.minimum.accumulate(mids[i, 1])) / spacing, 0, len(joints) - 1.001)
        bone[i], share[i] = np.stack([o + f.astype(int), o + f.astype(int) + 1], 1), f % 1
        # above the first joint the lock belongs to the head
        up = mids[i, 1] > anchor
        above = np.clip((anchor + 18 - mids[i, 1]) / 18, 0, 1)
        bone[i[up]], share[i[up]] = [0, o], above[up]
hang = {'bone': np.repeat(bone, widths, 0), 'share': np.repeat(share, widths)}
hanging = len(long) + sum(map(len, sweeps))
fronts = {}
if plait:
    if bearded:
        from beard import chain
        knot, (drop, joints, fat) = {}, chain(chin)
    else:
        knot = person['knot']
        count = 14 if 'over' in knot else 8
        drop = np.r_[np.linspace(0, knot['plait'], count), knot['plait'] + 50]
        joints = over(knot, drop)[0] if 'over' in knot else spine(knot, drop)
        fat = np.r_[np.linspace(knot['width'] / 2, 10, count), 6]
    chains.append((joints, fat))
    hanging += int((layout[:, 3] == PLAIT).sum())
    # A single weight field keeps the crossing locks together even where
    # the sides of a card sit higher or lower than its middle.
    braid = group == PLAIT
    if 'over' in knot:
        reach = np.linspace(-40, knot['plait'] + 60, 1500)
        heights = reach[cKDTree(over(knot, reach)[0]).query(hair['pos'][braid])[1]]
        fronts[len(chains) - 1] = int(np.argmax((joints[:, 1] < -215) & (joints[:, 2] > 0)))
    else:
        heights = joints[0, 1] - hair['pos'][braid, 1]
    if bearded:
        fronts[len(chains) - 1] = int(np.argmax(joints[:, 1] < -215))
    f = np.interp(heights, np.r_[-18, drop], np.arange(len(drop) + 1))
    low = np.minimum(f.astype(int), len(drop) - 1)
    hang['bone'][braid] = np.stack([low, low + 1], 1)
    hang['share'][braid] = f - low
if tail:
    knot = person['knot']
    count = 5 if knot['centre'][1] > 0 else 9
    joints = tail_path(knot, np.linspace(0, 1, count))
    fat = knot['width'] * np.interp(np.linspace(0, 1, count), [0, .35, 1], [.44, .56, .22])
    chains.append((joints, fat))
    hanging += int((layout[:, 3] == TAIL).sum())
    # Measure along the arch, since the first locks rise before falling.
    progress = np.linspace(0, 1, 1001)
    curve = cKDTree(tail_path(knot, progress))
    projected = progress[curve.query(mids)[1]]
    for q in np.flatnonzero(layout[:, 3] == TAIL):
        start, rows = hair['many'][q]
        cols = layout[q, 0]
        points = slice(start, start + rows * cols)
        # The rows are evenly spaced in curve time. Estimate each lock's
        # reach from its middle so a flared tip cannot pull the weights back.
        t = np.linspace(0, 1, rows)
        mid = (t >= .2) & (t <= .8)
        reach = np.median(projected[first[q]:first[q] + rows][mid] / t[mid])
        f = np.repeat(np.minimum(t * reach, 1) * (count - 1), cols)
        low = np.minimum(f.astype(int), count - 2)
        hang['bone'][points] = np.stack([low + 1, low + 2], 1)
        hang['share'][points] = f - low
head['chains'] = [{'joints': np.round(j, 1).tolist(), 'fat': np.round(f, 1).tolist()} for j, f in chains]
for index, limit in limits.items():
    head['chains'][index]['swing'] = limit
for index, first_ in fronts.items():  # from this joint on it lies on the chest
    head['chains'][index]['front'] = first_
if 'band' in person:  # a strip of cloth tied round the head, over the hair: rows of points from its upper edge to its lower one
    from strands import STRAY
    b = person['band']  # the middle of its height in front and behind, how wide it is, and how far off the hair (mm)
    round_, rows, cols = np.linspace(-np.pi, np.pi, 73)[:-1], 5, 72
    lies = np.concatenate([P[np.unique(T)], hair['pos'][(group == 0) & (kind != STRAY)]])
    lies = lies[lies[:, 1] > -20]
    a = np.arctan2(lies[:, 0], lies[:, 2] + 75)
    out, high = np.hypot(lies[:, 0], lies[:, 2] + 75), lies[:, 1]
    band = np.zeros((rows, cols, 3))
    for r in range(rows):
        level = b['front'] + (b['back'] - b['front']) * (1 - np.cos(round_)) / 2 + (.5 - r / (rows - 1)) * b['width']
        far_ = np.zeros(cols)
        for c in range(cols):
            near_ = (np.abs((a - round_[c] + np.pi) % (2 * np.pi) - np.pi) < .07) & (np.abs(high - level[c]) < 5)
            far_[c] = np.percentile(out[near_], 97)
        far_ = np.array([np.sort(np.roll(far_, 3 - c)[:7])[3] for c in range(cols)])  # one lock that stands out makes no dent
        far_ = np.real(np.fft.ifft(np.fft.fft(far_) * (np.minimum(np.arange(cols), cols - np.arange(cols)) < 9))) + b['off']
        band[r] = np.stack([np.sin(round_) * far_, level, np.cos(round_) * far_ - 75], 1)
    head['band'] = band.round(1).tolist()
print('chains', [len(j) for j, _ in chains], 'locks on them', hanging, 'of', len(many))

for k, (t, at, strands) in {'hair': (hair['tri'], hair['pos'], strip), 'hair play': smaller('play'), 'hair far': smaller('far')}.items():
    into = k.split()[-1]
    skin_part = 'close' if k == 'hair' else into
    normals_, along = hair['nrm'], hair['tan']
    if cards and swept:
        fit_forehead(at, normals_, along, strands, hair['many'], layout, P[got[skin_part]], skin_part)
    head['parts'][k], u = part(at, normals_, None, t, {}, {'strip': strands, 'along': along * .999 - 1e-6})
    if short_cards or bearded:
        assert len(t) <= {'hair': 45000, 'hair play': 6600, 'hair far': 1800}[k], (k, len(t))
        assert len(u) <= 55000
    elif cards:
        assert len(t) <= {'hair': 61000, 'hair play': 7500, 'hair far': 2000}[k], (k, len(t))
        assert len(u) <= 65000
    head['parts'][k] |= {'bone': put(hang['bone'][u], 'u1'), 'share': put(np.round(hang['share'][u] * 255), 'u1')}
    head['parts'][k] |= {'rides': skin_part, 'root': put(cKDTree(P[spots[skin_part]]).query(P[root[u]])[1], '<u2')}

# ---- teeth: they move with the jaw, as two stiff pieces
tp, tt, tuv = z['teeth_pos'].astype(float), z['teeth_tri'], z['teeth_uv']
lab = connected_components(coo_matrix((np.ones(len(tt) * 2), (np.r_[tt[:, 0], tt[:, 1]], np.r_[tt[:, 1], tt[:, 2]])), shape=(len(tp),) * 2), directed=False)[1]
w = weld(tp)
lab = connected_components(coo_matrix((np.ones(len(tt) * 2), (np.r_[w[tt[:, 0]], w[tt[:, 1]]], np.r_[w[tt[:, 1]], w[tt[:, 2]]])), shape=(w.max() + 1,) * 2), directed=False)[1][w]
lip = (P[z['pin_tri']] * z['pin_bary'][..., None]).sum(1)
# each tooth is a piece; the gums and the tongue are one more, and go with whichever row is nearest
gum = lab == np.bincount(lab).argmax()
mid = np.bincount(lab, tp[:, 1]) / np.maximum(np.bincount(lab), 1)
order = {k: abs(tp[lab == k][:, 0].mean()) for k in np.unique(lab[~gum])}
pairs = [k for k in order if any(j != k and abs(order[j] - order[k]) < 4 and mid[j] > mid[k] + 3 for j in order)]
low = np.isin(lab, pairs)
teeth = np.nonzero(~gum)[0]
reach_, near = cKDTree(tp[teeth]).query(tp[gum])
low[gum] = low[teeth[near]] | (np.abs(tp[gum][:, 0]) < 13) & (tp[gum][:, 2] < -12) & (tp[gum][:, 1] < mid[pairs].mean() + 8)
tt = tt[low[tt].min(1) == low[tt].max(1)]
jaw = (np.abs(P[:, 0]) < 26) & (P[:, 1] < lip[17][1] - 4) & (P[:, 1] > lip[152][1]) & (P[:, 2] > lip[152][2] - 30)
a, b = P[jaw], P[jaw] + moves['jawOpen'][jaw]
U, _, V = np.linalg.svd((a - a.mean(0)).T @ (b - b.mean(0)))
R = (V.T * [1, 1, np.sign(np.linalg.det(V.T @ U.T))]) @ U.T
fall = np.where(low[:, None], (tp - a.mean(0)) @ R.T + b.mean(0) - tp, 0)
print(f'teeth: {len(order) - len(pairs)} above, {len(pairs)} below, open by {np.linalg.norm(fall, axis=1).max():.1f} mm')
tn = normals(tp, tt, w)
seen = ~gum[tt[:, 0]] & (tp[tt].mean(1)[:, 2] > -18)
got = simplify(tp, tn, {'front': tt[seen], 'back': tt[~seen]}, ['teeth=front:1100,back:500', 'play=front:430,back:120', 'far=front:110,back:30'])
# The two speakers in the car use the play cut even at arm's length on a
# phone. At 430 triangles the incisors lost their neighbours on each side.
# Another 15 kB on this mesh keeps the arch intact, including the jaw move.
if name in ('ho', 'officer'):
    got['play'] = got['teeth']
for k, q in (('teeth', got['teeth']), ('teeth play', got['play']), ('teeth far', got['far'])):
    into = 'close' if k == 'teeth' else k.split()[-1]
    head['parts'][k], _ = part(tp, tn, np.stack([tuv[:, 0], 1 - tuv[:, 1]], 1), q, {'jawOpen': fall}, {'low': low.astype(float)})

for k, blob in blobs.items():
    (to / f'{k}.bin').write_bytes(b''.join(blob))
lidded = [(P[t] * b[..., None]).sum(1) for t, b in zip(z['slit_tri'], z['slit_bary'])]
head['lids'] = [np.round(q, 2).tolist() for q in lidded]
head['lips'] = {k: np.round(lip[i], 1).tolist() for k, i in {'seam': 13, 'under nose': 2, 'chin': 152}.items()}
if 'look' in person:  # what the shared table in src/faces/person.ts would else have to say about him
    head['look'] = person['look']
head['crown'] = round(float(P[:, 1].max()), 1)
plain = work / 'webp' / name  # (what is sent lies compressed beside the shape; these stay here)
plain.mkdir(parents=True, exist_ok=True)
for f, q in (('color', 90), ('detail', 88), ('mask', 82)):
    image = Image.open(work / f'out/{name}/{f}.png')
    if cards and not short_cards and not bearded and f == 'color':
        if person.get('style') in ('tied', 'back'):
            from tied import clear_ears
            image = clear_ears(image, z['pos'], skin['tri'], skin['uv'])
        from cards import nape
        image = nape(image, z['pos'], skin['tri'], skin['uv'])
    if f == 'color':
        image = one_skin(image.convert('RGB'), z['pos'], skin['tri'], skin['uv'], lip[152])
    image.save(plain / f'{f}.webp', quality=q, method=6)
    for half in (False, True):
        compress.pack(os.environ['BASISU'], plain.parent, name, f, half)
(to / 'head.json').write_text(json.dumps(head, separators=(',', ':')) + '\n')
neck(to, plain / 'color.webp')
Image.open(Path(os.environ['MPFB_DATA']) / 'teeth/teeth_base/teeth.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(to / 'teeth.webp', quality=85, method=6)
locks = to.parent / 'locks.webp'
if cards:
    picture = to.parent / 'cards.webp'
    if not picture.exists() or not picture.stat().st_size or picture.stat().st_mtime < (here.parent / 'strands.py').stat().st_mtime:
        temp = picture.with_suffix('.tmp.webp')
        atlas(temp)
        temp.replace(picture)
    assert 0 < picture.stat().st_size < 2_000_000
elif not locks.exists():
    Image.open(work / 'out/locks.png').save(locks, quality=88, method=6, exact=True)
print({k: (v['points'], v['triangles']) for k, v in head['parts'].items()})
print({f.name: f'{f.stat().st_size / 1e6:.2f} MB' for f in sorted(to.iterdir())})
