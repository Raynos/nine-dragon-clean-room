"""Independent GLB binary reader and manifold/volume validation; no game data."""
import pathlib,json,struct,hashlib,collections,io,numpy as np
from PIL import Image
D=pathlib.Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(file):
 raw=file.read_bytes();l=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+l]);b=raw[28+l:];assert raw[:4]==b'glTF' and d['asset']['version']=='2.0'
 def ac(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.frombuffer(b,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 mats=[]
 for m in d['materials']:
  p=m['pbrMetallicRoughness'];im=[]
  for t in (p['baseColorTexture'],m['normalTexture']):
   iid=d['textures'][t['index']]['source'];v=d['bufferViews'][d['images'][iid]['bufferView']];off=v.get('byteOffset',0);a=b[off:off+v['byteLength']];img=Image.open(io.BytesIO(a)).convert('RGB');assert img.size in ((192,192),(384,384));im.append(np.asarray(img,np.float32)/255)
  mats.append({'name':m['name'],'color':im[0],'normal':im[1],'roughness':p['roughnessFactor'],'metallic':p['metallicFactor'],'mapSHA256':[sha(x.tobytes())for x in im]})
 parts=[]
 for p in d['meshes'][0]['primitives']:
  ix=ac(p['indices']).reshape(-1,3);P=ac(p['attributes']['POSITION']);N=ac(p['attributes']['NORMAL']);U=ac(p['attributes']['TEXCOORD_0']);assert ix.max()<len(P) and np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(U).all() and np.abs(np.linalg.norm(N,axis=1)-1).max()<1e-5
  parts.append({'p':P[ix].astype(float),'n':N[ix].astype(float),'uv':U[ix].astype(float),'material':mats[p['material']]})
 return raw,parts
def qa(m):
 raw,parts=load(D/'models'/m['file']);assert sha(raw)==m['sha256'];T=np.concatenate([q['p']for q in parts]);a=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=-1)*.5;assert len(T)==m['triangles'] and a.min()>1e-11
 edges=collections.defaultdict(list)
 for i,t in enumerate(np.round(T,6)):
  aa,bb,cc=map(tuple,t)
  for e in ((aa,bb),(bb,cc),(cc,aa)):edges[tuple(sorted(e))].append((i,e[0]<e[1]))
 bad=[k for k,l in edges.items() if len(l)!=2 or l[0][1]==l[1][1]];assert not bad,(m['role'],len(bad))
 parent=list(range(len(T)))
 def root(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 for l in edges.values():
  a0,b=l[0][0],l[1][0];parent[root(a0)]=root(b)
 groups=collections.defaultdict(list)
 for i in range(len(T)):groups[root(i)].append(i)
 vol=[]
 for ids in groups.values():
  p=T[ids]-T[ids[0],0];v=float(np.einsum('ij,ij->i',p[:,0],np.cross(p[:,1],p[:,2])).sum()/6);assert v>1e-11,(m['role'],v);vol.append(v)
 return {'role':m['role'],'file':m['file'],'sha256':sha(raw),'indexedTriangles':len(T),'closedComponents':len(groups),'positiveVolumesMinimumM3':min(vol),'minimumTriangleM2':float(a.min()),'allBoundaryEdgesExactlyTwoOpposite':True,'embeddedMaterialMapSHA256':{p['material']['name']:p['material']['mapSHA256']for p in parts}}
if __name__=='__main__':
 rows=[qa(m)for m in json.load(open(D/'generic-model-manifest.json'))['models']];(D/'independent-model-geometry-proof.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['role'],r['closedComponents'],r['indexedTriangles'])for r in rows])
