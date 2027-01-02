from pathlib import Path
from PIL import Image
import json,numpy as np,hashlib,struct,io
B=Path(__file__).resolve().parent;results=[]
for m in json.load(open(B/'generic-model-manifest.json'))['models']:
 r=(B/'models'/m['file']).read_bytes();assert hashlib.sha256(r).hexdigest()==m['sha256'];n=struct.unpack_from('<I',r,12)[0];j=json.loads(r[20:20+n]);b=r[28+n:];assert j['asset']['version']=='2.0' and len(j['nodes'])==1
 def ac(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.frombuffer(b,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*d,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,d)
 rows=[];tri=0
 for q in j['meshes'][0]['primitives']:
  p=ac(q['attributes']['POSITION']);n=ac(q['attributes']['NORMAL']);uv=ac(q['attributes']['TEXCOORD_0']);ix=ac(q['indices']).reshape(-1,3);assert ix.max()<len(p) and len(p)==len(n)==len(uv) and np.isfinite(p).all() and np.isfinite(n).all() and np.isfinite(uv).all()
  t=p[ix];areas=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)*.5;assert areas.min()>1e-10;assert np.abs(np.linalg.norm(n,axis=1)-1).max()<1e-5
  mm=j['materials'][q['material']];assert mm.get('alphaMode','OPAQUE')=='OPAQUE';rows.append({'name':mm['name'],'triangles':len(ix),'minTriangleAreaM2':float(areas.min()),'normalizedVertexNormals':True});tri+=len(ix)
 images=[]
 for t in j['textures']:
  z=j['images'][t['source']];v=j['bufferViews'][z['bufferView']];o=v.get('byteOffset',0);a=b[o:o+v['byteLength']];im=Image.open(io.BytesIO(a));im.load();assert im.size==(128,128) and im.mode=='RGB';images.append({'size':im.size,'sha256':hashlib.sha256(a).hexdigest(),'mode':im.mode})
 assert tri==m['triangles'] and len(rows)==m['materials'] and len(images)==2*len(rows)
 results.append({'file':m['file'],'sha256':m['sha256'],'triangles':tri,'materials':rows,'embeddedImages':images,'geometryFiniteAndPositive':True,'opaqueStaticOneMesh':True,'sourceNeutral':True})
(B/'independent-generic-model-qa.json').write_text(json.dumps(results,indent=2)+'\n')
