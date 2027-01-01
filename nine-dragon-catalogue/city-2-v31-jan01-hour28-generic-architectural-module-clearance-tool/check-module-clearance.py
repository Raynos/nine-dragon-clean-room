"""Generic static GLB module clearance preflight (geometry read-only).
A caller must independently obtain authentic original source physical/nominal
opening, route, fixture, emitter and contact authority. An empty result here
never authorizes source placement: this checks only explicitly supplied
protected oriented volumes, not source geometry, full collision/nav/emission,
view occlusion, original render behavior or physical structural support.
"""
from pathlib import Path
import argparse,json,struct,hashlib,numpy as np,math

def sha(b):return hashlib.sha256(b).hexdigest()
def matrix(n):
 if 'matrix'in n:return np.array(n['matrix'],float).reshape(4,4).T
 x,y,z,w=n.get('rotation',[0,0,0,1]);r=np.asarray([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]]);M=np.eye(4);M[:3,:3]=r@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
def mat(m):
 A=np.asarray(m,float);assert A.shape==(4,4) and np.isfinite(A).all()and np.allclose(A[3],[0,0,0,1],rtol=0,atol=1e-12) and np.linalg.det(A[:3,:3])>1e-12;return A
def run(path,spec):
 raw=Path(path).read_bytes();assert sha(raw)==spec['expectedGenericGLBSHA256'];magic,v,l,n,t=struct.unpack_from('<4sIII4s',raw);assert(magic,v,l,t)==(b'glTF',2,len(raw),b'JSON');j=json.loads(raw[20:20+n]);ln,t=struct.unpack_from('<I4s',raw,20+n);assert t==b'BIN\0';b=raw[28+n:28+n+ln];assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0] and not j.get('extensionsRequired');root=mat(spec['callerProvidedRootTransformRowMajor']);si=int(spec['genericSceneIndex']);assert 0<=si<len(j['scenes']);vols=spec['callerProtectedVolumes'];assert vols and isinstance(spec['callerAuthorityReceiptSHA256'],str)and len(spec['callerAuthorityReceiptSHA256'])==64;int(spec['callerAuthorityReceiptSHA256'],16)
 roles={v['semanticRole']for v in vols};assert len(set(v['id']for v in vols))==len(vols)
 req=set(spec['requiredCallerSemanticRoles']);assert req<=roles, sorted(req-roles)
 def arr(i):
  a=j['accessors'][i];assert 'sparse'not in a and 'bufferView'in a;v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0 and not v.get('extensions');typ={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];cc={'SCALAR':1,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);size=np.dtype(typ).itemsize;stride=v.get('byteStride',cc*size);return np.ndarray((a['count'],cc),dtype=typ,buffer=b,offset=off,strides=(stride,size)).copy()
 T=[];names=[];seen=set()
 def traverse(i,parent):
  assert i not in seen,'node referenced twice in selected scene';seen.add(i);node=j['nodes'][i];assert not node.get('extensions') and not node.get('skin');A=parent@mat(matrix(node));
  for k in node.get('children',[]):traverse(k,A)
  if 'mesh'not in node:return
  for p in j['meshes'][node['mesh']]['primitives']:
   assert p.get('mode',4)==4 and not p.get('extensions');a=p['attributes'];V=arr(a['POSITION']).astype(float);I=arr(p['indices']).reshape(-1,3)if 'indices'in p else np.arange(len(V)).reshape(-1,3);assert I.max()<len(V);W=V@A[:3,:3].T+A[:3,3];q=W[I];assert np.isfinite(q).all();T.append(q);names.extend([node.get('name',str(i))]*len(q))
 for i in j['scenes'][si]['nodes']:traverse(i,root)
 T=np.concatenate(T);names=np.array(names);out=[]
 for q in vols:
  A=mat(q['callerProvidedVolumeFrameRowMajor']);s=np.array(q['min'],float);e=np.array(q['max'],float);margin=np.asarray(q.get('clearanceLocalUnits',[0,0,0]),float);assert s.shape==e.shape==margin.shape==(3,) and np.isfinite(s).all() and np.isfinite(e).all() and np.isfinite(margin).all()and (e>s).all()and (margin>=0).all();s-=margin;e+=margin;inv=np.linalg.inv(A);P=T@inv[:3,:3].T+inv[:3,3];lo=P.min(1);hi=P.max(1)
  # Conservative AABB overlap rule: any potential touching volume holds;
  # numerical tolerance EXPANDS the caller protected volume, never relaxes.
  tol=1e-7;bad=np.all((hi>=s-tol)&(lo<=e+tol),axis=1);out.append({'callerProvidedVolumeID':q['id'],'semanticRole':q['semanticRole'],'actualPotentialTriangleBoundsOverlap':int(bad.sum()),'exampleArtNodeNames':sorted(set(names[bad].tolist()))[:24]})
 ok=all(q['actualPotentialTriangleBoundsOverlap']==0 for q in out);return {'scope':'Geometry ONLY conservative caller-provided oriented volume preflight. Does not establish caller source authority, source geometry, native runtime, collision/navigation, structural/fixture/emission identity, or in-game visibility. A zero result is NOT permission to install. Caller must independently prove every remaining source constraint.','actualGLBSHA256':sha(raw),'genericSceneIndex':si,'callerProvidedUnverifiedAuthorityReceiptSHA256':spec['callerAuthorityReceiptSHA256'],'actualIndexedTriangleCount':len(T),'actualProvidedProtectedVolumeCount':len(vols),'allProvidedVolumeBoundsClear':ok,'status':'PROVIDED_BOUNDS_ONLY_CLEAR_OTHER_SOURCE_PROOFS_REQUIRED'if ok else'HOLD_POTENTIAL_PROTECTED_VOLUME_CONTACT','worldCandidateBounds':[T.min((0,1)).tolist(),T.max((0,1)).tolist()],'volumes':out}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--glb',required=True);p.add_argument('--spec',required=True);p.add_argument('--output',required=True);a=p.parse_args();r=run(a.glb,json.load(open(a.spec)));Path(a.output).write_text(json.dumps(r,indent=2)+'\n');print(r['status'],r['actualIndexedTriangleCount'],r['actualProvidedProtectedVolumeCount']);raise SystemExit(0 if r['allProvidedVolumeBoundsClear']else 2)
