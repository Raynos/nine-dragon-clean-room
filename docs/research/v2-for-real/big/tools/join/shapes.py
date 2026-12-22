"""The joined city as plain upright boxes, for the clash and walking checks. A leaning or arched piece becomes a row of small boxes, so that the room under an arch counts as room."""
import json, math, os, sys
import numpy as np
D=os.environ.get('JOIN_DIR') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/mini/join'; A=D+'/all' if os.path.isdir(D+'/all') else D; sys.path.insert(0,A)      # JOIN_DIR may also be a plain build: a folder where scene.py has run
from ground import ground, height, G, X, Z  # noqa: the joined copy's own ground
V=json.load(open(D+'/versions.json')) if os.path.exists(D+'/versions.json') else dict(id='plain',joined='',parts=dict(city='as built',under='?',upper='?')); NAME=f"city {V['id']} (skeleton {V['parts']['city']}, under {V['parts']['under']}, upper {V['parts']['upper']})"
def load():
    import pickle; w=A+'/walk.json'
    return json.load(open(A+'/pieces.json')), json.load(open(A+'/fixed.json')), json.load(open(w)) if os.path.exists(w) else [list(r) for r in pickle.load(open(A+'/walk.pkl','rb'))]
def leaning(q):
    """the two ends, on the centre line, of a strut, prop or flight whose lean is only written in its raw beam. The box is what is drawn: its middle and thickness count. The raw line is the top face of what is tested, so it gives the slope and the length only"""
    r=next((r for r in q.get('raw') or () if 'from' in r and r['kind']!='arch'),None) if q['kind']=='raker' and not q.get('ends3') else None
    if not r: return None
    a,b=np.array(r['from'],float),np.array(r['to'],float); s=np.array(q['c'],float)-(a+b)/2; return (a+s).tolist(),(b+s).tolist()
def middle(q):
    """the two ends of a sloping piece on its centre line, or None. A stair flight or rail (kind flight, truss) gives the line of its TOP face, as teststand.py reads it: the centre line lies half its thickness lower, square to the slope"""
    if not q.get('ends3'): return leaning(q)
    a,b=(np.array(e,float) for e in q['ends3'])
    if q['kind']=='flight' and q.get('truss'): l=(b-a)/np.linalg.norm(b-a); up=np.array([0,1.,0])-l*l[1]; up*=q['size'][1]/2/np.linalg.norm(up); a,b=a-up,b-up
    return a.tolist(),b.tolist()
def boxes(q,step=2.):
    """(x, z, half along, half across, yaw in radians, bottom, top) for each part of a piece"""
    L,H,D_=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); out=[]
    lean=middle(q)
    if lean: q=dict(q,ends3=lean,size=(L,H,D_))
    if q.get('ends3') or q.get('seg') and not q.get('ends3'):
        if q.get('ends3'): p,r=map(np.array,q['ends3']); t=q['size'][1]; w=q['size'][2]
        else: p,r=map(np.array,q['seg'][:2]); t,w=q['seg'][2:4]
        d=r-p; l=float(np.linalg.norm(d)); hl=math.hypot(d[0],d[2]); n=max(1,int(math.ceil(l/step))); yw=math.atan2(-d[2],d[0]) if hl>.01 else 0.; slope=hl/l
        for i in range(n):
            m=p+d*(i+.5)/n; dy=abs(d[1])/n/2; out.append((m[0],m[2],max(hl/n/2,t/2*(1-slope)+.01),w/2,yw,m[1]-dy-t/2*slope,m[1]+dy+t/2*slope))
        return out
    ar=q.get('arch')
    if ar and ar[0]>.2 and q['kind'] in ('arch','beam','wall','x-haunch'):
        hw,sp,ri=ar[:3]; n=max(6,int(L/step)); lo,hi=y-H/2,y+H/2
        if hw>L/2: hw=L/2
        for i in range(n):
            u=(i+.5)/n*L-L/2; op=sp+ri*math.sqrt(max(0,1-(u/hw)**2)) if abs(u)<hw else 0.
            if H-op>.05: out.append((x+u*c,z-u*s,L/n/2,D_/2,a,lo+op,hi))
        return out
    return [(x,z,L/2,D_/2,a,y-H/2,y+H/2)]
def corners(b):
    x,z,l,w,a=b[:5]; c,s=math.cos(a),math.sin(a); return [(x+u*l*c+v*w*s,z-u*l*s+v*w*c) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
def clip(P,Q):
    """area shared by two turned rectangles, and its middle"""
    def ccw(p): return p if sum(p[i][0]*p[(i+1)%4][1]-p[(i+1)%4][0]*p[i][1] for i in range(4))>0 else p[::-1]
    P,Q=ccw(P),ccw(Q); out=P
    for i in range(4):
        ax,az=Q[i]; bx,bz=Q[(i+1)%4]; f=lambda p:(bx-ax)*(p[1]-az)-(bz-az)*(p[0]-ax); inp,out=out,[]
        for j in range(len(inp)):
            p,q=inp[j],inp[(j+1)%len(inp)]; fp,fq=f(p),f(q)
            if fp>=0: out.append(p)
            if (fp>=0)!=(fq>=0): t=fp/(fp-fq); out.append((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
        if not out: return 0.,None
    ar=sum(out[i][0]*out[(i+1)%len(out)][1]-out[(i+1)%len(out)][0]*out[i][1] for i in range(len(out)))/2; return ar,(sum(p[0] for p in out)/len(out),sum(p[1] for p in out)/len(out))
def depth(b,e):
    """how far two boxes stand inside each other, the smallest way out sideways or up; below 0 they are apart by that much"""
    v=min(b[6],e[6])-max(b[5],e[5]); dx,dz=e[0]-b[0],e[1]-b[1]; m=v
    for a in (b[4],b[4]+math.pi/2,e[4],e[4]+math.pi/2):
        ux,uz=math.cos(a),-math.sin(a); r=0.
        for o in (b,e): c,s=math.cos(o[4]),math.sin(o[4]); r+=o[2]*abs(c*ux-s*uz)+o[3]*abs(s*ux+c*uz)
        m=min(m,r-abs(dx*ux+dz*uz))
    return m
class Near:
    """boxes by 8 m square, so that a neighbour is found without looking at all"""
    def __init__(n,B,cell=8.):
        n.B=B; n.cell=cell; n.g={}
        for i,b in enumerate(B):
            for k in n.cells(b): n.g.setdefault(k,[]).append(i)
    def cells(n,b,pad=0.):
        x=[p[0] for p in corners(b)]; z=[p[1] for p in corners(b)]
        return [(i,j) for i in range(int((min(x)-pad)//n.cell),int((max(x)+pad)//n.cell)+1) for j in range(int((min(z)-pad)//n.cell),int((max(z)+pad)//n.cell)+1)]
    def of(n,b,pad=0.):
        s=set()
        for k in n.cells(b,pad): s.update(n.g.get(k,()))
        return s
