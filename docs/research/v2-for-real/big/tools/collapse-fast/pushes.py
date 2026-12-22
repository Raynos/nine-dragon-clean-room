"""What pushes on a piece in the whole city, before anything has fallen.

    python pushes.py read FOLDER OUT [parts=all | near=x,y,z,r]     one sum of the city (FOLDER as for causes.py), kept in OUT/pushes.npz: every force in every joint, by load case
    (causes.py keeps the same file, OUT/pushes.npz, of every run)
    python pushes.py show OUT PIECE [PIECE ...]      weight, wind, neighbours, and every joint of a piece with its force in the load case that is worst for it. PIECE may end in *
    python pushes.py compare OUT OUT2 PIECE ...      the same pieces in two readings, say in the city and in a part alone: wind, weight and what each neighbour hands over

Forces are in kN and kNm: push is across the joint, minus is pull. Nothing here is a verdict: it is the first sum only."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True


def keep(r, gov, words, file):
    """The first sum of a run, piece by piece and joint by joint. gov: the force that decided each joint, as limits() gives it the first time."""
    c, v = r.c, r.first; at = np.zeros(c.nj, int); best = np.full(c.nj, np.inf)
    for m, x in enumerate(r.mix): d = np.abs(np.einsum('c,cjk->jk', x, np.asarray(v['Q']))-gov).sum(1); z = d < best; at[z] = m; best[z] = d[z]
    W = words; np.savez_compressed(file, ids=np.array([p['id'] for p in c.pieces]), pc=c.pc, pos=c.pos.astype('f4'), size=(2*c.half).astype('f4'), dead=c.dead, live=c.livew, wind=np.stack([np.asarray(w, 'f4') for w in (c.wx, c.wz)]), ja=np.where(c.earth, -1, c.ja), jb=c.jb, jt=c.jt, jp=c.jp.astype('f4'), n=c.jf[:, 0].astype('f4'), w=np.stack([c.w1, c.w2], 1).astype('f4'), lim=c.lim.astype('f4'), mix=r.mix, nwind=r.nwind, words=np.array([str(W.get(i, '')) for i in range(32)]), use=v['use'], why=v['why'], cut=v['cut'], cutwhy=v['cutwhy'], gov=gov, case=at, Q=np.asarray(v['Q'], 'f4'), unleaned=r.unleaned)


def read(where, out, parts='all', near=''):
    import contextlib, ctypes, io, resource, time; sys.path.insert(0, HERE); import fastcore; core = fastcore.use(); os.environ.setdefault('COLLAPSE', ROOT+'/collapse'); os.makedirs(out, exist_ok=True); out = os.path.abspath(out); os.chdir(where); sys.path.insert(0, os.getcwd()); sys.argv = ['teststand.py']; import teststand as T; fastcore.lighter(T)
    gb = lambda: resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30; one = core.CDT.itemsize; tell = lambda *a: print(*a, file=sys.__stdout__, flush=True)

    class Plain:
        """ctypes, but the list of contacts is looked at where it lies: no second copy, and no limit at 2^31 bytes."""
        def __getattr__(self, n): return getattr(ctypes, n)

        @staticmethod
        def string_at(p, n): tell(f'   {time.strftime("%H:%M:%S")} contacts: {n//one:,}, {n/2**31:.1%} of what core.py can hand over; most memory so far {gb():.1f} GB'); return (ctypes.c_ubyte*n).from_address(ctypes.cast(p, ctypes.c_void_p).value)
    core.C = Plain(); Base = core.Run

    class One(Base):
        def go(self):
            c = self.c
            if not c.nb: tell('   NOTHING in this part: is it the name of a piece where the name of its group is wanted?'); os._exit(1)
            tell(f'   {time.strftime("%H:%M:%S")} read: {c.nb} blocks, {c.nj} joints; most memory so far {gb():.1f} GB')
            class Kept(Base):
                def limits(self, dyn): o = super().limits(dyn); self.gov = getattr(self, 'gov', o[2].copy()); return o
            r = Kept(c, log=lambda *a: None, max_rounds=1); Base.go(r); v = r.first
            tell(f'   {time.strftime("%H:%M:%S")} joints over breaking {int((v["use"] >= 1).sum())}, blocks {int((v["cut"] >= 1).sum())}; most memory so far {gb():.1f} GB')
            keep(r, r.gov, core.WHY, out+'/pushes.npz'); tell(f'   kept in {out}/pushes.npz'); os._exit(0)
    core.Run = One
    sel = around(T.PC, near) if near else T.PC if parts == 'all' else T.pick(parts); miss = missing(sel)
    if miss: print(f'LEANED ON BUT NOT IN THE TEST: {len(miss)} {miss[:6]}')
    if miss and not near: sys.exit('NO RESULT: take the missing pieces into parts= as well')
    if miss: print('Cut out by near=: forces close to the edge of the cut are not those of the whole city')
    with contextlib.redirect_stdout(io.StringIO()): T.run('all', sel=sel, name='pushes')


def missing(sel):
    """Pieces that something in a cut-out part leans on, and that are not in it."""
    have = {p['id'] for p in sel}; return sorted({o for p in sel for o in p['on'] if o != 'rock' and o not in have})


def around(ps, near):
    """every piece within r metres of a point (x,y,z,r); what these stand on further off is missing, so only the middle of it is to be believed"""
    x, y, z, r = map(float, near.split(',')); out = [p for p in ps if 'c' in p and np.linalg.norm(np.maximum(np.abs(np.array(p['c'])-(x, y, z))-max(p['size'])/2, 0)) < r]; print(len(out), 'pieces near', near, file=sys.__stdout__, flush=True); return out


def case(z, m):
    x = z['mix'][m]
    if m == 0: return 'weight'
    if m <= z['nwind']: return 'wind '+('+x' if x[1] > 0 else '-x' if x[1] < 0 else '+z' if x[2] > 0 else '-z')+(' over empty streets' if x[3] < 0 else '')
    return f"crowd to one side {m-int(z['nwind'])}"


def which(z, names):
    ids = z['ids']; out = []
    for n in names: q = [i for i, k in enumerate(ids) if k == n or n.endswith('*') and k.startswith(n[:-1])]; out += q or print(f'{n}: not in this reading') or []
    return out


def blow(z, b): w = z['wind'][:, b]; return [float(np.linalg.norm(w[k][..., :3].sum(0))) if w.ndim == 3 else float(np.abs(w[k]).sum()) for k in (0, 1)]


def show(out, names):
    z = dict(np.load(out+'/pushes.npz')); ids, pc = z['ids'], z['pc']; ja, jb = z['ja'], z['jb']; a, b = np.where(ja < 0, -1, pc[ja]), pc[jb]; W = z['words']
    for i in which(z, names):
        B = np.flatnonzero(pc == i); x, y = blow(z, B); k = B[z['cut'][B].argmax()]; print(f"\n{ids[i]}: {len(B)} blocks, weighs {z['dead'][B].sum():,.0f} kN, crowd {z['live'][B].sum():,.0f}, wind along x {x:,.0f}, along z {y:,.0f}; hardest inside {z['cut'][k]:.0%} {W[z['cutwhy'][k]]}{', UNLEANED' if z['unleaned'][B].any() else ''} at {z['pos'][k].round(0).astype(int).tolist()}")
        J = np.flatnonzero((a == i) | (b == i)); J = J[np.argsort(-z['use'][J])]
        for j in J:
            o = a[j] if b[j] == i else b[j]; f = z['gov'][j]; n = 'the rock' if o < 0 else 'itself' if o == i else ids[o]; s = z['w'][j]; l = z['lim'][j]; A = s[0]*s[1]; N = f[0]; V = np.hypot(f[1], f[2])
            print(f"   {z['use'][j]:5.0%} {W[z['why'][j]][:26]:26} on {n[:34]:34} at {z['jp'][j].round(0).astype(int).tolist()}, {s[0]:.1f} x {s[1]:.1f} m, worst in {case(z, z['case'][j])}: push {N:,.0f}, shear {V:,.0f}, bending {f[4]:,.0f} and {f[5]:,.0f}, twist {f[3]:,.0f} | may take: push {l[0]*A:,.0f}, pull {l[1]*A:,.0f}, shear {l[2]*A+l[3]*max(N, 0):,.0f}")


def compare(one, two, names):
    Z = [dict(np.load(o+'/pushes.npz')) for o in (one, two)]
    for n in names:
        print(f'\n{n}')
        for tag, z in zip((one, two), Z):
            ids, pc = z['ids'], z['pc']; I = which(z, [n])
            if not I: continue
            ja, jb = z['ja'], z['jb']; a, b = np.where(ja < 0, -1, pc[ja]), pc[jb]; mine = np.isin(pc, I); x, y = blow(z, np.flatnonzero(mine)); A, B = np.isin(a, I), np.isin(b, I); hard = A | B
            print(f"  {os.path.basename(os.path.normpath(tag)):12} weighs {z['dead'][mine].sum():,.0f} kN, wind along x {x:,.0f}, along z {y:,.0f}; hardest joint {z['use'][hard].max(initial=0):.0%}, hardest inside {z['cut'][mine].max():.0%}")
            j = np.flatnonzero(A ^ B); other = np.where(B[j], a[j], b[j]); s = np.where(B[j], 1, -1)[:, None]      # what the neighbour does to the piece: up is what it carries of it, minus what it lays on it
            # the force on body b along the normal from a to b is the push
            nq = z['Q'][:, j]; up = nq[0, :, 0]*z['n'][j, 1]*s[:, 0]; tot = {}
            for o, u, g in zip(other, up, np.abs(nq[1:3, :, :3]).max((0, 2)) if len(nq) > 2 else up*0): k = 'the rock' if o < 0 else str(ids[o]); t = tot.setdefault(k, [0, 0, 0]); t[0] += u; t[1] += g; t[2] += 1
            for k, t in sorted(tot.items(), key=lambda q: -abs(q[1][0])-q[1][1])[:10]: print(f"      {k[:40]:40} {'holds it up with' if t[0] >= 0 else 'lies on it with'} {abs(t[0]):8,.0f} kN of weight, up to {t[1]:7,.0f} kN more from the wind, {t[2]} joints")


if __name__ == '__main__':
    a = sys.argv[1:]; opt = dict(x.split('=', 1) for x in a if x.startswith(('parts=', 'near='))); a = [x for x in a if not x.startswith(('parts=', 'near='))]
    if len(a) < 3: sys.exit(__doc__)
    if a[0] == 'read': read(a[1], a[2], opt.get('parts', 'all'), opt.get('near', ''))
    elif a[0] == 'show': show(a[1], a[2:])
    elif a[0] == 'compare': compare(a[1], a[2], a[3:])
