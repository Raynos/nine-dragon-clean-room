"""Actual generic binary UV metric/degeneracy check, no original game data."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).parent;M=json.loads((D/'generic-model-manifest.json').read_text());rows=[]
for r in M['models']:
 raw=(D/'models'/r['model']).read_bytes();assert hashlib.sha256(raw).hexdigest()==r['sha256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln]
 def a(i):
  ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];c={'VEC3':3,'VEC2':2,'SCALAR':1}[ac['type']];return np.frombuffer(b,dtype={5126:'<f4',5125:'<u4'}[ac['componentType']],count=ac['count']*c,offset=v.get('byteOffset',0)+ac.get('byteOffset',0)).reshape(-1,c)
 ratio=[];orient=[];shared=set()
 for node in j['nodes']:
  q=j['meshes'][node['mesh']]['primitives'][0];attr=q['attributes'];A=np.array(node['matrix']).reshape(4,4).T;P=a(attr['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];U=a(attr['TEXCOORD_0']).astype('f8');I=a(q['indices']).reshape(-1,3);v=P[I];u=U[I];ar=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1);du=u[:,1]-u[:,0];dv=u[:,2]-u[:,0];s=du[:,0]*dv[:,1]-du[:,1]*dv[:,0];ratio.extend(abs(s)/ar);orient.extend(np.sign(s));shared.add((attr['POSITION'],attr['NORMAL'],q['indices']))
 rr=np.array(ratio);oo=np.array(orient);assert len(rr)==r['actualInstanceTriangleCount'];assert np.count_nonzero(rr<1e-8)==0 and rr.min()>.10 and rr.max()<1.7
 # Each face uses direction-correct UV, no mirroring; source-independent.
 assert np.all(oo>0)
 rows.append({'model':r['model'],'SHA256':r['sha256'],'actualTriangles':len(rr),'sharedGeometryAccessorTuples':len(shared),'actualPerNodeUVPrimitives':len(j['nodes']),'UVAreaToActualPhysicalAreaMinMedianMax':list(map(float,[rr.min(),np.median(rr),rr.max()])),'zeroDegenerateUVTriangle':True,'consistentPositiveUVOrientation':True});print(r['model'],rr.min(),rr.max(),len(shared),flush=True)
(D/'independent-actual-metre-planar-UV-QA.json').write_text(json.dumps({'scope':'Actual independently authored generic binary metric UV checks. Every triangle projected onto dominant physical face plane, no original game coordinates or source data.','modelCount':len(rows),'models':rows},indent=2)+'\n')
