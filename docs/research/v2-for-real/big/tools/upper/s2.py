from study import *
import re
d=data('u.laststair,u.switchhouse')
def lev(p,k):
    m=re.search(r'\.'+k+r'(\d+)\.',p['id']); return int(m.group(1)) if m else None
def make(wall=.3,c0=2.3,c1=1.4,slab=.3,bw=.8,bh=.9,drop=()):
    def f(d):
        out=[]
        for p in d['pieces']:
            i=p['id']
            if any(i.split('.')[-3 if k!='cross' else -2].startswith(k) for k in drop if len(i.split('.'))>3): continue
            for k in ('back','north','spine','cross'):
                if '.'+k in i and p['kind']=='wall': p['size'][2]=wall
            l=lev(p,'c')
            if l is not None and p['kind']=='column': t=c0+(c1-c0)*l/8; p['size'][0]=p['size'][2]=t
            if p['kind']=='slab' and '.f' in i: top=p['mid'][1]+p['size'][1]/2; p['size'][1]=slab; p['mid'][1]=top-slab/2
            if p['kind']=='beam': top=p['mid'][1]+p['size'][1]/2+(.4-slab); p['size'][1]=bh; p['mid'][1]=top-bh/2; p['size'][2]=bw
            out.append(p)
        d['pieces']=out
    return f
go('thin walls, fat posts',d,make()); go('same, posts 2.8 to 1.6',d,make(c0=2.8,c1=1.6)); go('same, walls .5',d,make(wall=.5,c0=2.8,c1=1.6)); go('slim beams .7',d,make(c0=2.8,c1=1.6,bh=.7)); go('beams 1.2, posts 2.8',d,make(c0=2.8,c1=1.6,bh=1.2,bw=1.))
