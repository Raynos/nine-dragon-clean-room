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
 if role in ['limestone-workshop','glazed-apartment']:
  door,hov,d,w,h=(1.62,2.24,3.52,3.2,2.58) if role=='limestone-workshop' else (1.86,2.32,4.42,4.4,2.72)
  for x in np.linspace(-door/2+.045,door/2-.045,25):
   for y in np.linspace(.03,hov-.035,31):
    assert not ray_hit(T,np.array([x,y,.5]),np.array([x,y,-.45]));clear+=1
  for x in np.linspace(-w/2+.15,w/2-.15,41):
   for y in [.45,1.08,1.98]:
    if abs(x)>door/2+.15:
     assert ray_hit(T,np.array([x,y,.5]),np.array([x,y,-.45]));hit+=1
  for x in np.linspace(-door/2+.045,door/2-.045,17):
   assert ray_hit(T,np.array([x,(hov+h+.12)/2,.5]),np.array([x,(hov+h+.12)/2,-.45]));hit+=1
  for x in np.linspace(-w/2+.15,w/2-.15,21):
   for y in [.2,1.1,2.35]:
    assert ray_hit(T,np.array([x,y,-d-.25]),np.array([x,y,-d+.35]));hit+=1
 elif role=='transfer-stair':
  for k in range(2):
   x=.84 if k else -.84;y0=1.7 if k else 0;z0=-3.1 if k else 0;dz=.31 if k else -.31
   for j in range(10):
    y=y0+(j+1)*.17;z=z0+(j+.5)*dz
    for xx in np.linspace(x-.57,x+.57,9):
     assert ray_hit(T,np.array([xx,y+.07,z]),np.array([xx,y-.04,z]));hit+=1
     assert not ray_hit(T,np.array([xx,y+.12,z]),np.array([xx,y+.7,z]));clear+=1
  for zz in np.linspace(-4.5,-3.3,9):
   for xx in np.linspace(-1.45,1.45,9):assert ray_hit(T,np.array([xx,1.8,zz]),np.array([xx,1.6,zz]));hit+=1
  for zz in np.linspace(-4.6325,-.1675,20):
   # No visual slab filling the original outer perforated screen gaps.
   assert not ray_hit(T,np.array([-1.9,2.9,zz]),np.array([-1.65,2.9,zz]));clear+=1
 return dict(file=file.name,sha256=m['sha256'],triangles=len(T),closedOrientedComponents=len(groups),positiveVolumeMinimumM3=min(volumes),minTriangleAreaM2=float(areas.min()),allBoundaryEdgesExactlyTwoOpposite=True,actualClearOpeningProbes=clear,actualSolidHitProbes=hit,embeddedMaterials=[{k:v for k,v in x['material'].items()if k not in ('color','normal')}for x in parts])
if __name__=='__main__':
 rows=[qa(D/'models'/m['file'],m)for m in json.load(open(D/'generic-model-manifest.json'))['models']];(D/'independent-model-geometry-proof.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['closedOrientedComponents'],r['actualClearOpeningProbes'],r['actualSolidHitProbes'])for r in rows])
