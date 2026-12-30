"""Prepare compact target-only relief bank with source parent-plane coordinates.
Coordinates are physical-vertex UV projected on the original face, not new
camera rays (the latter can move source window/storey identity). No rendering.
"""
from pathlib import Path
import numpy as np, gzip,json,hashlib,base64
P=Path(__file__).parent;S=Path('nd2-v31-hour16-phase80-native/publish');H=Path('nd2-v31-hour15-1444-1443-worker/publish')
load=lambda p:json.load(gzip.open(p))
whole=load(S/'whole-preview-data.json.gz');src=load(S/'housing-phase-data.json.gz');fits=load(H/'placements.json.gz');rec=json.load(open(S/'packing-receipt.json'))
mapping={(f['source']['piece'],f['source']['cell'],f['source']['row'],f['source']['face']):f for f in fits}
records={(s['piece'],s['cell']):s for s in rec['records']}
def a(s,k,dtype,n=None):
 d=np.frombuffer(base64.b64decode(s[k]),dtype=dtype);return d.reshape(-1,n) if n else d
def b64(x):return base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
maxY=maxPhase=maxCorner=0.;rows=[];total=0
for row in whole['rows']:
 if not row['phaseBank']:continue
 cid=row['id'];m=row['candidate'];pos=a(m,'pos','<f4',3);normal=a(m,'nrm','i1',4);tone=a(m,'paint','u1',3);idx=a(m,'idx','<u4',3);phase=a(m,'phase','<f4');tag=a(m,'relief','<f4')
 parent=np.empty_like(pos);parentN=np.empty_like(pos);mapped=np.zeros(len(pos),bool);at=np.array(m['at'],dtype='<f4')
 # Verify each source exact candidate owner subsequence before assigning new attributes.
 for s in src['cells']:
  if s['cell']!=cid:continue
  rr=s['replacement'];v=a(rr,'pos','<f4',3);n=a(rr,'nrm','i1',4);ph=a(rr,'phase','<f4');idx0=a(rr,'idx','<u4',3)
  starts=[x for x in np.flatnonzero(np.all(pos==v[:1],axis=1)) if np.array_equal(pos[x:x+len(v)],v)]
  assert len(starts)==1;begin=starts[0]
  ofs=0
  for f in records[s['piece'],cid]['perFace']:
   face=f['face'];N=f['vertices'];ss=s['stock'];fit=mapping.get((s['piece'],cid,s['nth'],face))
   if not f['stockExact']:
    uv=np.asarray(fit['uv'],dtype=np.float64)[np.asarray(fit['triangles']).ravel()]
    base0=np.asarray(fit['verticesLocal'],dtype='<f4')[:4].astype(float)
    projected=(base0[0]+uv[:,:1]*(base0[1]-base0[0])+uv[:,1:]*(base0[3]-base0[0])).astype('<f4')
    world=(projected+at).astype('<f4')
    stockN=np.array(ss['nrm'],dtype='i1').reshape(6,4,4)[face]
    assert np.array_equal(stockN[:,:3],np.broadcast_to(stockN[0,:3],(4,3)))
    tag0=(n[ofs:ofs+N,3].astype('u1')%128)==16
    assert int(tag0.sum())==f['opaqueReliefTriangles']*3
    ij=np.flatnonzero(tag0)+begin+ofs;assert not mapped[ij].any();assert np.all(tag[ij]==80)
    parent[ij]=world[tag0];parentN[ij]=stockN[0,:3].astype('<f4')/127;mapped[ij]=True
    # Original phase still identical to packed face-local UV; parent projection may
    # induce tiny Float32 drift when inverted, but never substitutes camera-ray phase.
    stockP=np.asarray(ss['pos'],dtype='<f4').reshape(6,4,3)[face]
    stockPhase=np.asarray(ss['paint'],dtype='u1').reshape(6,4,3)[face,:,1].astype(float)
    match=np.argmin(np.linalg.norm(base0[:,None,:]-stockP[None,:,:],axis=2),axis=1)
    assert len(set(match.tolist()))==4 and np.array_equal(base0,stockP[match])
    corners=stockPhase[match]
    expect= corners[0]+uv[:,0]*(corners[1]-corners[0])
    maxPhase=max(maxPhase,float(np.max(abs(ph[ofs:ofs+N][tag0].astype(float)-expect[tag0]))))
    maxY=max(maxY,float(np.max(abs(world[tag0,1]-(pos[ij]+at).astype('<f4')[:,1]))))
   ofs+=N
  assert ofs==len(v)
 assert np.array_equal(mapped,tag==80)
 mask=tag[idx[:,0]]==80;assert np.all(tag[idx]==tag[idx[:,0]][:,None])
 orig=idx[mask];unique,remap=np.unique(orig,return_inverse=True);compact=remap.reshape(-1,3).astype('<u4')
 attrs={'pos':pos[unique],'nrm':normal[unique],'paint':tone[unique],'phase':phase[unique],'facadeSourcePlane':parent[unique],'facadeParentNormal':parentN[unique]}
 for k,a0 in [('pos',pos),('nrm',normal),('paint',tone),('phase',phase)]:assert attrs[k][compact].tobytes()==a0[orig].tobytes()
 rows.append({'id':cid,'at':m['at'],'triangles':len(orig),'vertices':len(unique),'sourceTriangleOrdinal':np.flatnonzero(mask).tolist(),'streamFormat':{'pos':'float32x3','nrm':'int8x4-native','paint':'uint8x3-native','phase':'float32','facadeSourcePlane':'float32x3-world','facadeParentNormal':'float32x3-original-int8-normalized','idx':'uint32'},'idx':b64(compact),**{k:b64(v) for k,v in attrs.items()}})
 total+=len(unique)
assert maxY<.00015 and maxPhase<1e-6
payload={'format':'nd2-v31-phase80-relief-parent-chart-derivative-diagnostic-v1','sourcePin':whole['nativeInfo']['source'],'sourceDataSHA256':hashlib.sha256((S/'whole-preview-data.json.gz').read_bytes()).hexdigest(),'rows':rows}
raw=json.dumps(payload,separators=(',',':')).encode();(P/'relief-parent-chart.json.gz').write_bytes(gzip.compress(raw,mtime=0,compresslevel=9))
receipt={'sourcePin':payload['sourcePin'],'sourceDataSHA256':payload['sourceDataSHA256'],'rows':[{'cell':r['id'],'vertices':r['vertices'],'triangles':r['triangles']} for r in rows],'vertices':total,'triangles':sum(r['triangles'] for r in rows),'sourcePhaseMaxAbsoluteError':maxPhase,'originalYVsSourceParentProjectionMaxM':maxY,'exactPhysicalPositionsNormalTonePhaseUnchanged':True,'scope':'Actual compact tag80 relief-only geometry. Source chart attrs derived from exact original face stock UV plane at each physical vertex, retaining original phase identity and parent normal; not camera-ray plane UV remapping. Body partition and native Whole bank integration are separate future steps. No GPU or live game claims.','parentChartSHA256':hashlib.sha256((P/'relief-parent-chart.json.gz').read_bytes()).hexdigest()}
(P/'relief-parent-chart-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt)
