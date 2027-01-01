#!/usr/bin/env python3
"""Project stock aperture corners on broad-wall source pieces hit by native coarse rays.
A projected aperture on a sampled owner is NOT proven visible or resident in live game.
No inferred apartment identity, no geometry changes; headings and source address keys remain exact.
"""
import collections, csv, gzip, json, math, pathlib, sys
import numpy as np
reg, probe, out = (pathlib.Path(x) for x in sys.argv[1:4]); out.mkdir(parents=True,exist_ok=True)
data=json.load(gzip.open(probe,'rt'))
groups={str(g['id']):g for g in json.load(gzip.open(reg/'groups.json.gz','rt'))}
cameras={x['id']:x for x in data['report']}
pieces=collections.defaultdict(lambda:collections.defaultdict(set))
group_hits=collections.defaultdict(lambda:collections.Counter())
for r in data['rows']:
 if r.get('alwaysCovered') or r.get('group') is None or r.get('piece') is None: continue
 for shot,s in r['samples'].items():
  good=s['n']-s['visibleCoverRisk']
  if good<=0:continue
  group_hits[str(r['group'])][shot]+=good
  pieces[str(r['piece'])][shot].add(str(r['group']))
assert len(pieces)>0
basis={}
for shot,c in cameras.items():
 eye=np.array(c['pos'],float); forward=np.array(c['at'],float)-eye;forward/=np.linalg.norm(forward)
 right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right); up=np.cross(right,forward)
 focal=450/math.tan(math.radians(c['fov'])/2)
 basis[shot]=(eye,forward,right,up,focal)
def project(corners,b):
 d=corners-b[0];z=d@b[1]
 if np.min(z)<.1:return None
 return np.column_stack((720+b[4]*(d@b[2])/z,450-b[4]*(d@b[3])/z))
def corners(p,along,x0,y0,w,h):
 a=p+along*x0+np.array([0,y0,0])
 return np.array([a,a+along*w,a+along*w+np.array([0,h,0]),a+np.array([0,h,0])])
def projected(p,along,x0,y0,w,h,b):
 a=project(corners(p,along,x0,y0,w,h),b)
 if a is None:return None
 lo=a.min(axis=0);hi=a.max(axis=0)
 if hi[0]<=0 or lo[0]>=1440 or hi[1]<=0 or lo[1]>=900:return None
 # edge lengths, not loose bounds; conservative projected minimum edge
 horizontal=min(np.linalg.norm(a[1]-a[0]),np.linalg.norm(a[2]-a[3])); vertical=min(np.linalg.norm(a[3]-a[0]),np.linalg.norm(a[2]-a[1]))
 return float(horizontal),float(vertical)
def bucket(p):
 return '<1.5px' if p<1.5 else '1.5–4px' if p<4 else '4–12px' if p<12 else '>=12px'
def sm(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
stats=collections.defaultdict(lambda:dict(count=0,desktop=collections.Counter(),thumb=collections.Counter(),kinds=collections.Counter(),width=[],height=[],bay=[],far=[],sample_pieces=set()))
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for cell in json.load(gzip.open(f,'rt')):
  for row in cell['rows']:
   o=row['o']
   if len(o)!=1 or not row['v'] or str(o[0][1]) not in pieces:continue
   g,piece=str(o[0][0]),str(o[0][1]);face=row['f']
   p=np.array(face[2:5],float);a=math.radians(face[5]);along=np.array([math.cos(a),0,-math.sin(a)]);normal=np.array([math.sin(a),0,math.cos(a)])
   for shot,mapped_groups in pieces[piece].items():
    if g not in mapped_groups:continue
    b=basis[shot]
    if (b[0]-p)@normal<=0:continue
    for v in row['v']:
     bx,by,bw,bh,hx,hy,hw,hh=map(float,v[5:13])
     w=projected(p,along,bx+hx,by+hy,hw,hh,b)
     if w is None:continue
     bb=projected(p,along,bx,by,bw,bh,b)
     if bb is None:continue
     z=stats[(g,shot)];z['count']+=1;z['desktop'][bucket(min(w))]+=1;z['thumb'][bucket(min(w)/9)]+=1;z['kinds'][v[3]]+=1
     z['width'].append(w[0]);z['height'].append(w[1]);z['bay'].append(bb[0]);z['far'].append(sm(.07,.17,1/max(.001,bb[0])));z['sample_pieces'].add(piece)
def quant(a):
 return [round(float(x),3) for x in np.quantile(a,[.1,.5,.9])] if a else []
rows=[]
for (g,shot),s in stats.items():
 rows.append(dict(group=g,shot=shot,coarseBaseRayHits=group_hits[g][shot],projectedAddressCount=s['count'],uniqueHitPiecesWithProjectedAddress=len(s['sample_pieces']),desktopMinEdgeBins=dict(s['desktop']),widthPxP10P50P90=quant(s['width']),heightPxP10P50P90=quant(s['height']),bayWidthPxP10P50P90=quant(s['bay']),farBlendApproxP10P50P90=quant(s['far']),thumb160WidthMinEdgeBins=dict(s['thumb']),kinds=dict(s['kinds'])))
rows.sort(key=lambda r:(-r['coarseBaseRayHits'],-r['projectedAddressCount']))
summary=dict(pin=data['pin'],releaseSHA256=data['releaseSHA256'],desktopLens='authored 1440x900 fixed cameras; 160px width is analytical downscale only',scope='projected native closed-view addresses on unique original source pieces with qualifying coarse base-ray hits, positive face facing and screen overlap; occlusion of individual holes, current player residency, room admission and actual shader derivatives not verified; address/camera pairs are not unique assets',farBlend='approximate smoothstep(.07,.17,1/projected bay width), not true fwidth',cameras=list(cameras.values()),groups=len({r['group'] for r in rows}),pieceCount=len(pieces),totalAddressCameraPairs=sum(r['projectedAddressCount'] for r in rows),rows=rows)
(out/'projected-apertures.json').write_text(json.dumps(summary,indent=2)+'\n')
with (out/'projected-apertures.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['group','camera','coarse hits','projected addresses (not visible)','pieces','minEdge bins desktop','minEdge bins 160px','bay width px P10/P50/P90','far blend approx P10/P50/P90'])
 for r in rows:w.writerow([r['group'],r['shot'],r['coarseBaseRayHits'],r['projectedAddressCount'],r['uniqueHitPiecesWithProjectedAddress'],json.dumps(r['desktopMinEdgeBins']),json.dumps(r['thumb160WidthMinEdgeBins']),r['bayWidthPxP10P50P90'],r['farBlendApproxP10P50P90']])
print('groups',summary['groups'],'pairs',summary['totalAddressCameraPairs'],'pieces',len(pieces));print(json.dumps(rows[:10],indent=2))
