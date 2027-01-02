"""Independent local-space binary contact and clear-opening rays. Not a source fit or structural load proof."""
import pathlib,json,struct,hashlib,numpy as np
R=pathlib.Path(__file__).resolve().parent
def tris(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def read(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];d={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];return np.frombuffer(B,dtype=d,count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']],offset=v['byteOffset']+a.get('byteOffset',0)).reshape(a['count'],-1)
 V=[];M=[]
 for p in g['meshes'][0]['primitives']:
  a=p['attributes'];i=read(p['indices']).reshape(-1,3);V.extend(read(a['POSITION'])[i]);M.extend([g['materials'][p['material']]['name']]*len(i))
 return np.asarray(V,float),np.asarray(M)
def hit(V,M,o,v):
 o=np.array(o,float);v=np.array(v,float);v/=np.linalg.norm(v)
 e1=V[:,1]-V[:,0];e2=V[:,2]-V[:,0];h=np.cross(np.broadcast_to(v,e2.shape),e2);det=(e1*h).sum(1);a=abs(det)>1e-8;f=np.divide(1,det,out=np.zeros_like(det),where=a);s=o-V[:,0];u=f*(s*h).sum(1);q=np.cross(s,e1);w=f*(q*v).sum(1);t=f*(e2*q).sum(1);ok=a&(u>1e-5)&(w>1e-5)&(u+w<1-1e-5)&(t>1e-5)
 if not ok.any():return None
 k=np.argmin(np.where(ok,t,np.inf));return {'distanceM':float(t[k]),'material':str(M[k]),'surface':(o+t[k]*v).tolist()}
tests=[
 [('clear main lower transfer gap',[.27,20.43,-30],[0,0,1],False),('clear upper gap',[.27,44.43,-30],[0,0,1],False),('solid lower crosshead',[.27,32.15,-30],[0,0,1],True),('solid left column',[-4.59,11.46,-30],[0,0,1],True)],
 [('solid glass front',[.34,4.7,30],[0,0,-1],True),('solid raised steel plinth',[.17,1.7,30],[0,0,-1],True),('closed roof',[.18,20,.5],[0,-1,0],True),('closed side glazing',[30,4.7,.6],[-1,0,0],True)],
 [('clear between fin planes',[-30,23.21,.15],[1,0,0],False),('deep broad fin solid',[-30,23.21,3.15],[1,0,0],True),('deep return solid',[30,23.21,3.15],[-1,0,0],True)],
 [('open lower-level portal',[2.25,9.32,30],[0,0,-1],False),('solid upper lintel',[2.25,16.15,30],[0,0,-1],True),('solid retaining wall',[-5.12,10.27,30],[0,0,-1],True),('solid upper column',[5.37,45.62,30],[0,0,-1],True)]
]
out=[]
for r,ts in zip(json.load(open(R/'authoring-receipt.json')),tests):
 p=R/'models'/r['file'];V,M=tris(p);rows=[]
 for name,o,v,expect in ts:
  result=hit(V,M,o,v);ok=(result is not None)==expect;rows.append({'test':name,'rayOrigin':o,'rayDirection':v,'expectedSolidContact':expect,'actual':result,'pass':ok})
  print(r['file'],name,ok,result)
 out.append({'file':r['file'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'results':rows,'allPassed':all(q['pass']for q in rows)})
(R/'local-binary-opening-proof.json').write_text(json.dumps(out,indent=2)+'\n');assert all(q['allPassed']for q in out)
