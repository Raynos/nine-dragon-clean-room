"""What the sets with one painted sheet of their own share (garden.py, rivet.py and later ones): the sheet cut into its sixteen cells, a way to set one thing
down inside another, and a few shapes."""
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk
from ward import cell
from village import add, by, cross, sub, unit, W
import village
TAU = math.tau


def kit(sheet, cells, parts, along=(), more={}):
    """a model that wears `sheet`: `cells` its sixteen names, `parts` cut-outs (left, top, right, bottom of 1024), `along` those whose grain runs left to right,
    `more` by name: a whole tall picture, or (another sheet, a cut-out of it, its size if not 256), or a picture (small())"""
    own = Image.open(sheet).convert('RGB').resize((1024, 1024), Image.LANCZOS); village.ACROSS |= set(along)
    def fetch(q): return q if isinstance(q, Image.Image) else Image.open(q).convert('RGB').resize((512, 1024), Image.LANCZOS) if isinstance(q, str) else Image.open(q[0]).convert('RGB').resize((1024, 1024), Image.LANCZOS).crop(q[1]).resize(q[2] if len(q) > 2 else (256, 256), Image.LANCZOS)
    class Kit(Bunk):
        def save(self, path):
            seen = {'q_' + m: cell(own, cells, m) if m in cells else fetch(more[m]) if m in more else own.crop(parts[m]).resize((256, 256), Image.LANCZOS) for m in self.parts}
            self.parts = {'q_' + m: q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, seen)
        def set(self, make, at=(0, 0, 0), pitch=0, yaw=0, roll=0):
            """what `make` draws, tipped about x, then about z, then turned about y, and set down"""
            k = Kit(); make(k); a, b, c = map(math.radians, (pitch, roll, yaw))
            def turn(p): x, y, z = p; y, z = y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a); x, y = x * math.cos(b) - y * math.sin(b), x * math.sin(b) + y * math.cos(b); return (x * math.cos(c) + z * math.sin(c), y, z * math.cos(c) - x * math.sin(c))
            for mat, (P, N, T, C, I) in k.parts.items():
                p, n, t, col, i = self.parts.setdefault(mat, ([], [], [], [], [])); o = len(p); p += [list(add(turn(q), at)) for q in P]; n += [list(turn(q)) for q in N]; t += T; col += C; i += [q + o for q in I]
    return Kit


def small(sheet, box):
    """a cut-out laid down four times, each beside its own mirror image: what is on it comes out half as large, and no seam shows"""
    q = Image.open(sheet).convert('RGB').resize((1024, 1024), Image.LANCZOS).crop(box).resize((256, 256), Image.LANCZOS); o = Image.new('RGB', (512, 512)); f = Image.FLIP_LEFT_RIGHT; g = q.transpose(Image.FLIP_TOP_BOTTOM)
    for p, at in ((q, (0, 0)), (q.transpose(f), (256, 0)), (g, (0, 256)), (g.transpose(f), (256, 256))): o.paste(p, at)
    return o
def flat(m, mat, P, mid, up, tint=W, box=None, N=None):
    """a flat shape round a middle it can be seen from; its picture laid over `box`, metres across"""
    n = len(P); s = unit(cross((0, 0, 1) if abs(up[2]) < .9 else (0, 1, 0), up)); t = cross(up, s); w = box or 2 * max(math.dist(p, mid) for p in P); uv = lambda p: tuple(.5 + .96 * sum(a * b for a, b in zip(sub(p, mid), q)) / w for q in (s, t))
    for i in range(n): a, b = P[i], P[(i + 1) % n]; f = cross(sub(a, mid), sub(b, mid)); a, b = (a, b) if sum(x * y for x, y in zip(f, up)) > 0 else (b, a); m.quad(mat, mid, a, b, b, (uv(mid), uv(a), uv(b), uv(b)), tint, N or [up] * 4)
def both(m, mat, *q, uv=((.05, .95), (.95, .95), (.95, .05), (.05, .05)), tint=W, n=None):
    """a leaf or a cloth, seen from both sides: ONE sheet, for the game's material shows both; two on the same spot flicker into each other"""
    m.quad(mat, *q, uv, tint, n)
def heap(m, mat, at, R, h, r, rings=3, sides=12, per=.45, tint=W):
    """a round heap, its picture laid from above"""
    P = [[add(at, (math.cos(i / sides * TAU) * R * k / rings, h * (1 - (k / rings) ** 2) * (1 + (r.uniform(-.25, .25) if 0 < k < rings else 0)), math.sin(i / sides * TAU) * R * k / rings)) for i in range(sides)] for k in range(rings + 1)]
    uv = lambda p: (.5 + (p[0] - at[0]) / per * .46, .5 + (p[2] - at[2]) / per * .46); nn = lambda p: unit(((p[0] - at[0]) * h / R / R * 2, 1, (p[2] - at[2]) * h / R / R * 2))
    for k in range(rings):
        for i in range(sides): j = (i + 1) % sides; q = [P[k + 1][j], P[k + 1][i], P[k][i], P[k][j]]; m.quad(mat, *q, [uv(p) for p in q], tint, [nn(p) for p in q])
def chain(m, mat, a, b, r=.018, tint=(1.15, 1.15, 1.15)):
    """links, each turned a quarter to the one before it"""
    l = math.dist(a, b); n = max(2, round(l / (r * 3.4))); d = by(sub(b, a), 1 / n); u = unit(d); s = unit(cross(u, (.3, .1, 1))); t = cross(u, s)
    for i in range(n): c = add(a, by(d, i + .5)); q = s if i % 2 else t; m.tube(mat, [add(c, by(q, r * x), by(u, r * y)) for x, y in ((1, -1.1), (1, 1.1), (0, 2.1), (-1, 1.1), (-1, -1.1), (0, -2.1))], r * .33, 3, .2, tint, closed=True)
def right_side_out(m):
    """turns every triangle that faces against its own normals: the game lights those from the wrong side, and they come out black"""
    for P, N, _, _, I in m.parts.values():
        for i in range(0, len(I), 3):
            a, b, c = I[i:i + 3]; f = cross(sub(P[b], P[a]), sub(P[c], P[a]))
            if sum(f[k] * (N[a][k] + N[b][k] + N[c][k]) for k in range(3)) < -.3 * math.hypot(*f): I[i + 1], I[i + 2] = c, b
def report(make, m):
    Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:17}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
def write(out, Kit, things):
    os.makedirs(f'{out}/things', exist_ok=True)
    for make in things: m = Kit(); make(m); right_side_out(m); m.save(f'{out}/things/{make.__name__}.glb'); report(make, m)
