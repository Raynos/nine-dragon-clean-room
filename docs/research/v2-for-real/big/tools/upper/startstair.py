"""The stair from the main tower's top ring up to the start: over the bridge at -39 into the hall, through the doorway on its left, and up in the open front bay beside it, x 11 to 21, z 82.8 to 94.
12 flights of 3 to 3.75 m, one above the other, open to the gorge, so that they are seen from the ring. It ends on the square, 20 m east of the start.
The landings in the west are cast to the hall's own wall, those in the east to a beam between two of its columns. The two floors of this bay give way to the well, which takes more weight off the hall than the stair puts on."""
from kit import *
from stairs import Fr, flight, rail, drop, sweep, SKIN, risers
X0,XA=11.6,13.5; ZA,ZB=85.7,92.3; MID=(ZA+ZB)/2; W=2.9; NM='prow.stair'; GLOW=(1.,.58,.26)      # the wall's face, the foot of the flights; the well's front and back edge
def build(K):
    f=Fr(0.,0.,0.,(0.,1.)); g,dist,sk='prow',4,SKIN['red']; WALL=lambda y:'prow.8.core6' if y<-24.5 else 'prow.9.core6'
    drop(lambda i:i in ('prow.8.floor4.0','prow.9.floor4.0')); sweep([(f,X0+.1,20.4,83.2,93.8,-38.9,-1.2)])
    def deck(id,u,d,y,th,on,**k): return f.box('slab',f'{NM}.{id}',u,d,(y-th,y),on=on,mat=2,col=PAVE,g=g,dist=dist,walk=True,**k)
    for j,y,xe,xw in ((8,-24.,20.1,X0),(9,0.,19.5,11.)):       # what is left of the two floors, round the well
        up=dict(clear=[f'prow.{j+1}.5.{k}' for k in (0,1)]); deck(f'front{j}',(xw,21.),(82.8,ZA),y,1.,[f'prow.{j}.bx4.0',f'prow.{j}.5.0'],**up); deck(f'back{j}',(xw,21.),(ZB,94.),y,1.,[f'prow.{j}.bx4.1',f'prow.{j}.5.1'],**up); deck(f'side{j}',(xe,21.),(ZA,ZB),y,1.,[f'prow.{j}.bz5.0'])
        rail(f,f'{NM}.rf{j}',(XA,xe),(ZA-.12,ZA-.02),y,g,dist,[f'{NM}.front{j}'],sk); rail(f,f'{NM}.rb{j}',(XA,xe),(ZB+.02,ZB+.12),y,g,dist,[f'{NM}.back{j}'],sk); rail(f,f'{NM}.rs{j}',(xe+.02,xe+.12),(ZA,ZB),y,g,dist,[f'{NM}.side{j}'],sk)
    q=0; low='prow.7.floor4.0'
    for y0,y1,n,t in ((-39.,-24.,4,.23),(-24.,0.,8,.24)):
        h=(y1-y0)/n; nr=risers(h); XB=XA+(nr-1)*t
        for i in range(n):
            y=y0+h*(i+1); east=i%2==0; top=y1==0. and i==n-1; id=f'{NM}.land{q}'
            if east:
                c=['prow.8.5.0','prow.8.5.1'] if y<-24 else ['prow.9.5.0','prow.9.5.1']; add('beam',f'{NM}.beam{q}',(21.,y-.6,89.),(10.,1.2,1.1),90,on=c,col=STONE,g=g,dist=dist)
                deck(f'land{q}',(XB,20.45),(ZA,ZB),y,.45,[f'{NM}.beam{q}']); xe=20.1 if y<-24 else 19.5; y>-3.5 or rail(f,id+'.r',(xe-.12,xe-.02),(ZA,ZB),y,g,dist,[id],sk); [rail(f,id+f'.r{e}',(XB,xe-.12),d_,y,g,dist,[id],sk) for e,d_ in enumerate(((ZA+.02,ZA+.12),(ZB-.12,ZB-.02)))]; lamp(XB+.9,y+2.7,MID,GLOW,3.,dist,10.)
            else:
                deck(f'land{q}',(11. if top else X0,XA),(ZA,ZB),y,1. if top else .5,[WALL(y-.6)]); lamp(X0+.5,y+2.7,MID,GLOW,3.,dist,10.)
                if y not in (-24.,0.): [rail(f,id+f'.r{e}',(X0+.05,XA),d_,y,g,dist,[id],sk) for e,d_ in enumerate(((ZA+.02,ZA+.12),(ZB-.12,ZB-.02)))]
                if top: rail(f,id+'.r',(XA-.12,XA-.02),(ZA,MID),y,g,dist,[id],sk)
            z=MID-W/2-.15 if east else MID+W/2+.15; a,c=((XA,z),(XB,z)) if east else ((XB,z),(XA,z)); flight(f,f'{NM}.f{q}',a,c,y-h,y,W,nr,g,dist,[low,id],sk,rails=(-1,1)); low=id; q+=1
    for y,x in ((0.,11.25),(-39.,11.9)):                     # a red gate at the head and at the foot, with lanterns, so that it is found
        for z in (ZA-.1,ZB+.1): f.dress((x-.2,x+.2),(z-.2,z+.2),(y,y+4.4),0,(.46,.05,.035),dist=dist)
        f.dress((x-.25,x+.25),(ZA-.9,ZB+.9),(y+4.,y+4.45),0,(.46,.05,.035),dist=dist); f.dress((x-.7,x+.7),(ZA-1.3,ZB+1.3),(y+4.9,y+5.1),3,(.07,.20,.15),dist=dist); f.dress((x-.2,x+.2),(ZA-.6,ZB+.6),(y+4.45,y+4.9),0,(.30,.03,.02),dist=dist)
        for z in (ZA+.9,MID,ZB-.9): DR.append((4,(x-.1,y+3.4,z),(.26,.34,.26),0,13,(1.,.25,.08),2.,(),dist,None)); lamp(x-.5,y+3.1,z,(1.,.4,.14),3.,dist,9.)
    keep('the stair from the ring to the start',11,21,-39,3,82.8,94)
