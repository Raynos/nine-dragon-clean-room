"""The stair house of the start block, from the valley floor at -186 up to the start square, in the open front bay x 11 to 21, z 82.8 to 94. On every storey its west landing meets the doorway in the hall's own wall. From the main tower's top ring one comes in over the bridge at -39.
Flights of 3 to 3.75 m, one above the other, open to the gorge, so that they are seen from the ring. It ends on the square, 20 m east of the start.
The landings in the west are cast to the hall's own wall, those in the east to a beam between two of its columns. The floors of this bay give way to the well, which takes more weight off the hall than the stair puts on."""
from kit import *
from stairs import Fr, flight, rail, drop, sweep, SKIN, risers
XA=13.6; ZA,ZB=85.7,92.3; NM='prow.stair'; GLOW=(1.,.58,.26)      # the foot of the flights; the well's front and back edge
def build(K):
    f=Fr(0.,0.,0.,(0.,1.)); g,dist,sk='prow',4,SKIN['red']; LV=K['PL']; N=len(LV)-1; face=lambda j:11.+P[IX[f'prow.{j}.core6']]['size'][2]/2      # the wall's face: it is thicker lower down
    X0=[face(j) for j in range(N)]; edge=lambda j,k:P[IX[f'prow.{j}.5.{k}']]['c'][2]+(1-2*k)*P[IX[f'prow.{j}.5.{k}']]['size'][2]/2      # the inner faces of the two columns in the east
    drop(lambda i:i in {f'prow.{j}.floor4.0' for j in range(N)}); sweep([(f,X0[-1]+.1,20.4,83.2,93.8,LV[0]+.1,-1.2)])
    def deck(id,u,d,y,th,on,**k): return f.box('slab',f'{NM}.{id}',u,d,(y-th,y),on=on,mat=2,col=PAVE,g=g,dist=dist,walk=True,**k)
    for j in range(N):                                   # what is left of the floor over each storey, round the well
        y=LV[j+1]; last=j==N-1; xe=19.5 if last else 20.1; xw=11. if last else X0[j]; up=dict(clear=[f'prow.{j}.5.{k}' for k in (0,1)]+([] if last else [f'prow.{j+1}.5.{k}' for k in (0,1)]))      # they lie on the beams alone. Cast to the thick columns, which shorten, they were punched through
        deck(f'front{j}',(xw,21.),(82.8,ZA),y,1.,[f'prow.{j}.bx4.0'],**up); deck(f'back{j}',(xw,21.),(ZB,94.),y,1.,[f'prow.{j}.bx4.1'],**up); deck(f'side{j}',(xe,21.),(ZA,ZB),y,1.,[f'prow.{j}.bz5.0'],**up)
        e0,e1=(-1e9,1e9) if last else (edge(j+1,0)+.1,edge(j+1,1)-.1); cx=99. if last else min(P[IX[f'prow.{j+1}.5.{k}']]['c'][0]-P[IX[f'prow.{j+1}.5.{k}']]['size'][0]/2 for k in (0,1))-.1      # the columns of the storey above, which stand on this floor: the rails stop 10 cm short of them
        rail(f,f'{NM}.rf{j}',(XA,min(xe,cx) if e0>ZA-.12 else xe),(ZA-.12,ZA-.02),y,g,dist,[f'{NM}.front{j}'],sk); rail(f,f'{NM}.rb{j}',(XA,min(xe,cx) if e1<ZB+.12 else xe),(ZB+.02,ZB+.12),y,g,dist,[f'{NM}.back{j}'],sk); rail(f,f'{NM}.rs{j}',(xe+.02,xe+.12),(max(ZA,e0),min(ZB,e1)),y,g,dist,[f'{NM}.side{j}'],sk)
    low=f.box('foundation',f'{NM}.foot',(X0[0],XA+1.6),(ZA,ZB),(LV[0]-1.,LV[0]+.02),on='rock',mat=2,col=PAVE,g=g,dist=dist,walk=True); q=0
    for j in range(N):
        y0,y1=LV[j],LV[j+1]; n=2*math.ceil((y1-y0)/7.51); t=.24 if (y1-y0)/n<3.5 else .23; h=(y1-y0)/n; nr=risers(h); XB=XA+(nr-1)*t; z0,z1=max(ZA,edge(j,0)+.06),min(ZB,edge(j,1)-.06); MID=(z0+z1)/2; W=min(2.9,(z1-z0-.9)/2); pre=NM if j>7 else f'{NM}.{j}'      # low down the columns are thicker and the flights a little narrower
        for i in range(n):
            y=y0+h*(i+1); east=i%2==0; end=i==n-1; top=end and j==N-1; id=f'{pre}.land{q if j>7 else i}'; nid=id[len(NM)+1:]; fl=f'{pre}.f{q if j>7 else i}'
            if east:
                b0,b1=[P[IX[f'prow.{j}.5.{k}']]['c'][2]+e*(P[IX[f'prow.{j}.5.{k}']]['size'][2]/2-.01) for k,e in ((0,1),(1,-1))]; add('beam',f'{id}.beam',(21.,y-.475,(b0+b1)/2),(b1-b0,.95,1.1),90,on=[f'prow.{j}.5.0',f'prow.{j}.5.1'],col=STONE,g=g,dist=dist)
                deck(nid,(XB,20.45),(z0,z1),y,.45,[f'{id}.beam']); xe=20.1 if j<N-1 else 19.5; y>-3.5 or rail(f,id+'.r',(xe-.12,xe-.02),(z0,z1),y,g,dist,[id],sk); [rail(f,id+f'.r{e}',(XB,xe-.12),d_,y,g,dist,[id],sk) for e,d_ in enumerate(((z0+.02,z0+.12),(z1-.12,z1-.02)))]; lamp(XB+.9,y+2.7,MID,GLOW,3.,dist,10.)
            else:
                deck(nid,(11. if top else X0[j],XA),(ZA,ZB) if end else (z0,z1),y,1. if top else .8 if end else .5,[f'prow.{j}.core6']); lamp(X0[j]+.5,y+2.7,MID,GLOW,3.,dist,10.)
                if not end: [rail(f,id+f'.r{e}',(X0[j]+.05,XA),d_,y,g,dist,[id],sk) for e,d_ in enumerate(((z0+.02,z0+.12),(z1-.12,z1-.02)))]
                if top: rail(f,id+'.r',(XA-.12,XA-.02),(ZA,MID),y,g,dist,[id],sk)
            z=MID-W/2-.15 if east else MID+W/2+.15; a,c=((XA,z),(XB,z)) if east else ((XB,z),(XA,z)); flight(f,fl,a,c,y-h,y,W,nr,g,dist,[low,id],sk,rails=(-1,1)); low=id; q+=j>7
    MID=(ZA+ZB)/2
    for y,x in ((0.,11.25),(-39.,11.9),(-130.,12.4),(-186.,12.7)):                     # a red gate at the head and at the foot, with lanterns, so that it is found
        for z in (ZA-.1,ZB+.1): f.dress((x-.2,x+.2),(z-.2,z+.2),(y,y+4.4),0,(.46,.05,.035),dist=dist)
        f.dress((x-.25,x+.25),(ZA-.9,ZB+.9),(y+4.,y+4.45),0,(.46,.05,.035),dist=dist); f.dress((x-.7,x+.7),(ZA-1.3,ZB+1.3),(y+4.9,y+5.1),3,(.07,.20,.15),dist=dist); f.dress((x-.2,x+.2),(ZA-.6,ZB+.6),(y+4.45,y+4.9),0,(.30,.03,.02),dist=dist)
        for z in (ZA+.9,MID,ZB-.9): DR.append((4,(x-.1,y+3.4,z),(.26,.34,.26),0,13,(1.,.25,.08),2.,(),dist,None)); lamp(x-.5,y+3.1,z,(1.,.4,.14),3.,dist,9.)
    keep('the stair house of the start block',11,21,-186,3,82.8,94)
