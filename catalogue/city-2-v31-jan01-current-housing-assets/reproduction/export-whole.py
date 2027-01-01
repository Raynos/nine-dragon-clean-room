"""Export genuinely complete six-face close-manifold current source representative architecture kits."""
from pathlib import Path
import sys,json,gzip,math,collections,hashlib,struct,io
import numpy as np
from PIL import Image
P,W,O=map(Path,sys.argv[1:4]);O.mkdir(parents=True,exist_ok=True)
data=json.load(gzip.open(P/'placements.json.gz'));native=json.load(gzip.open(P/'native-faces.json.gz'));srcowners=json.load(gzip.open(P/'whole-source-owners.json.gz'))
by={(r['source']['piece'],r['source']['face']):r for r in data};src_by={r['piece']:r for r in srcowners}
palette=native['palette'];groups=collections.defaultdict(list)
for owner in srcowners:
 fs=[by[(owner['piece'],i)] for i in (0,1,4,5)]; assert len(set(r['design'] for r in fs))==1
 if any(r['pockets'] for r in fs):groups[fs[0]['design']].append((owner,fs))
def make(own,fs,file,candidate):
 s=own['source'];center=np.asarray(s['center']);name=fs[0]['design']
 B=bytearray();J={'asset':{'version':'2.0','generator':'Nine Dragon City 2 current source-fit structural housing remaster'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name,'extras':{'sourcePiece':str(own['piece']),'sourceRow':own['row'],'sourceCell':own['cell'],'sourceCenter':s['center'],'sourcePin':native['receipt']['source']['source'],'scope':'Existing source owner far-fit candidate, not integrated; original stock top/bottom and exact aperture guard.'}}],'meshes':[{'primitives':[]}],'bufferViews':[],'accessors':[],'materials':[],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'textures':[],'images':[]}
 def view(b,t=None):
  off=len(B);B.extend(b);n=len(B)-off
  while len(B)%4:B.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':n}
  if t:d['target']=t
  J['bufferViews'].append(d);return len(J['bufferViews'])-1
 def acc(a,kind,typ,t,limits=False):
  a=np.ascontiguousarray(a,dtype=np.float32 if typ==5126 else np.uint32);v=view(a.tobytes(),t);d={'bufferView':v,'componentType':typ,'count':len(a),'type':kind}
  if limits:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  J['accessors'].append(d);return len(J['accessors'])-1
 vertices=[];triangles=[];counts=[];base=0;corner_exact=0
 for face in own['stockFaces']:
  num=face['face'];r=by.get((own['piece'],num)) if num in (0,1,4,5) else None
  if r and candidate:
   V0=np.asarray(r['vertices'],dtype='f').astype(float);U0=np.asarray(r['uv']);F0=np.asarray(r['triangles'],int)
   assert {tuple(x) for x in V0[:4]}=={tuple(x) for x in np.asarray(face['world'],dtype='f').astype(float)};corner_exact+=4
  elif r:
   V0=np.asarray(r['corners'],dtype='f').astype(float);U0=np.asarray([[0,0],[1,0],[1,1],[0,1]]);F0=np.asarray([[0,1,2],[0,2,3]])
   if np.cross(V0[1]-V0[0],V0[2]-V0[0])@np.asarray(face['normal'])<0:F0=F0[:,::-1]
  else:
   V0=np.asarray(face['world'],dtype='f').astype(float);U0=np.asarray([[0,0],[1,0],[1,1],[0,1]]);F0=np.asarray(face['indices']).reshape(2,3)
  pos=(V0-center)[F0.ravel()].astype('f');uv=U0[F0.ravel()];F=np.arange(len(pos),dtype=np.uint32).reshape(-1,3)
  cross=np.cross(pos[F[:,1]]-pos[F[:,0]],pos[F[:,2]]-pos[F[:,0]]);norm=np.linalg.norm(cross,axis=1)
  assert np.min(norm)>1e-10 and np.min(cross@np.asarray(face['normal']))>0
  normals=np.repeat(cross/norm[:,None],3,axis=0)
  mat={'name':f'Original source face {num} opaque-only material proxy','pbrMetallicRoughness':{'roughnessFactor':.86,'metallicFactor':0}}
  if r:
   a=np.load(W/f'face-{r["id"]}.npz');rgb=(a['trial'] if candidate else a['stock'])+a['lamp'];img=Image.fromarray(np.rint(np.clip(rgb,0,1)**(1/2.2)*255).astype('uint8'))
   buf=io.BytesIO();img.save(buf,format='PNG',optimize=True);tex=buf.getvalue()
   J['images'].append({'bufferView':view(tex),'mimeType':'image/png'});J['textures'].append({'source':len(J['images'])-1,'sampler':0})
   mat['pbrMetallicRoughness']['baseColorTexture']={'index':len(J['textures'])-1}
  else:
   col=palette[s['paint']['tint']];rgb=[min(.85,(((col>>shift)&255)/255)**2*1.2)*.84 for shift in (16,8,0)]
   mat['pbrMetallicRoughness']['baseColorFactor']=rgb+[1.]
  J['materials'].append(mat);pi=acc(pos,'VEC3',5126,34962,True);nn=acc(normals,'VEC3',5126,34962);uu=acc(uv,'VEC2',5126,34962);ii=acc(F.ravel(),'SCALAR',5125,34963)
  J['meshes'][0]['primitives'].append({'attributes':{'POSITION':pi,'NORMAL':nn,'TEXCOORD_0':uu},'indices':ii,'mode':4,'material':len(J['materials'])-1})
  vertices.extend(pos.tolist());triangles.extend((F+base).tolist());base+=len(pos);counts.append({'face':num,'triangles':len(F),'stockCapExact':num in (2,3),'fitFaceId':r['id'] if r else None,'pockets':len(r['pockets']) if r and candidate else 0})
 # Validate full GLB manifold, not six disconnected face planes.
 weld={};indices=[]
 for v in vertices:indices.append(weld.setdefault(tuple(v),len(weld)))
 edges=collections.Counter();directed=collections.Counter()
 for a,b,c in triangles:
  x,y,z=[indices[i] for i in (a,b,c)];assert len({x,y,z})==3
  for f,g in ((x,y),(y,z),(z,x)):edges[tuple(sorted((f,g)))]+=1;directed[(f,g)]+=1
 assert len(weld)-len(edges)+len(triangles)==2 and all(v==2 for v in edges.values()),('whole owner nonmanifold',collections.Counter(edges.values()))
 assert all(directed[(a,b)]==directed[(b,a)] for a,b in edges)
 J['buffers']=[{'byteLength':len(B)}];raw=json.dumps(J,separators=(',',':')).encode();raw+=b' '*((-len(raw))%4)
 blob=struct.pack('<4sII',b'glTF',2,12+8+len(raw)+8+len(B))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(B),b'BIN\0')+B
 file.write_bytes(blob)
 return {'sha256':hashlib.sha256(blob).hexdigest(),'triangles':len(triangles),'vertices':len(vertices),'weldedVertices':len(weld),'weldedEdges':len(edges),'closedManifold':True,'faces':counts,'exactOutwardCornerComparisons':corner_exact,'topAndBottomTrianglesExact':4}
def score(x):
 owner,faces=x
 # representative with strongest valid architectural relief and real observed source exposure.
 return sum(sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']) for r in faces)*math.sqrt(max(1,max(owner['source']['firstHitByLens'].values())))
reps=[];rejected=[]
for name,options in sorted(groups.items()):
 for owner,fs in sorted(options,key=score,reverse=True):
  f=name+'.glb'
  try:
   stock=make(owner,fs,W/('stock-'+f),False);res=make(owner,fs,O/f,True);assert stock['triangles']==12 and res['triangles']>12 and res['exactOutwardCornerComparisons']==16
   rf=max(fs,key=lambda r:sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']))
   reps.append({'file':f,'faceId':rf['id'],'design':name,'source':rf['source'],'wholeOwner':True,'stockPreviewSHA256':stock['sha256'],'program':rf['program'],**res});break
  except AssertionError as e:
   rejected.append({'design':name,'piece':owner['piece'],'reason':str(e)});(O/f).unlink(missing_ok=True)
(O/'representatives.json').write_text(json.dumps(reps,indent=2))
(O/'whole-model-validation.json').write_text(json.dumps({'closedCompleteGLBs':len(reps),'triangles':sum(r['triangles'] for r in reps),'rejectedRepresentatives':rejected,'scope':'Real six-face closed manifold GLB artifacts, exact source cap triangles and stock world corners. UV textures bake nominal source proxy and guarded opaque candidate, no game shader equivalence or runtime integration claim.'},indent=2))
print('actual complete GLBs',len(reps),'triangles',sum(r['triangles'] for r in reps),'held representatives',len(rejected))
