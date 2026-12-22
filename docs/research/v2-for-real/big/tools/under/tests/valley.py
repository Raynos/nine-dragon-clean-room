_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys; sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/city'))
import numpy as np, ground as g
from PIL import Image
G=g.G; GR=g.GR
def runs(z,y):
    r=G[int((z+250)/2)]<y; out=[]; i=0
    while i<len(r):
        if r[i]:
            j=i
            while j<len(r) and r[j]: j+=1
            out.append((int(GR[i]),int(GR[j-1]),int(GR[j-1]-GR[i]+2))); i=j
        else: i+=1
    return out
print('T outer radius 47 at 2,20; lip z',g.LIP)
for z in (-240,-160,-80,-20,0,20,60,100,130,160,200,248): print(z,'open below -185:',runs(z,-185.5),' open below -150.5:',runs(z,-150.5))
low=(G<-200); print('plan area below -200:',int(low.sum()*4),'m2; at the river -186:',int(((G<-185)&(G>-200)).sum()*4),'m2')
for d in (24,30,36,60): 
    from scipy import ndimage as nd
    e=nd.distance_transform_edt(low)*2; print('share of the low river within',d/2,'m of rock:',round(float((e[low]<=d/2).mean()),2))
c=np.zeros(G.shape+(3,),'u1'); v=(G+250)/500; c[...]=(60+190*v)[...,None]; c[G<-200]=(20,60,140); c[(G<-185)&(G>-200)]=(60,150,220)
X,Z=np.meshgrid(GR,GR); t=np.hypot(X-2,Z-20); c[(t<47)&(t>42)]=(255,170,40); c[(abs(X)<3)&(abs(Z)<3)]=(255,0,0)
Image.fromarray(c).resize((753,753),0).save((_ROOT+'/under/valley.png'))
