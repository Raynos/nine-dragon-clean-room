"""Independent parse of actual complete GLBs; source face identities, exact shape fit
and stock horizontal surface triangle positions checked independently of exporter."""
from pathlib import Path
import json,sys,gzip,struct,hashlib,collections,io,numpy as np
from PIL import Image
P=Path(sys.argv[1]);receipt=json.load(open(P/'representatives.json'));stock={r['design']:r for r in json.load(open(P/'whole-owner-source.json'))['rows']}
fits={(str(r['source']['piece']),r['source']['row'],r['source']['cell'],r['source']['face']):r for r in json.load(gzip.open(P/'placements.json.gz'))};out=[]
for r in receipt:
 b=(P/r['file']).read_bytes();sha=hashlib.sha256(b).hexdigest();assert sha==r['sha256'];assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,kind=struct.unpack_from('<I4s',b,12);assert kind==b'JSON';j=json.loads(b[20:20+n]);off=20+n;n,kind=struct.unpack_from('<I4s',b,off);assert kind==b'BIN\0';payload=b[off+8:];assert len(payload)==n;center=np.asarray(r['source']['center'])
 scene=stock[r['design']];s=scene['source'];assert s==r['source'];prims=j['meshes'][0]['primitives'];assert len(prims)==6
 allv=[];allt=[];idx=0;triCount=0;topBottom=0;vertsExact=0;normalized=[];uvTests=0
 def acc(i,dim=3):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dtype='<f4' if a['componentType']==5126 else '<u4';x=np.frombuffer(payload,dtype=dtype,count=a['count']*dim,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,dim));assert x.nbytes<=v['byteLength'];return x
 for k,pr in enumerate(prims):
  v=acc(pr['attributes']['POSITION']);n=acc(pr['attributes']['NORMAL']);uv=acc(pr['attributes']['TEXCOORD_0'],2);t=acc(pr['indices'],1).reshape(-1,3)
  assert np.max(t)<len(v);assert np.all(np.isfinite(v));assert np.max(np.abs(np.linalg.norm(n,axis=1)-1))<1e-5;cr=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);norm=np.linalg.norm(cr,axis=1);assert norm.min()>1e-10;assert ((cr/norm[:,None])[:,None,:]*n[t]).sum(2).min()>.999
  face=scene['stockFaces'][k];actual=fits.get((str(s['piece']),s['row'],s['cell'],k)) if k in (0,1,4,5) else None
  if actual:
   expected=(np.asarray(actual['vertices'])-center)[np.asarray(actual['triangles']).ravel()].astype(np.float32);assert np.array_equal(expected,v[t.ravel()])
   u=np.asarray(actual['uv'])[np.asarray(actual['triangles']).ravel()].astype(np.float32);assert np.array_equal(u,uv[t.ravel()]);uvTests+=len(u)
   vertsExact+=len(expected)
  else:
   expected=(np.asarray(face['world'])-center)[np.asarray(face['indices'])].astype(np.float32);assert np.array_equal(expected,v[t.ravel()]);assert len(t)==2;topBottom+=len(t)
  allv.extend(v.tolist());allt.extend((t+idx).tolist());idx+=len(v);triCount+=len(t)
  normalized.extend([tuple(sorted(tuple(np.rint((v[i]/max(s['half']))*1e6).astype(int)) for i in tt)) for tt in t])
  mat=j['materials'][pr['material']]['pbrMetallicRoughness']
  if 'baseColorTexture' in mat:
   tex=j['textures'][mat['baseColorTexture']['index']];ima=j['images'][tex['source']];vw=j['bufferViews'][ima['bufferView']];img=Image.open(io.BytesIO(payload[vw['byteOffset']:vw['byteOffset']+vw['byteLength']]));img.load();assert img.width>=16 and img.height>=16
 weld={};index=[]
 for v in allv:index.append(weld.setdefault(tuple(v),len(weld)))
 ec=collections.Counter();dirc=collections.Counter()
 for f in allt:
  a,b,c=[index[i] for i in f];assert len({a,b,c})==3
  for a,b in ((a,b),(b,c),(c,a)):
   ec[tuple(sorted((a,b)))]+=1;dirc[(a,b)]+=1
 assert set(ec.values())=={2} and all(dirc[a,b]==dirc[b,a] for a,b in ec)
 assert len(weld)-len(ec)+len(allt)==2;assert topBottom==4 and triCount==r['triangles']
 h=hashlib.sha256(repr(sorted(normalized)).encode()).hexdigest()
 out.append({'design':r['design'],'file':r['file'],'sourcePiece':s['piece'],'sourceCell':s['cell'],'nativeMeshHash':s['meshHash'],'fileSHA256':sha,'normalized_mesh_hash':h,'triangles':triCount,'vertices':len(allv),'weldedVertices':len(weld),'weldedEdges':len(ec),'closedManifold':True,'Euler':2,'stockTopBottomTrianglesExact':topBottom,'sourceFittedTriangleVertexComparisons':vertsExact,'UVTriangleVertexComparisons':uvTests})
assert len(out)>=1 and len({r['fileSHA256'] for r in out})==len({r['normalized_mesh_hash'] for r in out})==len(out)
(P/'whole-owner-independent-validation.json').write_text(json.dumps({'models':out,'validatedActualWholeOwnerGLBs':len(out),'triangles':sum(r['triangles'] for r in out),'scope':'All published closed whole owner GLBs parsed independently, positive flat normals, no degenerates, source-fit positions exact, all upper/lower source triangles exact, welded edge incidence two and Euler two per hull. Preview materials only; no runtime mount.'},indent=2)+'\n');print('all closed whole-owner GLB exact source and topology independent validation passed')
