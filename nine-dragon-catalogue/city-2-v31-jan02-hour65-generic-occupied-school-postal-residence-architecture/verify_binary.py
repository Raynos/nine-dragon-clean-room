"""Independent decoded-binary validation of local source-neutral GLBs.
No original source state is loaded. Verifies each component, PBR image,
material primitive and actual local aperture ray through wall thickness."""
from pathlib import Path
from collections import Counter
import numpy as np,struct,json,hashlib,io
from PIL import Image
R=Path(__file__).resolve().parent
rows=json.load(open(R/'component-and-aperture-datums.json'))
receipts=[]
for rec in rows:
 p=R/'models'/rec['file'];raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==rec['sha256']
 magic,ver,size=struct.unpack_from('<4sII',raw);assert(magic,ver,size)==(b'glTF',2,len(raw))
 n,typ=struct.unpack_from('<I4s',raw,12);assert typ==b'JSON';g=json.loads(raw[20:20+n]);m,typ=struct.unpack_from('<I4s',raw,20+n);assert typ==b'BIN\0';B=raw[28+n:28+n+m];assert len(B)==m and m>=g['buffers'][0]['byteLength'] and m-g['buffers'][0]['byteLength']<4
 assert g['scenes'][0]['nodes']==[0] and g['nodes'][0]['mesh']==0 and len(g['meshes'])==1
 def view(i):
  v=g['bufferViews'][i];o=v['byteOffset'];size=v['byteLength'];assert o%4==0 and 0<=o<=o+size<=len(B);return B[o:o+size]
 def ac(i):
  a=g['accessors'][i];ct=a['componentType'];nn={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[ct]
  v=np.frombuffer(view(a['bufferView']),dtype).reshape(a['count'],nn);return v
 tris=[];parts={};verts=[];triangles=0
 for q in g['meshes'][0]['primitives']:
  assert q['mode']==4;a=q['attributes'];P=ac(a['POSITION']);N=ac(a['NORMAL']);U=ac(a['TEXCOORD_0']);C=ac(a['COLOR_0']);I=ac(q['indices']).reshape(-1,3)
  assert len(P)==len(N)==len(U)==len(C) and np.isfinite(P).all()and np.isfinite(N).all()and np.isfinite(U).all() and (I<len(P)).all()
  assert g['accessors'][a['COLOR_0']]['normalized'] and C.dtype==np.uint8 and C.min()>100
  assert np.max(abs(np.linalg.norm(N,axis=1)-1))<1e-5
  area=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);mag=np.linalg.norm(area,axis=1);assert np.min(mag)>1e-6
  assert np.min((area*N[I[:,0]]).sum(1)/mag)>.999
  mat=g['materials'][q['material']];name=mat['name'];parts[name]=(P,I);verts.append(P);tris.append(P[I]);triangles+=len(I)
  f=mat['pbrMetallicRoughness'];assert len(f['baseColorFactor'])==4 and f['baseColorFactor'][3]==1 and all(0<=c<=1 for c in f['baseColorFactor'])and 0<=f['metallicFactor']<=1 and 0<=f['roughnessFactor']<=1 and not mat['doubleSided']
 alltri=np.concatenate(tris);allp=np.concatenate(verts);assert triangles==rec['triangles'];assert np.allclose(allp.min(0),rec['bounds'][0],atol=1e-6)and np.allclose(allp.max(0),rec['bounds'][1],atol=1e-6)
 # Validate exact original embedded images, not author-side source bitmaps. Small
 # periodic seam mean must be bounded; synthetic row patterns have deliberate
 # material seams, so report edges rather than conceal finite texture difference.
 tex=[]
 for t in g['textures']:
  im=Image.open(io.BytesIO(view(g['images'][t['source']]['bufferView']))).convert('RGB');a=np.array(im,dtype='f4')/255
  x=float(np.abs(a[:,0]-a[:,-1]).mean());y=float(np.abs(a[0]-a[-1]).mean());assert x<.15 and y<.15,(p.name,x,y)
  tex.append(dict(image=g['images'][t['source']]['name'],size=im.size,seamMeanX=x,seamMeanY=y))
 # Author component datums describe independent local shell blocks. Decode each
 # contiguous component from actual binary indices and weld exact coordinates.
 vols=[];errors=[];duplicate=set();dups=0;cover=Counter()
 for c in rec['componentDatums']:
  P,I=parts[c['material']];start=c['vertexStart'];end=start+sum(c['faceSizes']);s=I[(I[:,0]>=start)&(I[:,0]<end)]
  assert len(s)==sum(k-2 for k in c['faceSizes']) and np.min(s)>=start and np.max(s)<end
  Q=np.round(P[s].astype('f8'),5);ed=Counter()
  for t in Q:
   a,b,d=(tuple(x)for x in t)
   for e in ((a,b),(b,d),(d,a)):ed[tuple(sorted(e))]+=1
  if any(v!=2 for v in ed.values()):errors.append((c['role'],'bad closed edge',start))
  # Translation-independent signed volume in double precision.
  T=Q-Q[0,0];vol=float(np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()/6)
  if vol<=1e-8:errors.append((c['role'],'nonpositive',vol))
  vols.append(vol);cover[c['material']]+=len(s)
  key=tuple(sorted(tuple(x)for t in Q for x in t))
  if key in duplicate:dups+=1;errors.append((c['role'],'duplicate complete component',start))
  duplicate.add(key)
 for mat,(_,I) in parts.items():assert cover[mat]==len(I)
 assert len(vols)==rec['components']
 # Actual depth witness. Start on physical wall plane +.005 inward to avoid
 # unrelated external balcony rails and check that true centre aperture is
 # empty until at least .18m, with an actual dark/pane plane shortly beyond.
 guardfail=[];depths=[]
 for r in rec['guards']:
  side,c,u,y,minimum=r['side'],r['plane'],r['u'],r['y'],r['minimumDepth']
  if side=='front':origin=np.array([u,y,c+.005]);direction=np.array([0,0,1.])
  if side=='rear':origin=np.array([u,y,c-.005]);direction=np.array([0,0,-1.])
  if side=='left':origin=np.array([c+.005,y,u]);direction=np.array([1.,0,0])
  if side=='right':origin=np.array([c-.005,y,u]);direction=np.array([-1.,0,0])
  E1=alltri[:,1]-alltri[:,0];E2=alltri[:,2]-alltri[:,0];H=np.cross(direction,E2);A=np.einsum('ij,ij->i',E1,H);valid=abs(A)>1e-8
  F=np.zeros_like(A);F[valid]=1./A[valid];S=origin-alltri[:,0];X=F*np.einsum('ij,ij->i',S,H);Q=np.cross(S,E1);Y=F*(Q@direction);T=F*np.einsum('ij,ij->i',E2,Q)
  hits=T[valid&(X>=-1e-7)&(Y>=-1e-7)&(X+Y<=1+1e-7)&(T>=0)]
  dep=float(hits.min()+.005)if len(hits)else None;depths.append(dep)
  if dep is None or dep<minimum-1e-5 or dep>(3.1 if r['tag']=='deep-bunk' else 1.55 if r['tag']=='deep-open-entry' else .53):guardfail.append((r,dep))
 result=dict(file=p.name,triangles=triangles,components=len(vols),minimumPositiveVolume=min(vols),duplicateWholeComponents=dups,componentFailures=errors,apertureRayChecks=len(depths),apertureRayFailures=guardfail,minimumApertureDepth=min(x for x in depths if x is not None),maxApertureDepth=max(x for x in depths if x is not None),embeddedTextures=tex,bytes=len(raw),sha256=rec['sha256'])
 receipts.append(result)
 print(p.name,'tris',triangles,'component failures',len(errors),'guards',len(depths),'failed',len(guardfail), 'min',min(x for x in depths if x is not None),flush=True)
 if errors:print(errors[:8])
 if guardfail:print(guardfail[:4])
(R/'actual-decoded-binary-quality-proof.json').write_text(json.dumps(receipts,indent=2)+'\n')
assert all(not r['componentFailures']and not r['apertureRayFailures']for r in receipts),'HOLD: exact binary component/guard failures'
