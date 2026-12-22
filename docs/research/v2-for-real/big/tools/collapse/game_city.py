"""The present game as structural pieces. Kind to it: everything that touches is taken as cast together."""
import json, sys, time
import numpy as np
from build import Build


def panels(x, z, holes):
    R = [((x[0], x[1]), (z[0], z[1]))]
    for hx, hz in holes:
        out = []
        for a, c in R:
            x0, x1, z0, z1 = max(a[0], hx[0]), min(a[1], hx[1]), max(c[0], hz[0]), min(c[1], hz[1])
            if x0 >= x1 or z0 >= z1: out.append((a, c)); continue
            out += [r for r in (((a[0], x0), c), ((x1, a[1]), c), ((x0, x1), (c[0], z0)), ((x0, x1), (z1, c[1]))) if r[0][1]-r[0][0] > 1e-6 and r[1][1]-r[1][0] > 1e-6]
        R = out
    return R


def city(mat='rc', box=None, wind=1.0, streets=True, name=None, merge=True, firm=False):
    g = json.load(open('out/game.json')); m = g['pitch']; o = g['origin']; n = g['side']; S = np.fromfile('out/game.bin', 'u1').reshape(n, n, n).astype(bool)      # z, y, x
    b = Build(name or f'the present game, {mat}', base=-10, wind=wind, edge=400); b.rock(60, -45, 700, 700, 0, 'rock')
    if box:
        x0, x1, z0, z1 = box; keep = np.zeros_like(S); keep[int((z0-o[2])//m):int((z1-o[2])//m), :, int((x0-o[0])//m):int((x1-o[0])//m)] = 1; S &= keep
    P = b.d['pieces']; left = S.copy()                      # solid parts in the biggest cubes that fit: 20 m, 10 m, then 5 m
    for q in ((4, 2, 1) if merge else (1,)):
        big = left.reshape(n//q, q, n//q, q, n//q, q).all((1, 3, 5)); left &= ~np.repeat(np.repeat(np.repeat(big, q, 0), q, 1), q, 2)
        for k, j, i in np.argwhere(big): P.append(dict(id=f'm{q}.{i}.{j}.{k}', kind='shell', mat=mat, foot=[o[0]+(i+.5)*q*m, o[1]+q*j*m, o[2]+(k+.5)*q*m], size=[q*m]*3, cell=q*m))
    if firm: [p.update(kind='ground', mat='rock', firm=True) for p in P if p['kind'] == 'shell']
    if not streets: return b
    inside = lambda x, z: not box or box[0]-1 <= x <= box[1]+1 and box[2]-1 <= z <= box[3]+1; seen = {}; T = .5
    for f in g['floors']:
        x0, x1, z0, z1 = f['floor']
        if not inside((x0+x1)/2, (z0+z1)/2) or f['id'] == 'P1' or (f['id'][0] in 'pq' and f['id'][1:].isdigit()): continue      # the kite scaffold is an open lattice the export does not describe
        q = seen[f['id']] = seen.get(f['id'], 0)+1; i = f"{f['id']}.{q}"
        if f['y'][0] == f['y'][1]:
            for r, (a, c) in enumerate(panels((x0, x1), (z0, z1), f['holes'])): b.add('slab', f'{i}.{r}', top=((a[0]+a[1])/2, f['y'][0], (c[0]+c[1])/2), size=(a[1]-a[0], T, c[1]-c[0]))
        elif f['axis'] == 'x': b.add('stair', i, **{'from': (x0, f['y'][0], (z0+z1)/2), 'to': (x1, f['y'][1], (z0+z1)/2)}, size=(z1-z0, T))
        else: b.add('stair', i, **{'from': ((x0+x1)/2, f['y'][0], z0), 'to': ((x0+x1)/2, f['y'][1], z1)}, size=(x1-x0, T))
    solid = lambda i, x, z, y0, y1: b.add('wall', i, foot=((x[0]+x[1])/2, y0, (z[0]+z[1])/2), size=(x[1]-x[0], y1-y0, z[1]-z[0])) if inside(sum(x)/2, sum(z)/2) else 0
    for i, c in enumerate(g['cores']): b.add('shell', f'core{i}', mat='rc', foot=(sum(c['x'])/2, c['base'], sum(c['z'])/2), size=(c['x'][1]-c['x'][0], c['top']-T-c['base'], c['z'][1]-c['z'][0])) if inside(sum(c['x'])/2, sum(c['z'])/2) else 0
    for i, c in enumerate(g['banks']): solid(f'bank{i}', c['x'], c['z'], c['base'], c['top']-T)
    for i, p in enumerate(g['portals']):
        if inside(p['x'], 6): [b.add('column', f'portal{i}.{z}', foot=(p['x'], p['foot']-.4, z), size=(.68, p['lintel']-p['foot']+.4, .58)) for z in (4.34, 7.66)]; b.add('beam', f'portal{i}.lintel', mid=(p['x'], p['lintel']-.16, 6), size=(.7, .59, 3.98))
    L = np.array(g['track'])
    for i in range(len(L)-1):
        if inside(*L[i][[0, 2]]): b.add('bridge', f'track{i}', mat='box', live=13, group='track', **{'from': tuple(L[i]-[0, .61, 0]), 'to': tuple(L[i+1]-[0, .61, 0])}, size=(1.48, 1.26))
    for i, p in enumerate(g['piers']):
        if not inside(p['x'], p['z']): continue
        top = p['ry']-1.87
        if p.get('street'):
            b.add('column', f'pier{i}', foot=(p['x'], p['base'], p['z']), size=(.96, top-p['base'], .96)); far = np.hypot(p['rx']-p['x'], p['rz']-p['z'])
            if far > .7: d = np.array([p['rx']-p['x'], 0, p['rz']-p['z']])/far; b.add('beam', f'arm{i}', mat='steel', **{'from': (p['x']-.4*d[0], top, p['z']-.4*d[2]), 'to': (p['rx']+.5*d[0], top, p['rz']+.5*d[2])}, size=(.99, .61))
        else: b.add('column', f'pier{i}', foot=(p['x'], p['base'], p['z']), size=(1.16, top-p['base'], 1.02))
    for i, p in enumerate(g['hangers']):
        if not inside(p['x'], p['z']): continue
        b.add('column', f'hanger{i}', mat='steel', foot=(p['x'], p['ry']-2.4, p['z']), size=(.44, p['top']-p['ry']+2.4, .56)); b.add('beam', f'hanger{i}.arm', mat='steel', **{'from': (p['x'], p['ry']-1.87, p['z']), 'to': (p['rx'], p['ry']-1.87, p['rz'])}, size=(.71, .42))
    return b
