#!/usr/bin/env python3
"""Convert exact previously validated metal candidate triangle soups into stock Mesh arrays.
Keep full original roof positions/indices/normals/paint as actual cell-local bytes.
No source or runtime change, no GLB duplicate count."""
import sys,pathlib,json,gzip,base64,numpy as np,hashlib
out=pathlib.Path(sys.argv[1]); old=pathlib.Path(sys.argv[2]);load=lambda f:json.load(gzip.open(f))
fits=load(old/'placements.json.gz');scene=load(old/'candidate-scene.json.gz');src=load(out/'current-metal-source.json.gz');by={(r['piece'],r['cell']):r for r in src}
positions=np.asarray(scene['positions'],dtype='<f4').reshape(-1,3);indices=np.asarray(scene['indices'],dtype='<u4').reshape(-1,3)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
v=t=0;records=[];receipts=[]
for f in fits:
 nv=f['candidateVertices'];nt=f['candidateTriangles'];vv=positions[v:v+nv];tt=indices[t:t+nt]-v;v+=nv;t+=nt
 r=by.get((f['piece'],f['cell']))
 if r is None:continue
 xyz=vv[tt].astype(np.float64); top=r['center'][1]+r['half'][1]
 isTop=np.max(abs(xyz[:,:,1]-top),axis=1)<0.0001
 area=lambda a:np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)*.5
 areaTop=float(area(xyz[isTop]).sum());assert abs(areaTop-f['stockTopAreaM2'])<.005
 # Roof replaced by the original full face arrays; other members kept.
 xyz=xyz[~isTop];local=(xyz-np.array(r['at'])).astype('<f4')
 points=local.reshape(-1,3);tri=np.arange(len(points),dtype='<u4').reshape(-1,3)
 n=np.cross(local[:,1].astype(float)-local[:,0],local[:,2].astype(float)-local[:,0]);length=np.linalg.norm(n,axis=1)
 assert min(length)>1e-9
 n/=length[:,None]
 nrm=np.empty((len(points),4),dtype=np.int8);nrm[:,:3]=np.repeat(np.round(n*127).clip(-127,127).astype(np.int8),3,axis=0)
 # Opaque tile 18: own/tint exactly preserved. World-space strip and wear code does
 # not use the home/board aperture coordinates. Binary high bit is native ABI.
 # Never use on concrete, home, glass, indoor, shop or sign material.
 code=f['paint']['as'];assert code==18
 axis=np.where(abs(n[:,1])>.6,2,1);value=np.take_along_axis(local,axis[:,None,None],axis=2)[:,:,0];high=(value>=((value.max(axis=1)+value.min(axis=1))*.5)[:,None]).astype(np.uint8)
 nrm[:,3]=(np.uint8(code)+high.reshape(-1)*np.uint8(128)).view(np.int8)
 paint=np.zeros((len(points),3),dtype=np.uint8);p=np.array(r['stock']['paint'],dtype=np.uint8).reshape(-1,3);assert np.all(p[:,0]==f['paint']['tint']) and len(set(p[:,2]))==1
 paint[:,0]=p[0,0];paint[:,2]=p[0,2]
 # across irrelevant to these materials; retain convention on each triangle.
 acrossAxis=np.where(abs(n[:,0])>abs(n[:,2]),2,0);a=np.take_along_axis(local,acrossAxis[:,None,None],axis=2)[:,:,0];paint[:,1]=(a>=((a.max(axis=1)+a.min(axis=1))*.5)[:,None]).reshape(-1)
 stockpos=np.array(r['stock']['pos'],dtype='<f4').reshape(24,3);stocknrm=np.array(r['stock']['nrm'],dtype=np.int8).reshape(24,4);stockpaint=p
 # The native +Y face is vertices 8..11 and indices 12..17.
 roofV=stockpos[8:12];roofN=stocknrm[8:12];roofP=stockpaint[8:12];roofI=np.array(r['stock']['idx'][12:18],dtype='<u4')-8
 assert (roofN[:,1]==127).all() and abs(float(area(roofV[roofI.reshape(-1,3)]).sum())-f['stockTopAreaM2'])<.005
 ix=np.concatenate([tri.ravel(),roofI+len(points)]).astype('<u4');points=np.concatenate([points,roofV]);nrm=np.concatenate([nrm,roofN]);paint=np.concatenate([paint,roofP])
 assert np.array_equal(points[-4:],roofV) and np.array_equal(nrm[-4:],roofN) and np.array_equal(paint[-4:],roofP)
 fit={k:r[k] for k in ('cell','piece','nth','pieceIndex','center','half','rot','paint','at','stock','nativeHash')}
 fit['replacement']={'vertices':len(points),'indices':len(ix),'pos':b64(points.astype('<f4')),'nrm':b64(nrm),'paint':b64(paint),'idx':b64(ix)}
 records.append(fit)
 receipts.append({'piece':r['piece'],'cell':r['cell'],'nth':r['nth'],'paint':code,'sourceNativeMeshSHA256':r['nativeHash'],'stockTopAreaM2':f['stockTopAreaM2'],'nativeTopBytesExact':True,'candidateTopTrianglesRemoved':int(isTop.sum()),'stockTopTrianglesInserted':2,'vertices':len(points),'indices':len(ix),'candidatePackedTriangles':len(ix)//3,'capacityExtraBytes':(len(points)-24)*20+(len(ix)-36)*4,'nativeToneOwn':int(p[0,2]),'sourceCandidateGeometryFileSHA256':hashlib.sha256((old/'candidate-scene.json.gz').read_bytes()).hexdigest()})
assert len(records)==41 and len({(x['pieceIndex'],x['cell']) for x in records})==41
data={'format':'nd2-v31-opaque-tile-deck-proof-v1','sourcePin':'31efbefbd4b70bad48fa5f8c984d63ebd2ba676f','cells':records}
raw=json.dumps(data,separators=(',',':')).encode();(out/'v31-far-art-pilot-data.json.gz').write_bytes(gzip.compress(raw,mtime=0,compresslevel=9));(out/'packed-source-receipt.json').write_text(json.dumps({'dataSHA256':hashlib.sha256(raw).hexdigest(),'records':receipts,'totalCapacityExtraBytes':sum(x['capacityExtraBytes'] for x in receipts),'scope':'Actual prior geometry, packed under native Mesh ABI using original opaque tile tone/tint/own and exact stock roof. Existing runtime remains unchanged.'},indent=2)+'\n')
print('packed',len(records),len(raw),'B JSON',sum(x['capacityExtraBytes'] for x in receipts),'extra GPU buffer bytes')
