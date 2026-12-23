"""Paint the skin: the large flat-lit views laid over the fitted head, then pores, shine, thickness and shade.

    python tools/faces/paint.py people/x.json WORK x

Reads WORK/out/x-fit.npz and docs/mockups/both-hands/cast/sheets/x-{front,quarter,left,side}.webp. Writes WORK/out/x/:
  color.png    skin colour with the brows, stubble and lips of the sheet, and no light in it
  detail.png   red, green: slopes of pores and lines;  blue: roughness
  mask.png     red: shade in creases;  green: how thin the skin is;  blue: hair on the skin
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
from scipy.spatial import cKDTree

from mesh import behind, ears, swept, wavy, Rbf, layout, load, normals, raster, sample, save, spread, srgb, turn, weld
from smear import smear as without_smear
from points import points
from shape import LINES, Cams, Head, at

MODEL = os.environ['FACE_MODEL']
SHEETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../docs/mockups/both-hands/cast/sheets')
person, work, name = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
z = np.load(f'{work}/out/{name}-fit.npz')
out = f'{work}/out/{name}'
os.makedirs(out, exist_ok=True)
S = person.get('size', 2048)
P, T, U = z['pos'], z['tri'], z['uv'].astype(float)
W = weld(P)
N = normals(P, T, W)
pins = z['pin_tri'], z['pin_bary']
C = Cams(1)
C.v = z['cams']
X = at(pins, P)[:468]
SN = at(pins, N)[:468]
rng = np.random.default_rng(5)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- the texture's layout: the head alone, most of it spent on the face
OLD = U
keep, UV = layout(P, T, U)
T = T[keep]
tri, bary, _ = raster(UV * S, np.zeros(len(UV)), T, S, S)
inside = tri >= 0
near = distance_transform_edt(~inside, return_distances=False, return_indices=True)
pos = spread(P, T, tri, bary)[near[0], near[1]]
nor = spread(N, T, tri, bary)[near[0], near[1]]
nor /= np.linalg.norm(nor, axis=2, keepdims=True) + 1e-9
pos, nor = pos.astype(np.float32), nor.astype(np.float32)  # (half the memory: many fields of this size live at once)
texel = np.sqrt(np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum() / 2 / inside.sum())
at_face = inside & (pos[..., 2] > 0) & (np.abs(pos[..., 0]) < 50) & (pos[..., 1] > -110) & (pos[..., 1] < 50)
stretch = np.linalg.norm(np.cross(np.gradient(pos, axis=1), np.gradient(pos, axis=0)), axis=2)
print(f'{S} pixels: {texel:.2f} mm each over the head, {np.sqrt(np.median(stretch[at_face])):.2f} mm on the face')


# ---- each large view gets its own camera, then a gentle warp so that every feature lands on ours
def lay(view, turned, sheet, raw):
    """colour, trust and place of one view for each pixel of the texture"""
    im = Image.open(f'{SHEETS}/{name}-{view}.webp').convert('RGB')
    a = load(f'{SHEETS}/{name}-{view}.webp')
    q = turn(X, turned)
    seen = turn(SN, turned)[:, 2] > .2
    got = points(MODEL, im)[:468]
    # the same finder looked at the sheet and at our head; carry its habits over to this larger picture
    size = np.linalg.norm(got[33] - got[263]) / np.linalg.norm(raw[33] - raw[263])
    got = got - (raw - sheet) * size * ([-1, 1] if view == 'left' else [1, 1])
    A = np.concatenate([q[seen][:, :2] * [1, -1], np.ones((seen.sum(), 1))], 1)
    M = np.linalg.lstsq(A, got[seen], rcond=None)[0]
    for _ in range(4):
        far = np.linalg.norm(A @ M - got[seen], axis=1)
        w = 1 / np.sqrt(1 + (far / 6) ** 2)[:, None]
        M = np.linalg.lstsq(A * w, got[seen] * w, rcond=None)[0]
    left = got[seen] - A @ M
    print(f'{view:8} turn {turned:6.1f}  features off by {np.median(np.linalg.norm(left, axis=1)) / np.linalg.norm(M[0]):.2f} mm before the warp')
    A2, B2 = q[seen][:, :2], left
    if view == 'front':  # and the painted lid lines lie exactly on our lids
        for line, a_, b_ in zip([i for eye in LINES for i in eye], z['slit_tri'], z['slit_bary']):
            e, goal = at((a_, b_), P), points(MODEL, im)[line]
            gx = goal[0, 0] + (goal[-1, 0] - goal[0, 0]) * (.03 + .94 * np.linspace(0, 1, len(e)))
            goal = np.stack([gx, np.interp(gx, goal[:, 0], goal[:, 1])], 1)
            A2 = np.concatenate([A2, e[:, :2]])
            B2 = np.concatenate([B2, goal - np.concatenate([e[:, :2] * [1, -1], np.ones((len(e), 1))], 1) @ M])
    f = Rbf(A2, B2, core=3., ease=2.)
    p = turn(pos.reshape(-1, 3), turned)
    base = np.concatenate([p[:, :2] * [1, -1], np.ones((len(p), 1))], 1) @ M
    fade = step(26, 8, cKDTree(q[seen]).query(p)[0])[:, None]
    go = np.zeros_like(base)
    some = fade[:, 0] > 0
    go[some] = f(p[some][:, :2]) * fade[some]
    xy = base + go
    # which texels the view can see
    pq = turn(P, turned)
    vx = np.concatenate([pq[:, :2] * [1, -1], np.ones((len(P), 1))], 1) @ M
    _, _, deep = raster(vx, pq[:, 2], T, im.width, im.height)
    d = sample(np.where(deep < -1e8, -999, deep), xy)
    facing = turn(nor.reshape(-1, 3), turned)[:, 2]
    edge = np.minimum.reduce([xy[:, 0], xy[:, 1], im.width - xy[:, 0], im.height - xy[:, 1]])
    # the grey wall behind the head is no skin, where an ear of ours reaches past the painted one
    wall = np.abs(a - np.median(a[:30, :30].reshape(-1, 3), 0)).max(2) < .045
    part, _ = label(wall)
    round_ = np.unique(np.r_[part[0], part[:, 0], part[:, -1]])
    wall = gaussian_filter(np.isin(part, round_[round_ > 0]).astype(np.float32), 4)
    clear = step(.35, .05, sample(wall, xy))
    trust = clear * step(.25, .8, facing) ** 1.5 * step(6, 2, np.abs(d - p[:, 2])) * step(4, 40, edge)
    return a, xy.reshape(S, S, 2).astype(np.float32), trust.reshape(S, S).astype(np.float32)


raw_f, raw_q = z['raw_front'][:468], z['raw_quarter'][:468]
turned = C.deg('quarter')
views = {'front': lay('front', 0, z['sheet_front'][:468], raw_f), 'quarter': lay('quarter', turned, z['sheet_quarter'][:468], raw_q)}
# the finder numbers the points by the person's own left and right, so the other side borrows the mirrored habits
mirror = cKDTree(X).query(X * [-1, 1, 1])[1]
views['left'] = lay('left', -turned, z['sheet_quarter'][:468][mirror], raw_q[mirror])

total_colour = np.zeros((S, S, 3), np.float32)
weight = np.zeros((S, S), np.float32)
tone = {}
cheek = (np.abs(np.abs(pos[..., 0]) - 38) < 12) & (np.abs(pos[..., 1] + 32) < 12) & (nor[..., 2] > .3) & inside
for k, (a, xy, trust) in views.items():
    c = sample(a, xy).astype(np.float32)
    half = cheek & (trust > .3)
    tone[k] = np.median(c[half], 0)
    c = (c * (tone['front'] / tone[k])).astype(np.float32)
    w = trust * {'front': 1.6, 'quarter': 1., 'left': 1.}[k]
    if k != 'front':  # the eyes, nose and mouth come from the front alone, so nothing is seen twice
        middle = np.exp(-((pos[..., 0] / 46) ** 4)) * step(-75, -40, pos[..., 2])
        w = w * (1 - .97 * middle)
    # sharpen the choice: a soft mix of two paintings is a blur
    w = w ** 3
    total_colour += c * w[..., None]
    weight += w
colour = total_colour / np.maximum(weight, 1e-6)[..., None]
known = gaussian_filter(np.maximum.reduce([v[2] for v in views.values()]).astype(np.float32), 3)
known = step(.03, .5, known) * step(.0001, .01, weight)

# ---- where no view looks (skull, neck back, inside of the ears): the free skin in this face's tone
free = load(os.path.join(os.environ['MPFB_DATA'], 'skins', person['skin'], person['skin_file']))
old = spread(OLD, T, tri, bary)[near[0], near[1]]
free = sample(free, np.stack([old[..., 0] * free.shape[1], (1 - old[..., 1]) * free.shape[0]], -1)).astype(np.float32)
free = (free * (tone['front'] / np.median(free[cheek], 0))).astype(np.float32)
del views, old
# its grain only: the tone runs on from the nearest painted skin, so there is no border. The mouth keeps its own red
if person.get('style') == 'bald':  # at the edge of the skull the painting shows its lamp and its grey wall, not skin
    pale = step(.90, .74, gaussian_filter(colour[..., 0], 3) / gaussian_filter(colour[..., 2], 3).clip(.004) / (tone['front'][0] / tone['front'][2])) * step(46, 66, pos[..., 1])
    known = known * (1 - step(.02, .3, gaussian_filter(pale.astype(np.float32), 7)))
bare = known * inside * step(.35, .6, (colour @ [.3, .59, .11]) / (tone['front'] @ [.3, .59, .11]))
run, left_ = np.zeros_like(colour), np.ones((S, S), np.float32)
for sigma in (3, 7, 16, 36, 80, 180):
    much = gaussian_filter(bare.astype(np.float32), sigma)
    here = left_ * step(.01, .12, much)
    run += here[..., None] * np.stack([gaussian_filter((colour[..., i] * bare).astype(np.float32), sigma) for i in range(3)], 2) / np.maximum(much, 1e-5)[..., None]
    left_ = left_ - here
run += left_[..., None] * tone['front']
# the neck has its own place in the picture: it takes the tone of the nearest jaw
band_ = np.zeros((S, S), bool)
band_[int(.943 * S):, int(.29 * S):] = True
some_ = np.argwhere(inside & ~band_ & (pos[..., 1] < -60) & (known > .5))[::97]
if len(some_):
    jaw_ = np.stack([gaussian_filter((run[..., i]).astype(np.float32), 8) for i in range(3)], 2)
    around, tones = cKDTree(pos[some_[:, 0], some_[:, 1]]), jaw_[some_[:, 0], some_[:, 1]]
    if person.get('style') == 'bald':  # his jaw is dark with stubble, his neck is not
        tones[:] = tone['front'] * np.array([.885, .955, .953], np.float32)

    def jaw_tone(places):
        """the tone of the nearest jaw, a piece at a time: all at once takes gigabytes"""
        got = []
        for q in np.array_split(places, max(1, len(places) // 60000)):
            far_, i_ = around.query(q, k=24, workers=2)
            w_ = 1 / (far_ + 12) ** 2
            got.append(((tones[i_] * w_[..., None]).sum(1) / w_.sum(1, keepdims=True)).astype(np.float32))
        return np.concatenate(got)

    run[band_] = jaw_tone(pos[band_])
    known = np.where(band_, 0, known)
# and towards it the face runs into that same tone, or the seam shows as a line under the jaw
near_ = np.argwhere(inside & ~band_ & (pos[..., 1] < -45) & (pos[..., 2] < 0))
if len(some_) and len(near_):
    way_ = cKDTree(pos[band_ & inside][::7]).query(pos[near_[:, 0], near_[:, 1]], distance_upper_bound=26, workers=2)[0]
    near_, way_ = near_[way_ < 26], way_[way_ < 26]
    same_ = jaw_tone(pos[near_[:, 0], near_[:, 1]])
    on_ = step(24, 2, way_)
    run[near_[:, 0], near_[:, 1]] += (same_ - run[near_[:, 0], near_[:, 1]]) * on_[:, None]
    known[near_[:, 0], near_[:, 1]] *= 1 - on_
grain = (free / np.stack([gaussian_filter(free[..., i], 14) for i in range(3)], 2).clip(.01)).clip(*((.86, 1.14) if person.get('style') in ('sides', 'bald') else (.6, 1.5)))
gum = step(1.35, 1.7, free[..., 0] / free[..., 1].clip(.01) / np.median(free[cheek][:, 0] / free[cheek][:, 1]))[..., None]
free = run * grain * (1 - gum) + free * .6 * gum
shot = colour
colour = (colour * known[..., None] + free * (1 - known[..., None])).astype(np.float32)

# ---- hair on the sheet's temples and skull is not skin: our own strips grow there
y, x = pos[..., 1], np.abs(pos[..., 0])
dark = step(.55, .25, gaussian_filter(colour @ [.3, .59, .11], 2) / (tone['front'] @ [.3, .59, .11]))
line = person.get('hairline', 50)
upper = step(line - 22, line + 4, y + step(38, 66, x) * 26) + step(60, 70, x) * step(-40, -20, y) * step(-88, -70, pos[..., 2])
scalp = np.clip(np.maximum(upper * dark, step(line + 6, line + 16, y - step(60, 0, x) * 8)), 0, 1)
scalp = np.maximum(scalp, step(-92, -104, pos[..., 2]) * step(-62, -40, y))
scalp = np.maximum(scalp, step(line - 16, line - 6, y + step(40, 66, x) * 34) * step(4, -10, pos[..., 2]))
if person.get('style') == 'swept':  # the skin darkens in fingers, not along a line
    fingers = gaussian_filter(np.random.default_rng(6).normal(size=(S, S)).astype(np.float32), 9)
    scalp = np.maximum(.88 * step(2, 17, swept(pos) + fingers / fingers.std() * 3), step(-92, -104, pos[..., 2]) * step(-58, -34, y + fingers / fingers.std() * 7))
    nape = step(-60, -88, pos[..., 2]) * step(-28, -50, y) * (1 - known)  # no painting shows it: plain skin
    colour = colour + (tone['front'] * np.array([.92, .82, .78], np.float32) * grain - colour) * gaussian_filter(nape.astype(np.float32), 4)[..., None]
if person.get('cards') and person['style'] == 'swept':  # fine hairs of its own at the hairline, so the ground there darkens late and softly; no painted hair on ears and cheeks
    lug = spread(ears(Head(f'{work}/out/{name}-body.npz').P).astype(float), T, tri, bary)[near[0], near[1]] > .06
    scalp = np.maximum(.8 * step(7, 34, swept(pos) + fingers / fingers.std() * 3), step(-94, -112, pos[..., 2]) * step(-52, -24, y + fingers / fingers.std() * 7) * .8) * ~lug
    plain = tone['front'] * np.array([.93, .84, .80], np.float32) * grain
    beside_ = lug | (x > 52) & (y > -50) & (y < 34) & (pos[..., 2] < -14) & (pos[..., 2] > -84)
    dim = beside_ * step(.92, .68, gaussian_filter(colour @ [.3, .59, .11], 2) / (tone['front'] @ [.3, .59, .11]))
    dim = gaussian_filter(dim.astype(np.float32), 6)[..., None]
    colour = colour * (1 - dim) + plain * dim
if person.get('style') in ('tied', 'back', 'parted', 'short', 'cropped', 'sides'):  # people in the street: one plain hairline, and nothing on the ears
    lug = spread(ears(Head(f'{work}/out/{name}-body.npz').P).astype(float), T, tri, bary)[near[0], near[1]] > .06
    edge = behind(pos, line)
    if person['style'] == 'tied':  # in fingers, not along a line
        fingers = gaussian_filter(np.random.default_rng(6).normal(size=(S, S)).astype(np.float32), 7)
        edge = edge - wavy(pos[..., 0]) + fingers / fingers.std() * 3 - 4
    scalp = step(0, 12, edge) * ~lug
    if person.get('cards'):  # its own fine hairs make the edge, so the ground darkens late and softly
        fingers = gaussian_filter(np.random.default_rng(6).normal(size=(S, S)).astype(np.float32), 9)
        scalp = .8 * step(*person.get('ground', [7, 34]), behind(pos, line) + fingers / fingers.std() * 3) * ~lug
        scalp = np.maximum(scalp, step(34, 60, behind(pos, line)) * ~lug)  # deep in the hair no skin at all: where the skull comes through the locks it is dark
    # the lobes of the ears and the nape have no painting of their own, only hair's shadow: plain skin there
    plain = tone['front'] * np.array([.92, .82, .78], np.float32) * grain
    dim = lug * np.maximum(step(-12, -24, y), step(12, 20, y)) * step(.75, .5, (colour @ [.3, .59, .11]) / (tone['front'] @ [.3, .59, .11]))
    nape = step(-60, -88, pos[..., 2]) * step(-28, -50, y) * (1 - known) * ~lug
    over = gaussian_filter(np.maximum(dim, nape).astype(np.float32), 4)[..., None]
    colour = colour * (1 - over) + plain * over
    # hair of one view that another view sees as skin: a dark smear before the hairline at the temple
    smear = step(-3, -9, edge) * step(34, 42, y) * step(34, 42, x) * step(.9, .7, gaussian_filter(colour @ [.3, .59, .11], 2) / (tone['front'] @ [.3, .59, .11]))
    smear = gaussian_filter(smear.astype(np.float32), 5)[..., None]
    colour = colour * (1 - smear) + plain * smear
if person.get('style') in ('cropped', 'sides'):  # so short that the painting's own hair is the scalp; ours only where no painting reaches
    scalp = (scalp if person['style'] == 'cropped' else scalp * step(78, 22, y) * step(-92, -104, pos[..., 2])) * (1 - gaussian_filter(known.astype(np.float32), 26))
if person.get('style') == 'bald':  # nothing grows there, and nothing darkens it
    scalp = np.zeros_like(scalp)
# hair's shadow on the neck, behind the jaw and under the ear, is not skin either
colour = without_smear(colour, pos, inside)[1][near[0], near[1]]
scalp = gaussian_filter(scalp.astype(np.float32), 3)
root = np.array(person.get('root', [.0085, .0068, .0062]), np.float32)
if person.get('style') in ('cropped', 'sides'):  # the same stubble goes on where no painting reaches: its tone and its grain
    seen = (known > .8) & (behind(pos, line) > 18) & ~lug & inside
    if person['style'] == 'sides':  # bald on top: only the hair beside it, and there the pale hairs and not the skin between
        seen &= (y < 45) & (y > -30) & (pos[..., 2] < -45)
        seen &= (lit := colour @ [.3, .59, .11]) > np.percentile(lit[seen], 55)
    speck = np.random.default_rng(8).normal(size=(S, S)).astype(np.float32)
    speck = gaussian_filter(speck, .8) - gaussian_filter(speck, 3)
    if seen.sum() > 500:
        lit = colour @ [.3, .59, .11]
        tone_ = colour[seen & (lit < np.percentile(lit[seen], 40))].mean(0) if person['style'] == 'cropped' else np.median(colour[seen], 0)
        if person['style'] == 'cropped':  # as dark as the painted hair next to it
            tone_ = shot[seen & (lit < .5 * (tone['front'] @ [.3, .59, .11]))].mean(0) if person.get('hair_crop', 1) > .4 else shot[seen & (lit < np.percentile(lit[seen], 45))].mean(0)  # (shaved: the grey of the stubble, without the bare skin at its edge)
        root = tone_ * np.exp(speck / speck.std() * min(.34 if person['style'] == 'cropped' else .4, np.log(colour[seen] @ [.3, .59, .11] + 1e-4).std()))[..., None]
if person.get('style') == 'cropped':  # the painted hair runs into ours with no skin between them, and the nape in no line
    rough = np.random.default_rng(6).normal(size=(S, S)).astype(np.float32)
    rough = sum(gaussian_filter(rough, q) / gaussian_filter(rough, q).std() for q in (3, 9)) / 1.4
    hairy = step(0, 12, edge + rough * 2) * step(-2, 26, y + 60 + rough * 5 + step(-92, -80, pos[..., 2]) * 60) * ~lug
    there = step(.55, 1, known)[..., None]
    root, scalp = shot * there + root * (1 - there), gaussian_filter(hairy.astype(np.float32), 1.5)
colour = colour * (1 - scalp[..., None] * .97) + root * scalp[..., None] * .97

# ---- the eyes and the inside of the mouth: no painted eyeball on the lids' inner edge
eye_far = np.min([np.linalg.norm(pos - c, axis=2) for c in z['eyes']], 0) - float(z['radius'])
rim = step(1.1, .1, eye_far) * (pos[..., 2] > 0)
# only the edge of a lid is wet and red; its outer side is skin, however thin
away = pos[..., None, :] - z['eyes']
away = np.take_along_axis(away, np.argmin(np.linalg.norm(away, axis=3), 2)[..., None, None], 2)[..., 0, :]
facing = (spread(N, T, tri, bary)[near[0], near[1]] * away).sum(-1) / np.maximum(np.linalg.norm(away, axis=2), 1e-3)
rim = rim * step(.8, .35, facing)
wet = np.array([.30, .115, .085], np.float32)
colour = colour * (1 - rim[..., None] * .8) + wet * rim[..., None] * .8

# ---- the dark line the lashes grow from, a little past the outer corner, and what the years leave: folds, less even skin
lip = at((z['pin_tri'], z['pin_bary']), P)


def beside(line, wide):
    """1 on a line through these points, fading over `wide` mm"""
    line = np.asarray(line, float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    dense = np.stack([np.interp(np.linspace(0, s[-1], 160), s, line[:, i]) for i in range(3)], 1)
    here, out_ = (pos[..., 2] > -30) & inside, np.zeros((S, S), np.float32)
    far_ = cKDTree(dense).query(pos[here], distance_upper_bound=wide * 3, workers=2)[0]
    out_[here] = np.where(np.isfinite(far_), np.exp(-(np.minimum(far_, 99) / wide) ** 2), 0)
    return out_


lashes, age = person.get('lash line', 0), person.get('age', 0)
if lashes:
    for i in range(4):
        e = (P[z['slit_tri'][i]] * z['slit_bary'][i][..., None]).sum(1)
        e = e if abs(e[-1, 0]) > abs(e[0, 0]) else e[::-1]
        if i % 2 == 0:
            e = np.concatenate([e, e[-1:] + np.array([[1, .1, -.45], [2.4, .5, -1.3], [4, 1.2, -2.4]]) * [np.sign(e[-1, 0]), 1, 1]])
        ink = beside(e, 1.15 if i % 2 == 0 else .7) * lashes * (1 if i % 2 == 0 else .45)
        colour = colour * (1 - ink[..., None] * np.array([.80, .86, .88], np.float32))
if age:
    lines = np.zeros((S, S), np.float32)
    for wing, corner, s in ((129, 61, -1), (358, 291, 1)):
        a, b_ = lip[wing] + [s * 2., 3, -1], lip[corner] + [s * 6., 1, -2]
        lines += .20 * beside([a, (a + b_) / 2 + [s * 2.5, 1.5, 0], b_], 1.9)
    for c in z['eyes']:
        s = np.sign(c[0])
        lines += .13 * beside([c + [-s * 13, -7, 11], c + [-s * 5, -12.5, 13], c + [s * 5, -14, 11]], 1.6)
    colour = colour * (1 - age * lines[..., None] * np.array([.85, 1.05, 1.0], np.float32))
    uneven = sum(k / gaussian_filter(q, s_).std() * gaussian_filter(q, s_) for k, s_, q in ((.028, 3, rng.normal(size=(S, S)).astype(np.float32)), (.030, 11, rng.normal(size=(S, S)).astype(np.float32))))
    colour = colour * (1 + min(age, 1) * .8 * uneven[..., None] * np.array([.7, 1.1, 1.2], np.float32) * (1 - scalp[..., None]))

# ---- shade in creases, from the shape itself
grid = 1.6
low_, dim = P.min(0) - 6, ((P.max(0) + 6 - (P.min(0) - 6)) / grid).astype(int) + 2
solid = np.zeros(dim, bool)
for q in (P, P[T].mean(1), (P[T[:, 0]] + P[T[:, 1]]) / 2, (P[T[:, 1]] + P[T[:, 2]]) / 2):
    solid[tuple(((q - low_) / grid).astype(int).T)] = True
u = rng.normal(size=(9000, 3))
u /= np.linalg.norm(u, axis=1, keepdims=True)
for c in z['eyes']:
    solid[tuple(((c + u * (float(z['radius']) - .8) - low_) / grid).astype(int).T)] = True
rays = rng.normal(size=(64, 3))
rays /= np.linalg.norm(rays, axis=1, keepdims=True)
open_, total = np.zeros(len(P)), np.zeros(len(P))
for k in rays:
    c = N @ k
    side = np.where(c < 0, -1, 1)[:, None]
    free_ = np.ones(len(P))
    for t in np.arange(1.6, 34, 1.7):
        i = ((P + N * 2.4 + k * side * t - low_) / grid).astype(int)
        ok = ((i >= 0) & (i < dim)).all(1)
        hit = np.zeros(len(P), bool)
        hit[ok] = solid[tuple(i[ok].T)]
        free_ = np.where(hit & (free_ == 1), min(.85, t / 40), free_)
    open_ += free_ * np.abs(c)
    total += np.abs(c)
shade_v = open_ / total
shade = spread(np.clip(shade_v, 0, 1), T, tri, bary)[near[0], near[1]]

# ---- thin skin glows: ears, nose wings, lids
thick = np.full(len(P), 30.)
for t in np.arange(1.5, 24, 1.5):
    i = ((P - N * (t + 1.2) - low_) / grid).astype(int)
    i = np.clip(i, 0, dim - 1)
    thick = np.minimum(thick, np.where(solid[tuple(i.T)] & (t > 2), t, 30))
thin = spread(np.clip(1 - thick / 14, 0, 1), T, tri, bary)[near[0], near[1]]
thin = gaussian_filter(thin.astype(np.float32), 6) * (1 - .75 * step(6, 1.5, eye_far))  # behind a lid is a wet ball and no light

# ---- relief: fine lines read off the painting, and pores of our own
light = np.log(np.maximum(colour @ [.3, .59, .11], .004))
band = gaussian_filter(light, 1.0) - gaussian_filter(light, 7)
hair = step(-.16, -.42, light - gaussian_filter(light, 14)) * (1 - scalp)
hairy = gaussian_filter(hair.astype(np.float32), 5)
height = band.clip(-.35, .25) * (1 - .75 * step(.12, .4, hairy)) * .34
A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2
many = rng.poisson(A * .8)
t = np.repeat(np.arange(len(T)), many)
b = rng.dirichlet([1, 1, 1], len(t))
dots = (P[T[t]] * b[..., None]).sum(1)
face = pos[..., 2] > -70
d = np.full((S, S), 9., np.float32)
d[face] = cKDTree(dots).query(pos[face], distance_upper_bound=2, workers=2)[0]
d[~np.isfinite(d)] = 9
nose = np.exp(-((pos[..., 0] / 15) ** 2)) * step(-60, -46, y) * step(0, -14, y) * (pos[..., 2] > 10)
cheeks = np.exp(-(((x - 28) / 20) ** 2 + ((y + 34) / 18) ** 2))
height -= .10 * person.get('pores', 1.) * (.35 + .8 * nose + .7 * cheeks) * step(.5, .08, d)
du = np.linalg.norm(np.gradient(pos, axis=1), axis=2).clip(.05, 2)
dv = np.linalg.norm(np.gradient(pos, axis=0), axis=2).clip(.05, 2)
gu, gv = np.gradient(height, axis=1) / du, np.gradient(height, axis=0) / dv
seam = distance_transform_edt(inside) < 2
gu[seam] = gv[seam] = 0

# ---- shine: oil on the brow and nose, wet lids and lips, dull stubble
brow = np.exp(-((x / 34) ** 2)) * step(12, 34, y) * step(62, 44, y) * step(-22, 8, pos[..., 2])
red = colour[..., 0] / np.maximum(colour[..., 1], .01)
mouth = step(1.05, 1.35, red / np.median(red[cheek])) * (np.abs(y + 76) < 16) * (x < 30) * (pos[..., 2] > 0)
mouth = gaussian_filter(mouth.astype(np.float32), 4)
rough = .54 - .10 * brow - .13 * nose - .05 * cheeks - .12 * mouth - .2 * rim + .14 * np.clip(hairy * 2, 0, 1) + .5 * (band * .3).clip(-.1, .1)
rough = np.clip(rough + .05 * step(.4, .1, d), .25, .9)

# the sheet's grey background shimmers through at the rim of the ears: there the skin takes its own tone again
cold = colour[..., 2] / colour[..., 0].clip(.01) / (tone['front'][2] / tone['front'][0])
cold = gaussian_filter(np.where((x > 55) & (y < 12) & (y > -75), step(1.35, 1.8, cold) * (1 - np.clip(hairy + scalp, 0, 1)), 0).astype(np.float32), 2)[..., None].clip(0, 1)
own = tone['front'] * ((colour @ [.3, .59, .11]) / (tone['front'] @ [.3, .59, .11])).clip(.55, 1)[..., None]
colour = colour * (1 - cold) + own * cold
save(f'{out}/color.png', np.clip(colour, 0, 1))
save(f'{out}/detail.png', np.stack([gu * .7 + .5, gv * .7 + .5, rough], 2), raw=True)
save(f'{out}/mask.png', np.stack([shade, thin, np.clip(hairy + scalp, 0, 1)], 2), raw=True)
np.savez(f'{out}/skin.npz', uv=UV, tri=T, scalp=sample(scalp, UV * S), shade=shade_v, tone=tone['front'])
print('skin tone', (srgb(tone['front']) * 255).round())
