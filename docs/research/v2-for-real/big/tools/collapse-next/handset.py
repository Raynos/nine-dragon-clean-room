"""Does everything move as far as the hand sum says, in big blocks and in small ones?   python handset.py        exit 1 if anything is wrong

Three things with a known answer: a cantilever, a post with a free head at 50, 90 and 110 % of its buckling load, a beam on two supports.
WHY: until 22 December a new solver moved simple things twice as far as it should. All forces were right, so every other check passed, and a post at half its buckling load fell.
HOW NEAR: within 10 % from 4 blocks on. Coarser cuts bend only at their joints, and by hand that is 1 + 1/2n2 of the true sag for a cantilever in n blocks: 1.5 as one, 1.125 as two. That is the soft, strict side.
A beam on two supports comes within 10 % from 2 blocks on. As ONE block it can only take one round bend, which gives 3/4 of the true sag: too stiff, the kind side. So nothing long that rests on its ends should be one block."""
import math, sys
import core, numpy as np
E, FLOOR = 15e6, dict(id='floor', kind='ground', mat='rock_strong', foot=[0, -40, 0], size=[160, 35, 160], firm=True); quiet = lambda *a: None
SE, G = core.SOIL_E['rock_strong'], .4*E      # the rock a thing is cast to gives as a strip half as long as the root of the contact; G as the joints have it


def run(P): c = core.City(dict(name='hand', base=-40, wind=0, edge=100, pieces=P, joints=[]), log=quiet); r = core.Run(c, log=quiet).go(); return c, r, r.summary(), [c.pieces[p]['id'] for p in c.pc]


def cantilever(n, L=8., b=.5, h=.6, P=2.):
    """Sag at the end under one weight, as a share of the hand sum: bending + shear + the rock it is cast into."""
    c, r, s, i = run([FLOOR, dict(id='cliff', kind='ground', mat='rock_strong', foot=[-2, -5, 0], size=[4, 13, 8], firm=True), dict(id='beam', kind='beam', group='g', **{'from': [0, 2, 0], 'to': [L, 2, 0]}, size=[b, h], weight=.001, cell=L/n), dict(id='p', kind='foundation', group='g', foot=[L+.25, 1.45, 0], size=[.5, .5, .5], weight=P/.125)])
    a, I, A = L+.25, b*h**3/12, b*h; rock = math.sqrt(A)/2/SE; hand = P*(a**3/3/E/I+a/G/A+rock*a*a/I); return -r.first['u'][0][i.index('p'), 1]/hand, s


def post(share, n, H=12., a=.4):
    """A post with a free head and a block of 2 m on it at this share of its buckling load. The load stands a metre above the post: k tan(kH) = 1/metre."""
    I = a**4/12; lo, hi = 1e-6, math.pi/2/H
    for _ in range(80): k = (lo+hi)/2; lo, hi = (k, hi) if k*math.tan(k*H) < 1 else (lo, k)
    P = share*lo*lo*E*I; c, r, s, i = run([dict(FLOOR, size=[160, 40, 160]), dict(id='post', kind='column', group='g', foot=[0, 0, 0], size=[a, H, a], weight=.01, anchor=True, cell=H/n), dict(id='top', kind='foundation', group='g', foot=[0, H, 0], size=[2, 2, 2], weight=P/8)])
    return float(np.nanmax(r.first['rho'])), s


def two(n, L=12., b=.5, h=.6, P=5.):
    """Sag in the middle of a beam that rests on two blocks, one weight in the middle."""
    c, r, s, i = run([dict(FLOOR, size=[160, 40, 160])]+[dict(id=f's{x}', kind='foundation', group=f's{x}', foot=[x*L/2, 0, 0], size=[.2, 1, 2], anchor=True) for x in (-1, 1)]+[dict(id='beam', kind='beam', group='g', **{'from': [-L/2-.1, 1+h, 0], 'to': [L/2+.1, 1+h, 0]}, size=[b, h], weight=.01, cell=(L+.2)/n+1e-6), dict(id='p', kind='foundation', group='g', foot=[0, 1+h, 0], size=[.2, .2, .5], weight=P/.02)])
    I, A = b*h**3/12, b*h; w = .01*A*L; hand = (P+5/8*w)*L**3/48/E/I+P*L/4/G/A; return -r.first['u'][0][i.index('p'), 1]/hand, s


out = []      # what, good, note
for n in (1, 2, 4, 8, 16): x, s = cantilever(n); w = 1+.5/n/n; out.append((f'cantilever of 8 m in {n} block{"s"*(n > 1)}', abs(x/(1 if n >= 4 else w)-1) < .1 and s['fell'] == 0, f'sags {x:.2f} of the hand sum'+(f', {w:.3f} expected of so coarse a cut' if n < 4 else '')))
for n in (1, 2, 4, 8, 16): x, s = two(n); w = .75 if n == 1 else 1; out.append((f'beam of 12 m on two supports in {n} block{"s"*(n > 1)}', abs(x/w-1) < .1 and s['fell'] == 0, f'sags {x:.2f} of the hand sum'+(f', {w:.3f} expected of so coarse a cut' if n < 2 else '')))
for share in (.5, .9, 1.1):
    for n in (1, 2, 4, 8): x, s = post(share, n); coarse = n == 1; fell = s['fell'] > 0; good = (fell if share > 1 else x >= share*.99 if coarse else abs(x/share-1) < .1 and (not fell or share == .9 and x >= .95)); out.append((f'post with a free head at {100*share:.0f} % of its buckling load, {n} block{"s"*(n > 1)}', good, f'reads {100*x:.0f} %, {"falls" if fell else "stands"}'))
if __name__ == '__main__':
    for what, good, note in out: print('ok  ' if good else 'BAD ', what+':', note)
    print(f'{sum(g for _, g, _ in out)} of {len(out)} right'); sys.exit(not all(g for _, g, _ in out))
