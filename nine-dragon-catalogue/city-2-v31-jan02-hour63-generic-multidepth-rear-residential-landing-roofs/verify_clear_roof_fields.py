"""Decoded GLB landing-field area coverage and vertical clearance sample check; no source route claim."""
from pathlib import Path
import json,struct,hashlib,numpy as np
R=Path(__file__).resolve().parent
out=[]
for r in json.loads((R/'component-and-aperture-datums.json').read_text()):
 p=R/'models'/r['file'];raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==r['sha256']
 n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def ac(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  z=np.frombuffer(B[v['byteOffset']:v['byteOffset']+v['byteLength']],{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']])
  return z.reshape(-1,3)if a['type']=='VEC3' else z
 T=np.concatenate([ac(q['attributes']['POSITION'])[ac(q['indices']).reshape(-1,3)]for q in g['meshes'][0]['primitives']]).astype('f8')
 P=T[:,0][:,[0,2]];U=T[:,1][:,[0,2]]-P;V=T[:,2][:,[0,2]]-P;det=U[:,0]*V[:,1]-U[:,1]*V[:,0];ok=abs(det)>1e-10
 area=0;fields=[]
 for f in r['clearRoofFields']:
  a,b,c,d,t,h=[f[x]for x in ('x0','x1','z0','z1','top','clearHeight')]
  tests=[];fail=[]
  for x in np.linspace(a,b,17):
   for z in np.linspace(c,d,17):
    W=np.array([x,z])-P;u=np.divide(W[:,0]*V[:,1]-W[:,1]*V[:,0],det,out=np.zeros(len(T)),where=ok);v=np.divide(U[:,0]*W[:,1]-U[:,1]*W[:,0],det,out=np.zeros(len(T)),where=ok)
    ht=T[:,0,1]+u*(T[:,1,1]-T[:,0,1])+v*(T[:,2,1]-T[:,0,1]);hits=ht[ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)]
    on=bool(np.any(abs(hits-t)<1e-5));above=hits[(hits>t+1e-5)&(hits<t+h-1e-5)];tests.append(on and len(above)==0)
    if not tests[-1]:fail.append(dict(x=float(x),z=float(z),supportAtDatum=on,obstructionYs=above.tolist()))
  ar=(b-a)*(d-c);area+=ar;fields.append(dict(localRoofField=f,localFieldArea=ar,actualVerticalCoverageAndClearanceTests=len(tests),failures=fail))
 out.append(dict(file=r['file'],sha256=r['sha256'],genericLocalClearRoofFieldAreaM2=area,fields=fields))
 print(p.name,area,sum(f['actualVerticalCoverageAndClearanceTests']for f in fields),sum(len(f['failures'])for f in fields),flush=True)
(R/'actual-clear-landing-roof-fields-proof.json').write_text(json.dumps(out,indent=2)+'\n');assert all(not x['failures'] for r in out for x in r['fields'])
