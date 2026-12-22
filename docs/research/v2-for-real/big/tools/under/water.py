"""The push of standing water, which the tester does not know. It is a lasting load, like weight: it goes into the first load case and so into every mix.
A piece may carry water=dict(top, bed, n, lift): the level of the lake, the level of its floor, the direction in the plan (x, z) from the piece out into the lake, and lift=(x, z, depth, level).
 push: 9.81 kN/m2 for every metre below the lake's level, square on the face that looks at the lake, down to the lake's floor. Below that the lake lies on solid rock, which holds itself up.
 lift: water that has crept into a crack right through at that level. It presses the piece above up and the one below down, with the full height of the lake at the wet edge and nothing at the dry one, over that depth from the middle (x, z).
WATER=1.5 makes the water half as heavy again; WATER=0 leaves it out.
python water.py : a block of concrete 11 m thick and 24 m high on rock, 20 m of lake behind it, against the sum by hand. By hand it slides at 1.49 times the water and would tip at 1.69."""
import os, math, sys
import numpy as np
RHO=9.81
def loads(c):
    """forces and moments on every block, kN and kNm, and the whole push for a check"""
    k=RHO*float(os.environ.get('WATER','1')); out=np.zeros((c.nb,6)); push=lift=0.
    if not k: return out,0.,0.
    def put(b,at,F): out[b,:3]+=F; out[b,3:]+=np.cross(at-c.pos[b],F)
    for i,p in enumerate(c.pieces):
        w=p.get('water')
        if not w: continue
        n=np.array([w['n'][0],0.,w['n'][1]],float); n/=np.linalg.norm(n); B=np.flatnonzero(c.pc==i); R=c.rot[B[0]]; a=max((0,2),key=lambda q:abs(R[:,q]@n)); s=np.sign(R[:,a]@n); m=R[:,a]*s; o=2-a      # the side of the box that looks at the lake
        far=max(float(c.pos[b]@m)+c.half[b,a] for b in B)
        for b in B:
            y0,y1=max(c.pos[b,1]-c.half[b,1],w['bed']),min(c.pos[b,1]+c.half[b,1],w['top']); wide=2*c.half[b,o]
            if w.get('wet',True) and y1>y0+1e-6 and float(c.pos[b]@m)+c.half[b,a]>far-.05:
                d0,d1=w['top']-y1,w['top']-y0; F=k*(d1*d1-d0*d0)/2*wide; deep=(d1**3-d0**3)/3/((d1*d1-d0*d0)/2); at=c.pos[b]+m*c.half[b,a]; at=np.array([at[0],w['top']-deep,at[2]]); put(b,at,-m*F); push+=F
            if w.get('lift'):
                x,z,T,yb=w['lift']; up=abs(c.pos[b,1]-c.half[b,1]-yb)<.06; dn=abs(c.pos[b,1]+c.half[b,1]-yb)<.06
                if not (up or dn): continue
                t=float(c.pos[b]@m)-(x*m[0]+z*m[2])+T/2; t0,t1=max(t-c.half[b,a],0.),min(t+c.half[b,a],T)      # how far from the dry edge
                if t1<=t0: continue
                P=k*(w['top']-yb)/T; F=P*(t1*t1-t0*t0)/2*wide; tm=(t1**3-t0**3)/3/((t1*t1-t0*t0)/2); at=c.pos[b]+m*(tm-t); at=np.array([at[0],yb,at[2]]); put(b,at,np.array([0.,F if up else -F,0.])); lift+=F*up
    return out,push,lift
def runner(core):
    """the tester's Run with the water added. Nothing else is changed"""
    class Run(core.Run):
        def _ground_loads(self):
            out=super()._ground_loads()
            if not hasattr(self.c,'water'): self.c.water,self.c.pushed,self.c.lifted=loads(self.c)
            return out+self.c.water
    return Run
if __name__=='__main__':
    HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(os.path.dirname(HERE),'collapse')]; import core
    H,T,L,top=24.,11.,9.,20.; W=24.5*H*T*L; F=9.81*top**2/2*L; U=9.81*top*T/2*L; hand=W*T/2/(F*top/3+U*T*2/3); slide=.6*W/(F+.6*U)
    print(f'by hand: weight {W:.0f} kN, push {F:.0f}, lift {U:.0f}; holds {W*T/2:.0f} kNm, turns {F*top/3+U*T*2/3:.0f}: tips at {hand:.2f} times the water, slides on friction 0.6 at {slide:.2f}')
    for cell in ([99,99,99],[99,6,5.5],[99,3,3]):
        for f in (0,1.,1.4,1.46,1.52,1.7):
            os.environ['WATER']=str(f); d=dict(name='water',units='m, kN',base=-50,wind=0.,edge=250,joints=[dict(a='wall',b='rock',type='rest')],pieces=[dict(id='rock',kind='ground',mat='rock',mid=[0,-25,0],size=[60,50,60],yaw=0),dict(id='wall',group='wall',kind='wall',mat='rc',mid=[0,H/2,0],size=[L,H,T],yaw=0,cell=cell,water=dict(top=top,bed=0.,n=(0,-1),lift=(0.,0.,T,0.)))])
            q=lambda *a:None; c=core.City(d,log=q); r=runner(core)(c,log=q).go(); s=r.summary(); print(f'cells {cell}, water x{f}: pushed {c.pushed:.0f} kN, lifted {c.lifted:.0f}, fell {s["fell"]} of {s["of"]}')
