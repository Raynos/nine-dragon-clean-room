_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
_REPO=next((str(p) for p in __import__('pathlib').Path(_ROOT,'x').parents if (p/'.git').exists()),_ROOT)  # the checkout it is in
import core, film, time
from build import Build
from core import City, Run
film.RAPIER=(_REPO+'/node_modules/@dimforge/rapier3d-compat')
b=Build('tower on four legs'); b.rock(0,0,300,300,0,'rock'); b.add('foundation','raft',foot=(0,0,0),size=(26,2,26),group='t')
for i,(x,z) in enumerate(((-9,-9),(9,-9),(9,9),(-9,9))): b.add('column',f'leg{i}',foot=(x,2,z),size=(3.2,14,3.2),group='t')
b.add('slab','transfer',top=(0,19,0),size=(24,3,24),group='t'); b.add('shell','body',foot=(0,19,0),size=(24,50,24),group='t'); b.house('n1',45,1,0,20,40,20); b.house('n2',45,1,30,20,26,20); b.house('n3',-40,1,-10,22,46,22)
c=City(b.d); r=Run(c,blast=((9,8,9),6)).go(); t=time.time(); p,s=film.film(r,'out/try.mp4',seconds=12,size=(960,540),turn=40,up=14); print(time.time()-t); film.sheet(s,'out/try.jpg')
film.still(r,'out/try2.jpg','load',turn=40,up=14,lines=['load'])
