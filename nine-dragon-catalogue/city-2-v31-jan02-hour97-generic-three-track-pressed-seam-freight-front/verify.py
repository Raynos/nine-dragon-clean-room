"""Independent GLB decoder and closed prefabricated panel / clear opening QA."""
import json,hashlib,struct,io
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
reports=[]
for f in sorted((P/'models').glob('*.glb')):
 b=f.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b);n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);raw=b[28+n:];assert len(raw)==g['buffers'][0]['byteLength'];assert not any('uri'in x for x in g['buffers']+g['images'])
 for x in ['edge-gate-yard','nine-dragon','raynos','sourcepin','src/','coords','sha256']:assert x not in json.dumps(g).lower()
 def a(i):
  x=g['accessors'][i];v=g['bufferViews'][x['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC2':2}[x['type']];t={5126:'<f4',5125:'<u4'}[x['componentType']];return np.frombuffer(raw,t,x['count']*c,v.get('byteOffset',0)+x.get('byteOffset',0)).reshape(-1,c)
 panels={};nfront=0;allP=[]
 for p in g['meshes'][0]['primitives']:
  at=p['attributes'];v=a(at['POSITION']);n=a(at['NORMAL']);uv=a(at['TEXCOORD_0']);c=a(at['COLOR_0']);ix=a(p['indices']).reshape(-1,3);assert ix.max()<len(v) and np.all(np.isfinite(v)) and np.all(np.isfinite(n)) and np.all(np.isfinite(uv)) and np.all((c>=0)&(c<=1));assert np.max(abs(np.linalg.norm(n,axis=1)-1))<.00001
  q=v[ix];geon=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);assert np.all(np.linalg.norm(geon,axis=1)>1e-10);role=p['extras']['partRole'];idx=p['extras']['panelIndex'];panels.setdefault(idx,[]).append(q);allP.append(q)
  if role=='front':nfront+=len(q);assert np.all(geon[:,2]<0) and q[:,:,2].min()>=-1e-7 and q[:,:,2].max()<=.03701
  else:assert role=='closure' and np.all(geon[:,2]>=-1e-7)
 cert=[]
 for i,rs in sorted(panels.items()):
  q=np.concatenate(rs);V=np.round(q.reshape(-1,3),6);_,ii=np.unique(V,axis=0,return_inverse=True);edges={}
  for t in ii.reshape(-1,3):
   for a0,b0 in zip(t,np.roll(t,-1)):
    k=(min(a0,b0),max(a0,b0));edges.setdefault(k,[0,0]);edges[k][0]+=1;edges[k][1]+=1 if a0<b0 else -1
  assert all(k==2 and v==0 for k,v in edges.values());vol=float(np.einsum('ij,ij->i',q[:,0],np.cross(q[:,1],q[:,2])).sum()/6);assert vol>0
  low=q.min((0,1));hi=q.max((0,1));cert.append({'panel':i,'triangles':len(q),'boundaryEdges':0,'nonmanifoldEdges':0,'positiveVolumeM3':vol,'bounds':[low.tolist(),hi.tolist()]})
 assert len(cert)==7
 # Three complete original neutral open track apertures, no geometric intrusion below header.
 for i in (1,3,5):
  q=cert[i]['bounds'];assert abs(q[1][0]-q[0][0]-3.1)<.00001 and abs(q[0][1]-3.35)<.00001
  assert abs(cert[i-1]['bounds'][1][0]-q[0][0])<.00001 and abs(cert[i+1]['bounds'][0][0]-q[1][0])<.00001
 allP=np.concatenate(allP);low=allP.min((0,1));hi=allP.max((0,1));assert np.max(abs(low))<.000001 and np.max(abs(hi-np.array([21.1,4.2,.16])))<.00001
 textures=[]
 for im in g['images']:
  v=g['bufferViews'][im['bufferView']];k=v.get('byteOffset',0);b0=raw[k:k+v['byteLength']];image=Image.open(io.BytesIO(b0));image.load();assert image.size==(384,384);textures.append({'size':[384,384],'sha256':sha(b0),'mime':im['mimeType']})
 assert len(textures)==9 and len(g['materials'])==3
 reports.append({'model':f.name,'sha256':sha(b),'allTriangles':len(allP),'explicitFrontTriangles':nfront,'independentClosedPanels':cert,'threeClearApertures':{'eachWidthM':3.1,'heightM':3.35},'completeBounds':[low.tolist(),hi.tolist()],'embeddedMaps':textures,'sourceNeutralMetadata':True})
(P/'independent-glb-qa.json').write_text(json.dumps(reports,indent=2)+'\n');print([(r['model'],r['allTriangles'],r['explicitFrontTriangles'])for r in reports])
