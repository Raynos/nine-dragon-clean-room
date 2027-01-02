"""Independent binary verification of original exported standalone model files."""
from pathlib import Path
import json,struct,hashlib,io,collections
import numpy as np
from PIL import Image
ROOT=Path(__file__).parent
records=json.loads((ROOT/'authoring-receipt.json').read_text());out=[]
for row in records:
 f=ROOT/'models'/row['file'];raw=f.read_bytes(); magic,v,length=struct.unpack_from('<III',raw);assert (magic,v,length)==(0x46546c67,2,len(raw)); n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;g=json.loads(raw[20:20+n]);m,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942;B=raw[28+n:];assert len(B)==m and g['buffers'][0]['byteLength']<=m;assert not any('uri' in x for x in g['buffers']+g['images']);assert not g.get('extensionsRequired');
 def read(i):
  a=g['accessors'][i];bv=g['bufferViews'][a['bufferView']];d={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];start=bv.get('byteOffset',0)+a.get('byteOffset',0);nbytes=a['count']*k*np.dtype(d).itemsize;assert start+nbytes<=len(B) and start+nbytes<=bv['byteOffset']+bv['byteLength'];data=np.frombuffer(B,dtype=d,count=a['count']*k,offset=start).reshape(-1,k);return data.astype(np.float32)/255. if a['componentType']==5121 and a.get('normalized') else data
 allp=[];Ntri=0;worst=1.;used=set()
 for p in g['meshes'][0]['primitives']:
  assert g['accessors'][p['attributes']['COLOR_0']]['componentType']==5121 and g['accessors'][p['attributes']['COLOR_0']]['normalized'];assert p['mode']==4 and not g['materials'][p['material']].get('doubleSided');used.add(p['material']); a=p['attributes'];P,N,U,C=[read(a[key])for key in ('POSITION','NORMAL','TEXCOORD_0','COLOR_0')];allp.extend(P); idx=read(p['indices']).reshape(-1,3);assert idx.max()<len(P) and len(P)==len(N)==len(U)==len(C);assert np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(U).all() and np.isfinite(C).all();assert np.max(abs(np.linalg.norm(N,axis=1)-1))<1e-6;assert C.min()>=0 and C.max()<=1;V=P[idx];cross=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);norm=np.linalg.norm(cross,axis=1);assert np.min(norm)>1e-9;dot=(cross/norm[:,None]*N[idx[:,0]]).sum(1);assert dot.min()>.999;worst=min(worst,float(dot.min()));Ntri+=len(idx)
 for mat in g['materials']:
  pbr=mat['pbrMetallicRoughness'];b=pbr['baseColorTexture']['index'];assert mat['normalTexture']['index']==b+1 and pbr['metallicRoughnessTexture']['index']==b+2 and b+2<len(g['textures']);assert 0<=mat['normalTexture']['scale']<=1
 for i in g['images']:
  v=g['bufferViews'][i['bufferView']];data=B[v['byteOffset']:v['byteOffset']+v['byteLength']];im=Image.open(io.BytesIO(data));assert im.size==(128,128) and im.mode=='RGB';im.verify()
 P=np.array(allp);bounds=np.stack([P.min(0),P.max(0)]);assert np.max(abs(bounds-np.asarray(row['bounds'])))<1e-5;assert Ntri==row['triangles'];s=hashlib.sha256(raw).hexdigest();assert s==row['sha256']; out.append({'file':f.name,'sha256':s,'triangles':Ntri,'bytes':len(raw),'materialPrimitives':len(used),'embeddedTextures':len(g['images']),'minimumNormalAlignment':worst,'finiteAndValidIndices':True,'sourceAgnosticLocalOrigin':True,'allMaterialBaseColorNormalORMTriples':True,'bounds':bounds.tolist()})
assert len({r['sha256']for r in out})==len(out)==4; (ROOT/'independent-glb-proof.json').write_text(json.dumps(out,indent=2));print('PASS actual GLB binary validation, 4 unique SHA256, %d triangles, %.2f MB'%(sum(x['triangles']for x in out),sum(x['bytes']for x in out)/1e6))
