"""Independent CPU first-hit native mesh/source aperture check for exact selected source subset and current new inspection eyes.
Not actual shader, no MSAA, no full city. All actual current native triangles from packed GPU input."""
import pathlib,sys,json,gzip,base64,collections,numpy as np,struct,subprocess,hashlib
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
rows=[];dims=(960,600);H,Wd=dims[1],dims[0];raster=sys.argv[4]
for k,c in enumerate(all_data['cameras']):
 for mode in ('stock','candidate'):
  a=[raster,str(W/(mode+'.bin')),str(W/(str(k)+'-'+mode+'.raw')),str(Wd),str(H),*map(str,c['eye']),*map(str,c['target']),str(c['fov'])]
  subprocess.run(a,check=True)
 old=np.fromfile(W/(str(k)+'-stock.raw'),dtype='<f4').reshape(-1,12);new=np.fromfile(W/(str(k)+'-candidate.raw'),dtype='<f4').reshape(-1,12)
 owner=old[:,11].astype(int);nowner=new[:,11].astype(int);valid=old[:,6]>=0;guard=np.zeros(len(old),bool)
 for face,(corners,rects) in guardMap.items():
  if not rects:continue
  ids=np.flatnonzero((owner==face)&valid);p=old[ids,:3].astype(float)
  if not len(ids):continue
  u=corners[1]-corners[0];v=corners[3]-corners[0];uv=np.column_stack(((p-corners[0])@u/(u@u),(p-corners[0])@v/(v@v)))
  mark=np.zeros(len(ids),bool)
  for _,x0,y0,x1,y1 in rects:mark|=(uv[:,0]>=x0-1e-7)&(uv[:,0]<=x1+1e-7)&(uv[:,1]>=y0-1e-7)&(uv[:,1]<=y1+1e-7)
  guard[ids[mark]]=True
 pos_delta=np.linalg.norm((old[:,:3]-new[:,:3]).astype(float),axis=1)
 norm_delta=np.linalg.norm((old[:,3:6]-new[:,3:6]).astype(float),axis=1)
 fail=guard&((owner!=nowner)|(new[:,6]<0)|(pos_delta>1e-4)|(norm_delta>1e-3))
 d=collections.Counter(int(x) for x in owner[fail]);bad=[{**ownerMeta[f],'samples':n,'maxPositionDeltaM':float(pos_delta[fail&(owner==f)].max(initial=0))} for f,n in d.items()]
 outside=(owner<0)&valid
 of=outside&((nowner>=0)|(new[:,6]<0)|(pos_delta>1e-4)|(norm_delta>1e-3))
 from PIL import Image
 from scipy.ndimage import binary_erosion
 guardImage=guard.reshape((H,Wd)); interior=binary_erosion(guardImage,iterations=2)
 assert not fail.any() and not of.any()
 Image.fromarray(guardImage.astype('u1')*255).save(P/f'{k}-source-guard-pixel-centres.png')
 Image.fromarray(interior.astype('u1')*255).save(P/f'{k}-source-guard-interior-2px.png')
 rows.append({'lens':k,'camera':c['scope'],'stockSelectedOwnerPixels':int((owner>=0).sum()),'guardedStockSelectedFaceFirstHitPixels':int(guard.sum()),'protectedChangedFirstHitSamples':int(fail.sum()),'offTargetStockFirstHitCount':int(outside.sum()),'offTargetMoveSamples':int(of.sum()),'failedFaces':bad,'maxGuardedWorldPositionDeltaM':float(pos_delta[guard].max(initial=0))})
 print(rows[-1])
(P/'reraster-source-guard-mask-receipt.json').write_text(json.dumps({'scope':'CPU first-hit pixel-center projection of actual current stock/candidate native GPU input subset and exact current same-eye source cameras. Source owner/face arrays exact current native byte rejoined; 1e-4m world position tolerance, 1e-3 normal tolerance. Not actual shader, MSAA, complete first-hit full game or texture proof.', 'actualMatchingStockCandidateOwnerSlices':match,'rows':rows},indent=2)+'\n')
