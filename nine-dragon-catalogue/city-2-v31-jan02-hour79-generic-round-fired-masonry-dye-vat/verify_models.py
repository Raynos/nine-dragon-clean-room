"""Independent standard glTF 2.0 binary, numeric, material and geometric edge-parity checks."""
from pathlib import Path
import json,struct,hashlib,io,numpy as np,collections
from PIL import Image
D=Path(__file__).parent;M=json.loads((D/'manifest.json').read_text());report=[]
for item in M['models']:
 p=D/'models'/item['file'];raw=p.read_bytes();magic,v,n=struct.unpack_from('<III',raw);assert (magic,v,n)==(0x46546c67,2,len(raw));s,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a;doc=json.loads(raw[20:20+s]);b,k=struct.unpack_from('<II',raw,20+s);assert k==0x004e4942 and b+28+s==len(raw);data=raw[28+s:];assert doc['asset']['version']=='2.0' and doc['scenes'][0]['nodes']==[0] and len(doc['nodes'])==1 and doc['nodes'][0]['mesh']==0 and len(doc['meshes'])==1
 assert 'extras' not in json.dumps(doc).lower() and set(doc['nodes'][0])=={'mesh','name'} and set(doc['asset'])=={'version','generator'};assert set(item)=={'file','sha256','triangles','bytes','localBounds','materials'};assert len(doc['buffers'])==1 and 0<=len(data)-doc['buffers'][0]['byteLength']<=3;assert all('uri' not in x for x in doc['buffers']+doc['images'])
 def view(i):v=doc['bufferViews'][i];a=v.get('byteOffset',0);b=a+v['byteLength'];assert 0<=a<=b<=len(data);return data[a:b]
 def accessor(i):a=doc['accessors'][i];q=np.frombuffer(view(a['bufferView']),dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1);assert q.shape[1]=={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']];return q
 total=0;mincos=1;pts=[];numverts=0;allTriangles=[];minuv=1e20
 for part in doc['meshes'][0]['primitives']:
  assert part['mode']==4;a=part['attributes'];assert set(a) in ({'POSITION','NORMAL','TEXCOORD_0'},{'POSITION','NORMAL','TEXCOORD_0','COLOR_0'});P,N,U=accessor(a['POSITION']),accessor(a['NORMAL']),accessor(a['TEXCOORD_0']);
  if 'COLOR_0' in a:
   C=accessor(a['COLOR_0']);assert len(C)==len(P) and np.isfinite(C).all()and C.min()>=0 and C.max()<=1
  I=accessor(part['indices']).reshape(-1,3);assert np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(U).all() and len(P)==len(N)==len(U) and I.max()<len(P);assert max(abs(np.linalg.norm(N,axis=1)-1))<2e-6
  q=P[I].astype('f8');n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);area=np.linalg.norm(n,axis=1);assert (area>1e-12).all();cos=(n[:,None,:]/area[:,None,None]*N[I]).sum(axis=-1);assert cos.min()>0;mincos=min(mincos,float(cos.min()));uv=U[I].astype(float);u,v=uv[:,1]-uv[:,0],uv[:,2]-uv[:,0];d=np.abs(u[:,0]*v[:,1]-u[:,1]*v[:,0]);assert d.min()>1e-12;minuv=min(minuv,float(d.min()));pts.append(P);allTriangles.append(q);total+=len(I);numverts+=len(P)
 images=[];texture_stats=[]
 for im in doc['images']:
  assert im['mimeType']=='image/png';x=Image.open(io.BytesIO(view(im['bufferView'])));x.load();assert x.mode=='RGB' and x.size in ((64,64),(96,96),(128,128),(192,192),(256,256));images.append(list(x.size));a=np.array(x,dtype=float)/255;seam=[float(np.abs(a[:,0]-a[:,-1]).mean()),float(np.abs(a[0]-a[-1]).mean())];interior=[float(np.abs(np.diff(a,axis=1)).mean()),float(np.abs(np.diff(a,axis=0)).mean())];assert max(seam)<.12;stats={'name':im['name'],'repeatHorizontalVerticalMean':seam,'adjacentInternalHorizontalVerticalMean':interior}
  if im['name'].endswith('-normal'):
   nn=a*2-1;err=float(np.max(np.abs(np.linalg.norm(nn,axis=2)-1)));assert err<.015;stats['normalDecodeMaxUnitError']=err
  if im['name'].endswith('-orm'):
   assert a[:,:,0].min()>=.70 and a[:,:,1].min()>=.07 and a[:,:,2].max()<=1;stats['occlusionMin']=float(a[:,:,0].min());stats['roughnessRange']=[float(a[:,:,1].min()),float(a[:,:,1].max())];stats['metallicRange']=[float(a[:,:,2].min()),float(a[:,:,2].max())]
  texture_stats.append(stats)
 for ma in doc['materials']:
  q=ma['pbrMetallicRoughness'];assert ma['doubleSided'] is False and q['metallicRoughnessTexture']['index']==ma['occlusionTexture']['index'] and q['baseColorTexture']['index']!=ma['normalTexture']['index'];assert q['metallicFactor']==q['roughnessFactor']==1
  for role,i in [('base',q['baseColorTexture']['index']),('normal',ma['normalTexture']['index']),('orm',q['metallicRoughnessTexture']['index'])]:assert doc['images'][doc['textures'][i]['source']]['name'].endswith('-'+role)
 A=np.concatenate(pts);bounds=[A.min(0).tolist(),A.max(0).tolist()];assert np.array_equal(np.array(bounds),np.array(item['localBounds']));hash=hashlib.sha256(raw).hexdigest();assert hash==item['sha256'] and total==item['triangles'] and len(raw)==item['bytes'] and len(doc['materials'])==item['materials'];Q=np.rint(np.concatenate(allTriangles)*1e5).astype('i8');edges=collections.Counter()
 for tri in Q:
  for i in range(3):a0=tuple(tri[i]);a1=tuple(tri[(i+1)%3]);ifzero=a0==a1;assert not ifzero;edges[tuple(sorted((a0,a1)))]+=1
 odd=sum(v%2 for v in edges.values());assert odd==0,(p.name,'unpaired geometric edge parity at 1e-5m',odd)
 report.append(dict(file=p.name,sha256=hash,triangles=total,vertices=numverts,textureDimensions=images,textureQA=texture_stats,normalMinimumFaceCornerDot=mincos,minimumAbsoluteUVTriangleDeterminant=minuv,geometricEdgeParityOddAt1e5m=odd,bytes=len(raw),validIndices=True,finiteAttributes=True,noEmbeddedExternalReferences=True,geometricEdgeParityAllEven=True));print(p.name,total,mincos,'odd edges',odd)
record={'format':'glTF 2.0','scope':'Independent standard embedded PBR binary validation including geometric edge pairing, not global nonintersecting manifold, source fit or game integration.','designCount':len(report),'triangleTotal':sum(x['triangles']for x in report),'byteTotal':sum(x['bytes']for x in report),'validStandardEmbeddedTextures':True,'models':report};assert record['designCount']==M['distinctDesignFamilies'] and record['triangleTotal']==M['triangles'] and record['byteTotal']==M['bytes'] and len({x['sha256']for x in report})==len(report);(D/'validation.json').write_text(json.dumps(record,indent=2)+'\n');print('PASS',record['designCount'],record['triangleTotal'],record['byteTotal'])
