_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys; sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/city'))
import numpy as np, ground as g, districts as D
A=np.array(g.RIVER,float)
def rx(z): return np.interp(z,A[:,1],A[:,0])
for x0,x1,z0,z1 in ((-67,-33,-157,-27),(-67,-33,-107,-27)):
    X,Z=g.X,g.Z; m=(X>=x0)&(X<=x1)&(Z>=z0)&(Z<=z1); zz=np.arange(z0,z1+1); t=D.TOWER['gauge']; l=D.TOWER['lantern']
    d=lambda c:float(np.hypot(X[m]-c[0],Z[m]-c[1]).min()-c[2])
    print(f'hall x {x0}..{x1} z {z0}..{z1} ({z1-z0} m): ground above from {g.G[m].min():.0f} to {g.G[m].max():.0f}; river over it for {np.mean((rx(zz)>x0+8)&(rx(zz)<x1-8))*100:.0f}% of its length; gap to the Gauge wall {d(t):.0f} m, to the Lantern wall {d(l):.0f} m, to the shaft {float(np.hypot(X[m]-2,Z[m]-4).min()-g.SHAFT):.0f} m')
print('hall corner to the fall:',round(float(np.hypot(-62+80,-27-12))),'m')
