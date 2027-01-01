"""Independent generic standard GLB validation from actual file bytes only."""
from pathlib import Path
import argparse,collections,hashlib,json,struct
import numpy as np

def model(path):
 b=path.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';d=json.loads(b[20:20+n]);m,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\0' and m+28+n==len(b);bin=b[28+n:];assert len(d['nodes'])==len(d['meshes'])==1;assert not d.get('extras') and not d.get('extensionsRequired');assert all('uri' not in a for a in d['buffers']+d.get('images',[]));assert not d.get('images') and 'extras'not in d['meshes'][0]and 'extras'not in d['nodes'][0];assert not any(x in d['nodes'][0] for x in('matrix','rotation','translation','scale'))
 def ac(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4'}[a['componentType']]);nn={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);size=a['count']*nn*dt.itemsize;assert off+size<=v.get('byteOffset',0)+v['byteLength']<=len(bin);return np.frombuffer(bin,dt,count=a['count']*nn,offset=off).reshape(-1,nn)
 G=hashlib.sha256();ts=[];ns=[];material=[]
 for p in d['meshes'][0]['primitives']:
  assert p['mode']==4;xyz=ac(p['attributes']['POSITION']);normal=ac(p['attributes']['NORMAL']);uv=ac(p['attributes']['TEXCOORD_0']);idx=ac(p['indices']).reshape(-1,3);assert np.isfinite(xyz).all()and np.isfinite(normal).all()and np.isfinite(uv).all();assert len(xyz)==len(normal)==len(uv)and idx.min()>=0and idx.max()<len(xyz);assert np.all((uv>=0)&(uv<=1));assert np.max(abs(np.linalg.norm(normal,axis=1)-1))<1e-5;G.update(xyz.astype('<f4').tobytes());G.update(idx.astype('<u4').tobytes());ts.append(xyz[idx]);ns.append(normal[idx]);material.append(d['materials'][p['material']]['name'])
 T=np.concatenate(ts).astype('f8');N=np.concatenate(ns).astype('f8');cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);assert np.all(np.einsum('ij,ij->i',cross,N.mean(1))>0);lo=T.min(axis=(0,1));hi=T.max(axis=(0,1));dims=hi-lo;assert(dims>0).all();E=collections.Counter();V=set();vol=0.
 for tri in T:
  q=[tuple(np.round(p,6))for p in tri];assert len(set(q))==3;V.update(q)
  for i,j in ((0,1),(1,2),(2,0)):E[tuple(sorted((q[i],q[j])))]+=1
  vol+=np.dot(tri[0],np.cross(tri[1],tri[2]))/6
 assert all(v==2 for v in E.values())and len(V)-len(E)+len(T)==2 and 0<vol<np.prod(dims)
 # Complete undeformed bounding planes are independently checked by summing actual closed-mesh triangles on each plane.
 planes=[]
 for axis in range(3):
  for sign,coordinate in((-1,lo[axis]),(1,hi[axis])):
   mask=np.max(abs(T[:,:,axis]-coordinate),axis=1)<1e-6
   ar=float(np.linalg.norm(cross[mask],axis=1).sum()*.5);target=float(np.prod(np.delete(dims,axis)))
   if abs(ar-target)<1e-5:planes.append({'axis':axis,'sign':sign,'areaM2':ar})
 assert len(planes)>=2
 return {'file':path.name,'standardGLBBytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'geometrySHA256':G.hexdigest(),'indexedTriangles':len(T),'weldedVertices':len(V),'closedWatertightTopology':True,'normalsOutwardUnit':True,'localBoundsM':[lo.tolist(),hi.tolist()],'volumeRetainedFraction':float(vol/np.prod(dims)),'protectedCompletePlanes':planes,'materialNames':material,'externalResourceURI':False,'embeddedImages':0,'extrasMetadata':False}

def main():
 a=argparse.ArgumentParser();a.add_argument('folder',type=Path,nargs='?',default=Path(__file__).parent/'models');a.add_argument('--output',type=Path);p=a.parse_args();r=[model(f)for f in sorted(p.folder.glob('*.glb'))];assert len(r)==5 and len({q['geometrySHA256']for q in r})==5 and len({q['sha256']for q in r})==5;j={'scope':'Standalone generic standard GLB bytes only; no source world identity, placement, runtime rendering or collision data.','canonicalDistinctDesigns':len(r),'totalTriangles':sum(q['indexedTriangles']for q in r),'totalStandardGLBBytes':sum(q['standardGLBBytes']for q in r),'models':r};s=json.dumps(j,indent=2);print(s);ifout=p.output
 if ifout:ifout.write_text(s+'\n')
if __name__=='__main__':main()
