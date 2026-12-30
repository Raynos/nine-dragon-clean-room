"""Revalidate source phase80 versus the old incorrectly assumed housing phase.
Tests the source-authored UV world plane and the actual packed candidate vertices.
Never labels a guarded address as a new window or proof of exact GPU window pixels.
"""
import numpy as np, pathlib, gzip, json, base64, sys, subprocess, hashlib
P,B,M=map(pathlib.Path,sys.argv[1:])
load=lambda p:json.load(gzip.open(p))
src=load(P/'current-housing-source.json.gz')
fits=load(B/'placements.json.gz')
packed=load(P/'housing-phase-data.json.gz')
actual={(z['piece'],z['cell']):z for z in packed['cells']}
by={(f['source']['piece'],f['source']['cell'],f['source']['row'],f['source']['face']):f for f in fits}
old=json.load(open(B/'worker-receipt.json'))
# Exact stock source definitions governing front construction and FAR phase. Worker
# guard address itself is independently matched against the current register.
git=lambda p:subprocess.check_output(['git','-C',str(M),'show','HEAD:'+p])
gith=lambda p:subprocess.check_output(['git','-C',str(M),'rev-parse','HEAD:'+p]).decode().strip()
plain=git('src/fronts/plain.ts').decode();shader=git('pages/city/look.ts').decode()
assert 'back = b.as >= 80, tall = back ? 3.2 : 3, up = back ? 0' in plain
assert 'back = as.greaterThan(79.5)' in shader and 'floors = select(back, p.y.div(3.2), up)' in shader
assert 'houseKind.greaterThan(79.5)' in (P/'vite.config.mjs').read_text()
assert 'floors = select(wallBack, p.y.div(3.2), up)' in (P/'vite.config.mjs').read_text()
data=load(B/'worker-guards.json.gz')['receipt']['sourceBlobHashes']
critical=['src/fronts/plain.ts','src/zone/city/cuts/878defec.json','pages/city/look.ts','pages/city/facade.ts','src/page/cells.ts']
checked={}
for f in critical:
 try:new=gith(f)
 except subprocess.CalledProcessError:continue
 if f in data: assert new==data[f],(f,new,data[f])
 checked[f]={'currentBlob':new,'H15WorkerBlob':data.get(f)}
rng=np.random.default_rng(160080)
weights=rng.dirichlet(np.ones(3),256).astype(np.float64)
def decode(s,field,dtype):return np.frombuffer(base64.b64decode(s['replacement'][field]),dtype=dtype)
samples=near=wrong=bad=reliefSamples=correctBack=0
maxy=maxf=0.
faces=[]
for s in src:
 q=actual[s['piece'],s['cell']]
 assert s['paint']['as']==80
 pos=decode(q,'pos','<f4').reshape(-1,3)
 n=decode(q,'nrm','i1').reshape(-1,4)
 ph=decode(q,'phase','<f4')
 at=np.array(s['at'],dtype='<f4')
 vbase=0
 for f in range(6):
  r=by.get((s['piece'],s['cell'],s['nth'],f))
  if not r or not r['pockets'] or r.get('geometryHeld') or r.get('screenGeometryHeld'):
   vbase+=4;continue
  tri=np.array(r['triangles'])
  uv=np.array(r['uv'],dtype=np.float64)
  coord=np.array(r['verticesLocal'],dtype='<f4')
  size=tri.size
  v=pos[vbase:vbase+size]
  # Stock parent plane uses native float32 translation to world, not rounded source centre.
  parentY=(coord[:4]+at).astype(np.float32)[:,1].astype(float)
  parentMap=parentY[0]+uv[:,0]*(parentY[1]-parentY[0])+uv[:,1]*(parentY[3]-parentY[0])
  physicalWorld=(v+at).astype('<f4')[:,1].astype(float)
  expectedY=parentMap[tri]@weights.T
  actualY=physicalWorld.reshape(-1,3)@weights.T
  yf=np.abs(actualY-expectedY); maxy=max(maxy,yf.max())
  # Numerically close parent vs actual wall vertices in Float32 world; near exact
  # threshold is conservatively excluded from storey-identity statements.
  assert yf.max()<0.00012
  yNative=actualY.astype('<f4')
  actualFloor=yNative/np.float32(3.2)
  expectedFloor=expectedY/3.2
  maxf=max(maxf,np.max(abs(actualFloor-expectedFloor)))
  ds=np.abs(expectedFloor-np.rint(expectedFloor))
  close=ds<0.00005
  agree=np.floor(actualFloor)==np.floor(expectedFloor)
  assert np.all(agree|close)
  tags=(n[vbase:vbase+size,3].astype('i4')+256)%128
  isRelief=tags.reshape(-1,3)[:,0]==16
  assert np.all(tags.reshape(-1,3)==tags.reshape(-1,3)[:,:1])
  assert np.all((tags==16)|(tags==80))
  wrongFloor=yNative/np.float32(3)-np.float32((80-64)/12)
  wrongCase=(np.floor(wrongFloor)!=np.floor(expectedFloor))&~close
  wrong+=np.count_nonzero(wrongCase[isRelief]);reliefSamples+=expectedFloor[isRelief].size
  correctBack+=np.count_nonzero(agree[isRelief]&~close[isRelief])
  samples+=expectedY.size;near+=np.count_nonzero(close);bad+=np.count_nonzero(~agree&~close)
  faces.append({'piece':s['piece'],'cell':s['cell'],'face':f,'samples':expectedY.size,'reliefFloorSamples':expectedY[isRelief].size,'oldWrongHousingStoreySamples':int(np.count_nonzero(wrongCase[isRelief])),'maxPProjectedYDeltaM':float(yf.max()),'nearThreshold':int(close.sum())})
  vbase+=size
 assert vbase==len(pos)
result={'sourcePin':packed['sourcePin'],'sourceBlobChecks':checked,'owners':len(src),'faces':len(faces),'sampleCount':int(samples),'reliefSamples':int(reliefSamples),'storeyIdentityMatchesOutsideThreshold':int(samples-near-bad),'reliefStoreyIdentityMatchesOutsideThreshold':int(correctBack),'nearStoreyBoundaryHeldFromIdentityClaim':int(near),'storeyMismatchesOutsideThreshold':int(bad),'oldWrongHousingStoreyOnReliefSamples':int(wrong),'maxWorldYDifferenceM':float(maxy),'maxStoreyFractionDifference':float(maxf),'sourceTallM':3.2,'sourceUpOffset':0,'perFace':faces,'scope':'Phase80 source bank only. Actual packed vertices/world positions interpolate native 3.2m floor source coordinates. Old raw-as==16 / generic housing floor formula does not preserve phase80 storey identity. Source GPU compile/render verified separately; no live-game claim.'}
(P/'backwall-semantic-receipt.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='perFace'},indent=2))
