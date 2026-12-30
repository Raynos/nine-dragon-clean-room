"""Independent CPU first-hit native mesh/source aperture check for exact selected source subset and current new inspection eyes.
Not actual shader, no MSAA, no full city. All actual current native triangles from packed GPU input."""
import pathlib,sys,json,gzip,base64,collections,numpy as np,struct,subprocess,hashlib,os
from PIL import Image
P,M,W=map(pathlib.Path,sys.argv[1:4]);load=lambda p:json.load(gzip.open(p))
all_data=load(P/'whole-preview-data.json.gz');selected=load(P/'housing-gpu-selected.json.gz')['cells'];fit=load(M/'placements.json.gz');pack=json.load(open(P/'packing-receipt.json'))
fits={(x['source']['piece'],x['source']['face']):x for x in fit}; per={x['piece']:x['perFace'] for x in pack['records']};cells=collections.defaultdict(list)
for s in selected:cells[s['cell']].append(s)
dec=lambda s,D:np.frombuffer(base64.b64decode(s),dtype=D)
def arrays(m):return (dec(m['pos'],'<f4').reshape(-1,3),dec(m['nrm'],'i1').reshape(-1,4),dec(m['paint'],'u1').reshape(-1,3),dec(m['idx'],'<u4'))
guardMap={}; ownerMeta={}
for s in selected:
 for i in (0,1,4,5):
  key=(s['piece'],i);f=fits.get(key)
  if not f:continue
  corners=(np.array(f['verticesLocal'][:4],dtype='<f4')+np.array(s['at'],dtype='<f4')).astype(float)
  face=int(s['piece'])*6+i
  guardMap[face]=(corners,f['guardRects'])
  ownerMeta[face]={'owner':s['piece'],'face':i,'cell':s['cell'],'pockets':len(f['pockets'])}
W.mkdir(parents=True,exist_ok=True);match=[]
for mode in ('stock','candidate'):
 f=W/(mode+'.bin')
 with open(f,'wb') as out:
  for r in sorted(all_data['rows'],key=lambda x:bool(x['phaseBank'])):
   m=r[mode];pos,nrm,paint,idx=arrays(m);owner=np.full(len(pos),-1,dtype='<f4')
   if r['phaseBank']:
    for s in cells[r['id']]:
     if mode=='stock':
      x=s['stock'];a=(np.array(x['pos'],dtype='<f4').reshape(-1,3),np.array(x['nrm'],dtype='i1').reshape(-1,4),np.array(x['paint'],dtype='u1').reshape(-1,3),np.array(x['idx'],dtype='<u4'));ns=[4]*6
     else:
      a=arrays(s['replacement']);ns=[x['vertices'] for x in per[s['piece']]]
     v=len(a[0]);candidates=np.flatnonzero(np.all(pos==a[0][0],axis=1));good=[int(i) for i in candidates if i+v<=len(pos) and np.array_equal(pos[i:i+v],a[0]) and np.array_equal(nrm[i:i+v],a[1]) and np.array_equal(paint[i:i+v],a[2])]
     assert len(good)==1,(mode,s['piece'],good);start=good[0]
     ii=np.flatnonzero(idx==start+a[3][0]); hits=[int(i) for i in ii if i+len(a[3])<=len(idx) and np.array_equal(idx[i:i+len(a[3])]-start,a[3])]
     assert len(hits)==1,(mode,s['piece'],hits)
     assert owner[start:start+v].max(initial=-1)==-1
     off=start
     for face,n in enumerate(ns):owner[off:off+n]=int(s['piece'])*6+face;off+=n
     assert off==start+v
     match.append({'mode':mode,'piece':s['piece'],'cell':s['cell'],'posOffset':start,'indexOffset':hits[0],'vertexCount':v,'indexCount':len(a[3])})
   # exact world Float32 addition as native Whole.moves
   world=pos+np.array(m['at'],dtype='<f4')
   out.write(struct.pack('<III',len(pos),len(idx),0));out.write(world.tobytes());out.write(nrm.tobytes());out.write(paint.tobytes());out.write(owner.tobytes());out.write(idx.tobytes())
assert len(match)==2*len(selected)

raster=sys.argv[4];k=1;c=all_data['cameras'][k];H,Wd=600,960
im=lambda tag:np.asarray(Image.open(P/f'{k}-{tag}.png').convert('RGB')).astype('i2')
orig,stock,cand,nodepth=map(im,['original-shader','phase-stock','phase-candidate','phase-candidate-no-depth'])
mask=np.asarray(Image.open(P/f'{k}-source-guard-interior-2px.png').convert('L'))>0
delta=np.abs(stock-cand).max(2);coords=np.argwhere((delta>=8)&mask)
assert len(coords)==4
sourceHash=json.load(open(P/'native-screen-guard-raw-hashes.json'));q={str(x['piece']):x for x in load(M/'source-owner-queue.json.gz')};raws={}
def sample(a,y,x):
 v=a[y,x];oid=int(v[11]);r={"ownerFaceId":oid,"selectedNativeOwner":oid>=0,"world":v[:3].tolist(),"normal":v[3:6].tolist(),"nativeKind":float(v[6]),"tint":float(v[7]),"byteHorizontalPhase":float(v[8]),"paintOwn":float(v[9]),"near":float(v[10])}
 if oid>=0:
  owner,face=str(oid//6),oid%6;fit0=fits[(owner,face)];p=per[owner][face];src=fit0['source'];cor,rects=guardMap[oid];u=cor[1]-cor[0];vv=cor[3]-cor[0];o=v[:3].astype(float)-cor[0];uv=[float(o@u/(u@u)),float(o@vv/(vv@vv))]
  r.update(piece=owner,face=face,cell=src['cell'],group=src['group'],sourceNativeKind=src['paint']['as'],sourceMeshSHA256=src['meshHash'],exactSourceNth=src['row'],stockFaceExact=p['stockExact'],candidatePockets=p.get('pockets',0),uv=uv,guardKinds=sorted({kind for kind,x0,y0,x1,y1 in rects if x0-1e-7<=uv[0]<=x1+1e-7 and y0-1e-7<=uv[1]<=y1+1e-7}))
 return r
cases=[{'row':int(y),'column':int(x),'actualOriginalRGB':orig[y,x].tolist(),'actualStockRGB':stock[y,x].tolist(),'actualCandidateRGB':cand[y,x].tolist(),'actualNoDepthRGB':nodepth[y,x].tolist(),'candidatePeakDelta':int(delta[y,x]),'cpuSamples':[]} for y,x in coords]
# Four standard Vulkan sample offsets relative to pixel center, implementation-dependent in WebGPU.
offsets=[(0,0),(-.125,-.375),(.375,-.125),(-.375,.125),(.125,.375)]
for n,(dx,dy) in enumerate(offsets):
 a={}
 for mode in ['stock','candidate']:
  f=W/f'{n}-{mode}.raw'; env={**os.environ,'ND2_RASTER_SAMPLE_X':str(dx),'ND2_RASTER_SAMPLE_Y':str(dy)}
  subprocess.run([raster,str(W/(mode+'.bin')),str(f),str(Wd),str(H),*map(str,c['eye']),*map(str,c['target']),str(c['fov'])],env=env,check=True)
  if n==0: assert hashlib.sha256(f.read_bytes()).hexdigest()==sourceHash[f'{k}-{mode}.raw']['sha256'],mode
  a[mode]=np.fromfile(f,dtype='<f4').reshape(H,Wd,12);f.unlink()
 for case in cases:
  y,x=case['row'],case['column'];s=sample(a['stock'],y,x);t=sample(a['candidate'],y,x);e=float(np.linalg.norm(a['stock'][y,x,:3].astype(float)-a['candidate'][y,x,:3].astype(float)))
  row={'offsetFromCentre':[dx,dy],'stock':s,'candidate':t,'cpuWorldDeltaM':e,'sameFace':s['ownerFaceId']==t['ownerFaceId']}
  if n==0:
   row['stockNeighbourhoodOwnerFaceIds']=a['stock'][y-1:y+2,x-1:x+2,11].astype(int).tolist();row['candidateNeighbourhoodOwnerFaceIds']=a['candidate'][y-1:y+2,x-1:x+2,11].astype(int).tolist()
  case['cpuSamples'].append(row)
for x in cases:
 center=x['cpuSamples'][0];x['exactCurrentFirstHitOwner']=center['stock']['piece'];x['exactCurrentFirstHitFace']=center['stock']['face'];x['allOffsetSamplesSameOwnerFace']=all(z['sameFace'] and z['stock']['ownerFaceId']==center['stock']['ownerFaceId'] for z in x['cpuSamples'])
 x['allOffsetSamplesGuarded']=all(z['stock'].get('guardKinds') and z['candidate'].get('guardKinds') for z in x['cpuSamples'])
 x['maxActualCpuSampleWorldDeltaM']=max(z['cpuWorldDeltaM'] for z in x['cpuSamples'])
 x['candidatePhaseVsStockByteDeltaAtCentres']=center['candidate']['byteHorizontalPhase']-center['stock']['byteHorizontalPhase']
 assert center['stock']['selectedNativeOwner'],x
print([(x['exactCurrentFirstHitOwner'],x['exactCurrentFirstHitFace'],x['allOffsetSamplesSameOwnerFace'],x['allOffsetSamplesGuarded'],x['maxActualCpuSampleWorldDeltaM'],x['candidatePhaseVsStockByteDeltaAtCentres']) for x in cases])
(P/'actual-gpu-goodnight-guard-failure-trace.json').write_text(json.dumps({'scope':'Actual significant protected RGB pixel locations, independently rerastered current exact native selected source with frozen raw centre hashes and four hypothetical standard Vulkan MSAA positions (WebGPU actual locations not assumed). Exact source face and material byte trace; actual GPU RGB no-depth also recorded. CPU samples are not GPU-identical ray proof.','sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','lens':k,'exactFrozenCentreStockCandidateRawHashesRevalidated':True,'cases':cases},indent=2)+'\n')
for f in W.iterdir():f.unlink()
W.rmdir()
