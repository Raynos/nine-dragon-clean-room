"""Does the ring of rock round the main tower's shaft carry the tower's 32 rafts?

    python ring.py [load=MN a raft] [hall=0|1]      the shaft as a body of rotation: rock from 32 m outward, the rafts as an even ring load at -192
    python ring.py check                            against the textbook: a thick tube under pressure from outside

cliffs.py looks at one slice of rock before one foot, as at a straight cliff. Round a closed shaft a slice can only move inward if the ring gets shorter, so the ring holds it by its own pressure. Two sums:
HAND     a cone breaks off all round, from the rafts' back edge down to the shaft's wall. Friction of 45 degrees, 1.5 times safe, NO cohesion at all: how much pressure must the ring take, on average over the slice?
ELASTIC  rock as a firm body with its own weight. Is the ring in pressure everywhere, how hard at most, and how much must the rock hold together at the worst point (friction 45 degrees, 1.5 times safe)?
YIELD    the same body, but where the rock is asked for more than it has it gives way and hands the load on. Friction (45 degrees) and hold are both divided by the safety; if the body finds no rest any more, it breaks.
         Says how much hold (MPa) is needed for a safety of 1.5, and the same for a straight cliff with the same load, so that one sees what the ring does. Compare with ENOUGH in cliffs.py: 0.5 MPa, taken, not measured.
hall=1 takes the rock away behind the ring, 57 to 82 m from the middle, all the way round and up to the top. The supper hall is on the west side only and has a roof, so this is worse than the drawing.
Left out: cracks that are there already, water, the time while the shaft is dug, and doors through the ring. At a round hole through it the pressure is up to three times as high."""
import math, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu, spsolve
A, TOP, BED, UNDER, IN, OUT = 32., -186., -246., -192., 35.6, 53.      # the shaft's radius; the valley floor, the shaft's floor, the rafts' underside; the rafts' inner and outer radius
R0 = 0.      # how far the whole body is moved out from the axis: 0 is the shaft, 5 km a straight cliff
E, NU, RHO, SAFE, CONC = 3e7, .25, 26., 1.5, 5000.      # kPa, -, kN/m3, -, kPa (concrete of 25 MPa: 25/2/tan 67.5 degrees)


def solve(R, Z, there, load=None, press=None, weight=RHO):
    """Rings of four corners each. load(r, z) -> kN per metre of radius and per radian at the nodes; press: kPa on the outer edge. Back: middle of each ring, its stresses rr, zz, tt, rz (pull is plus)"""
    nr, nz = len(R), len(Z); node = lambda i, k: i*nz+k; f = np.zeros(2*nr*nz); D = E/(1+NU)/(1-2*NU)*np.array([[1-NU, NU, NU, 0], [NU, 1-NU, NU, 0], [NU, NU, 1-NU, 0], [0, 0, 0, (1-2*NU)/2]]); I, J, V, el = [], [], [], []; g = 1/math.sqrt(3)
    for i in range(nr-1):
        for k in range(nz-1):
            if not there((R[i]+R[i+1])/2, (Z[k]+Z[k+1])/2): continue
            n = [node(i, k), node(i+1, k), node(i+1, k+1), node(i, k+1)]; dof = np.array([[2*q, 2*q+1] for q in n]).ravel(); a, b = R[i+1]-R[i], Z[k+1]-Z[k]; K = np.zeros((8, 8))

            def B(s, t):
                N = np.array([(1-s)*(1-t), (1+s)*(1-t), (1+s)*(1+t), (1-s)*(1+t)])/4; r = R[i]+(1+s)/2*a; dr = np.array([-(1-t), 1-t, 1+t, -(1+t)])/2/a; dz = np.array([-(1-s), -(1+s), 1+s, 1-s])/2/b; M = np.zeros((4, 8)); M[0, ::2] = dr; M[1, 1::2] = dz; M[2, ::2] = N/r; M[3, ::2] = dz; M[3, 1::2] = dr; return M, N, r
            for s in (-g, g):
                for t in (-g, g): M, N, r = B(s, t); w = r*a*b/4; K += M.T@D@M*w; f[dof[1::2]] -= N*weight*w
            I.append(np.repeat(dof, 8)); J.append(np.tile(dof, 8)); V.append(K.ravel()); el.append((dof, B(0, 0)[0], (R[i]+R[i+1])/2, (Z[k]+Z[k+1])/2))
    if load is not None:
        k = int(np.argmin(abs(Z-UNDER)))
        for i in range(nr-1):
            if IN-.01 <= R[i] and R[i+1] <= OUT+.01: w = load*(R[i]+R[i+1])/2*(R[i+1]-R[i])/2; f[2*node(i, k)+1] -= w; f[2*node(i+1, k)+1] -= w
    if press is not None:
        for k in range(nz-1): w = press*R[-1]*(Z[k+1]-Z[k])/2; f[2*node(nr-1, k)] -= w; f[2*node(nr-1, k+1)] -= w
    used = np.zeros(len(f), bool); [used.__setitem__(d, True) for d, *_ in el]; fix = ~used
    for k in range(nz):
        if R[0] == 0: fix[2*node(0, k)] = True
        if press is None: fix[2*node(nr-1, k)] = True
    for i in range(nr): fix[2*node(i, 0)+1] = True
    if press is not None: fix[[2*node(i, nz-1)+1 for i in range(nr)]] = True      # the tube stays as long as it is
    K = coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(len(f),)*2).tocsc(); q = np.flatnonzero(~fix); u = np.zeros(len(f)); u[q] = spsolve(K[q][:, q], f[q]); return np.array([(r, z, *(D@(M@u[d]))) for d, M, r, z in el]), u.reshape(nr, nz, 2)


def stands(R, Z, there, hold, safe, load=0., press=None, weight=RHO, phi=45., most=1000, wall=None):
    """Eight-cornered rings that may yield (Mohr-Coulomb, no swelling). True if the body comes to rest. hold in kPa; press on the outer edge, then nothing moves up or down. wall: the height up to which a ring of concrete, 32 to 35.6 m, lines the shaft"""
    sn = math.sin(math.atan(math.tan(math.radians(phi))/safe)); cs = math.sqrt(1-sn*sn); D = E/(1+NU)/(1-2*NU)*np.array([[1-NU, NU, NU, 0], [NU, 1-NU, NU, 0], [NU, NU, 1-NU, 0], [0, 0, 0, (1-2*NU)/2]])
    nr, nz = len(R), len(Z); H = 2*nz-1; node = lambda i, k: i*H+k; el = np.array([(i, k) for i in range(nr-1) for k in range(nz-1) if there((R[i]+R[i+1])/2, (Z[k]+Z[k+1])/2)]); i, k = el.T; n = np.stack([node(2*i+a, 2*k+b) for a, b in ((0, 0), (2, 0), (2, 2), (0, 2), (1, 0), (2, 1), (1, 2), (0, 1))], 1)
    c = np.where((wall is not None) & (R[i] >= R0+A-.01) & (R[i+1] <= R0+IN+.01) & (Z[k+1] <= (wall or 0)+.01), CONC, hold)[:, None]/safe
    dof = np.stack([2*n, 2*n+1], 2).reshape(len(n), 16); a, b = R[i+1]-R[i], Z[k+1]-Z[k]; f = np.zeros(2*(2*nr-1)*H); S, T = np.array([-1, 1, 1, -1, 0, 1, 0, -1.]), np.array([-1, -1, 1, 1, -1, 0, 1, 0.]); g = 1/math.sqrt(3); Bs, ws = [], []
    for s in (-g, g):
        for t in (-g, g):
            C = abs(S*T) > 0; N = np.where(C, (1+s*S)*(1+t*T)*(s*S+t*T-1)/4, np.where(S == 0, (1-s*s)*(1+t*T)/2, (1+s*S)*(1-t*t)/2)); ds = np.where(C, S*(1+t*T)*(2*s*S+t*T)/4, np.where(S == 0, -s*(1+t*T), S*(1-t*t)/2)); dt = np.where(C, T*(1+s*S)*(2*t*T+s*S)/4, np.where(S == 0, (1-s*s)*T/2, -t*(1+s*S)))
            r = R[i]+(1+s)/2*a; B = np.zeros((len(el), 4, 16)); B[:, 0, ::2] = ds*2/a[:, None]; B[:, 1, 1::2] = dt*2/b[:, None]; B[:, 2, ::2] = N/r[:, None]; B[:, 3, ::2] = B[:, 1, 1::2]; B[:, 3, 1::2] = B[:, 0, ::2]; w = r*a*b/4; Bs.append(B); ws.append(w); np.add.at(f, dof[:, 1::2], -N*weight*w[:, None])
    B, w = np.stack(Bs, 1), np.stack(ws, 1); BD = np.einsum('epji,jk,ep->epik', B, D, w); K = np.einsum('epik,epkj->eij', BD, B)
    if load:
        k_ = int(np.argmin(abs(Z-UNDER)))
        for q in range(nr-1):
            if R0+IN-.01 <= R[q] and R[q+1] <= R0+OUT+.01: L, r0, r1 = R[q+1]-R[q], R[q], R[q+1]; [f.__setitem__(2*node(2*q+j, 2*k_)+1, f[2*node(2*q+j, 2*k_)+1]-load*L*v) for j, v in ((0, r0/6), (1, (r0+r1)/3), (2, r1/6))]
    if press is not None:
        for q in range(nz-1): L = Z[q+1]-Z[q]; [f.__setitem__(2*node(2*nr-2, 2*q+j), f[2*node(2*nr-2, 2*q+j)]-press*R[-1]*L*v) for j, v in ((0, 1/6), (1, 2/3), (2, 1/6))]
    fix = np.ones(len(f), bool); fix[dof.ravel()] = False; fix[2*np.arange(H)] |= press is None; fix[2*node(2*nr-2, 0)+2*np.arange(H)] |= press is None; fix[2*np.arange(2*nr-1)*H+1] = True
    if press is not None: fix[2*np.arange(2*nr-1)[:, None]*H+2*np.arange(H)+1] = True
    q = np.flatnonzero(~fix); lu = splu(coo_matrix((K.ravel(), (np.repeat(dof, 16, 1).ravel(), np.tile(dof, (1, 16)).ravel())), shape=(len(f),)*2).tocsc()[q][:, q]); ev = np.zeros((*w.shape, 4)); step = .5*4*(1+NU)*(1-2*NU)/(E*(1-2*NU+sn*sn)); first = old = None
    for turn in range(most):
        u = np.zeros(len(f)); u[q] = lu.solve((f+np.bincount(dof.ravel(), np.einsum('epik,epk->ei', BD, ev).ravel(), len(f)))[q])
        if first is None: first = old = u
        elif turn % 50 == 0:      # at rest when what has yielded no longer grows: a body that breaks flows on evenly, at least 5% more in the last 50 of 1000 rounds. Single steps say nothing: at a corner of the yield rule they flip to and fro for ever
            if abs(u-old).max() <= .01*abs(u-first).max()+1e-12: return True
            old = u
        e = np.einsum('epij,ej->epi', B, u[dof])-ev; s = e@D; m, h = (s[..., 0]+s[..., 1])/2, (s[..., 0]-s[..., 1])/2; d = np.maximum(np.hypot(h, s[..., 3]), 1e-9); hi, lo, tt = m+d, m-d, s[..., 2]; top, low = np.maximum(hi, tt), np.minimum(lo, tt); F = np.maximum(0, (top-low)/2+(top+low)/2*sn-c*cs)
        c2, s2 = h/d, s[..., 3]/d; o = np.zeros_like(c2); Hi, Lo, Tt = np.stack([(1+c2)/2, (1-c2)/2, o, s2], -1), np.stack([(1-c2)/2, (1+c2)/2, o, -s2], -1), np.stack([o, o, o+1, o], -1); ev = ev+(step*F/2)[..., None]*(np.where((hi >= tt)[..., None], Hi, Tt)-np.where((lo <= tt)[..., None], Lo, Tt))
    return False


def least(test, lo, hi, n=6):
    """the smallest value at which test() is True, between lo (breaks) and hi (stands)"""
    if not test(hi): return math.inf
    if test(lo): return lo
    for _ in range(n): m = math.sqrt(lo*hi); lo, hi = (lo, m) if test(m) else (m, hi)
    return hi


def together(S):
    """MPa the rock must hold together at each point: friction of 45 degrees and it, both taken 1.5 times safe"""
    m, d = (S[:, 2]+S[:, 3])/2, np.hypot((S[:, 2]-S[:, 3])/2, S[:, 5]); P = np.sort(-np.stack([m+d, m-d, S[:, 4]], 1), 1); t = math.atan(1/SAFE); k = math.tan(math.pi/4+t/2)**2; return SAFE*np.maximum(0, P[:, 2]-k*P[:, 0])/(2*math.sqrt(k))/1e3


def hand(q):
    """by angle of the cone: how deep it comes out, the pressure in the ring that friction alone needs, MPa on average"""
    out = []; t = math.atan(1/SAFE)
    for deg in range(45, 86, 5):
        a = math.radians(deg); D = OUT-A; h = D*math.tan(a)
        if h > UNDER-BED: h = UNDER-BED; D = h/math.tan(a)      # steeper ones come out at the shaft's floor and begin nearer the shaft
        r = A+D; W = RHO*2*math.pi*D*h/2*(A+D*2/3)+RHO*math.pi*(r*r-A*A)*(TOP-UNDER)+q*math.pi*max(0., r*r-IN*IN); out.append((deg, h, W/2/math.pi*math.tan(a-t)/(D*h/2+D*(TOP-UNDER))/1e3))
    return out


def check():
    a, b, p = 32., 60., 1000.; S, _ = solve(np.linspace(a, b, 57), np.linspace(0, 4, 5), lambda r, z: True, press=p, weight=0.); r = S[:, 0]; tt = -p*b*b/(b*b-a*a)*(1+a*a/r**2); rr = -p*b*b/(b*b-a*a)*(1-a*a/r**2); gap = max(abs(S[:, 4]-tt).max(), abs(S[:, 2]-rr).max())/abs(tt).max(); ok = gap < .005; print(f'a thick tube, 32 and 60 m, 1 MPa from outside: at most {gap:.2%} off the textbook, {tt.min()/1000:.2f} MPa along the ring', '' if ok else '  WRONG')
    S, _ = solve(np.linspace(0, 40, 21), np.linspace(-50, 0, 26), lambda r, z: True); z = S[:, 1]; gap = max(abs(S[:, 3]-RHO*z).max(), abs(S[:, 4]-RHO*z*NU/(1-NU)).max())/1300; ok2 = gap < .005; print(f'level ground under its own weight: at most {gap:.2%} off', '' if ok2 else '  WRONG')
    fr = math.radians(30.); kp = math.tan(math.pi/4+fr/2)**2; c = 1000.; p = c/math.tan(fr)*((60/32)**(kp-1)-1); r = 60-least(lambda v: stands(np.linspace(32, 60, 15), np.linspace(0, 4, 3), lambda r, z: True, c, 1., press=p*(60-v)/60, weight=0., phi=30.), 1., 59.); ok3 = abs(r/60-1) < .04; print(f'the tube yields through at {p*r/60/1e3:.2f} MPa from outside, by the closed sum {p/1e3:.2f}', '' if ok3 else '  WRONG')
    R = 5000+np.r_[np.arange(0, 21, 2.), np.arange(21, 41, 1.), 40+2*1.2**np.arange(1, 12)]; Z = np.r_[-40, -34, -30, -27, np.arange(-25, .1, 1.)]; ok4 = True
    for phi, tol in ((0., .1), (45., .25)): w = least(lambda v: stands(R, Z, lambda r, z: r > 5020 or z < -20, v, 1., phi=phi), 30., 400., 8); want = RHO*20/3.78/math.tan(math.radians(45+phi/2)); good = -.05 < w/want-1 < tol; ok4 &= good; print(f'a straight wall 20 m high, friction {phi:.0f} degrees, needs {w:.0f} kPa, by the textbook {want:.0f}', '' if good else '  WRONG')      # the textbook lets rock swell as it slides; without that it's weaker at high friction, so this sum errs to the safe side
    return not (ok and ok2 and ok3 and ok4)


def main(load='277', hall='0'):
    q = float(load)*1e3*32/(math.pi*(OUT**2-IN**2)); print(f'32 rafts of {float(load):.0f} MN on the ring from {IN} to {OUT} m: {q/1e3:.2f} MPa on average'); print('HAND, a cone all round, friction alone, 1.5 times safe:'); [print(f'   {a} degrees, out {h:.0f} m below the rafts: {p:.1f} MPa of pressure along the ring') for a, h, p in hand(q)]
    R = np.unique(np.r_[np.arange(0, 32, 2.), np.linspace(32, 35.6, 5), np.linspace(35.6, 53, 19), np.linspace(53, 57, 5), np.linspace(57, 82, 19), 82*1.09**np.arange(1, 14)]); Z = np.unique(np.r_[-246-1.5*np.cumsum(1.15**np.arange(20)), np.arange(-246, -185.9, 1.)])
    there = lambda r, z: not (r < A and z > BED) and not (IN < r < OUT and z > UNDER) and not (hall == '1' and 57 < r < 82 and z > -243)
    for what, l in (('the rock alone', None), ('with the tower', q)):
        S, u = solve(R, Z, there, l); m = (S[:, 0] < 57) & (S[:, 1] > BED); T = S[m]; c = together(T); hot, cold = T[T[:, 4].argmin()], T[T[:, 4].argmax()]; w = T[c.argmax()]; at = lambda v: f'{v[0]:.0f} m out at {v[1]:.0f}'
        print(f"ELASTIC, {what}{', nothing behind it from 57 m on' if hall == '1' else ''}: along the ring from {-hot[4]/1e3:.1f} MPa of pressure ({at(hot)}) to {'%.2f MPa of pressure' % (-cold[4]/1e3) if cold[4] < 0 else '%.2f MPa of PULL' % (cold[4]/1e3)} ({at(cold)}); in pull {(T[:, 4] > 0).mean():.1%} of it"); print(f"   the rock must hold together with {c.max():.2f} MPa at worst ({at(w)}), over 0.5 MPa in {(c > .5).mean():.1%} of it; the shaft's wall under the rafts moves inward by {1e3*abs(u[(R >= 32) & (R < 32.1)][:, Z > BED, 0]).max():.0f} mm")

    linings = (('the shaft bare', {}), ('lined with 3.6 m of concrete up to -199, as drawn since 5cdfc055', dict(wall=-199.)), ('lined up to the rafts at -192', dict(wall=-192.)))
    if hall == '1':
        W = RHO*math.pi*(57**2-A**2)*(UNDER-BED)/1e6+q*math.pi*(OUT**2-IN**2)/1e6; print(f'YIELD, nothing behind it from 57 m on. By hand: {W*1e3:.0f} MN stand on a ring 25 m thick, {W*1e3/math.pi/(57**2-A**2):.1f} MPa on average', flush=True)
        for what, k in linings[:2]: print(f'   {what}: for a safety of {SAFE} the rock must hold together with {least(lambda c: stands(R, Z, there, c, SAFE, q, **k), 300., 5000., 5)/1e3:.1f} MPa, for 1.0 with {least(lambda c: stands(R, Z, there, c, 1., q, **k), 300., 5000., 5)/1e3:.1f}', flush=True)
        return
    print('YIELD, friction 45 degrees and a hold of 0.5 MPa:', flush=True)
    for what, k in linings: v = least(lambda v: stands(R, Z, there, 500., 1/v, q, **k), 1/4, 1., 7); print(f'   {what}: ' + (f'safety {1/v:.2f}' if v < math.inf else 'does not even stand at a safety of 1'), flush=True)
    global R0; far = lambda r, z: there(r-5000, z); ring = least(lambda c: stands(R, Z, there, c, SAFE, q), 100., 3000.); R0 = 5000.; cliff = least(lambda c: stands(R+5000, Z, far, c, SAFE, q), 100., 3000.); R0 = 0.; print(f'   for a safety of {SAFE} the bare rock must hold together with {ring/1e3:.2f} MPa; at a straight cliff with the same load {cliff/1e3:.2f}', flush=True)


if __name__ == '__main__':
    if sys.argv[1:] == ['check']: sys.exit(check())
    main(**dict(a.split('=', 1) for a in sys.argv[1:]))
