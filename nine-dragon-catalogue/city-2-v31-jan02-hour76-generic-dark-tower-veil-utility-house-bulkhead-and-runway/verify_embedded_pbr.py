"""Independent actual embedded PBR map sampling and seam diagnostic, generic source free."""
from pathlib import Path
import struct,json,hashlib,numpy as np,io,math
from PIL import Image
C=Path(__file__).resolve().parent;P=C;out=[]
for r in json.load(open(C/'authoring-receipt.json')):
 f=C/'models'/r['file'];raw=f.read_bytes();L=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+L]);B=raw[28+L:]
 maps=[]
 for i,x in enumerate(g['images']):
  v=g['bufferViews'][x['bufferView']];b=B[v['byteOffset']:v['byteOffset']+v['byteLength']]
  a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'),dtype=np.float64)/255.;assert a.shape==(128,128,3)
  seam=[float(np.mean(abs(a[:,0]-a[:,-1]))),float(np.mean(abs(a[0]-a[-1])))]
  interior=[float(np.mean(abs(np.diff(a,axis=1)))),float(np.mean(abs(np.diff(a,axis=0))))]
  ratio=[s/max(q,1/255) for s,q in zip(seam,interior)];kind=['baseColor','normal','roughnessMetallic'][i%3]
  d={'embeddedImage':i,'mapSHA256':hashlib.sha256(b).hexdigest(),'channel':kind,'boundaryNeighborMeanRGB':seam,'interiorNeighborMeanRGB':interior,'seamToInteriorMeanRatio':ratio,'validFiniteNontrivialRGB':bool(np.isfinite(a).all() and (np.ptp(a)>0))}
  # A broad modular texture boundary shouldn't greatly exceed typical local variation.
  # A normal encodes a near-unit vector; AO all1 preserves no invented ambient shadow map.
  if kind=='normal':
   norm=np.linalg.norm(a*2-1,axis=2);d['normalLengthP95Error']=float(np.percentile(abs(norm-1),95));assert d['normalLengthP95Error']<.019
  if kind=='roughnessMetallic':
   assert np.all(a[:,:,0]==1) and np.all(a[:,:,1]>0);d['originalGenericAOConstantOne']=True
  d['seamCriterionPassed']=bool(max(seam)<.085 and max(ratio)<2.2 and d['validFiniteNontrivialRGB']);
  if not d['seamCriterionPassed']: print('HOLD map',r['file'],i,kind,seam,interior,ratio,flush=True)
  maps.append(d)
 for m in g['materials']:
  p=m['pbrMetallicRoughness'];assert all(0<=a<=1 for a in p['baseColorFactor']) and 0<=p['metallicFactor']<=1 and 0<=p['roughnessFactor']<=1 and p['baseColorFactor'][3]==1
 out.append({'file':r['file'],'actualSHA256':hashlib.sha256(raw).hexdigest(),'allMaterialFactorsValid':True,'maps':maps})
 print(r['file'],'embedded',len(maps),'worst mean seam',max(max(x['boundaryNeighborMeanRGB'])for x in maps),'worst ratio',max(max(x['seamToInteriorMeanRatio'])for x in maps),flush=True)
(P/'embedded-pbr-seam-proof.json').write_text(json.dumps({'scope':'Actual GLB embedded source-neutral 128×128 generated maps; jump across repeat boundary vs interior mean neighbors, numeric tangent-space normal length and normalized material factors. Not a source material or rendering quality claim.','allModelsPassed':all(x['seamCriterionPassed']for q in out for x in q['maps']),'models':out},indent=2))
