"""Exact candidate native triangle vertex screen bounding dimensions under authored lenses.
Screen overlap and outward facing, not per-pixel occlusion/masking, residency or gameplay."""
import json,gzip,math,pathlib,sys,collections,subprocess,numpy as np
folder,source,probe=map(pathlib.Path,sys.argv[1:4]); d=json.load(gzip.open(folder/'placements.json.gz')); g=json.load(gzip.open(folder/'native-candidate-scene.json.gz'))
old=json.load(gzip.open(probe));cams={r['id']:r for r in old['report'] if r['id'] in ['v3/title','v3/canyon','v3/terrace','v3/flight']}
sourcehash=subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD:tools/media/shots/v3.js'],text=True).strip()
assert sourcehash=='8588f7c5f33ba2fcf84f3ab054565de3676fdfc3'
arr=np.array(g['attrs']['position']['array']).reshape(-1,3);i=0;m=collections.defaultdict(list)
for p in d['accepted']:
 v=arr[i:i+p['vertices']];i+=len(v);a=math.radians(p['turn']);N=np.array([math.sin(a),0,math.cos(a)])
 for cam,q in cams.items():
  eye=np.array(q['pos']);F=np.array(q['at'])-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);focal=450/math.tan(math.radians(q['fov']/2))
  if (eye-np.array(p['at']))@N<=0: continue
  v0=v-eye;z=v0@F
  if min(z)<=.1:continue
  pts=np.column_stack((720+focal*(v0@R)/z,450-focal*(v0@U)/z));lo=pts.min(axis=0);hi=pts.max(axis=0);w,h=(hi-lo)
  if lo[0]>=1440 or hi[0]<=0 or lo[1]>=900 or hi[1]<=0:continue
  m[(cam,p['piece'],p['id'])].append([float(w),float(h)])
assert i==len(arr)
rows=[]
for (camera,piece,design),wh in sorted(m.items()):
 a=np.array(wh);minedge=a.min(axis=1);q=lambda x:np.round(np.quantile(x,[.1,.5,.9]),3).tolist()
 rows.append(dict(camera=camera,piece=piece,model=design,count=len(a),widthP10P50P90=q(a[:,0]),heightP10P50P90=q(a[:,1]),minEdgeP10P50P90=q(minedge),under1_5px=int(sum(minedge<1.5)),width160ThumbUnder1_5px=int(sum(minedge/9<1.5))))
out={'scope':'Current source-authored camera lenses at 1440x900, actual candidate mesh vertex projected bounding dimensions, facing and screen overlap only. Not proof of pixel visibility/occlusion/shadow/current draw admission. Bounding box dimensions overestimate real edge widths and aliasing. No crop/zoom.','current-v3-source-blob':sourcehash,'cameraBasisFromVerifiedUnchangedPreviousProbe':old['pin'],'cameras':list(cams.values()),'rows':rows}
(folder/'screen-bounds-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
for r in rows:
 if (r['piece'],r['camera']) in [('21788','v3/canyon'),('21893','v3/terrace')]:print(r)
