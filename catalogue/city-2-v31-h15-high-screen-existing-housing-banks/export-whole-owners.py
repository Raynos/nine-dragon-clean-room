"""Publish one complete closed source-fitted mesh per actual geometric design.
No additional assets counted for stock rendered counterparts; these remain QA only."""
from pathlib import Path
import json,sys,gzip,struct,hashlib,collections,math
import numpy as np
from PIL import Image
P,W=map(Path,sys.argv[1:3])
orig=json.load(open(P/'representatives.json'));stock=json.load(open(P/'whole-owner-source.json'))['rows'];paths={s['file']:s for s in stock}
fits=json.load(gzip.open(P/'placements.json.gz'));data=json.load(gzip.open(P/'native-faces.json.gz'));palette=data['palette']
by={(str(r['source']['piece']),r['source']['row'],r['source']['cell'],r['source']['face']):r for r in fits}
def bytes_gltf(j,b):
 j['buffers']=[{'byteLength':len(b)}];s=json.dumps(j,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
 return struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(b))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(b),b'BIN\0')+b
def make(src,path,candidate):
 name=src['design'];s=src['source'];piece=str(s['piece']);center=np.asarray(s['center'])
 B=bytearray();J={'asset':{'version':'2.0','generator':'ND2 H15 high-screen whole owner existing source-fit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name,'extras':{'sourcePiece':piece,'sourceRow':s['row'],'sourceCell':s['cell'],'placementCenter':s['center']}}],'meshes':[{'primitives':[]}],'bufferViews':[],'accessors':[],'materials':[],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'textures':[],'images':[]}
 def view(b,target=None):
  off=len(B);B.extend(b);n=len(B)-off
  while len(B)%4:B.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':n}
  if target:d['target']=target
  J['bufferViews'].append(d);return len(J['bufferViews'])-1
 def acc(a,kind,typ,target,limits=False):
  a=np.ascontiguousarray(a,dtype=np.float32 if typ==5126 else np.uint32);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':typ,'count':len(a),'type':kind}
  if limits:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  J['accessors'].append(d);return len(J['accessors'])-1
 counts=[];verts=[];faces=[];base=0;worldCorners=0
 for face in src['stockFaces']:
  n=face['face'];r=by.get((piece,s['row'],s['cell'],n)) if n in (0,1,4,5) else None
  if r and candidate:
   V0=np.asarray(r['vertices'],dtype=np.float32).astype(float)-center;U0=np.asarray(r['uv']);F0=np.asarray(r['triangles'],int)
   assert {tuple(x) for x in np.asarray(r['vertices'][:4],dtype=np.float32)}=={tuple(x) for x in np.asarray(face['world'],dtype=np.float32)}
   worldCorners+=4
  elif r:
   V0=np.asarray(r['corners'],dtype=np.float32).astype(float)-center;U0=np.asarray([[0,0],[1,0],[1,1],[0,1]]);F0=np.asarray([[0,1,2],[0,2,3]])
   if (np.cross(V0[1]-V0[0],V0[2]-V0[0])@np.asarray(face['normal']))<0:F0=F0[:,::-1]
  else:
   V0=np.asarray(face['world'],dtype=np.float32).astype(float)-center;U0=np.asarray([[0,0],[1,0],[1,1],[0,1]])
   F0=np.asarray(face['indices']).reshape(2,3)
  V=V0[F0.ravel()].astype(np.float32);UV=U0[F0.ravel()];F=np.arange(len(V)).reshape(-1,3);cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
  norm=np.linalg.norm(cross,axis=1);assert np.min(norm)>1e-9;N=np.repeat(cross/norm[:,None],3,axis=0);assert np.min(cross@np.asarray(face['normal']))>0
  pos=acc(V,'VEC3',5126,34962,True);nr=acc(N,'VEC3',5126,34962);uv=acc(UV,'VEC2',5126,34962);ix=acc(F.ravel(),'SCALAR',5125,34963)
  material={'name':f'face {n} exact stock hue proxy','pbrMetallicRoughness':{'roughnessFactor':.9,'metallicFactor':0}}
  if r:
   if candidate:tex=(W/f"face-{r['id']:03}.png").read_bytes()
   else:
    x=np.load(W/f"face-{r['id']:03}.npz");a=np.clip(x['stock']+x['lamp'],0,1);import io;buf=io.BytesIO();Image.fromarray(np.rint(a**(1/2.2)*255).astype('uint8')).save(buf,format='PNG');tex=buf.getvalue()
   J['images'].append({'bufferView':view(tex),'mimeType':'image/png'});J['textures'].append({'source':len(J['images'])-1,'sampler':0})
   material['pbrMetallicRoughness']['baseColorTexture']={'index':len(J['textures'])-1}
  else:
   color=palette[s['paint']['tint']];rgb=[min(.85,(((color>>shift)&255)/255)**2*1.2)*.84 for shift in (16,8,0)]
   material['pbrMetallicRoughness']['baseColorFactor']=rgb+[1.]
  J['materials'].append(material);J['meshes'][0]['primitives'].append({'attributes':{'POSITION':pos,'NORMAL':nr,'TEXCOORD_0':uv},'indices':ix,'mode':4,'material':len(J['materials'])-1})
  verts.extend(V.tolist());faces.extend((F+base).tolist());base+=len(V);counts.append({'face':n,'triangles':len(F),'unchangedStockTopOrBottom':n in (2,3),'fitFaceId':r['id'] if r else None,'recessPockets':len(r['pockets']) if candidate and r else 0})
 # geometric watertightness in float32 model coordinates. Duplicate flat-normal vertices weld for exact edge incidence.
 weld={};index=[]
 for v in verts:
  v=tuple(v);index.append(weld.setdefault(v,len(weld)))
 edges=collections.Counter();directed=collections.Counter()
 for f in faces:
  a,b,c=[index[i] for i in f];assert len({a,b,c})==3
  for x,y in ((a,b),(b,c),(c,a)):edges[tuple(sorted((x,y)))]+=1;directed[(x,y)]+=1
 assert all(n==2 for n in edges.values()),(name,candidate,collections.Counter(edges.values()))
 assert all(directed[(a,b)]==directed[(b,a)] for a,b in edges)
 assert len(weld)-len(edges)+len(faces)==2,(name,candidate)
 blob=bytes_gltf(J,B);path.write_bytes(blob)
 return {'sha256':hashlib.sha256(blob).hexdigest(),'triangles':len(faces),'vertices':len(verts),'weldedVertices':len(weld),'weldedEdges':len(edges),'closedManifold':True,'faces':counts,'exactOutwardCornerComparisons':worldCorners,'topAndBottomTrianglesExact':4}
new=[]
for row in orig:
 src=paths[row['file']];file=P/row['file']
 # Keep prior single-face exemplar validation data separate, but publish only complete source-owner models.
 (W/('single-'+row['file'])).write_bytes(file.read_bytes())
 before=make(src,W/('stock-'+row['file']),False);after=make(src,file,True)
 assert before['triangles']==12;assert after['triangles']>12 and after['exactOutwardCornerComparisons']==16
 new.append({**row,'oldSingleFaceHash':row['sha256'],'wholeOwner':True,**after,'stockPreviewSHA256':before['sha256']})
(P/'representatives-single-face-qa.json').write_text(json.dumps(orig,indent=2)+'\n')
(P/'representatives.json').write_text(json.dumps(new,indent=2)+'\n')
print(json.dumps({'closedWholeOwnerModels':len(new),'triangles':sum(r['triangles'] for r in new),'trianglesByDesign':{r['design']:r['triangles'] for r in new},'allExactTopBottom':True},indent=2))
