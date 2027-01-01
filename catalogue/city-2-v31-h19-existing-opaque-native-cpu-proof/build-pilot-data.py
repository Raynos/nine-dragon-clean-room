#!/usr/bin/env python3
"""Exact current H19 opaque art → native Mesh arrays. No new models or game change."""
import sys,pathlib,json,gzip,base64,numpy as np,hashlib
out=pathlib.Path(sys.argv[1]); old=pathlib.Path(sys.argv[2]);load=lambda f:json.load(gzip.open(f))
fits=load(old/'placements.json.gz');scene=load(old/'candidate-scene.json.gz');src=load(out/'current-opaque-source.json.gz');by={(r['piece'],r['cell']):r for r in src}
positions=np.asarray(scene['positions'],dtype='<f4').reshape(-1,3);indices=np.asarray(scene['indices'],dtype='<u4').reshape(-1,3)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
v=t=0;records=[];receipts=[];dedupReceipts=[]
area=lambda a:np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)*.5
for f in fits:
 nv=f['candidateVertices'];nt=f['candidateTriangles'];vv=positions[v:v+nv];tt=indices[t:t+nt]-v;v+=nv;t+=nt
 r=by.get((f['piece'],f['cell']))
 if r is None:continue
 xyz=vv[tt].astype(np.float64); top=r['center'][1]+r['half'][1];bottom=r['center'][1]-r['half'][1]
 isTop=np.max(abs(xyz[:,:,1]-top),axis=1)<.0001
 isBottom=np.max(abs(xyz[:,:,1]-bottom),axis=1)<.0001
 areaTop=float(area(xyz[isTop]).sum());assert abs(areaTop-f['stockTopAreaM2'])<.005
 preserveBottom=int(f["design"][:2]) in (6,7,8,10,11,13,14,16,18,19)
 if preserveBottom: assert abs(float(area(xyz[isBottom]).sum())-f['stockTopAreaM2'])<.005
 # Exact native top face in every owner; original entire bottom face in
 # all flat-bottom column/steel/girder models. Sculpted slab underside is
 # inward relief with exact lower boundary but not unchanged lower plane.
 xyz=xyz[~(isTop|(isBottom if preserveBottom else False))];local=(xyz-np.array(r['at'])).astype('<f4')
 points=local.reshape(-1,3);tri=np.arange(len(points),dtype='<u4').reshape(-1,3)
 n=np.cross(local[:,1].astype(float)-local[:,0],local[:,2].astype(float)-local[:,0]);length=np.linalg.norm(n,axis=1)
 assert min(length)>1e-9
 n/=length[:,None]
 nrm=np.empty((len(points),4),dtype=np.int8);nrm[:,:3]=np.repeat(np.round(n*127).clip(-127,127).astype(np.int8),3,axis=0)
 code=f['paint']['as'];assert code in (16,18,19)
 phase=r['phase'];assert (phase=='concrete-saturated-standing' if code==16 else phase=='opaque-worldspace-far')
 # Current cityWalls() FAR concrete uses high solely for derivative-based
 # standing-board gate. All exact source concrete owner heights >=1.2m admitted, and
 # stock stands=smoothstep(.45,.7,height)=1 for its upright faces. Native
 # comment explicitly interprets constant high as no step. New upright/
 # inclined concrete facets use constant high=0; horizontal faces still
 # take the existing flat branch. This is a semantic policy ONLY for
 # these exact worker-free FAR concrete owners, not fractional phase
 # transport, not valid for unknown/near/window materials.
 if code==16:
  assert 2*r["half"][1]>=1.2-1e-6
  high=np.zeros((len(local),3),np.uint8)
 else:
  # Opaque tile18/painted metal19/structural held girder38 FAR appearance reads
  # world position/normal + source tint/own; high/across ignored by live
  # branch. Retain valid native 0/1 bit convention. No per-vertex recolor.
  axis=np.where(abs(n[:,1])>.6,2,1);value=np.take_along_axis(local,axis[:,None,None],axis=2)[:,:,0];high=(value>=((value.max(axis=1)+value.min(axis=1))*.5)[:,None]).astype(np.uint8)
 nrm[:,3]=(np.uint8(code)+high.reshape(-1)*np.uint8(128)).view(np.int8)
 paint=np.zeros((len(points),3),dtype=np.uint8);p=np.array(r['stock']['paint'],dtype=np.uint8).reshape(-1,3)
 assert np.all(p[:,0]==f['paint']['tint']) and len(set(p[:,2]))==1 and np.all(p[:,1]<=1)
 paint[:,0]=p[0,0];paint[:,2]=p[0,2]
 acrossAxis=np.where(abs(n[:,0])>abs(n[:,2]),2,0);a=np.take_along_axis(local,acrossAxis[:,None,None],axis=2)[:,:,0];paint[:,1]=(a>=((a.max(axis=1)+a.min(axis=1))*.5)[:,None]).reshape(-1)
 stockpos=np.array(r['stock']['pos'],dtype='<f4').reshape(24,3);stocknrm=np.array(r['stock']['nrm'],dtype=np.int8).reshape(24,4);stockpaint=p;stockidx=np.array(r['stock']['idx'],dtype='<u4')
 # Correct native FACES indexing: +Y is vertices8..11, indices12..17,
 # -Y is vertices12..15, indices18..23. Bottom precedes top in candidate.
 faces=[(12,16,18,24),(8,12,12,18)] if preserveBottom else [(8,12,12,18)]
 # Compact exactly identical native attribute tuples, without changing the
 # index-expanded world position, quantized normal, tint/own or phase.
 # Keep the separately appended stock caps byte-for-byte and in stock order.
 pre=points.shape[0]
 originalKey=np.concatenate([points.copy().view(np.uint8).reshape(-1,12),nrm.view(np.uint8).reshape(-1,4),paint.reshape(-1,3)],axis=1)
 keys=np.ascontiguousarray(originalKey).view('V19').reshape(-1)
 unique,first,inv=np.unique(keys,return_index=True,return_inverse=True)
 inv=inv.astype('<u4')
 points=points[first];nrm=nrm[first];paint=paint[first];ix=inv
 post=points.shape[0]
 rebuilt=np.concatenate([points[ix].copy().view(np.uint8).reshape(-1,12),nrm[ix].view(np.uint8).reshape(-1,4),paint[ix]],axis=1)
 assert np.array_equal(rebuilt,originalKey),'compacted payload expands identically per native triangle corner'
 assert len(ix)==pre and post<=pre
 dedupReceipts.append(dict(piece=r['piece'],originalExpandedVertices=pre,uniqueAttributeTupleVertices=post,savedVertices=pre-post,cornerBytesVerified=originalKey.nbytes,expandedNativeAttributeSHA256=hashlib.sha256(originalKey.tobytes()).hexdigest(),reexpandedNativeAttributeSHA256=hashlib.sha256(rebuilt.tobytes()).hexdigest(),exact=True))
 for j,(vs,ve,ii,ie) in enumerate(faces):
  capV=stockpos[vs:ve];capN=stocknrm[vs:ve];capP=stockpaint[vs:ve];capI=stockidx[ii:ie]-vs
  assert (capN[:,1]==(127 if vs==8 else -127)).all() and abs(float(area(capV[capI.reshape(-1,3)]).sum())-f['stockTopAreaM2'])<.005
  ix=np.concatenate([ix,capI+len(points)]).astype('<u4');points=np.concatenate([points,capV]);nrm=np.concatenate([nrm,capN]);paint=np.concatenate([paint,capP])
  assert np.array_equal(points[-4:],capV) and np.array_equal(nrm[-4:],capN) and np.array_equal(paint[-4:],capP)
 fit={k:r[k] for k in ('cell','piece','nth','pieceIndex','center','half','rot','paint','at','stock','nativeHash','sourceGroup','sourceShape','sourceKind','phase')}
 fit['design']=f['design'];fit['preserveBottom']=preserveBottom
 fit['replacement']={'vertices':len(points),'indices':len(ix),'pos':b64(points.astype('<f4')),'nrm':b64(nrm),'paint':b64(paint),'idx':b64(ix)}
 records.append(fit)
 receipts.append({'piece':r['piece'],'sourceGroup':r['sourceGroup'],'design':f['design'],'sourceKind':r['sourceKind'],'cell':r['cell'],'nth':r['nth'],'paint':code,'phase':phase,'sourceNativeMeshSHA256':r['nativeHash'],'stockTopAreaM2':f['stockTopAreaM2'],'nativeTopBytesExact':True,'nativeBottomBytesExact':preserveBottom,'candidateTopTrianglesRemoved':int(isTop.sum()),'candidateBottomTrianglesRemoved':int(isBottom.sum()) if preserveBottom else 0,'stockTopTrianglesInserted':2,'stockBottomTrianglesInserted':2 if preserveBottom else 0,'vertices':len(points),'indices':len(ix),'candidatePackedTriangles':len(ix)//3,'capacityExtraBytes':(len(points)-24)*20+(len(ix)-36)*4,'nativeToneOwn':int(p[0,2]),'nativeTint':int(p[0,0]),'sourceCandidateGeometryFileSHA256':hashlib.sha256((old/'candidate-scene.json.gz').read_bytes()).hexdigest()})
assert len(records)==30 and len({(x['pieceIndex'],x['cell']) for x in records})==30 and v==len(positions) and t==len(indices)
data={'format':'nd2-v31-h19-opaque-banks-proof-v1','sourcePin':'76438c94347052e73e1384f053cf29a1f3a42646','cells':records}
raw=json.dumps(data,separators=(',',':')).encode();(out/'v31-far-art-pilot-data.json.gz').write_bytes(gzip.compress(raw,mtime=0,compresslevel=9))
shader=json.load(open(out/'source-receipt.json'))['sourceHashes']
(out/'packed-source-receipt.json').write_text(json.dumps({'dataSHA256':hashlib.sha256(raw).hexdigest(),'records':receipts,'totalCapacityExtraBytes':sum(x['capacityExtraBytes'] for x in receipts),'shaderDependencyGitBlobSHA':{f:shader[f] for f in ['pages/city/look.ts','pages/city/facade.ts','src/page/cells.ts','src/page/draw.ts','src/zone/city/stream.ts']},'scope':'Actual frozen H19 geometry, packed under native Mesh ABI using exact source opaque tint/own/tone, source-specific concrete saturated standing policy and exact stock top plus full flat-bottom caps. Existing runtime remains unchanged.'},indent=2)+'\n')
dedupSummary={'scope':'Exact index compaction of non-cap native 19-byte attribute tuples: xyz32 nrm8 source material + paint8 tint/phase/owner. Native caps appended unchanged and excluded from compaction. All originally index-expanded attributes compare byte-for-byte. No triangle or visual change.', 'rows':len(dedupReceipts),'expandedVerticesNonCap':sum(x['originalExpandedVertices'] for x in dedupReceipts),'compactedVerticesNonCap':sum(x['uniqueAttributeTupleVertices'] for x in dedupReceipts),'savedVertices':sum(x['savedVertices'] for x in dedupReceipts),'savedReservedBytesVsExpanded':20*sum(x['savedVertices'] for x in dedupReceipts),'verifiedCornerBytes':sum(x['cornerBytesVerified'] for x in dedupReceipts),'exactCornerExpansionRows':sum(x['exact'] for x in dedupReceipts),'receipts':dedupReceipts}
(out/'native-attribute-compaction.json').write_text(json.dumps(dedupSummary,indent=2)+'\n')
print('packed',len(records),len(raw),'B JSON',sum(x['capacityExtraBytes'] for x in receipts),'extra GPU buffer bytes', 'saved Vs expanded',dedupSummary['savedReservedBytesVsExpanded'])
