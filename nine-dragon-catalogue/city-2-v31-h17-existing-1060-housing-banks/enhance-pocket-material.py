"""Group 1060 optional source-tone material study, tied only to retained physical relief pockets.

The actual native shader remains unchanged. These embedded GLB material previews bake a restrained
recess-darkening/edge-lip tonal study onto the source hue proxy; never new texture IDs or altered
window/lighting/address data. Keep actual guard texels and all geometry exact.
"""
from pathlib import Path
import sys,json,gzip,hashlib,collections,struct
import numpy as np
from PIL import Image
P,W=map(Path,sys.argv[1:3])
placementFile=P/'placements.json.gz';hash0=hashlib.sha256(placementFile.read_bytes()).hexdigest()
rows=json.load(gzip.open(placementFile))
fit=json.load(open(P/'fit-receipt.json'));oldMat=json.load(open(P/'material-receipt.json'))
stats=collections.Counter();details={}
def sstep(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
weights={'R01':.44,'R02':.40,'R03':.43,'R04':.37,'R05':.38,'R06':.40,'R07':.35,'R08':.30,'R09':.34,'R10':.34,'R11':.34,'R12':.32}
for r in rows:
 i=r['id'];file=W/f'face-{i:03}.npz';x=np.load(file)
 stock=x['stock'].copy();old=x['trial'].copy();lamp=x['lamp'].copy();guard=x['guard'].copy();x.close()
 trial=old.copy();ny,nx=guard.shape
 U=(np.arange(nx)[None,:]+.5)/nx;V=(np.arange(ny)[:,None]+.5)/ny
 C=np.asarray(r['corners']);L=float(np.linalg.norm(C[1]-C[0]));H=float(np.linalg.norm(C[3]-C[0]))
 selected=np.zeros_like(guard)
 for a,b,c,d in r['pockets']:
  # A continuous physical-metre ramp concentrates darker tone on actual inset panel.
  # Top/left rim gets mild highlight, retaining original stock palette and no texture alteration beyond pocket rim.
  du=np.minimum((U-a)*L,(c-U)*L);dv=np.minimum((V-b)*H,(d-V)*H)
  dist=np.minimum(du,dv);inside=(du>0)&(dv>0)&(~guard)
  rim=max(.055,min(.22,(c-a)*L*.20,(d-b)*H*.20))
  z=sstep(dist/rim)
  core=weights[r['profile']]
  highlight=(1-z)*.14*sstep(dist/(rim*.25))*((V-b)*H<rim)
  # Shallow tint-preserving lip plus roughened cast-panel base; no new color source.
  factor=1-core*z+highlight
  trial[inside]=np.clip(trial[inside]*factor[inside,None],0,1)
  selected|=inside
 assert np.array_equal(stock[guard],trial[guard]), (i,'guard changed')
 assert np.array_equal(old[~selected],trial[~selected]),(i,'outside actual pocket changed')
 changed=np.any(trial!=old,axis=2); totalchanged=np.any(trial!=stock,axis=2)
 # Existing lamp buffer remains exact and isolated.
 stats.update(extraPhysicalPocketTexels=int(changed.sum()),originalProtectedTexels=int(guard.sum()),totalChangedOpaqueTexels=int(totalchanged.sum()),physicalPocketTexelAreaM2=float(changed.mean()*r['areaM2']))
 details[str(i)]={'source':r['source']['piece'],'face':r['source']['face'],'changedExtraTexels':int(changed.sum()),'guardTexelsExact':int(guard.sum()),'originalLampByteSHA256':hashlib.sha256(lamp.tobytes()).hexdigest()}
 np.savez_compressed(file,stock=stock,trial=trial,lamp=lamp,guard=guard)
 timg=Image.fromarray(np.rint(np.clip(trial+lamp,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 timg.save(W/f'face-{i:03}.png',optimize=True)
assert hashlib.sha256(placementFile.read_bytes()).hexdigest()==hash0
receipt={'scope':'Optional embedded GLB native-source tone proxy only: actual source hue, conservative material contrast inside final physical pocket ramps, original lamp/guard/geometry untouched. Not stock native game shader or gameplay.', 'placementSHA256Unchanged':hash0,'allGuardTexelsExactlyStock':True,'allAddedEditsInsideActualPocketTexelCentersOnly':True,'allSourceLampBuffersUnchanged':True,'priorMaterialReceipt':oldMat,**stats,'faces':details}
(P/'pocket-material-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
oldMat.update(changedOpaqueTexels=stats['totalChangedOpaqueTexels'],physicalPocketContrastAdditionalTexels=stats['extraPhysicalPocketTexels'],technique='Stock hue, existing source-phase opaque weather proxy and physical-pocket-only inset tone/lip variation. Every guard stock and source lamp byte remains exact; renderer shade/native paint unchanged.')
(P/'material-receipt.json').write_text(json.dumps(oldMat,indent=2)+'\n')
fit['selectedMaterial']='Optional GLB source tone proxy: restrained phase weather and retained physical-pocket-only contrast. Guards exact. Native renderer remains unchanged.'
fit['materialReceipt']=oldMat
fit['changedOpaqueTexels']=stats['totalChangedOpaqueTexels']
(P/'fit-receipt.json').write_text(json.dumps(fit,indent=2)+'\n')
# Refresh QA single-face GLB texture bytes; full source-owner geometry exports follow.
src=(P/'build.py').read_text();exec(src[src.index('def glb('):src.index('def bake(')])
reps=json.load(open(P/'representatives.json'));by={r['id']:r for r in rows}
for a in reps:a.update(glb(by[a['faceId']],P/a['file']))
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
print(dict(stats))
