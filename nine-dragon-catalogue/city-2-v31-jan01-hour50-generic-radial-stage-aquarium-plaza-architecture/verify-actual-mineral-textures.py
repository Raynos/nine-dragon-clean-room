"""Actual generic binary embedded PNG seam quality/normal vector decode.
All source-neutral model-local material images, no external or source data."""
from pathlib import Path
import json,hashlib,struct,io,numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;M=json.loads((D/'generic-model-manifest.json').read_text());rows=[];seen={};sha=lambda b:hashlib.sha256(b).hexdigest()
for r in M['models']:
 raw=(D/'models'/r['model']).read_bytes();assert sha(raw)==r['sha256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln]
 def png(i):
  v=j['bufferViews'][j['images'][j['textures'][i]['source']]['bufferView']];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
 for mat in j['materials']:
  for kind,k in [('baseColor',mat['pbrMetallicRoughness']['baseColorTexture']['index']),('normal',mat['normalTexture']['index']),('metallicRoughness',mat['pbrMetallicRoughness']['metallicRoughnessTexture']['index'])]:
   bb=png(k);h=sha(bb)
   if h in seen:continue
   A=np.asarray(Image.open(io.BytesIO(bb)).convert('RGB')).astype('f4')/255;assert A.shape==(256,256,3)
   horiz=np.abs(A[:,0]-A[:,-1]).mean();vert=np.abs(A[0]-A[-1]).mean();dh=np.abs(np.diff(A,axis=1)).mean();dv=np.abs(np.diff(A,axis=0)).mean()
   q={"material":mat['name'],"kind":kind,"sha256":h,"size":256,"horizontalWrapAdjacentMeanDelta":float(horiz),"verticalWrapAdjacentMeanDelta":float(vert),"horizontalMeanInteriorAdjacentDelta":float(dh),"verticalMeanInteriorAdjacentDelta":float(dv),"horizontalWrapToInteriorRatio":float(horiz/max(1e-5,dh)),"verticalWrapToInteriorRatio":float(vert/max(1e-5,dv))}
   q["periodicTextureEdgeMagnitudePass"]=bool(max(q["horizontalWrapToInteriorRatio"],q["verticalWrapToInteriorRatio"])<2.0 and max(horiz,vert)<.04)
   if kind=='metallicRoughness':
    assert np.all(A[:,:,0]==1) and np.min(A[:,:,1])>.05 and np.max(A[:,:,1])<=1 and np.min(A[:,:,2])>=0 and np.max(A[:,:,2])<=1
    q['decodedRoughnessRange']=list(map(float,[A[:,:,1].min(),A[:,:,1].max()]));q['decodedMetallicRange']=list(map(float,[A[:,:,2].min(),A[:,:,2].max()]))
   if kind=='normal':
    n=2*A-1;err=np.abs(np.linalg.norm(n,axis=-1)-1);q["maxDecodedNormalUnitLengthError"]=float(err.max());assert err.max()<.013
   seen[h]=q;rows.append(q)
rec={"scope":"Original generic actual embedded 256px mineral/PBR base-color+normal+metallic-roughness textures decoded; periodic wrapping tested against adjacent interior pixel gradients (not a visual source game/render match), independent SHA. No source textures or placements.", "uniqueEmbeddedActualPNGS":len(rows),"allPeriodicEdgeMagnitudePass":all(q["periodicTextureEdgeMagnitudePass"]for q in rows),"maxDecodedWrapRatio":max(max(q["horizontalWrapToInteriorRatio"],q["verticalWrapToInteriorRatio"])for q in rows),"maxDecodedWrapAdjacentMeanDelta":max(max(q["horizontalWrapAdjacentMeanDelta"],q["verticalWrapAdjacentMeanDelta"])for q in rows),"images":rows}
(D/'independent-actual-generic-texture-seam-QA.json').write_text(json.dumps(rec,indent=2)+'\n');print({k:v for k,v in rec.items()if k not in ['images','scope']});assert rec["allPeriodicEdgeMagnitudePass"]
