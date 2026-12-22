_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys; sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/city'))
import numpy as np, ground as g
P=np.array(g.RIVER,float); Q=np.array(g.GORGE,float); L=lambda p:float(np.hypot(*np.diff(p,axis=0).T).sum())
print('open river',round(L(P)),'m long, buried slot',round(L(Q)),'m; open mouth z 12 to',g.MOUTH,'by',2*g.GW,'m, plus stair',g.STAIRW)
sx,sz=g.LANTERN; print('slot wall to shaft edge:',round(float(min(np.hypot(x-sx,z-sz) for a,b in zip(Q,Q[1:]) for t in np.linspace(0,1,40) for x,z in [a+(b-a)*t]))-g.GW-g.SHAFT,1),'m of rock')
for z in (-130,-100,-60,-40): 
    r=g.G[int((z+250)/2)]; f=g.GR[(r<g.FLOOR+1)]; b=g.GR[r<g.FLOOR-1]; print('north reach z',z,'floor x',int(f.min()),'to',int(f.max()),' river x',(int(b.min()),int(b.max())) if len(b) else None)
q=1.705*2.5**1.5*2*g.RIVW; print('river 2.5 m deep, surface',g.BED+2.5,round(q),'m3/s,',round(q*9.81*(g.BED-g.SLOT)/1000),'MW over',g.BED-g.SLOT,'m')
t=np.array(g.RIVER,float); print('river line',g.RIVER)
