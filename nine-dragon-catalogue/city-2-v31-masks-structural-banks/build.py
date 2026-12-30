"""Existing Masks structural anatomy: source-bounded continuous cast sections, not new buildings."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P,W=map(pathlib.Path,sys.argv[1:3]);W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native.json.gz'))
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def palette(p):
 b=srgb(D['palette'][p['look']['tint']]);return np.array([b,b*.78+[.012,.010,.008],b*.96+[.031,.024,.016],b*.54+[.014,.018,.022],b*.87+[.015,.015,.012]])
FAMILIES=[
 ('01-battered-socket-column','Massive original 19.98 m cast compression columns: stepped foundation shoe, tapered chamfered shaft, deep transition socket and cap.'),
 ('02-fluted-needle-column','Original upper 23.98 m slim towers: recessed central face flutes, blunt square supports and stacked socket collars.'),
 ('03-collar-splice-pier','Original middle-pier casings: broad concave face channels, boxed double load-transfer belts, upper chamfer return.'),
 ('04-coffered-transfer-deck','Actual square floorplate: full roof plane, cast beveled perimeter, deep continuous orthogonal coffers underneath.'),
 ('05-directional-rib-edge-deck','Actual rectangular transfer deck: intact upper flat source plane, tapered lip and long directional underside cassette ribs.'),
 ('06-radial-bearing-infill-deck','Actual square inner deck: intact roof plane, polygonal diamond hub and radial diagonal ribs on underside.'),
]
def family(p):
 w,h,d=p['size']
 if p['look']['surface']==0:
  if h>=22:return 1
  if h>=19 and w>2.1:return 0
  return 2
 if min(w,d)>11:return 3
 if max(w,d)>11:return 4
 return 5
class Mesh:
 def __init__(self):self.v=[];self.t=[];self.mat=[]
 def add(self,p):self.v.append(tuple(p));return len(self.v)-1
 def tri(self,a,b,c,m):self.t.append((a,b,c));self.mat.append(m)
 def quad(self,a,b,c,d,m):self.tri(a,b,c,m);self.tri(a,c,d,m)
 def ring(self,xy,y):return [self.add((x,y,z)) for x,z in xy]
 def join(self,a,b,m):
  # x-z CCW perimeter, sides connect from lower to higher in this winding.
  for j in range(len(a)):k=(j+1)%len(a);self.quad(a[j],b[j],b[k],a[k],m)
 def cap(self,r,y,top,m):
  c=self.add((0,y,0))
  for j in range(len(r)):
   k=(j+1)%len(r)
   self.tri(c,r[k],r[j],m) if top else self.tri(c,r[j],r[k],m)
 def arrays(self):
  return np.array(self.v,float),np.array(self.t,int),np.array(self.mat,int)
def section(x,z,n,scale,corner,flute):
 # Positive width kept; the polygon uses exactly n+1 stations around each side.
 # At terminal full-size rings the profile reduces to a perfect rectangle,
 # including the four actual source corners. CCW from -x/-z.
 pts=[]; stations=np.linspace(-1,1,n+1)[:-1]
 for s in range(4):
  for u in stations:
   gap=(corner*max(0,abs(u)-.58)/.42 + flute*max(0,1-abs(u)*2.0))*scale
   if s==0:p=(x*u*scale,-z*(scale-gap))
   elif s==1:p=(x*(scale-gap),z*u*scale)
   elif s==2:p=(-x*u*scale,z*(scale-gap))
   else:p=(-x*(scale-gap),-z*u*scale)
   # At corners reconcile axial shrink symmetrically, maintaining a simple closed polygon.
   if abs(u)==1:p=(np.sign(p[0])*x*(scale-gap),np.sign(p[1])*z*(scale-gap))
   pts.append(p)
 return np.array(pts)
def column(h,f):
 x,y,z=h; M=Mesh()
 # profile: (normalized relative Y, radius, corner chamfer fraction, recess face fraction, material)
 if f==0:
  n=4; specs=[(-1,1,0,0,0),(-.95,1,0,0,2),(-.90,.90,.07,0,2),(-.83,.80,.10,0,3),(-.74,.78,.13,.07,1),(.45,.77,.13,.07,1),(.66,.87,.10,.03,2),(.75,1,0,0,2),(.80,1,0,0,3),(.84,.86,.05,0,3),(.91,.86,.05,0,2),(.95,1,0,0,2),(1,1,0,0,0)]
 elif f==1:
  n=6;specs=[(-1,1,0,0,0),(-.96,1,0,0,2),(-.92,.86,.06,.04,2),(-.84,.91,.06,.13,2),(-.76,.91,.07,.16,1),(-.66,.83,.07,.23,1),(.08,.83,.07,.23,1),(.65,.83,.07,.23,1),(.75,.94,.05,.15,2),(.83,.94,.05,.06,2),(.87,.84,.02,0,3),(.91,1,0,0,2),(1,1,0,0,0)]
 else:
  n=8;specs=[(-1,1,0,0,0),(-.94,1,0,0,2),(-.88,.89,.08,.10,2),(-.78,.78,.06,.15,1),(-.18,.78,.06,.15,1),(-.10,1,.025,.01,2),(-.05,1,.025,.01,2),(-.01,.86,.025,.02,3),(.025,.86,.025,.02,3),(.065,1,.025,.01,2),(.12,1,.025,.01,2),(.20,.78,.06,.15,2),(.74,.78,.06,.15,1),(.89,.89,.08,.06,2),(.96,1,0,0,2),(1,1,0,0,0)]
 rings=[M.ring(section(x,z,n,s,c,g),yy*y) for yy,s,c,g,m in specs]
 M.cap(rings[0],-y,False,0);M.cap(rings[-1],y,True,0)
 for i in range(len(rings)-1):M.join(rings[i],rings[i+1],specs[i+1][-1])
 return M.arrays()
def plate(h,f):
 x,y,z=h; M=Mesh()
 # Dense but bounded underside lattice. Coordinates at exact geometry breakpoints.
 if f==3:
  stations=np.array([-1,-.82,-.66,-.45,-.32,-.16,0,.16,.32,.45,.66,.82,1])
 elif f==4:
  stations=np.array([-1,-.86,-.73,-.51,-.28,-.14,0,.14,.28,.51,.73,.86,1])
 else:stations=np.linspace(-1,1,13)
 # Exact top uses same full source edge stations, avoiding T-junction at perimeter.
 N=len(stations); Q=np.empty((N,N),int)
 inset=.16 if f==3 else .22 if f==4 else .12
 sx=1-inset/x;sz=1-inset/z
 def relief(u,v):
  a,b=abs(u),abs(v)
  if f==3:
   # Coffers: orthogonal load paths, recessed floors between thick rib intersections.
   dist=min(abs(a-.32),abs(a-.66),a,abs(b-.32),abs(b-.66),b)
   deep=min(1,dist/.105)
   return -y + y*.72*deep
  if f==4:
   # One-direction rib deck, broad tapered cross-member feet.
   U,V=(u,v) if x>=z else (v,u)
   dist=min(abs(U-k) for k in [-.73,-.28,.28,.73])
   long=min(1,dist/.11);cross=min(1,abs(abs(V)-.63)/.15)
   return -y+y*.73*min(long,cross)
  # Radial bearing infill: diamond socket with 4 diagonal compression arms and central hub.
  diag=min(abs(a-b)/.16,abs(a+b-.80)/.18)
  hub=max(0,min(1,(a+b-.23)/.18))
  return -y+y*.72*min(1,diag,hub)
 for j,v in enumerate(stations):
  for i,u in enumerate(stations):Q[j,i]=M.add((x*sx*u,relief(u,v),z*sz*v))
 # underside orientation: increasing x then z has normal -Y.
 for j in range(N-1):
  for i in range(N-1):
   a,b,c,d=Q[j,i],Q[j,i+1],Q[j+1,i+1],Q[j+1,i]
   avg=sum(M.v[k][1] for k in [a,b,c,d])/4
   M.quad(a,b,c,d,3 if avg<-y*.59 else 1)
 low=[*Q[0,:-1],*Q[:-1,-1],*Q[-1,:0:-1],*Q[:0:-1,0]]
 perim=[(M.v[k][0]/sx,M.v[k][2]/sz) for k in low]
 # Continuous edge profile visible from the actual cross-district eye.
 rings=[low]
 if f==3:
  specs=[(-.04,.96),(.32,1)]
 elif f==4:specs=[(-.06,.95),(.18,.965),(.36,1)]
 else:specs=[(-.02,.95),(.28,1)]
 # scale in physical meters from side; lower variable relief y can be as high as -.28*y.
 # first y >= -.06*y, so all ring strips monotonic.
 for yy,scale in specs:
  # Scale values must not be less than low inset for center? inward wall allowed, no crossing because y increasing.
  rings.append(M.ring(np.array(perim)*scale,yy*y))
 rings.append(M.ring(perim,y))
 for i in range(len(rings)-1):M.join(rings[i],rings[i+1],2 if i in [0,2] else 1 if i==1 else 0)
 M.cap(rings[-1],y,True,0)
 return M.arrays()
def design(p,f):
 h=np.asarray(p['size'])/2
 return column(h,f) if f<3 else plate(h,f)
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon H12 Masks native structural section'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ct,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ct,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];q=tri.reshape(-1,3)
  a=acc(q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['native cap concrete','cast concrete skin','compression belt and fascia','inset underside','seam detail'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.86,'metallicFactor':0.02}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers']=[{'byteLength':len(blob)}]
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def qa(V,T,h):
 assert np.isfinite(V).all() and np.max(abs(V)-h)<1e-8
 tri=V[T];cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);a=np.linalg.norm(cross,axis=1)/2
 assert a.min()>1e-9,('degenerate',a.min())
 # oriented manifold edge pairing, all triangles consistently oriented.
 edges=collections.Counter(); und=collections.Counter()
 for t in T:
  for j in range(3):
   k=(int(t[j]),int(t[(j+1)%3]));edges[k]+=1;und[tuple(sorted(k))]+=1
 assert all(v==2 for v in und.values()) and all(n==1 and edges[(b,a)]==1 for (a,b),n in edges.items())
 vol=float(np.sum(np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2])))/6)
 assert vol>0 and vol<=float(np.prod(h*2))*1.000001
 topidx=np.all(abs(tri[:,:,1]-h[1])<1e-8,axis=1);top=a[topidx].sum()
 assert abs(top-4*h[0]*h[2])<1e-8 and np.all(cross[topidx,1]>0)
 return dict(vertices=len(V),triangles=len(T),minTriangleAreaM2=float(a.min()),topExactCoverageAreaM2=float(top),closedManifold=True,signedVolumeM3=vol)
def save(name,V,C,I,tags):
 np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
def wr(n,x):(P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x):(P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
ps={p['id']:p for p in D['group']};by=collections.defaultdict(list)
for r in D['rows']:by[r['piece']].append(r)
selected=[];held=[]
for id,rows in by.items():
 p=ps[id];r=rows[0]
 # Single owner with precisely one current FAR fragment; do not invent clipping or change a subset.
 reason=None
 if len(rows)!=1:reason='multi-fragment whole owner; unmodified (cross-cell atomic admission not implemented)'
 elif not r['priorHashMatch']:reason='not exact residual native row'
 elif r['paint']['as'] not in (16,18):reason='worker-dependent original packed front/phase; unmodified'
 elif r['prior']['workerViewsOwnerOnly']!=0:reason='owner has original worker aperture; unmodified'
 elif not(r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline']):reason='native tier/cover/corner guard'
 elif not np.allclose(np.array(p['size'])/2,r['half'],atol=1e-6) or not np.allclose(p['c'],r['center'],atol=1e-6) or p['yaw']!=0:reason='source owner OBB mismatch'
 if reason:held.extend({**q,'holdReason':reason} for q in rows);continue
 selected.append((p,r,family(p)))
models=[];fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0
for p,r,f in sorted(selected,key=lambda pr:(pr[2],-pr[1]['prior']['clearFAR'])):
 name,desc=FAMILIES[f];h=np.asarray(p['size'])/2;V,T,M=design(p,f);check=qa(V,T,h);mat=palette(p)
 if not any(m['id']==name for m in models):
  path=P/(name+'.glb');sha=export(path,p,V,T,M,mat)
  models.append(dict(id=name,file=path.name,piece=p['id'],group='212',sourceOwners=[pp['id'] for pp,rr,ff in selected if ff==f],description=desc,sha256=sha,half=h.tolist(),candidateTriangles=len(T),**{k:v for k,v in check.items() if k!='triangles'}))
 # expand indexed geometry for stable per-triangle material colors and native raster offsets.
 tri=V[T].reshape(-1,3);world=(tri+np.asarray(p['c'])).astype('<f4');indices=np.arange(len(world),dtype=np.uint32).reshape(-1,3)
 stock=np.array(r['nativeMesh']['pos'],dtype='<f4').reshape(-1,3);st=np.array(r['nativeMesh']['idx'],dtype=np.uint32).reshape(-1,3)
 over=float(np.max(abs(world.astype(float)-np.asarray(r['center']))-h));assert over<.0001
 topstock=stock[abs(stock[:,1]-(r['center'][1]+h[1]))<.0001];topnew=world[abs(world[:,1]-(r['center'][1]+h[1]))<.0001]
 err=max(min(np.linalg.norm(a-topnew,axis=1)) for a in topstock);assert err<.0001
 q=dict(design=name,group='212',piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(st),candidateTriangles=len(T),candidateVertices=len(world),priorExactRankRow=True,previousRow=r['prior']['row'],priorSourceRayHits=r['prior']['clearFAR'],sourceEnvelopeMaxOverrunM=over,sourceTopPreserved=True,maxTopCornerErrorM=float(err),sourceTopAreaM2=check['topExactCoverageAreaM2'],geometryChanged=True,sourceWorkerViews=0,guardByLens=r['guardByLens'],**{k:v for k,v in check.items() if k not in ['triangles']})
 fits.append(q);allV.append(world);allT.append(indices+vo);allC.append(np.repeat(np.column_stack([mat[M],np.ones(len(M))]),3,axis=0));allTags.extend([f+1]*len(T));vo+=len(world)
 stockV.append(stock);stockT.append(st+so);stockC.append(np.tile(np.r_[srgb(D['palette'][p['look']['tint']]),1],(len(stock),1)));stockTags.extend([f+1]*len(st));so+=len(stock)
assert len(models)==6
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
wr('representatives.json',models);gz('placements.json.gz',fits);gz('held-native-rows.json.gz',held)
gz('candidate-scene.json.gz',dict(scope='exact current existing opaque source owners only; optional FAR render candidate, uninstalled',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
receipt=dict(sourceCommit=D['receipt']['source'],sourceGroup='212',priorQueueRows=D['receipt']['priorRankRows'],actualNativeRows=len(D['rows']),exactPriorMatches=D['receipt']['knownRankMatched'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(selected),uniqueDesigns=len(models),heldNativeRows=len(held),heldReasons=dict(collections.Counter(r['holdReason'] for r in held)),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),sourceTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits),maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),allModelsClosedOrientedManifold=True,sourceWorkerViewsChanged=0,scope='No runtime changes or gameplay. Original near/top/collision and all worker owners remain unchanged; native render adapter not yet installed.')
wr('fit-receipt.json',receipt);print(json.dumps(receipt,indent=2))
