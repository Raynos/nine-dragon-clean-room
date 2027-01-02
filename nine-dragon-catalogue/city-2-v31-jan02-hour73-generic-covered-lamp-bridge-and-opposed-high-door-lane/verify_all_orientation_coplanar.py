import pathlib,json,struct,numpy as np
R=pathlib.Path(__file__).resolve().parent
# Diagnostic: exact reconstructed exported triangles, projected overlap area between same-direction horizontal faces.
def tris(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def read(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];d={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];return np.frombuffer(B,dtype=d,count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']],offset=v['byteOffset']+a.get('byteOffset',0)).reshape(a['count'],-1)
 P=[];N=[];M=[]
 for p in g['meshes'][0]['primitives']:
  a=p['attributes'];i=read(p['indices']).reshape(-1,3);P.extend(read(a['POSITION'])[i]);N.extend(read(a['NORMAL'])[i[:,0]]);M.extend([g['materials'][p['material']]['name']]*len(i))
 return np.array(P,float),np.array(N,float),M

def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def area(P):
 if len(P)<3:return 0.
 return sum(cross(P[i],P[(i+1)%len(P)])for i in range(len(P)))/2

def intersection(a,b):
 A=list(a if area(a)>0 else a[::-1]);B=b if area(b)>0 else b[::-1]
 for i in range(3):
  c=B[i];d=B[(i+1)%3];out=[]
  if not A:return 0.
  for j in range(len(A)):
   x=A[j-1];y=A[j];cx=cross(d-c,x-c);cy=cross(d-c,y-c);inside_x=cx>=-1e-10;inside_y=cy>=-1e-10
   if inside_x!=inside_y:out.append(x+(y-x)*(cx/(cx-cy)))
   if inside_y:out.append(y)
  A=out
 return abs(area(A))

out=[]
for path in sorted((R/'models').glob('*.glb')):
 V,N,M=tris(path);groups={};roofgroups={};normals=N/np.linalg.norm(N,axis=1)[:,None]
 for i,(v,n) in enumerate(zip(V,normals)):
  k=int(np.argmax(abs(n)));axes=[a for a in range(3)if a!=k];p=v[:,axes];A=abs(area(p))/abs(n[k]);
  if A<.015:continue
  plane=float(v[0]@n);key=(tuple(np.rint(n*1e5).astype(int)),int(round(plane*1e4)),k)
  groups.setdefault(key,[]).append((i,p,p.min(0),p.max(0),n,plane))
 rows=[];roof=[];checked=0
 for key,g in groups.items():
  total=0.;details=[];roofTotal=0.;roofDetails=[]
  for a,(ia,P,lo,hi,n,d)in enumerate(g):
   for ib,Q,L,H,nn,dd in g[a+1:]:
    if np.any(np.minimum(hi,H)-np.maximum(lo,L)<=1e-7):continue
    if float(n@nn)<.99999999 or np.max(abs(V[ib]@n-d))>4e-5 or np.max(abs(V[ia]@nn-dd))>4e-5:continue
    checked+=1;u=intersection(P,Q)/abs(n[key[2]])
    if u>.005:total+=u;details.append((u,M[ia],M[ib]))
    if n[1]>.10 and u>.002:
     roofTotal+=u;roofDetails.append((u,M[ia],M[ib]))
  if total>.035:rows.append({'orientationUnit':(np.asarray(key[0])/1e5).tolist(),'planeDistanceMetres':key[1]/1e4,'trianglesOverlapAreaSum':total,'largest':sorted(details,reverse=True)[:6]})
  if roofTotal>.005:roof.append({'orientationUnit':(np.asarray(key[0])/1e5).tolist(),'planeDistanceMetres':key[1]/1e4,'upwardFaceOverlapAreaSum':roofTotal,'largest':sorted(roofDetails,reverse=True)[:6]})
 rows.sort(key=lambda q:q['trianglesOverlapAreaSum'],reverse=True);roof.sort(key=lambda q:q['upwardFaceOverlapAreaSum'],reverse=True)
 out.append({'file':path.name,'actualSHA256':__import__('hashlib').sha256(path.read_bytes()).hexdigest(),'exactCandidatePairChecks':checked,'sameDirectionAllOrientationBroadCoplanarRows':rows,'upwardFacingRoofOrCapCoplanarRows':roof,'noReportedBroadOrRoofCoplanarOverlap':not(rows or roof)}); print(path.name,'BROAD',len(rows),[(q['planeDistanceMetres'],round(q['trianglesOverlapAreaSum'],4),q['largest'][:1])for q in rows[:4]],'ROOF',len(roof),[(q['planeDistanceMetres'],round(q['upwardFaceOverlapAreaSum'],4),q['largest'][:1])for q in roof[:5]],flush=True)
(R/'broad-coplanar-face-proof.json').write_text(json.dumps({'scope':'Actual indexed triangles, all orientations, same-direction normals and shared planes within 4e-5m, positive polygon intersection. Broad group reports overlap pairs >.005m² with total >.035m²; stricter upward facing roof/cap reports pairs >.002m² and group >.005m². Adjacent contact edges with zero area do not count. Conservative finite tolerances and no game/engineering claims.','allModelsPassed':all(q['noReportedBroadOrRoofCoplanarOverlap']for q in out),'models':out},indent=2));assert all(q['noReportedBroadOrRoofCoplanarOverlap']for q in out)
