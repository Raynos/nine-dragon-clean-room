"""One distinct octagonal transfer pier profile, fitted to stock square tapered column banks."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);REG=pathlib.Path(sys.argv[3]);RANK=pathlib.Path(sys.argv[4]);W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native-major.json.gz'));groups={'2','3'}
owned=set();closed=0;faces=0
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f)):
  for x in c['rows']:
   if x['v'] and any(str(o[0]) in groups for o in x['o']):
    owned.update(str(o[1]) for o in x['o'] if str(o[0]) in groups);closed+=len(x['v']);faces+=1
assert len(list(REG.glob('view-addresses-*.json.gz')))==22
rank=json.load(gzip.open(RANK));keys={(q['cell'],q['row'],str(q['piece'])):q for q in rank if q['group'] in groups}
def qmat(q):
 x,y,z,w=[q[a] for a in 'xyzw'];return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def profile(r):
 x,y,z=r['half'];assert abs(x-z)<.001
 # Original piece's square end caps preserved; inwards octagonal flared collar
 # and long quiet tapered shaft. Full source footprint at each actual joint.
 levels=[(-y,1,0,0),(-y+.13,1,0,0),(-y+.30,1,.07,1),(-y+.50,.99,.09,1),(-y+.72,.89,.16,2),(-y+.94,.86,.24,3),
         (-y+1.12,.90,.24,1),(y-1.25,.94,.20,1),(y-1.02,.88,.20,3),(y-.81,.90,.15,2),(y-.53,1,.08,1),(y-.30,1,.07,1),(y-.13,1,0,0),(y,1,0,0)]
 assert all(a[0]<b[0] for a,b in zip(levels,levels[1:]))
 def ring(Y,s,c):
  X=x*s;Z=z*s;C=min(X,Z)*c
  return np.array([[-X+C,Y,-Z],[X-C,Y,-Z],[X,Y,-Z+C],[X,Y,Z-C],[X-C,Y,Z],[-X+C,Y,Z],[-X,Y,Z-C],[-X,Y,-Z+C]])
 R=[ring(a,b,c) for a,b,c,m in levels];V=[];T=[];M=[]
 def tri(a,b,c,m):
  if np.linalg.norm(np.cross(b-a,c-a))<1e-9:return
  i=len(V);V.extend([a,b,c]);T.append([i,i+1,i+2]);M.append(m)
 # end caps source exact (corners duplicated in zero chamfer ring, choose indices)
 foot=R[0][[0,1,3,5]] # 0(-x,-z) 1(x,-z) 3(x,z) 5(-x,z)
 top=R[-1][[0,1,3,5]]
 tri(foot[0],foot[1],foot[2],0);tri(foot[0],foot[2],foot[3],0)
 tri(top[0],top[2],top[1],0);tri(top[0],top[3],top[2],0)
 for k,(A,B) in enumerate(zip(R,R[1:])):
  m=levels[k+1][3]
  for i in range(8):
   j=(i+1)%8
   paint=(4 if i%2==1 and m==1 else m)
   tri(A[i],B[i],B[j],paint);tri(A[i],B[j],A[j],paint)
 V=np.array(V);T=np.array(T);M=np.array(M)
 # Exact local closed surface independent of face splitting, finite correct normals.
 mp={};idx=[]
 for p in V:idx.append(mp.setdefault(tuple(np.round(p,6)),len(mp)))
 ed=collections.Counter(tuple(sorted((idx[a],idx[b]))) for va in T for a,b in zip(va,np.roll(va,-1)))
 assert all(k==2 for k in ed.values()),collections.Counter(ed.values())
 a=V[T];vol=np.sum(np.einsum('ij,ij->i',a[:,0],np.cross(a[:,1],a[:,2])))/6
 assert vol>0 and vol<8*x*y*z
 return V,T,M,vol
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon source-bound chamfered concrete pier'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['original cap','shaft concrete','flared shoulder','recessed ring','chamfer edge'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.82,'metallicFactor':0.0}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
FAMILY='01-collared-octagonal-transfer-pier';fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0;best=None
for r in D['rows']:
 paint=r['paint'];p=str(r['piece']);x,y,z=r['half']
 if paint['as']!=16 or not r['far'] or not r['phone'] or r['inside'] or r['hull'] or r['was'] or p in owned or abs(x-z)>.001 or y<3:continue
 V,T,M,vol=profile(r);Q=qmat(r['rot']);C=np.array(r['center']);world=(V@Q.T+C).astype('<f4');local=(world-C)@Q
 err=float((np.abs(local)-np.array(r['half'])).max());assert err<.0001
 S=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');Ix=np.array(r['nativeMesh']['idx']).reshape(-1,3)
 st=S[S[:,1]>C[1]+y-.0001];cand=world[world[:,1]>C[1]+y-.0001]
 corner=max(min(np.linalg.norm(q-cand,axis=1)) for q in st);assert corner<.0001
 toparea=sum(np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))*.5 for t in world[T] if np.all(t[:,1]>C[1]+y-.0001));assert abs(toparea-4*x*z)<.001
 base=srgb(D['palette'][paint['tint']]);mat=[base,base*.87+np.array([.045,.037,.021]),base*.71+np.array([.033,.031,.019]),base*.35+np.array([.015,.022,.022]),base*1.1+np.array([.034,.031,.021])]
 colors=np.asarray([np.r_[mat[m],1] for m in M for _ in range(3)])
 k=(r['cell'],r['row'],p); prior=keys[k]['potentialClearFar']
 fit=dict(design=FAMILY,group=r['group'],piece=p,pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(Ix),candidateTriangles=len(T),candidateVertices=len(world),sourceEnvelopeMaxOverrunM=err,maxTopCornerErrorM=float(corner),sourceTopAreaM2=float(toparea),stockTopAreaM2=float(4*x*z),priorSourceRayHits=prior,stockVolumeFraction=float(vol/(8*x*y*z)))
 fits.append(fit);allV.append(world);allT.append(T+vo);allC.append(colors);allTags.extend([1]*len(T));vo+=len(world)
 stockV.append(S);stockT.append(Ix+so);stockC.append(np.tile(np.r_[base,1],(len(S),1)));stockTags.extend([1]*len(Ix));so+=len(S)
 if best is None or prior>best[0]:best=(prior,r,V,T,M,mat)
prior,r,V,T,M,mat=best;path=P/(FAMILY+'.glb');sha=export(path,r,V,T,M,mat)
model=dict(id=FAMILY,file=path.name,description='Continuous inward octagonal tall shaft, flared top and bottom collars, recessed weather joints; actual stacked pier geometry.',group=r['group'],piece=r['piece'],row=r['row'],cell=r['cell'],half=r['half'],candidateTriangles=len(T),sha256=sha,normalizedGeometrySHA256=hashlib.sha256(np.round(V/np.asarray(r['half']),5).astype('<f4').tobytes()).hexdigest())
def save(name,V,C,I,tags):
 np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x):(P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x):(P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
wr('representatives.json',[model]);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='actual source groups 2/3 pier render-only replacement geometry',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
rec=dict(sourceCommit=D['receipt']['sourceCommit'],sourceGroups=['2','3'],sourceRows=len(D['rows']),targetRows=len(fits),targetUniqueSourcePieces=len(set(r['piece'] for r in fits)),sourceClosedViewOwners=sorted(owned),sourceClosedViews=closed,sourceClosedViewFaces=faces,sourceApertureIntersection=sorted(set(r['piece'] for r in fits)&owned),heldRows=len(D['rows'])-len(fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits),minStockVolumeFraction=min(r['stockVolumeFraction'] for r in fits),candidateClosedManifold=True)
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
