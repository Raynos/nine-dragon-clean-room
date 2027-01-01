"""Independent archive, native address, and aperture fit validation."""
import zipfile,struct,json,gzip,hashlib,sys
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent;R=Path(sys.argv[1] if len(sys.argv)>1 else P.parent/'recovery')
def z(path):return json.load(gzip.open(path))
def sha(b):return hashlib.sha256(b).hexdigest()
def attr(m,n):a=m['attrs'][n];return np.asarray(a[3]).reshape(-1,a[0])
def faces(m):return np.asarray(m['index'],np.uint32).reshape(-1,3)
def glb(path,name):
 with zipfile.ZipFile(path) as Z:
  assert Z.namelist()==[name] and Z.testzip() is None
  b=Z.read(name)
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 j0,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON'
 j=json.loads(b[20:20+j0]);n,tag=struct.unpack_from('<I4s',b,20+j0);assert tag==b'BIN\0' and n==len(b)-28-j0
 data=b[28+j0:]
 out=[]
 for a in j['accessors']:
  v=j['bufferViews'][a['bufferView']];arr=np.frombuffer(data[v['byteOffset']:v['byteOffset']+v['byteLength']],dtype={5126:'<f4',5125:'<u4'}[a['componentType']])
  count={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']];assert len(arr)==count*a['count'];out.append(arr.reshape(-1,count))
 V,N,C,I=out
 assert np.isfinite(V).all() and np.isfinite(N).all() and np.isfinite(C).all() and I.max()<len(V) and len(I)%3==0
 assert np.max(np.linalg.norm(N,axis=1))<1.02 and np.min(C)>=0 and np.max(C)<=1.0001
 return b,j,V,N,C,I
D=json.loads((P/'validation.json').read_text());F=z(P/'placement-receipt.json.gz');old=z(R/'address-ledger.json.gz')
OLD={r['ordinal']:r for r in old};seen=set();checks=[];natives=0;panes=0
for i,r in enumerate(D['designs'],1):
 name=f'{i:02d}-{r["design"]}.glb';b,j,V,N,C,I=glb(P/r['glb']['archive'],name)
 assert sha(b)==r['glb']['sha256'] and sha((P/r['glb']['archive']).read_bytes())==r['glb']['archiveSHA256']
 assert len(V)==r['glb']['meshVertices'] and len(I)//3==r['glb']['meshTriangles'] and len(I)//3+r['glb']['previewNormals']['droppedDegeneratePreviewTriangles']==r['candidateTriangles']
 assert sha(I.tobytes())==r['glb']['topologySHA256']
 native=np.load(R/f'bank-{i}-render.npz');local=(native['candidateV']-np.array(j['nodes'][0]['translation'],dtype=np.float32)).astype(np.float64);sourceTriangles=local[native['candidateI']]
 cross=np.cross(sourceTriangles[:,1]-sourceTriangles[:,0],sourceTriangles[:,2]-sourceTriangles[:,0]);keep=np.linalg.norm(cross,axis=1)>1e-8
 triangles=V.astype(np.float64)[I.reshape(-1,3)];assert np.array_equal(triangles,sourceTriangles[keep])
 n=np.cross(triangles[:,1]-triangles[:,0],triangles[:,2]-triangles[:,0]);l=np.linalg.norm(n,axis=1);assert l.min()>1e-8
 assert np.max(np.abs(np.linalg.norm(N.astype(np.float64),axis=1)-1))<2e-6
 winding=(N[I.reshape(-1,3)].astype(np.float64)*n[:,None]).sum(2)/l[:,None];assert winding.min()>0
 B=z(R/f'bank-{i}.json.gz');X=z(P/f'{i:02d}-replacements.json.gz')
 repl={a['ordinal']:a for a in X['seatReplacements']}
 stock={a['ordinal']:a for a in B['rows']}
 listed=[x for x in F if x['ordinal'] in stock]
 assert len(listed)==r['records'] and len(repl)==r['fitted']
 for x in listed:
   idx=x['ordinal'];assert idx not in seen;seen.add(idx);a=stock[idx];o=OLD[idx]
   for k in ['at','turn','own','is','wide','way','air','tight','address','tile','frontId']:assert a[k]==o[k]==x[k]
   assert a['restHash']==x['restHash'] and a['paneHash']==x['paneHash']
   assert len(a['kept']['panes']['index'])==6;panes+=1;natives+=1
   if idx not in repl:assert x['status']=='held-tight' and a['tight'];continue
   m=repl[idx]['authoredMesh'];pts=attr(m,'position');theta=np.deg2rad(a['turn']);c,s=np.cos(theta),np.sin(theta);
   loc=(pts-a['at'])@np.array([[c,0,s],[0,1,0],[-s,0,c]])
   t=loc[faces(m)];w,h=a['wide']/2,a['height']/2;e=5e-5
   assert np.all(np.all(t[:,:,0]<=-w+e,axis=1)|np.all(t[:,:,0]>=w-e,axis=1)|np.all(t[:,:,1]<=-h+e,axis=1)|np.all(t[:,:,1]>=h-e,axis=1))
   stockloc=(attr(a['stockSeat'],'position')-a['at'])@np.array([[c,0,s],[0,1,0],[-s,0,c]])
   assert (loc.min(0)>=stockloc.min(0)-e).all() and (loc.max(0)<=stockloc.max(0)+e).all()
   layers=attr(a['stockSeat'],'aSurf')[faces(a['stockSeat'])[:,0],0];ids={k for k,s in enumerate(B['scan']) if s['id'] in repl[idx]['retainStockSeatScanIds']}
   native=np.isin(layers,list(ids));assert native.sum()==x['exactHewnAndMossTriangles']
   assert native.sum()+len(m['index'])//3==x['candidateSeatTriangles']
 checks.append({'cell':r['cell'],'model':name,'archiveSHA256':r['glb']['archiveSHA256'],'binarySHA256':r['glb']['sha256'],'trianglePositionAndWindingExactExceptPreviewDegenerates':True,'strictUnitNormalsAndPositiveWinding':True,'droppedPreviewDegenerates':int((~keep).sum()),'addressesComparedToHour9Ledger':len(listed),'newAuthoredSeats':len(repl),'stockHewnMossTrianglesExact':sum(x.get('exactHewnAndMossTriangles',0) for x in listed),'stockNonSeatPartsUnchanged':len(listed)})
assert len(seen)==218 and panes==218 and natives==218
assert len(set(x['binarySHA256'] for x in checks))==5
receipt={'source':D['source'],'distinctBinaryGLBs':5,'distinctTopologyHashes':len(set(x['glb']['topologySHA256'] for x in D['designs'])),'allStockRockLedgerExact':len(seen),'allOriginalPaneIdentities':panes,'allOriginalNonSeatParts':natives,'allNewAuthoredSeatTrianglesOutsideApertureAndInsideStockBounds':True,'checks':checks}
(P/'independent-validation.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
