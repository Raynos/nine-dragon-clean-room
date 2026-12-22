"""Openings in a deck, where a flight of stairs comes up, that have no rail.   python rails.py pieces.json [u.]      (try: a deck with and without)
Walks up every flight. Where the deck at its top is open over it, there must be a real piece, reaching from 0.2 to 1 m above the deck, between the hole and every bit of deck beside it and at its far end. The side where one arrives stays open"""
import json,math,sys
def ax(q): a=math.radians(q['yaw']); return math.cos(a),math.sin(a)
def inside(q,x,z,m=0.):
    c,s=ax(q); dx,dz=x-q['c'][0],z-q['c'][2]; return abs(dx*c-dz*s)<=q['size'][0]/2+m and abs(dx*s+dz*c)<=q['size'][2]/2+m
top=lambda q:q['c'][1]+q['size'][1]/2
def bare(P,pre='u.'):
    F=[q for q in P if q['kind']=='flight' and q.get('ends3') and q['id'].startswith(pre)]; out=[]; n=0
    for f in F:
        a,b=sorted(f['ends3'],key=lambda e:e[1]); Y=b[1]+.12; L=math.hypot(b[0]-a[0],b[2]-a[2]); w=f['size'][2]
        if L<1 or b[1]-a[1]<1.6: continue
        u=((b[0]-a[0])/L,(b[2]-a[2])/L); near=[q for q in P if math.hypot(q['c'][0]-f['c'][0],q['c'][2]-f['c'][2])<L/2+max(q['size'][0],q['size'][2])/2+4]
        D=[q for q in near if q['kind'] in('slab','bridge','truss') and abs(top(q)-Y)<.25]; R=[q for q in near if q is not f and q['c'][1]-q['size'][1]/2<Y+.25 and top(q)>Y+.95]
        deck=lambda x,z:any(inside(q,x,z) for q in D)
        def stop(p,q): return any(inside(r,p[0]+(q[0]-p[0])*t/24,p[1]+(q[1]-p[1])*t/24,.02) for r in R for t in range(25))
        gone=[]; was=None; k=int(L/.4)
        for i in range(k+1):
            t=i/k*L; p=(a[0]+u[0]*t,a[2]+u[1]*t); hole=not deck(*p)
            if hole and L-t>.6:
                for e in (-1,1):
                    q=next(((p[0]-u[1]*e*d,p[1]+u[0]*e*d) for d in (w/2+.2,w/2+.5,w/2+.8) if deck(p[0]-u[1]*e*d,p[1]+u[0]*e*d)),None)
                    if q and not stop(p,q): gone.append(('side',e,round(t,1)))
                if was is False:
                    q=(p[0]-u[0]*.8,p[1]-u[1]*.8)
                    if deck(*q) and not stop((p[0]+u[0]*.3,p[1]+u[1]*.3),q): gone.append(('end',0,round(t,1)))
            was=hole; n+=hole and i==k//2
        if gone: out.append((f['id'],[round(v,1) for v in f['c']],round(Y,2),len(gone),gone[0]))
    return out,len(F)
if __name__=='__main__':
    if sys.argv[1]=='try':
        s=lambda i,x,z,l,d:dict(id=i,kind='slab',c=[x,9.8,z],size=[l,.4,d],yaw=0.); f=dict(id='u.f',kind='flight',c=[0,5,0],size=[20,.4,2.],yaw=0.,ends3=[[-10,-.12,0],[10,9.88,0]])
        P=[f,s('near',12,0,4,8),s('left',0,3,20,3.8),s('far',-12,0,4,8)]; r=lambda i,x,z,l,d:dict(id=i,kind='beam',c=[x,10.55,z],size=[l,1.1,d],yaw=0.); R=[r('r1',0,1.2,20,.1),r('r2',-10.1,0,.1,2.4)]
        a,b,c=(len(bare(P+x)[0]) for x in ([],R[:1],R)); print('no rail:',a,' one of two:',b,' all:',c,'as it should' if (a,b,c)==(1,1,0) else 'WRONG'); sys.exit((a,b,c)!=(1,1,0))
    o,n=bare(json.load(open(sys.argv[1])),*(sys.argv[2:3])); print(n,'flights looked at, openings without a rail:',len(o)); [print('  ',*q) for q in o]; sys.exit(bool(o))
