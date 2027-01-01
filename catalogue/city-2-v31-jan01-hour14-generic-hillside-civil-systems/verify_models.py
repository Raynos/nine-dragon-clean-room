"""Independent checks for standalone standard glTF 2.0 binary art objects."""
from pathlib import Path
import json,struct,hashlib,io,numpy as np
from PIL import Image
D=Path(__file__).parent;M=json.loads((D/'manifest.json').read_text());report=[]
for item in M['models']:
 p=D/'models'/item['file'];raw=p.read_bytes();magic,v,n=struct.unpack_from('<III',raw);assert (magic,v,n)==(0x46546c67,2,len(raw));s,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a;doc=json.loads(raw[20:20+s]);b,k=struct.unpack_from('<II',raw,20+s);assert k==0x004e4942 and b+28+s==len(raw);data=raw[28+s:];assert doc['asset']['version']=='2.0' and doc['scenes'][0]['nodes']==[0] and len(doc['nodes'])==1 and doc['nodes'][0]['mesh']==0 and len(doc['meshes'])==1
 assert 'extras' not in json.dumps(doc).lower() and set(doc['nodes'][0])=={'mesh','name'} and set(doc['asset'])=={'version','generator'};assert set(item)=={'file','sha256','triangles','bytes','localBounds','materials'}
 def view(i):v=doc['bufferViews'][i];a=v.get('byteOffset',0);b=a+v['byteLength'];assert 0<=a<=b<=len(data);return data[a:b]
 def accessor(i):a=doc['accessors'][i];q=np.frombuffer(view(a['bufferView']),dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1);return q
 total=0;mincos=1;pts=[];numverts=0
 for part in doc['meshes'][0]['primitives']:
  assert part['mode']==4;a=part['attributes'];assert set(a)=={'POSITION','NORMAL','TEXCOORD_0'};P,N,U=accessor(a['POSITION']),accessor(a['NORMAL']),accessor(a['TEXCOORD_0']);I=accessor(part['indices']).reshape(-1,3);assert np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(U).all() and len(P)==len(N)==len(U) and I.max()<len(P);assert max(abs(np.linalg.norm(N,axis=1)-1))<2e-6
  q=P[I].astype('f8');n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);area=np.linalg.norm(n,axis=1);assert (area>1e-12).all();cos=(n[:,None,:]/area[:,None,None]*N[I]).sum(axis=-1);assert cos.min()>0;mincos=min(mincos,float(cos.min()));pts.append(P);total+=len(I);numverts+=len(P)
 images=[]
 for im in doc['images']:
  assert im['mimeType']=='image/png';x=Image.open(io.BytesIO(view(im['bufferView'])));x.load();assert x.mode=='RGB' and x.size in[(64,64),(256,512),(384,288)];images.append(list(x.size))
 A=np.concatenate(pts);bounds=[A.min(0).tolist(),A.max(0).tolist()];assert np.array_equal(np.array(bounds),np.array(item['localBounds']));hash=hashlib.sha256(raw).hexdigest();assert hash==item['sha256'] and total==item['triangles'] and len(raw)==item['bytes'] and len(doc['materials'])==item['materials'];report.append(dict(file=p.name,sha256=hash,triangles=total,vertices=numverts,textureDimensions=images,normalMinimumFaceCornerDot=mincos,bytes=len(raw),validIndices=True,finiteAttributes=True,noEmbeddedExternalReferences=True));print(p.name,total,mincos)
record={'format':'glTF 2.0','designCount':len(report),'triangleTotal':sum(x['triangles']for x in report),'byteTotal':sum(x['bytes']for x in report),'validStandardEmbeddedTextures':True,'models':report};assert record['designCount']==M['distinctDesignFamilies'] and record['triangleTotal']==M['triangles'] and record['byteTotal']==M['bytes'] and len({x['sha256']for x in report})==len(report);(D/'validation.json').write_text(json.dumps(record,indent=2)+'\n');print('PASS',record['designCount'],record['triangleTotal'],record['byteTotal'])
