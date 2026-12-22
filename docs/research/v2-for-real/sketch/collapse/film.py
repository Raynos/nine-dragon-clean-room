"""Stills and short films of a run, drawn only when asked for.
  ./stand blast city.json --at 10,4,0 --state run.bin
  python film.py city.json run.bin out.mp4 [--blast 10,4,0,8] [--turn 35 --up 20 --zoom 1] [--seconds 9]     a film
  python film.py city.json run.bin out.jpg [--load]                                                          a still, green to red by load
Needs numpy, scipy, pillow, clang; a film also needs ffmpeg, node and the folder of @dimforge/rapier3d-compat in RAPIER."""
import argparse, json, math, os, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
import ctypes as C

HERE = os.path.dirname(os.path.abspath(__file__)); RAPIER = os.environ.get('RAPIER', ''); _lib = None


def lib():
    global _lib
    if _lib: return _lib
    src, so = os.path.join(HERE, 'draw.c'), os.path.join(tempfile.gettempdir(), f'stand-draw-{os.getuid()}.dylib')
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src): subprocess.check_call(['clang', '-O3', '-mcpu=native', '-ffp-contract=fast', '-shared', '-fPIC', '-o', so, src])
    _lib = C.CDLL(so); return _lib


def P(a): return a.ctypes.data_as(C.c_void_p)


class City: pass


class Run:
    """What the pictures need of a run, read back from the file that stand --state writes."""
    def __init__(self, city, state, blast=None):
        b = open(state, 'rb').read(); n = b.index(b'\n'); h = json.loads(b[:n]); o = n+1; d = {}
        for name, ty, r, k in h['arrays']: d[name] = np.frombuffer(b, ty, r*k, o).reshape((r, k) if k > 1 else r); o += r*k*np.dtype(ty).itemsize
        J = json.load(open(city)); c = self.c = City(); c.name = J.get('name', 'city'); c.pieces = J['pieces']; c.pc, c.st, c.pos, c.half, c.rot = d['pc'], d['st'], d['pos'], d['half'], d['rot'].reshape(-1, 3, 3); c.held = d['held'].astype(bool); c.nb = len(c.pc); c.mat = np.zeros((c.nb, 6)); c.mat[:, 5] = d['weight']
        c.gmat = [p.get('mat', 'rock') if p['kind'] == 'ground' else None for p in c.pieces]; c.ja, c.jb, c.jt, c.nj = d['ja'], d['jb'], d['jt'], len(d['ja']); c.earth, c.basal = d['earth'].astype(bool), d['basal'].astype(bool)
        self.fell, self.lean, self.rounds, self.blast = d['fell'], d['lean'], h['rounds'], blast; self.blown, self.smashed = d['blown'].astype(bool), d['smashed'].astype(bool); self.why = np.array(h['words'], object)[d['why']]; self.off_at = d['off_at']
        self.history = [dict(round=int(r), on=d['off_at'] > r) for r in np.unique(self.fell[self.fell >= 0])]; z = lambda k, m: d.get(k, np.zeros(m)); self.first = dict(cut=z('cut', c.nb), use=z('use', c.nj), tip=z('tip', int(c.st.max())+1))


WALL = np.array([[.80, .76, .68], [.70, .72, .70], [.78, .68, .58], [.62, .68, .70], [.76, .74, .62], [.68, .62, .58], [.72, .76, .74], [.82, .72, .66]])
TONE = {'foundation': (.55, .53, .50), 'column': (.66, .64, .60), 'wall': (.68, .66, .62), 'retaining': (.60, .58, .55), 'slab': (.72, .70, .66), 'beam': (.62, .60, .57), 'stair': (.74, .70, .62), 'bridge': (.66, .68, .70), 'truss': (.62, .30, .24), 'arch': (.72, .66, .56), 'cable': (.20, .22, .24)}


def font(s):
    for f in ('/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, s)
    return ImageFont.load_default()


def colours(run, how='natural'):
    c = run.c; n = c.nb; col = np.zeros((n, 3)); st = np.zeros(n, 'u1'); k = np.array([p['kind'] for p in c.pieces])[c.pc]
    for a, v in TONE.items(): col[k == a] = v
    s = k == 'shell'; col[s] = WALL[(c.st[s]*7+3) % 8]; st[s] = 1; g = k == 'ground'; col[g] = (.50, .47, .42); soft = np.array([m in ('fill', 'soil') for m in c.gmat])[c.pc]; col[g & soft] = (.62, .50, .34); st[g] = 2; st[k == 'stair'] = 3; st[k == 'truss'] = 4
    m = np.array([p.get('mat') == 'timber' for p in c.pieces])[c.pc]; col[m] = (.56, .38, .24)
    if how == 'load':
        u = load_of(run); b = ~g; st[b & s] = 0; x = np.clip(u, 0, 1.2); ramp = np.array([[0, .36, .62, .52], [.3, .45, .72, .50], [.6, .95, .80, .30], [.85, .93, .48, .20], [1.0, .80, .12, .10], [1.2, .55, 0, .12]]); col[b] = np.stack([np.interp(x[b], ramp[:, 0], ramp[:, i]) for i in (1, 2, 3)], 1); none = b & (run.fell == 0) & (u == 0); col[none] = (.62, .10, .62)
    return col.astype('f4'), st


def load_of(run):
    """Hardest-worked joint or cut of each block, as a share of breaking."""
    c = run.c; f = run.first; u = f['cut'].copy(); np.maximum.at(u, c.jb, f['use']); e = ~c.earth; np.maximum.at(u, c.ja[e], f['use'][e]); t = f['tip'][c.st]; b = np.zeros(c.nb, bool); b[c.jb[c.basal]] = True; u[b] = np.maximum(u[b], t[b]); return u


def camera(run, eye=None, look=None, fov=42, turn=35, up=20, zoom=1.0, focus=None):
    c = run.c
    if eye is None:
        b = np.flatnonzero(~c.held if focus is None else focus); lo, hi = (c.pos[b]-c.half[b]).min(0), (c.pos[b]+c.half[b]).max(0); mid = (lo+hi)/2; r = np.linalg.norm(hi-lo)/2; d = r/math.sin(math.radians(fov/2))/zoom*.86; a, e = math.radians(turn), math.radians(up); look = mid; eye = mid+d*np.array([math.sin(a)*math.cos(e), math.sin(e), math.cos(a)*math.cos(e)])
    f = np.subtract(look, eye).astype(float); f /= np.linalg.norm(f); s = np.cross(f, [0, 1., 0]); s /= np.linalg.norm(s); return np.concatenate([eye, s, np.cross(s, f), f, [math.tan(math.radians(fov/2))]]).astype('f4')


def draw(cam, pos, half, rot, col, style, size=(1280, 720), fog=2500, aa=2, home=None):
    W, H = size; home = np.einsum('nxk,nx->nk', np.reshape(rot, (-1, 3, 3)), pos) if home is None else home; out = np.zeros((H, W, 3), 'u1'); lib().render(W, H, P(np.ascontiguousarray(cam, 'f4')), len(pos), P(np.ascontiguousarray(pos, 'f4')), P(np.ascontiguousarray(half, 'f4')), P(np.ascontiguousarray(rot, 'f4').reshape(-1, 9)), P(np.ascontiguousarray(col, 'f4')), P(np.ascontiguousarray(style, 'u1')), P(np.ascontiguousarray(home, 'f4')), C.c_float(fog), aa, P(out)); return out


def label(img, lines, foot=None):
    im = Image.fromarray(img) if not isinstance(img, Image.Image) else img; d = ImageDraw.Draw(im, 'RGBA'); W, H = im.size; s = max(13, H//32); y = s*.7
    for i, t in enumerate(lines): f = font(int(s*(1.25 if i == 0 else 1))); w = d.textlength(t, font=f); d.rectangle((s*.5, y-s*.15, s*1.3+w, y+s*1.45), fill=(18, 20, 22, 190)); d.text((s*.9, y+s*.02), t, font=f, fill=(255, 255, 255)); y += s*1.6
    if foot: f = font(int(s*.8)); w = d.textlength(foot, font=f); d.rectangle((0, H-s*1.4, w+s*1.2, H), fill=(18, 20, 22, 170)); d.text((s*.6, H-s*1.2), foot, font=f, fill=(235, 235, 230))
    return im


NOTE = 'Game-design check, not engineering'


def still(run, path, how='natural', size=(1280, 720), lines=(), only=None, **cam):
    c = run.c; col, st = colours(run, how); keep = np.ones(c.nb, bool) if only is None else only; im = draw(camera(run, **cam), c.pos[keep], c.half[keep], c.rot[keep], col[keep], st[keep], size); foot = NOTE+('. Green to red: share of breaking load. Purple: no way to the ground' if how == 'load' else ''); label(im, lines, foot).save(path, quality=88); return path


def quat(R):
    """Rotation matrices to x y z w."""
    m = R; t = np.stack([1+m[:, 0, 0]-m[:, 1, 1]-m[:, 2, 2], 1-m[:, 0, 0]+m[:, 1, 1]-m[:, 2, 2], 1-m[:, 0, 0]-m[:, 1, 1]+m[:, 2, 2], 1+m[:, 0, 0]+m[:, 1, 1]+m[:, 2, 2]], 1); k = t.argmax(1); q = np.zeros((len(m), 4)); r = np.arange(len(m)); a, b, d = m[:, 2, 1]-m[:, 1, 2], m[:, 0, 2]-m[:, 2, 0], m[:, 1, 0]-m[:, 0, 1]; x, y, z = m[:, 1, 0]+m[:, 0, 1], m[:, 0, 2]+m[:, 2, 0], m[:, 2, 1]+m[:, 1, 2]
    T = np.stack([np.stack([t[:, 0], x, y, a], 1), np.stack([x, t[:, 1], z, b], 1), np.stack([y, z, t[:, 2], d], 1), np.stack([a, b, d, t[:, 3]], 1)], 1); q = T[r, k]; return q/np.linalg.norm(q, axis=1)[:, None]


def mats(q): x, y, z, w = q.T; return np.stack([1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)], 1)


def times(run, start=1.2, gap=.35, most=4.0):
    """Clock time of each round: rounds where something gives way follow each other quickly, long chains are squeezed."""
    n = run.rounds+2; g = min(gap, most/max(n, 1)); return start+g*np.arange(n)


def film(run, path, seconds=9, fps=24, size=(1280, 720), title=None, keep=None, aa=2, near=None, only=None, lines=(), **cam):
    c = run.c; T = times(run); L = ~c.held if keep is None else keep; fell = run.fell >= 0; rel = np.where(fell, T[np.clip(run.fell, 0, len(T)-1)], -1.)
    col, st = colours(run); show = np.ones(c.nb, bool) if near is None else np.linalg.norm((c.pos-np.array(near[0]))*[1, .0, 1], axis=1)-np.linalg.norm(c.half[:, [0, 2]], axis=1) < near[1]
    show = show if only is None else show & only; L &= show; L = L if keep is None else keep & show
    move = np.flatnonzero(fell & ~run.blown & ~c.held & show); slump = np.flatnonzero(fell & c.held & show); frames = int(seconds*fps); pose = None
    if len(move):
        # fallen neighbours still joined when they went fall together and break up when they land
        j = np.flatnonzero(~c.earth & fell[c.jb] & fell[c.ja] & (run.fell[c.ja] == run.fell[c.jb]) & ~run.blown[c.ja] & ~run.blown[c.jb] & (c.jt == 0)); hist = {h['round']: h['on'] for h in run.history}; ok = np.array([hist.get(int(r), np.ones(c.nj, bool))[q] for r, q in zip(run.fell[c.jb[j]], j)], bool) if len(j) else np.zeros(0, bool); same = c.st[c.ja[j]] == c.st[c.jb[j]]; j = j[same & ~run.smashed[c.ja[j]] & ~run.smashed[c.jb[j]]]
        lump = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False)[1]; lo, hi = c.pos[move].min(0)-60, c.pos[move].max(0)+60; near_ = (c.pos+c.half > lo).all(1) & (c.pos-c.half < hi).all(1) & ~run.blown & show; ids = np.flatnonzero(near_); q = quat(c.rot[ids]); F = np.zeros((len(ids), 15), 'f4'); F[:, :3], F[:, 3:6], F[:, 6:10] = c.pos[ids], c.half[ids], q; r = np.where(np.isin(ids, move), rel[ids], -1); r[np.isin(ids, slump)] = rel[ids[np.isin(ids, slump)]]; F[:, 10] = r; F[:, 11] = lump[ids]; F[:, 12:14] = run.lean[ids][:, [0, 2]]; F[:, 14] = c.mat[ids, 5]/10; small = (F[:, 10] >= 0) & (len(move) <= 900) & ~np.isin(ids, slump); kids = [(k, *(c.half[ids[k]]*[x, y, z]*.5), *(c.half[ids[k]]*.5)) for k in np.flatnonzero(small) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]      # a block that lands hard breaks in eight
        quick = [int(k) for k in np.flatnonzero(np.isin(ids, slump))]                                        # loose ground runs
        for k in quick:
            h = c.half[ids[k]]; g_ = np.maximum(1, np.round(h*2/max(1.6, (8*h.prod()/1500)**(1/3)))).astype(int); kids += [(k, *((np.array([x, y, z])*2+1)/g_*h-h), *(h/g_)) for x in range(g_[0]) for y in range(g_[1]) for z in range(g_[2])]
        kt = np.array(kids, float).reshape(-1, 7); push = (np.abs(F[:, 12:14]).sum(1) < .1) & np.isin(ids, move) & np.array([w.startswith(('lost', 'snaps', 'crushed', 'hardly')) for w in run.why[ids]]); F[push, 12:14] = [.8, .6]       # nothing falls perfectly straight
        with tempfile.TemporaryDirectory() as d:
            F.tofile(d+'/s.bin'); json.dump(dict(n=len(ids), kids=kt.tolist(), quick=quick+[int(k) for k in np.flatnonzero(small & run.smashed[ids])], soft=quick, frames=frames, fps=fps, steps=3 if len(move) < 3000 else 2), open(d+'/s.json', 'w')); print('  '+subprocess.check_output(['node', os.path.join(HERE, 'fall.mjs'), RAPIER, d+'/s.json', d+'/s.bin', d+'/o.bin'], text=True).strip()); pose = np.fromfile(d+'/o.bin', 'f4').reshape(frames, len(ids)+len(kids), 7)
    cm = camera(run, **cam); W, H = size; ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', path], stdin=subprocess.PIPE); shots = []; pos, rot = c.pos.astype('f4').copy(), c.rot.astype('f4').reshape(-1, 9).copy(); half = c.half.astype('f4'); red = np.array([.78, .30, .20], 'f4'); total = int(L.sum())
    home = np.einsum('nxk,nx->nk', c.rot, c.pos).astype('f4')
    if pose is not None and len(kids): par = ids[kt[:, 0].astype(int)]; ph, pr, ps = kt[:, 4:].astype('f4'), (home[par]+kt[:, 1:4]).astype('f4'), st[par]
    for i in range(frames):
        t = i/fps; cc = col.copy(); vis = show & ~(run.blown & (t >= T[0]))
        if pose is not None: q = pose[i, :len(ids)]; pos[ids] = q[:, :3]; rot[ids] = mats(q[:, 3:]); vis[ids[q[:, 1] < -1e5]] = False
        g = fell & (rel <= t+1/fps); cc[g & ~c.held] = cc[g & ~c.held]*.62+red*.38; A = [pos[vis], half[vis], rot[vis], cc[vis], st[vis], home[vis]]
        if pose is not None and len(kids): q = pose[i, len(ids):]; k = q[:, 1] > -1e5; A = [np.concatenate(z) for z in zip(A, [q[k, :3], ph[k], mats(q[k, 3:]).astype('f4'), cc[par[k]], ps[k], pr[k]])]
        im = draw(cm, *A[:5], size, aa=aa, home=A[5])
        if run.blast is not None and T[0] <= t < T[0]+.35: im = flash(im, cm, run.blast, 1-(t-T[0])/.35)
        n = int((g & L).sum()); line = [title or c.name, *lines]
        if run.blast is not None: line.append(f'blast {run.blast[1]:g} m' if t >= T[0] else 'before the blast')
        line.append(f'{n} of {total} blocks down' if n else 'as drawn'); im = np.asarray(label(im, line, NOTE)); ff.stdin.write(im.tobytes())
        if i in (0, int(frames*.28), int(frames*.45), frames-1): shots.append(im)
    ff.stdin.close(); ff.wait(); return path, shots


def flash(im, cam, blast, k):
    e, s, u, f, h = cam[:3], cam[3:6], cam[6:9], cam[9:12], cam[12]; d = np.array(blast[0])-e; z = d@f; H, W = im.shape[:2]
    if z <= 1: return im
    x, y = (d@s/z/h*H/2+W/2), (H/2-d@u/z/h*H/2); r = blast[1]/z/h*H/2*1.4; Y, X = np.mgrid[:H, :W]; g = np.exp(-((X-x)**2+(Y-y)**2)/(r*r))[..., None]*k; return np.clip(im*(1-g)+g*np.array([255, 225, 150]), 0, 255).astype('u1')


def sheet(imgs, path, cols=2, w=900):
    ims = [Image.open(i) if isinstance(i, str) else Image.fromarray(i) for i in imgs]; h = int(w*ims[0].size[1]/ims[0].size[0]); S = Image.new('RGB', (cols*w, math.ceil(len(ims)/cols)*h)); [S.paste(im.resize((w, h)), ((i % cols)*w, (i//cols)*h)) for i, im in enumerate(ims)]; S.save(path, quality=86); return path


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('city'); a.add_argument('state'); a.add_argument('out'); v = lambda s: [float(x) for x in s.split(',')]
    a.add_argument('--blast', type=v); a.add_argument('--load', action='store_true'); a.add_argument('--eye', type=v); a.add_argument('--look', type=v); a.add_argument('--turn', type=float, default=35); a.add_argument('--up', type=float, default=20); a.add_argument('--zoom', type=float, default=1); a.add_argument('--seconds', type=float, default=9); a.add_argument('--size', default='1280x720')
    o = a.parse_args(); r = Run(o.city, o.state, (o.blast[:3], o.blast[3]) if o.blast else None); size = tuple(int(x) for x in o.size.split('x')); cam = dict(eye=o.eye, look=o.look) if o.eye else dict(turn=o.turn, up=o.up, zoom=o.zoom); down = int((r.fell[~r.c.held] >= 0).sum())
    if o.out.endswith('.mp4'): film(r, o.out, seconds=o.seconds, size=size, **cam)
    else: still(r, o.out, 'load' if o.load else 'natural', size, [r.c.name, f'{down} blocks fall' if down else 'stands'], **cam)
    print(o.out)


if __name__ == '__main__': main()
