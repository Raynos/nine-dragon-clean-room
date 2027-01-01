"""Independent binary glTF structural validation and full stock envelope / cap check."""
from pathlib import Path
import numpy as np,json,struct,io,hashlib,collections
from PIL import Image
P=Path(__file__).resolve().parent; manifest=json.loads((P/'manifest.json').read_text());result=[]
for r in manifest['models']:
 raw=(P/r['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==r['sha256']
 magic,version,length=struct.unpack_from('<III',raw);assert (magic,version,length)==(0x46546c67,2,len(raw));ln,jkind=struct.unpack_from('<II',raw,12);assert jkind==0x4e4f534a;j=json.loads(raw[20:20+ln]);bn,bk=struct.unpack_from('<II',raw,20+ln);assert bk==0x004e4942 and bn==j['buffers'][0]['byteLength'];data=raw[28+ln:];assert len(data)==bn
 assert 'extras' not in str(j).lower();assert all('uri'not in im for im in j['images'])
 def bview(i):
  b=j['bufferViews'][i];return data[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']]
 def unpack(i):
  a=j['accessors'][i];dtype={5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];z=np.frombuffer(bview(a['bufferView']),dtype=dtype);assert len(z)==a['count']*k;return z.reshape(-1,k)if k>1 else z
 for im in j['images']:
  pic=Image.open(io.BytesIO(bview(im['bufferView'])));pic.load();assert pic.size==(96,96) and pic.mode=='RGB'
 comps=[]
 for n,md,component in zip(j['nodes'],j['meshes'],r['components']):
  verts=[];triangles=0;edges=collections.Counter();cap=np.zeros(2);actual_vol=0.;worst=1.;minarea=float('inf');inside_depth=[]
  lo,hi=np.array(component['localBounds']);bb=hi-lo
  assert n['translation']==component['translation']
  for prim in md['primitives']:
   at=prim['attributes'];p=unpack(at['POSITION']).astype(float);nor=unpack(at['NORMAL']).astype(float);uv=unpack(at['TEXCOORD_0']);color=unpack(at['COLOR_0']);assert np.isfinite(color).all()and(color>=0).all()and(color<=1).all();idx=unpack(prim['indices']).reshape(-1,3);triangles+=len(idx)
   assert np.isfinite(p).all()and np.isfinite(nor).all()and np.isfinite(uv).all()and idx.max()<len(p)and idx.min()>=0;assert np.max(abs(np.linalg.norm(nor,axis=1)-1))<1e-6
   assert (p>=lo-1e-6).all()and(p<=hi+1e-6).all();verts.extend(p)
   t=p[idx];c=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar2=np.linalg.norm(c,axis=1);assert (ar2>1e-8).all();minarea=min(minarea,ar2.min()/2);u=c/ar2[:,None];dots=(u[:,None,:]*nor[idx]).sum(axis=-1);worst=min(worst,dots.min());assert dots.min()>.35
   for ci,y in enumerate((lo[1],hi[1])):
    k=(abs(t[:,:,1]-y)<1e-6).all(axis=1);assert ((u[k,1]*(2*ci-1))>.999).all();cap[ci]+=ar2[k].sum()/2
   actual_vol+=(t[:,0]*np.cross(t[:,1],t[:,2])).sum()/6
   key=np.round(t*1e6).astype(np.int64)
   for tr in key:
    pts=tuple(map(tuple,tr));assert len(set(pts))==3
    for i in range(3):edges[tuple(sorted((pts[i],pts[(i+1)%3])))]+=1
  bad=sum(z!=2 for z in edges.values());assert bad==0,(r['family'],component['name'],bad,list(collections.Counter(edges.values()).items()))
  vv=np.array(verts);assert np.allclose(vv.min(0),lo,atol=1e-6)and np.allclose(vv.max(0),hi,atol=1e-6);assert np.max(abs(cap-bb[0]*bb[2]))<1e-4,(cap,bb)
  boxvol=bb.prod();assert 0<actual_vol<boxvol*.999
  comps.append({'name':n['name'],'triangles':triangles,'exactLocalOBB':bb.tolist(),'capsFullAreaM2':cap.tolist(),'weldedEdgesMultiplicity2':len(edges),'minFaceCornerNormalDot':float(worst),'minTriangleAreaM2':float(minarea),'closedVolumeM3':float(actual_vol),'originalSolidEnvelopeM3':float(boxvol),'inwardReliefVolumePercent':float((1-actual_vol/boxvol)*100)})
 assert sum(c['triangles']for c in comps)==r['triangles']
 result.append({'family':r['family'],'sha256':r['sha256'],'components':comps,'triangles':r['triangles'],'embeddedPBRImages':len(j['images']),'validation':'PASS'})
 print(r['family'],r['triangles'],[round(c['inwardReliefVolumePercent'],2)for c in comps])
(P/'geometry-validation.json').write_text(json.dumps({'scope':'Independent binary glTF validation: exact local closed structural envelope and full top/bottom caps; not source placement, integration, or gameplay.', 'models':result},indent=2)+'\n')
