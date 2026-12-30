"""Limited source compatibility check, not live renderer verification."""
import json,sys,subprocess,pathlib
old,new,dst=map(pathlib.Path,sys.argv[1:4])
def git(repo,*args):return subprocess.check_output(['git','-C',str(repo),*args],text=True).strip()
paths=['src/districts/white-wards/'+q for q in ['tower.ts','tower.json','where.ts','paint.ts','card.ts']]+[
 'src/districts/ring-below/card.ts','src/look/parts/shape.ts','src/page/cells.ts','src/page/city-pack.ts','src/page/city-file.ts','src/zone/city/undress.ts','src/far/far.ts','pages/city/look.ts','pages/city/facade.ts','pages/city/places.json','src/zone/city/land/878defec.land','src/zone/city/land/878defec.raised.json','src/zone/city/covers/878defec.json','src/zone/city/bodies/878defec/city.json','src/zone/city/cut.ts','src/zone/city/cuts.ts',
 'src/zone/city/roofs.ts','src/zone/city/stream.ts','src/zone/city/cuts/878defec.json','src/zone/city/roofs/878defec.json']
checks=[]
for p in paths:
 a=git(old,'ls-tree','HEAD',p);b=git(new,'ls-tree','HEAD',p)
 checks.append({'path':p,'pinTree':a,'mainTree':b,'same':a==b})
def data(repo,path):return json.loads(git(repo,'show','HEAD:'+path))
scope={'absX':60,'yMin':255,'yMax':395,'absZplus140':60}
def boxed(coords):x,y,z=coords;return abs(x)<60 and 255<y<395 and abs(z+140)<60
changes=[]
for sub,coord in [('cuts',lambda q:q[2:5]),('roofs',lambda q:q[1:4])]:
 path='src/zone/city/'+sub+'/878defec.json';a=data(old,path);b=data(new,path)
 A={str(q) for q in a};B={str(q) for q in b}
 add=[q for q in b if str(q) not in A];remove=[q for q in a if str(q) not in B]
 nearAdded=[q for q in add if boxed(coord(q))];nearRemoved=[q for q in remove if boxed(coord(q))]
 changes.append({'file':path,'original':len(a),'current':len(b),'added':len(add),'removed':len(remove),'nearbyAdded':nearAdded,'nearbyRemoved':nearRemoved})
 assert not nearAdded and not nearRemoved
dst.write_text(json.dumps({'pin':git(old,'rev-parse','HEAD'),'checkedMain':git(new,'rev-parse','HEAD'),'localDataMargin':scope,'treeChecks':checks,'dataChanges':changes,'note':'No changed cut/roof centers within the expanded White Wards context. Two code paths changed: roofs.ts added lower Well wash exclusion outside this region; stream.ts changes promotion from cut to full cover, not the far.make filter. Source pin remains the isolated extraction; actual current live masks/painters, runtime GPU and art integration not certified.'},indent=2)+'\n')
