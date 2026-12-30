"""Mapped source-candidate pixel-center analytic audit. No renderer or live game invoked."""
from pathlib import Path
import json,gzip,base64,numpy as np,collections
from PIL import Image
P=Path(__file__).parent; S=Path('nd2-v31-hour16-phase80-native/publish'); H=Path('nd2-v31-hour15-1444-1443-worker/publish')
load=lambda f:json.load(gzip.open(f))
proof=load(S/'whole-preview-data.json.gz');source=load(S/'housing-phase-data.json.gz')
receipt=json.load(open(S/'packing-receipt.json'));fit=load(H/'placements.json.gz')
mapping={(f['source']['piece'],f['source']['cell'],f['source']['row'],f['source']['face']):f for f in fit}
pack={(x['piece'],x['cell']):x for x in receipt['records']}
def array(s,k,dtype,n=None):
 a=np.frombuffer(base64.b64decode(s[k]),dtype=dtype);return a.reshape(-1,n) if n else a
rows={r['id']:r for r in proof['rows']}
triMap={};world={};indices={};phases={}
for id,row in rows.items():
 m=row['candidate']; xyz=array(m,'pos','<f4',3)
 world[id]=(xyz+np.asarray(m['at'],dtype='<f4')).astype('<f4').astype(float)
 ix=array(m,'idx','<u4',3);indices[id]=ix;phases[id]=array(m,'phase','<f4')
 for s in source['cells']:
  if s['cell']!=id:continue
  r=s['replacement'];p=array(r,'pos','<f4',3);i=array(r,'idx','<u4',3)
  starts=np.flatnonzero(np.all(xyz==p[:1],axis=1))
  starts=[v for v in starts if np.array_equal(xyz[v:v+len(p)],p)]
  assert len(starts)==1,(s['piece'],starts)
  start=starts[0]
  ti=np.flatnonzero(ix[:,0]==i[0,0]+start)
  ti=[j for j in ti if np.array_equal(ix[j:j+len(i)],i+start)]
  assert len(ti)==1,(s['piece'],ti)
  ti=ti[0]
  vOff=0
  for face in pack[s['piece'],id]['perFace']:
   cnt=face['indices']//3;f=face['face'];rf=mapping.get((s['piece'],id,s['nth'],f))
   if not face['stockExact']:
    parent=np.array(rf['normal'],dtype=float);parent/=np.linalg.norm(parent)
    nrm=array(r,'nrm','i1',4)
    for j in range(cnt):
     vv=i[vOff+j];tag=(int(nrm[vv[0],3])+256)%128
     triMap[id,ti+vOff+j]={'source':s['piece'],'face':f,'parentNormal':parent,'tag':tag,'parentPoint':np.asarray(rf['verticesLocal'][0],dtype=float)+np.asarray(m['at'],dtype=float),'phaseStockCorners':np.asarray(s['stock']['paint'],dtype=float).reshape(-1,3)[f*4:f*4+4,1], 'stockCorners':np.asarray(s['stock']['pos'],dtype='<f4').reshape(-1,3)[f*4:f*4+4].astype(float)+np.asarray(m['at'],dtype=float)}
   vOff+=cnt
  assert vOff==len(i)
rr=json.load(open(S/'repeat-ray-diagnosis.json'))
def norm(v):return v/np.linalg.norm(v)
def camera(c,w,h):
 eye=np.array(c['eye']); forward=norm(np.array(c['target'])-eye);right=norm(np.cross(forward,[0,1,0]));up=np.cross(right,forward);f=np.tan(np.radians(c['fov']/2))
 def ray(px):
  x,y=px
  return forward+right*((2*(x+.5)/w-1)*w/h*f)+up*((1-2*(y+.5)/h)*f)
 def proj(a):
  a=a-eye; depth=a@forward
  return np.stack([w/2*(1+(a@right)/(depth*f*w/h))-.5,h/2*(1-(a@up)/(depth*f))-.5],axis=1)
 return eye,ray,proj
def plane_intersection(eye,ray,point,n):
 d=ray@n
 assert abs(d)>1e-12
 return eye+ray*((point-eye)@n/d)
def fw(x):return abs(x[1]-x[0])+abs(x[2]-x[0])
def slopes(pts,values):
 # linear 3D gradient within triangle plane; interpolate only along its two edges
 return np.linalg.lstsq(pts[1:]-pts[:1], values[1:]-values[:1],rcond=None)[0]
def at(pts,origin,base,g):return (pts-origin)@g+base
def line_dist(pt,a,b):
 d=b-a;return abs(np.cross(d,pt-a))/np.linalg.norm(d)
out=[];rng=np.random.default_rng(160080)
for k,case in enumerate(rr['cases']):
 img={n:np.asarray(Image.open(S/f'{k}-phase-{n}.png').convert('RGB')).astype(np.int16) for n in ['stock','candidate','candidate-repeat']}
 hh,ww=img['stock'].shape[:2];eye,ray,proj=camera(proof['cameras'][k],ww,hh)
 delta=lambda a,b:np.max(abs(img[a]-img[b]),2)
 repeat=delta('candidate','candidate-repeat');changed=delta('stock','candidate')
 # Stable comparison sample from changed mask, exact first hit using the same source geometry.
 # Join using vectorized Moller-Trumbore ray (positive determinant front side).
 tri=[];cell=[];ti=[]
 for cid,v in world.items():
  a=v[indices[cid]];tri.append(a);cell.extend([cid]*len(a));ti.extend(range(len(a)))
 alltri=np.concatenate(tri);cell=np.asarray(cell);ti=np.asarray(ti);v0=alltri[:,0];e1=alltri[:,1]-v0;e2=alltri[:,2]-v0;tvec=eye-v0;qvec=np.cross(tvec,e1)
 stable=np.argwhere((changed>0)&(repeat==0))
 sample=stable[rng.choice(len(stable),min(300,len(stable)),replace=False)]
 allpoints=[{**d,'isRepeat':True} for d in case['details']]
 for y,x in sample:
  rv=ray([x,y]);hv=np.cross(rv,e2);det=np.einsum('ij,ij->i',e1,hv);ids=np.where(det>1e-10)[0];div=det[ids]
  u=np.einsum('ij,ij->i',tvec[ids],hv[ids])/div;v=qvec[ids]@rv/div;t=np.einsum('ij,ij->i',e2[ids],qvec[ids])/div;sel=(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>0)
  if not np.any(sel):continue
  j=ids[sel][np.argmin(t[sel])];allpoints.append({'pixel':[int(x),int(y)],'closestCell':cell[j],'closestTri':int(ti[j]),'isRepeat':False})
 rowsOut=[]
 for info in allpoints:
  if 'closestCell' not in info:continue
  cid=info['closestCell'];i=info['closestTri']
  m=triMap.get((cid,i))
  if not m or m['tag']!=16:continue
  xyz=world[cid][indices[cid][i]];normal=norm(np.cross(xyz[1]-xyz[0],xyz[2]-xyz[0]));parent=m['parentNormal'];uv=proj(xyz);px=np.asarray(info['pixel'],dtype=float)
  # Approximate the primitive derivatives across pixel-center +x,+y, extrapolating
  # one triangle plane; all rays are intersected with the parent plane too.
  rays=[ray(px),ray(px+[1,0]),ray(px+[0,1])]
  hit=np.array([plane_intersection(eye,r,xyz[0],normal) for r in rays])
  ph=phases[cid][indices[cid][i]].astype(float);pg=slopes(xyz,ph);phase=at(hit,xyz[0],ph[0],pg)
  parentHit=np.array([plane_intersection(eye,r,m['parentPoint'],parent) for r in rays])
  pp=m['stockCorners'];p0=pp[0];phaseG=np.linalg.lstsq(pp[1:]-p0,m['phaseStockCorners'][1:]-m['phaseStockCorners'][0],rcond=None)[0]
  parentPhase=at(parentHit,p0,m['phaseStockCorners'][0],phaseG)
  aAxis=2 if abs(normal[0])>abs(normal[2]) else 0;pAxis=2 if abs(parent[0])>abs(parent[2]) else 0
  flat=abs(normal[1])>.6;pxz=hit[0,[0,2]]-.7*normal[[0,2]];parentPxz=parentHit[0,[0,2]]-.7*parent[[0,2]]
  lot=lambda v:np.floor(v/26+np.cos(v/26*2.3)*.16).astype(int)
  # Quantify both same-parent coordinate phase and the potential discontinuity
  # of original world-axis selection, independent of actual render implementation.
  eps=1e-9;side=fw(phase);sideParent=fw(parentPhase);vertical=fw(hit[:,1]);verticalParent=fw(parentHit[:,1])
  fwr=lambda a:fw((a/3.2-np.floor(a/3.2))*3.2/.15)
  rowsOut.append({'pixel':info['pixel'],'isRepeat':info['isRepeat'],'sourcePiece':m['source'],'face':m['face'],'cell':cid,'triangle':i,'triangleProjectedAreaPx2':float(abs(np.cross(uv[1]-uv[0],uv[2]-uv[0]))/2),'projectedEdgeDistPx':float(min(line_dist(px,uv[j],uv[(j+1)%3]) for j in range(3))),
    'parentVsPhysicalNormalDot':float(normal@parent),'flatRelief':bool(flat),'axisSelectChanged':aAxis!=pAxis,'lotChanged':bool(np.any(lot(pxz)!=lot(parentPxz))),
    'phaseFwidth':float(side),'parentPlanePhaseFwidth':float(sideParent),'phaseWidthRatio':float(side/max(sideParent,eps)),
    'worldYFwidthM':float(vertical),'parentPlaneYFwidthM':float(verticalParent),'yWidthRatio':float(vertical/max(verticalParent,eps)),
    'phaseBayAtCentreChangedByUsingRayParentPlane':bool(np.floor(phase[0])!=np.floor(parentPhase[0])),'floorAtCentreChangedByUsingRayParentPlane':bool(np.floor(hit[0,1]/3.2)!=np.floor(parentHit[0,1]/3.2)),'physicalBricksRowFwidth':float(fwr(hit[:,1])),'parentBricksRowFwidth':float(fwr(parentHit[:,1])),'subpixelProjectedTriangle':bool(abs(np.cross(uv[1]-uv[0],uv[2]-uv[0]))/2<1)})
 def summarize(rows):
  n=len(rows);out={'n':n}
  for key in ['flatRelief','axisSelectChanged','lotChanged','subpixelProjectedTriangle','phaseBayAtCentreChangedByUsingRayParentPlane','floorAtCentreChangedByUsingRayParentPlane']:
   out[key]=sum(x[key] for x in rows)
  for key in ['triangleProjectedAreaPx2','projectedEdgeDistPx','parentVsPhysicalNormalDot','phaseFwidth','parentPlanePhaseFwidth','phaseWidthRatio','worldYFwidthM','parentPlaneYFwidthM','yWidthRatio','physicalBricksRowFwidth','parentBricksRowFwidth']:
   a=[x[key] for x in rows];out[key]={'min':float(min(a)),'median':float(np.median(a)),'p95':float(np.percentile(a,95)),'max':float(max(a))}
  return out
 bad=[r for r in rowsOut if r['isRepeat']];control=[r for r in rowsOut if not r['isRepeat']]
 out.append({'lens':k,'controlSampling':'uniform random deterministic up to300 stable changed screen pixels, filtered by exact CPU first-hit source tag16 relief','repeat':summarize(bad),'stableChangedControl':summarize(control),'pixels':rowsOut})
(P/'analytic-derivative-receipt.json').write_text(json.dumps({'scope':'Source exact native selected geometry; CPU pixel-center ray analytically extrapolates a single primitive to +x/+y, not real GPU helper quad derivatives; do not infer cause from associations. Parent-plane ray projection diagnostic, not prescribed to alter existing address identity.','cases':out},indent=2)+'\n')
for a in out:print(json.dumps({k:v for k,v in a.items() if k!='pixels'},indent=2))
