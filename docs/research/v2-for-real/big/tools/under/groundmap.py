"""heights of the ground on a small grid: groundmap.py x0 x1 z0 z1 step"""
import sys; from kit import ground
import numpy as np
x0,x1,z0,z1,s=map(float,sys.argv[1:6]); X=np.arange(x0,x1+.1,s); print('z\\x  '+' '.join(f'{x:6.0f}' for x in X))
for z in np.arange(z0,z1+.1,s): print(f'{z:5.0f} '+' '.join(f'{float(ground(x,z)):6.0f}' for x in X))
