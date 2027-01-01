"""Independent CPU first-hit native mesh/source aperture check for exact selected source subset and current new inspection eyes.
Not actual shader, no MSAA, no full city. All actual current native triangles from packed GPU input."""
import pathlib,sys,json,gzip,base64,collections,numpy as np,struct,subprocess,hashlib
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

G=pathlib.Path(sys.argv[5]);k=1;c=all_data['cameras'][k];H,Wd=600,960
raster=sys.argv[4];f=W/'stock.raw'
subprocess.run([raster,str(W/'stock.bin'),str(f),str(Wd),str(H),*map(str,c['eye']),*map(str,c['target']),str(c['fov'])],check=True)
h=hashlib.sha256(f.read_bytes()).hexdigest();assert h==json.load(open(P/'native-screen-guard-raw-hashes.json'))['1-stock.raw']['sha256']
stock=np.fromfile(f,dtype='<f4').reshape(H,Wd,12)
im=lambda tag:np.asarray(Image.open(G/f'{k}-{tag}.png').convert('RGB')).astype('i2')
old,cand=im('phase-stock'),im('phase-candidate');delta=np.abs(old-cand).max(2)
full=np.asarray(Image.open(G/'1-source-guard-pixel-centres.png'))>0;inner=np.asarray(Image.open(G/'1-source-guard-interior-2px.png'))>0
coords=np.argwhere((delta>=8)&full);assert len(coords)==26
holds={(x['piece'],x['face']) for x in json.load(open(P/'runtime-screen-holds-receipt.json'))['H23AdditionalRuntimeFullFaceHolds']}
counts=collections.Counter();rows=[]
for y,x in coords:
 oid=int(stock[y,x,11]);assert oid>=0;pc,fc=str(oid//6),oid%6;fixed=(pc,fc) in holds
 counts[(pc,fc,fixed,bool(inner[y,x]))]+=1
 rows.append({'row':int(y),'column':int(x),'piece':pc,'face':fc,'peakChannelDelta':int(delta[y,x]),'priorInterior':bool(inner[y,x]),'H23FullFaceFallback':fixed})
out={'scope':'Source stock raw SHA exact; all 26 H22 actual full CPU guard significant pixel centres mapped to exact selected source owners/faces. Edge differences are diagnostic (not promoted), no thresholds/holds broadened.','H22FullGuardSignificantPixels':len(rows),'H23HeldFacePriorFullGuardSignificantPixels':sum(r['H23FullFaceFallback'] for r in rows),'remainingUnheldPriorEdgeGuardSignificantPixels':sum(not r['H23FullFaceFallback'] and not r['priorInterior'] for r in rows),'allPriorInteriorPixelsOnExactFourHeldFaces':all(r['H23FullFaceFallback'] for r in rows if r['priorInterior']),'rows':rows}
(P/'h22-prior-guard-edge-diagnostic.json').write_text(json.dumps(out,indent=2)+'\n')
print({k:v for k,v in out.items() if k!='rows'})
for p in W.iterdir():p.unlink()
W.rmdir()
