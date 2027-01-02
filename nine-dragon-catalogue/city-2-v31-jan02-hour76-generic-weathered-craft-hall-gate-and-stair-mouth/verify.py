from pathlib import Path
import json,struct,hashlib,collections,io,os,numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest()
def load(file):
 raw=file.read_bytes();l=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+l]);b=raw[28+l:]
 assert raw[:4]==b'glTF' and doc['asset']['version']=='2.0'
 def ac(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
  return np.frombuffer(b,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 mats=[]
 for m in doc['materials']:
  pbr=m['pbrMetallicRoughness'];im=[]
  for t in (pbr['baseColorTexture'],m['normalTexture']):
   imid=doc['textures'][t['index']]['source'];v=doc['bufferViews'][doc['images'][imid]['bufferView']];off=v.get('byteOffset',0);a=b[off:off+v['byteLength']];img=Image.open(io.BytesIO(a)).convert('RGB');assert img.size in ((192,192),(320,320),(384,384));im.append(np.asarray(img,np.float32)/255)
  mats.append({'name':m['name'],'color':im[0],'normal':im[1],'roughness':pbr['roughnessFactor'],'metallic':pbr['metallicFactor'],'mapSHA256':[sha(x.tobytes())for x in im]})
 parts=[]
 for p in doc['meshes'][0]['primitives']:
  ix=ac(p['indices']).reshape(-1,3);P=ac(p['attributes']['POSITION']);N=ac(p['attributes']['NORMAL']);U=ac(p['attributes']['TEXCOORD_0'])
  assert ix.max()<len(P) and np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(U).all() and np.abs(np.linalg.norm(N,axis=1)-1).max()<1e-5
  parts.append({'p':P[ix].astype(float),'n':N[ix].astype(float),'uv':U[ix].astype(float),'material':mats[p['material']]})
 return raw,parts
def ray_hit(T,a,b):
 # Exact segment-vs-triangle using Moller-Trumbore, array over triangles.
 d=b-a;e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(np.broadcast_to(d,e2.shape),e2);det=(e1*h).sum(1);valid=np.abs(det)>1e-10;f=np.where(valid,1/np.where(valid,det,1),0);s=a-T[:,0];u=f*(s*h).sum(1);q=np.cross(s,e1);v=f*(q*d).sum(1);t=f*(e2*q).sum(1)
 return bool((valid&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>=0)&(t<=1)).any())
def qa(file,m):
 raw,parts=load(file);assert sha(raw)==m['sha256'];T=np.concatenate([q['p']for q in parts]);areas=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=-1)*.5
 assert len(T)==m['triangles'] and areas.min()>1e-10
 edges=collections.defaultdict(list)
 for i,t in enumerate(np.round(T,6)):
  a,b,c=map(tuple,t)
  for e in ((a,b),(b,c),(c,a)):edges[tuple(sorted(e))].append((i,(e[0]<e[1])))
 assert not [(e,l)for e,l in edges.items() if len(l)!=2 or l[0][1]==l[1][1]]
 parents=list(range(len(T)))
 def root(i):
  while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
  return i
 for l in edges.values():
  a,b=root(l[0][0]),root(l[1][0]);parents[a]=b
 groups=collections.defaultdict(list)
 for i in range(len(T)):groups[root(i)].append(i)
 volumes=[]
 for ids in groups.values():
  p=T[ids]-T[ids[0],0];vol=float(np.einsum('ij,ij->i',p[:,0],np.cross(p[:,1],p[:,2])).sum()/6);assert vol>1e-10,(m['role'],vol);volumes.append(vol)
 role=m['role'];clear=hit=0
 # True through-openings and physical piece presence, not an image check.
 if role=='gate':
  for x in np.linspace(-1.88,1.88,31):
   for y in np.linspace(.06,2.90,23):assert not ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));clear+=1
  for x in [-2.175,2.175]:
   for y in np.linspace(.49,2.9,17):assert ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));hit+=1
  for x in np.linspace(-2.3,2.3,25):
   assert ray_hit(T,np.array([x,4.,-1.2]),np.array([x,4.,1.2]));hit+=1
 elif role=='mouth':
  for x in np.linspace(-.72,.72,21):
   for y in np.linspace(.06,2.46,23):assert not ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));clear+=1
  for x in [-.92,.92]:
   for y in np.linspace(.16,2.43,17):assert ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));hit+=1
  for x in np.linspace(-1.2,1.2,25):
   for y in np.linspace(3,7.7,9):assert ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));hit+=1
 elif role=='arch':
  for x in np.linspace(-2.94,2.94,31):
   for y in np.linspace(.06,4.37,23):assert not ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));clear+=1
  for x in [-3.2,3.2]:
   for y in np.linspace(.4,4.75,23):assert ray_hit(T,np.array([x,y,-1.2]),np.array([x,y,1.2]));hit+=1
  for x in np.linspace(-3.35,3.35,25):assert ray_hit(T,np.array([x,4.54,-1.2]),np.array([x,4.54,1.2]));hit+=1
 else:
  for i in range(11):
   z=(i+.5)*3.1/11
   for x in np.linspace(.75,3.35,11):assert ray_hit(T,np.array([x,.5,z]),np.array([x,-.09,z]));hit+=1
  for f in np.linspace(.08,.92,17):
   p=np.array([3.,-.33,0])*(1-f)+np.array([-2.3,-4.8,0])*f
   assert ray_hit(T,p+np.array([0,0,-.3]),p+np.array([0,0,.3]));hit+=1
 return dict(file=file.name,sha256=m['sha256'],triangles=len(T),closedOrientedComponents=len(groups),positiveVolumeMinimumM3=min(volumes),minTriangleAreaM2=float(areas.min()),allBoundaryEdgesExactlyTwoOpposite=True,actualClearOpeningProbes=clear,actualSolidHitProbes=hit,embeddedMaterials=[{k:v for k,v in x['material'].items()if k not in ('color','normal')}for x in parts])
if __name__=='__main__':
 rows=[qa(D/'models'/m['file'],m)for m in json.load(open(D/'generic-model-manifest.json'))['models']];(D/'independent-model-geometry-proof.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['closedOrientedComponents'],r['actualClearOpeningProbes'],r['actualSolidHitProbes'])for r in rows])
