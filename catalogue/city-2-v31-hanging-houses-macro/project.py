"""Projected exact candidate geometry bounds under source-authored fixed cameras.
No proof of live mask or full-scene occlusion; wide native proxy separately provided."""
import gzip,json,math,pathlib,sys,collections,subprocess
import numpy as np
folder=pathlib.Path(sys.argv[1]); source=pathlib.Path(sys.argv[2]); camfile=pathlib.Path(sys.argv[3])
d=json.load(gzip.open(folder/'placements.json.gz')); g=json.load(gzip.open(folder/'native-candidate-scene.json.gz')); s=json.load(gzip.open(folder/'source-native.json.gz'))
cams=[r for r in json.load(open(camfile)) if r['id'] in ['golden/hanging-houses','golden/carp-on-cables']]
assert len(cams)==2
h={'source':d['receipt']['source'],'cameras':cams,'scope':'Uncropped 1440×900, actual source-fixed lens, exact native candidate vertex bounding boxes, facing + frame intersection only. Not visibility or rendered pixel area; area includes empty gaps.','lensScriptSHA':subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD:tools/media/shots/golden.js'],text=True).strip() if subprocess.run(['git','-C',str(source),'cat-file','-e','HEAD:tools/media/shots/golden.js'],capture_output=True).returncode==0 else 'see route-lenses.json source path'}
arr=np.array(g['attrs']['position']['array']).reshape(-1,3);i=0;m=collections.defaultdict(list);frames={}
for p in d['accepted']:
 v=arr[i:i+p['vertices']];i+=len(v);a=math.radians(p['turn']);N=np.array([math.sin(a),0,math.cos(a)])
 for q in cams:
  eye=np.array(q['eye'],dtype=float);F=np.array(q['target'],dtype=float)-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);focal=450/math.tan(math.radians(q['fov']/2))
  if (eye-np.array(p['at']))@N<=0:continue
  v0=v-eye;z=v0@F
  if min(z)<=.1:continue
  pts=np.column_stack((720+focal*(v0@R)/z,450-focal*(v0@U)/z));lo=pts.min(axis=0);hi=pts.max(axis=0);w,ht=(hi-lo)
  if lo[0]>=1440 or hi[0]<=0 or lo[1]>=900 or hi[1]<=0:continue
  m[(q['id'],p['id'])].append([float(w),float(ht)])
  frames.setdefault(q['id'],[]).append([*lo.tolist(),*hi.tolist()])
assert i==len(arr)
h['coverageByFace']={}
for f in s['targets'][0]['fronts']:
 p=[p for p in d['accepted'] if p['front']==f['id']]
 area=sum(p['w']*p['h'] for p in p);h['coverageByFace'][f['id']]=dict(placements=len(p),fieldAreaM2=round(area,3),shellFaceAreaM2=round(f['wide']*f['high'],3),percent=round(area/(f['wide']*f['high'])*100,2))
h['groups']=[]
for (camera,design),wh in sorted(m.items()):
 a=np.array(wh);minedge=a.min(axis=1);q=lambda x:np.round(np.quantile(x,[.1,.5,.9]),3).tolist()
 h['groups'].append(dict(camera=camera,model=design,count=len(a),widthP10P50P90=q(a[:,0]),heightP10P50P90=q(a[:,1]),minEdgeP10P50P90=q(minedge),under1_5px=int(sum(minedge<1.5)),width160ThumbUnder1_5px=int(sum(minedge/9<1.5))))
h['frameBounds']={k:[min(v[0] for v in l),min(v[1] for v in l),max(v[2] for v in l),max(v[3] for v in l)] for k,l in frames.items()}
h['totalFieldAreaM2']=round(sum(r['fieldAreaM2'] for r in h['coverageByFace'].values()),2)
(folder/'screen-bounds-receipt.json').write_text(json.dumps(h,indent=2)+'\n')
print(json.dumps(h,indent=2))
