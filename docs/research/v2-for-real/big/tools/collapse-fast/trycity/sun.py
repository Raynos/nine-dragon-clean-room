"""How long does the sun reach the deep places? Boxes only (every structural piece); a ring of rays through the day at 22 degrees north."""
import json, math, numpy as np
P=[q for q in json.load(open('pieces.json')) if q['kind'] not in('x-haunch',) and not (q['kind']=='arch' and not q.get('ends'))]; from ground import G
C=np.array([q['c'] for q in P]); H=np.array([q['size'] for q in P])/2; a=np.radians([q['yaw'] for q in P]); cs,sn=np.cos(a),np.sin(a)
def sundir(decl,h,lat=22.3):
    d,l,w=map(math.radians,(decl,lat,15*(h-12))); e=math.sin(l)*math.sin(d)+math.cos(l)*math.cos(d)*math.cos(w); x=-math.cos(d)*math.sin(w); n=math.cos(l)*math.sin(d)-math.sin(l)*math.cos(d)*math.cos(w); return np.array((x,e,-n))     # x east, y up, z south
def lit(p,d):
    if d[1]<=.03: return False
    o=np.array(p)-C; ox,oz=o[:,0]*cs-o[:,2]*sn,o[:,0]*sn+o[:,2]*cs; dx,dz=d[0]*cs-d[2]*sn,d[0]*sn+d[2]*cs; t0=np.zeros(len(P)); t1=np.full(len(P),1e9)
    for O,D,h in ((ox,dx,H[:,0]),(o[:,1],np.full(len(P),d[1]),H[:,1]),(oz,dz,H[:,2])):
        D=np.where(abs(D)<1e-9,1e-9,D); u,v=(-h-O)/D,(h-O)/D; t0=np.maximum(t0,np.minimum(u,v)); t1=np.minimum(t1,np.maximum(u,v))
    if ((t1>t0+1e-6)&(t1>.05)).any(): return False
    t=np.arange(2,520,2.); q=np.array(p)[:,None]+d[:,None]*t; m=(abs(q[0])<249)&(abs(q[2])<249); g=G[((q[2][m]+250)/2).astype(int),((q[0][m]+250)/2).astype(int)]; return not (g>q[1][m]+.5).any()
if __name__=='__main__':
    S={'Lantern market floor':(2,-148,20),'Well floor':(-134,-238,126),'Drum floor':(128,-238,144),'Gauge floor':(0,-238,-126),'north quay':(46,-238,-150),'fork quay':(0,-238,-52),'west valley floor':(-190,-238,150),'east valley floor':(150,-238,196),'Prow well floor':(1,-212,114)}
    for n,p in S.items():
        out=[]
        for nm,dec in (('June',23.4),('March',0),('December',-23.4)):
            best=0
            for dx,dz in ((0,0),(9,0),(-9,0),(0,9),(0,-9)):
                q=(p[0]+dx,p[1],p[2]+dz); best=max(best,sum(lit(q,sundir(dec,h)) for h in np.arange(6,18.01,.25))*.25)
            out.append(f'{nm} {best:.2f} h')
        print(f'{n:24s}',', '.join(out))
