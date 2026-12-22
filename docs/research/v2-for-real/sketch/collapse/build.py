"""Helpers for writing a city in Python instead of by hand. Every call just appends pieces in the format the tool reads."""
import json


class Build:
    def __init__(self, name, base=-10, wind=1.0, edge=250):
        self.d = dict(name=name, units='m, kN', base=base, wind=wind, edge=edge, pieces=[], joints=[]); self.n = 0

    def add(self, kind, id=None, **k):
        self.n += 1; p = dict(id=id or f'{kind}-{self.n}', kind=kind); p.update({a: (list(b) if isinstance(b, tuple) else b) for a, b in k.items() if b is not None}); self.d['pieces'].append(p); return p['id']

    def join(self, a, b, type): self.d['joints'].append(dict(a=a, b=b, type=type))

    def rock(self, x, z, w, d, top, id=None, mat='rock', bottom=None):
        b = self.d['base'] if bottom is None else bottom; return self.add('ground', id, mat=mat, foot=(x, b, z), size=(w, top-b, d))

    def house(self, id, x, y, z, w, h, d, mat='rc', footing=True, group=None, **k):
        """A building standing at height y, on a raft half a metre wider than itself."""
        g = group or id
        if footing: self.add('foundation', id+'.raft', foot=(x, y-1, z), size=(w+1, 1, d+1), group=g)
        return self.add('shell', id, mat=mat, foot=(x, y, z), size=(w, h, d), group=g, **k)

    def deck(self, id, x, y, z, w, d, ground, nx, nz, t=.35, col=.6, pad=2.0, group=None):
        """A deck whose top is at y, on nx by nz columns with pads on ground at height `ground`."""
        g = group or id; self.add('slab', id, top=(x, y, z), size=(w, t, d), group=g)
        for i in range(nx):
            for k in range(nz):
                px = x+(0 if nx == 1 else (i/(nx-1)-.5)*(w-col)); pz = z+(0 if nz == 1 else (k/(nz-1)-.5)*(d-col)); gy = ground(px, pz) if callable(ground) else ground
                self.add('foundation', f'{id}.pad{i}{k}', foot=(px, gy, pz), size=(pad, .8, pad), group=g); self.add('column', f'{id}.col{i}{k}', foot=(px, gy+.8, pz), size=(col, y-t-gy-.8, col), group=g)
        return id

    def pier(self, id, x, z, ground, top, w=4, t=1.2, along='x', foot=4.5):
        """A bridge pier: a wall across the deck on a wide footing."""
        s = (t, top-ground-1.2, w) if along == 'x' else (w, top-ground-1.2, t); f = (foot, 1.2, w+2) if along == 'x' else (w+2, 1.2, foot)
        self.add('foundation', id+'.foot', foot=(x, ground, z), size=f, group=id); return self.add('wall', id, foot=(x, ground+1.2, z), size=s, group=id)

    def save(self, path):
        with open(path, 'w') as f: json.dump(self.d, f, indent=1)
        return path
