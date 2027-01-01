"""Current authored Station Road camera screen-size and native local stock
OBB visibility sample. Triangle/terrain occlusion elsewhere not claimed.
"""
import gzip,json,math,sys,pathlib,collections,statistics
import numpy as np
p=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(p/'source-native.json.gz')); ft=json.load(gzip.open(p/'placements.json.gz'))
eye=np.array([181.3378709417951,252.509484998911,27.214683350466416]);target=np.array([195.34237627378852,249.7260229797097,41.21918868245983]);r=np.array([0,1,0])
f=(target-eye)/np.linalg.norm(target-eye);h=np.cross(f,r);h=h/np.linalg.norm(h);v=np.cross(h,f)
W,H=1440,900;t=math.tan(math.radians(52/2))
def project(a):
 A=a-eye; z=A@f; x=(A@h)/(z*t*W/H); y=(A@v)/(z*t)
 return np.stack([(x+1)*W/2,(1-y)*H/2,z],axis=-1)
def rotmat(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
rows=[q for q in d['rows'] if q['far'] and not q['inside']]
C=np.array([r['center'] for r in rows]); B=np.array([r['half'] for r in rows]); R=np.stack([rotmat(r['rot']) for r in rows]); A=np.einsum('nij,ni->nj',R,eye-C)
def ray_clear(endpoint):
 dr=endpoint-eye; n=np.linalg.norm(dr);dr/=n
 D=np.einsum('nij,i->nj',R,dr); D=np.where(abs(D)<1e-10,1e-10,D)
 a=(-B-A)/D;b=(B-A)/D;start=np.max(np.minimum(a,b),axis=1);end=np.min(np.maximum(a,b),axis=1)
 return not np.any((end>=np.maximum(0,start))&(end>.01)&(start<n-.025))
res=[]; family=collections.defaultdict(list)
for a in ft['accepted']:
 u,b,U,T=a['rect'];theta=math.radians(a['turn']);c=math.cos(theta);s=math.sin(theta);depth=a['depth']; mid=np.array(a['faceAt'])
 def pt(x,y,z):return mid+np.array([x*c+z*s,y,-x*s+z*c])
 points=np.array([pt(x,y,z) for x in (u,U) for y in (b,T) for z in (.008,depth)])
 normal=np.array([s,0,c]);facing=(eye-pt((u+U)/2,(b+T)/2,.008))@normal>0
 Q=project(points);m=np.min(Q,axis=0);M=np.max(Q,axis=0);span=M[:2]-m[:2];valid=facing and m[2]>0 and M[0]>0 and M[1]>0 and m[0]<W and m[1]<H
 clear=0
 if valid:
  for x in np.linspace(u+.125*(U-u),U-.125*(U-u),3):
   for y in np.linspace(b+.125*(T-b),T-.125*(T-b),3):
    if ray_clear(pt(x,y,depth)):clear+=1
 res.append({'piece':a['piece'],'row':a['row'],'front':a['front'],'family':a['id'],'rect':a['rect'],'projectedBounds':[*m[:2],*M[:2]],'frontFacing':bool(facing),'intersectsFrame':bool(valid),'spanPixels':span.tolist(),'localClearRaysOf9':clear})
 if valid:family[a['id']].append((float(min(span)),clear))
summary={k:{'frontFacingInFrame':len(x),'minBoundingSpanPixelsMedian':statistics.median(i for i,_ in x),'atLeast2pxMinDimension':sum(i>=2 for i,_ in x),'atLeast4pxMinDimension':sum(i>=4 for i,_ in x),'localAnyClear':sum(n>0 for _,n in x),'localClearRays':sum(n for _,n in x)} for k,x in family.items()}
out={'source':d['source'],'eye':eye.tolist(),'target':target.tolist(),'verticalFov':52,'resolution':[W,H],'localRows':len(rows),'scope':'Exact source camera; bounding projection of candidate fit boxes, opaque rectangle orientation, 3x3 ray-to-front-depth samples against stock LOCAL OBBs only. Not actual visible pixels; excludes far context beyond extracted neighborhood, terrain, masks, atmosphere and renderer. Candidate shape might not fill its entire bounds. Small local clear rays are only provisional.','families':summary,'records':res}
(p/'screen-bounds-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(summary,indent=2))
