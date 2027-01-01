"""Spec-valid GLB preview cleanup only. Source/runtime candidate attributes untouched."""
import hashlib,json,struct,zipfile,sys
from pathlib import Path
import numpy as np
P=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parent)
R=P.parent/'recovery'
D=json.loads((P/'validation.json').read_text())
def sha(x):return hashlib.sha256(x).hexdigest()
def parse(b):
 ln,tag=struct.unpack_from('<I4s',b,12);j=json.loads(b[20:20+ln]);raw=b[28+ln:];A=[]
 for a in j['accessors']:
  view=j['bufferViews'][a['bufferView']];A.append(np.frombuffer(raw[view['byteOffset']:view['byteOffset']+view['byteLength']],dtype={5126:'<f4',5125:'<u4'}[a['componentType']]).copy().reshape(-1,{'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]))
 return j,A
def encode(j,aa):
 blob=bytearray()
 for i,a in enumerate(aa):
  off=len(blob);blob.extend(a.tobytes());v=j['bufferViews'][i];v['byteOffset']=off;v['byteLength']=len(a.tobytes());j['accessors'][i]['count']=len(a)
 j['buffers'][0]['byteLength']=len(blob);j['accessors'][0]['min']=aa[0].min(0).tolist();j['accessors'][0]['max']=aa[0].max(0).tolist()
 s=json.dumps(j,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
 return struct.pack('<4sII',b'glTF',2,28+len(s)+len(blob))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(blob),b'BIN\0')+blob
for k,r in enumerate(D['designs'],1):
 name=f'{k:02d}-{r["design"]}.glb';raw=P/name;arch=P/(name+'.zip')
 # build.py emits unsanitized raw geometry. Existing recovery raw applies in a repeat patch.
 if not raw.exists():raw=R/name
 old=raw.read_bytes();j,(V,N,C,I)=parse(old);idx=I.reshape(-1,3)
 origN=N.copy();LN=np.linalg.norm(N.astype(np.float64),axis=1);zero=LN<1e-8
 N[~zero]=(N[~zero].astype(np.float64)/LN[~zero,None]).astype(np.float32);N[zero]=[0,1,0]
 t=V.astype(np.float64)[idx];cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);area=np.linalg.norm(cross,axis=1);keep=area>1e-8
 t=t[keep];face=cross[keep]/area[keep,None];beforeidx=idx.copy();idx=idx[keep].copy()
 dots=(N[idx].astype(np.float64)*face[:,None]).sum(2);bad=(dots<=1e-6)|zero[idx]
 newv=[];newn=[];newc=[];memo={}
 for fi,ci in np.argwhere(bad):
   oi=int(idx[fi,ci]);n=face[fi].astype(np.float32);key=(oi,n.tobytes())
   if key not in memo:
    memo[key]=len(V)+len(newv);newv.append(V[oi]);newn.append(n);newc.append(C[oi])
   idx[fi,ci]=memo[key]
 if newv:
   V=np.concatenate([V,np.array(newv,np.float32)]);N=np.concatenate([N,np.array(newn,np.float32)]);C=np.concatenate([C,np.array(newc,np.float32)])
 idx=idx.astype('<u4').reshape(-1,1);b=encode(j,[V.astype('<f4'),N.astype('<f4'),C.astype('<f4'),idx])
 # Independent checks on actual encoded float positions and normal rows.
 j2,(v,n,c,ii)=parse(b);tri=ii.reshape(-1,3);q=v.astype(np.float64)[tri];qcross=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);qa=np.linalg.norm(qcross,axis=1);qd=(n[tri].astype(np.float64)*qcross[:,None]).sum(2)/qa[:,None]
 assert np.all(np.abs(np.linalg.norm(n.astype(np.float64),axis=1)-1)<2e-6)
 assert np.min(qa)>1e-8 and np.min(qd)>0 and np.array_equal(q,t)
 with zipfile.ZipFile(arch,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:z.writestr(name,b)
 with zipfile.ZipFile(arch) as z:assert z.read(name)==b and z.testzip() is None
 r['glb'].update(sha256=sha(b),meshVertices=len(v),meshTriangles=len(tri),topologySHA256=sha(ii.tobytes()),bytes=len(b),archive=arch.name,archiveSHA256=sha(arch.read_bytes()),archiveBytes=arch.stat().st_size,previewNormals={'originalNativeTriangleCount':len(beforeidx),'droppedDegeneratePreviewTriangles':int((~keep).sum()),'normalizedNonzeroNativeNormals':int((~zero).sum()),'zeroNativeNormalRows':int(zero.sum()),'faceNormalFallbackCorners':int(bad.sum()),'duplicatedPreviewVertices':len(newv),'minimumWindingNormalDot':float(qd.min()),'maxUnitLengthError':float(np.max(np.abs(np.linalg.norm(n.astype(np.float64),axis=1)-1))),'trianglePositionsExactExceptDroppedDegenerates':True,'nativeRuntimeUnchanged':True})
 if raw.parent==P:raw.rename(R/name)
 print(k,r['glb']['previewNormals'],flush=True)
(P/'validation.json').write_text(json.dumps(D,indent=2))
