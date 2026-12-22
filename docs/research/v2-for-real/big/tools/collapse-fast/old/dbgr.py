import numpy as np, core, game_city, collections
import spots, film
film.film=lambda *a,**k:('',[]); film.sheet=lambda *a,**k:0
keepc={}
orig=core.Run.go
def go(self): r=orig(self); keepc['r']=r; return r
core.Run.go=go
spots.rail(); r=keepc['r']; c=r.c; f=r.first
name=lambda b:c.pieces[c.pc[b]]['id']
print([ (h['round'],h['fell'],h['hinged'],h['note'][:2]) for h in r.history])
u=f['u'][0,:,:3]; n=np.linalg.norm(u,axis=1); o=np.argsort(-n)[:12]; print([(name(b),u[b].round(2).tolist(),f['u'][0,b,3:].round(2).tolist()) for b in o])
for b in range(c.nb):
    if name(b).startswith(('arm','pier','hanger')):
        j=[k for k in np.flatnonzero((c.jb==b)|((c.ja==b)&~c.earth))]; print(name(b),c.pos[b].round(1),c.half[b].round(2),[( 'earth:' if c.earth[k] else '')+name(c.ja[k])+'>'+name(c.jb[k])+f':t{c.jt[k]} N{f["Q"][0,k,0]:.0f} up{c.jf[k,0,1]:.1f} area{c.area[k]:.2f}' for k in j][:7],'|',r.why[b],r.fell[b])
