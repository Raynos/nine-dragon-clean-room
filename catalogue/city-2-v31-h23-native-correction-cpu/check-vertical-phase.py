"""Source-native vertical storey phase on the newly fitted mixed wall bank.
CPU float32 shader algebra proof, not a shader-pixel equivalence claim."""
import numpy as np,json,gzip,base64,sys,pathlib,collections
P=pathlib.Path(sys.argv[1]);data=json.load(gzip.open(P/'housing-phase-data.json.gz'));R=[]
rng=np.random.default_rng(5619);weights=rng.dirichlet(np.ones(3),64)
for s in data['cells']:
 r=s['replacement'];kind=s['paint']['as'];decode=lambda k,dt:np.frombuffer(base64.b64decode(r[k]),dtype=dt)
 local=decode('pos','<f4').reshape(-1,3).astype(float);p=(local.astype('f4')+np.array(s['at'],dtype=np.float32)).astype('float64')
 n=decode('nrm','i1').reshape(-1,4);idx=decode('idx','<u4').reshape(-1,3)
 pn=decode('parentNormal','i1').reshape(-1,4);pd=decode('reliefDepth','<f4')
 raw=n[:,3].astype('u1')%128;relief=(raw==16)[idx];assert np.all(relief==relief[:,:1])
 # Actual generated relief geometry supports exact original upright wall parent semantics.
 assert np.all(pn[raw==16,3]==127)
 assert np.all(pn[raw==16,1]==0)
 assert np.all(pn[raw!=16]==0) and np.all(pd[raw!=16]==0)
 stockPos=np.array(s['stock']['pos']).reshape(6,4,3);stockNrm=np.array(s['stock']['nrm']).reshape(6,4,4);depthError=[]
 for f in range(6):
  tag=(raw==16)&np.all(pn[:,:3]==stockNrm[f,0,:3],axis=1)
  if not tag.any():continue
  a,b,c=stockPos[f,:3];normal=np.cross(b-a,c-a);normal/=np.linalg.norm(normal);normal*=np.sign(normal@stockNrm[f,0,:3]);d0=-(local[tag]-a)@normal
  assert d0.min()>=-.0003;depthError.extend(np.abs(pd[tag]-np.maximum(d0,0)).tolist())
 assert len(depthError)==sum(raw==16) and max(depthError,default=0)<.0003
 y=p[idx][:,:,1]@weights.T; yf=y.astype('f4')
 if kind==80:
  truth=y/3.2; correct=yf/np.float32(3.2); old=yf/np.float32(3)-np.float32((16-64)/12)
 else:
  truth=y/3-(kind-64)/12;correct=yf/np.float32(3)-np.float32((kind-64)/12);old=yf/np.float32(3)-np.float32((16-64)/12)
 d=np.abs(truth-correct);margin=np.abs(np.round(truth)-truth)>3e-5
 mismatch=np.logical_and(np.floor(correct)!=np.floor(truth),margin)
 assert np.max(d)<4e-5 and not mismatch.any()
 oldmismatch=((np.floor(old)-np.floor(truth))!=0)&margin&relief[:,:1]
 R.append({'piece':s['piece'],'kind':kind,'samples':int(truth.size),'maxFloat32Error':float(d.max()),'strictStoreySamples':int(margin.sum()),'strictStoreyMismatches':int(mismatch.sum()),'oldRawKind16ReliefStoreyMismatchSamples':int(oldmismatch.sum()),'reliefSamples':int(relief[:,0].sum()*weights.shape[0]),'depthTaggedVertices':len(depthError),'maxDepthErrorM':max(depthError,default=0),'maxActualDepthM':float(pd.max(initial=0))})
S={'sourcePin':data['sourcePin'],'owners':len(R),'maxDepthErrorM':max(r['maxDepthErrorM'] for r in R),'depthTaggedVertices':sum(r['depthTaggedVertices'] for r in R),'maxActualDepthM':max(r['maxActualDepthM'] for r in R),'kinds':dict(collections.Counter(str(x['kind']) for x in R)),'oldRawKind16ReliefStoreyMismatchSamples':sum(r['oldRawKind16ReliefStoreyMismatchSamples'] for r in R),'samples':sum(r['samples'] for r in R),'strictStoreySamples':sum(r['strictStoreySamples'] for r in R),'strictStoreyMismatches':sum(r['strictStoreyMismatches'] for r in R),'maxFloat32Error':max(r['maxFloat32Error'] for r in R),'rows':R,'scope':'Actual source-native newly fitted relief triangles sampled; independent world-Y rule with original kind64–79 or kind80 backwall. Parent normal exact upright. CPU arithmetic proof only.'}
(P/'vertical-phase-receipt.json').write_text(json.dumps(S,indent=2)+'\n');print({k:v for k,v in S.items() if k!='rows'})
