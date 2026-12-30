"""Deterministic native source mask panel coverage and authored camera projection."""
import numpy as np,json,gzip,pathlib,math,collections,sys
p=pathlib.Path(sys.argv[1]);f=json.load(gzip.open(p/'placements.json.gz'));d=json.load(gzip.open(p/'source-native.json.gz'));r=json.load(open(p/'route-render-manifest.json'))['route'];g=json.load(gzip.open(p/'native-candidate-scene.json.gz'))
a=collections.defaultdict(float);totals={}
for v in f['accepted']:
 key=(v['front'],v['id']);x,y,X,Y=v['region'];a[key]+=v['w']*v['h'];totals[key]=(X-x)*(Y-y)
rows=[]
for k,covered in sorted(a.items()):rows.append(dict(front=k[0],family=k[1],fieldM2=totals[k],acceptedM2=covered,ratio=covered/totals[k]))
h=d['targets'][0];area=sum(x['wide']*x['high'] for x in h['fronts']);tot=sum(a.values())
(p/'coverage-receipt.json').write_text(json.dumps({'source':d['source'],'scope':'Measured positive relief face rectangles, not visible pixel coverage; overlaps rejected and neighbor masks held. Five broad zones on four faces.','nativeFourFaceM2':area,'coveredM2':tot,'coverageRatioWholeFacade':tot/area,'regions':rows},indent=2)+'\n')
E=np.array(r['eyes']);F=np.array(r['target'])-E;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);lens=400/math.tan(math.radians(r['fov']/2));a=np.array(g['attrs']['position']['array']).reshape(-1,3)
off=0;groups=collections.defaultdict(list);sub=[]
for q in f['accepted']:
 V=a[off:off+q['vertices']];off+=len(V);angle=math.radians(q['turn']);N=np.array([math.sin(angle),0,math.cos(angle)])
 if (E-np.array(q['at']))@N<=0:continue
 VV=V-E;Z=VV@F
 if min(Z)<.1:continue
 xy=np.column_stack((640+(VV@R)/Z*lens,400-(VV@U)/Z*lens));lo=xy.min(axis=0);hi=xy.max(axis=0)
 if lo[0]>=1280 or hi[0]<=0 or lo[1]>=800 or hi[1]<=0:continue
 groups[(q['front'],q['id'])].append(np.vstack([lo,hi]));sub.append(float(min(hi-lo)))
assert off==len(a)
rows=[]
for (face,fam),ch in sorted(groups.items()):
 q=np.concatenate(ch);lo=q.min(axis=0);hi=q.max(axis=0);bounds=np.clip([lo[0],lo[1],hi[0],hi[1]],0,[1280,800,1280,800]);rows.append({'face':face,'family':fam,'placements':len(ch),'box':[float(x) for x in bounds],'visibleScreenBBoxWH':[float(bounds[2]-bounds[0]),float(bounds[3]-bounds[1])]})
(p/'projection-receipt.json').write_text(json.dumps({'source':f['receipt']['source'],'scope':'Actual fixed source eye, 1280x800 FOV52. Outward-facing projected accepted geometry bounding rectangles, not pixel visibility. Intersections/covers may further reduce.','rows':rows,'outwardScreenSubpanels':len(sub),'medianSubpanelMinDimensionPixels':float(np.median(sub)),'subpanelsBelow1_5px':sum(x<1.5 for x in sub)},indent=2)+'\n')
