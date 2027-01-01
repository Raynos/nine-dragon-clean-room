"""H22 current group0 radial backwall phase prototype: carry original real-valued facade phase through new native geometry.
Use exact current group0 radial guarded CPU source fits. No game integration, no new GLBs.
Opaque reveal surfaces use concrete instead of re-emitting windows on an oblique side."""
import pathlib,sys,json,gzip,base64,hashlib,collections,numpy as np
P,old=map(pathlib.Path,sys.argv[1:3])
load=lambda p:json.load(gzip.open(p))
fits=load(old/'placements.json.gz');sources=load(P/'current-housing-source.json.gz')
by={(r['source']['piece'],r['source']['cell'],r['source']['face']):r for r in fits}
b64=lambda a:base64.b64encode(a.tobytes()).decode()
records=[];receipt=[]
for s in sources:
 sp=np.array(s['stock']['pos'],dtype='<f4').reshape(-1,3); sn=np.array(s['stock']['nrm'],dtype='i1').reshape(-1,4); sc=np.array(s['stock']['paint'],dtype='u1').reshape(-1,3); si=np.array(s['stock']['idx'],dtype='<u4')
 V=[];N=[];C=[];PH=[];PN=[];PD=[];I=[];trip=[];offset=0
 for f in range(6):
  ps=sp[f*4:f*4+4];ns=sn[f*4:f*4+4];cs=sc[f*4:f*4+4];ix=si[f*6:f*6+6]-f*4
  r=by.get((s['piece'],s['cell'],f))
  if r: assert r['source']['center']==s['center'] and r['source']['half']==s['half'] and r['source']['meshHash']==s['nativeHash'] and r['source']['paint']==s['paint']
  if not r or not r['pockets'] or r.get('geometryHeld') or r.get('screenGeometryHeld'):
   v,n,c,ph,i=ps,ns,cs,cs[:,1].astype('<f4'),ix
   pn=np.zeros((len(v),4),dtype="i1");pd=np.zeros(len(v),dtype="<f4")
   trip.append({'face':f,'stockExact':True,'vertices':4,'indices':6,'phaseStockExact':True})
  else:
   # Fit vertices already match actual source cell-local native coords. Relate UV corners to source paint bytes.
   coords=np.array(r['verticesLocal'],dtype='<f4'); uv=np.array(r['uv'],dtype=np.float64);ti=np.array(r['triangles'],dtype=np.uint32)
   order=np.argmin(np.linalg.norm(coords[:4,None,:]-ps[None,:,:],axis=2),axis=1)
   assert sorted(order.tolist())==[0,1,2,3] and np.array_equal(coords[:4],ps[order])
   co=cs[order,1].astype(float); assert co[0]==co[3] and co[1]==co[2]
   phase=co[0]+uv[:,0]*(co[1]-co[0])
   assert np.max(abs(phase[:4]-co))<1e-12
   # Validate phase on planar vertices independently via analytic projection onto original native face basis.
   uvec=(coords[1]-coords[0]).astype(float); norm=np.array(r['normal'],float);norm/=np.linalg.norm(norm)
   coord64=coords.astype(float); projected=(coord64-coord64[0])@uvec/np.dot(uvec,uvec); analytic=co[0]+projected*(co[1]-co[0])
   dep=(coord64-coord64[0])@norm
   cop=np.abs(dep[ti]).max(axis=1)<0.00015
   assert not np.any(dep>0.0002), (s['piece'],f,'outward')
   assert cop.any() and (~cop).any()
   area=np.cross(uv[ti][:,1]-uv[ti][:,0],uv[ti][:,2]-uv[ti][:,0]); assert (np.all(area>0) or np.all(area<0)) and abs(abs(area.sum())/2-1)<1e-6,(s["piece"],f,float(area.min()),float(area.max()),float(abs(area.sum())/2),float(abs(area).sum()/2))
   assert np.sum(np.any((abs(uv)<1e-9)|(abs(uv-1)<1e-9),axis=1))==4
   B=coords[ti];n0=np.cross(B[:,1]-B[:,0],B[:,2]-B[:,0]);mag=np.linalg.norm(n0,axis=1);assert min(mag)>1e-8
   n0=np.rint(n0/mag[:,None]*127).astype('i1');n0[cop]=ns[0,:3]
   v=B.reshape(-1,3).astype('<f4');ph=phase[ti].reshape(-1).astype('<f4')
   n=np.zeros((len(v),4),dtype='i1');n[:,:3]=np.repeat(n0,3,axis=0)
   # Actual source kind on coplanar surfaces, structural opaque concrete only on recessed wall/bevel.
   sourceKind=s['paint']['as']; kinds=np.where(cop,sourceKind,16).astype(np.uint8)
   hi=(uv[ti,1].reshape(-1)>=.5).astype(np.uint8)
   n[:,3]=(np.repeat(kinds,3)+hi*128).view('i1')
   pn=np.zeros((len(v),4),dtype="i1"); tag=np.repeat(~cop,3); pn[tag,:3]=ns[0,:3]; pn[tag,3]=127; pd=np.where(tag,np.maximum(0,-dep[ti].reshape(-1)),0).astype("<f4");assert pd.max(initial=0)<=r["maxInwardDepth"]+0.0003
   c=np.zeros((len(v),3),dtype='u1');c[:,0]=cs[0,0];c[:,2]=cs[0,2];c[:,1]=np.rint(ph).clip(0,255).astype('u1')
   i=np.arange(len(v),dtype='<u4')
   # Probe deterministic barycentric samples on actual unmodified wall triangle surfaces.
   rng=np.random.default_rng(123+f);weights=rng.dirichlet(np.ones(3),256);ixp=np.nonzero(cop)[0]
   truth=phase[ti[ixp]]@weights.T
   floatAt=ph.reshape(-1,3)[ixp].astype(float)@weights.T
   legacy=c[:,1].reshape(-1,3)[ixp].astype(float)@weights.T
   analyticAt=analytic[ti[ixp]]@weights.T
   assert np.max(abs(truth-floatAt))<1e-6
   assert np.max(abs(truth-analyticAt))<0.0001,(s['piece'],f,np.max(abs(truth-analyticAt)))
   guards=r['guardRects'];pockets=np.array(r['pockets'])
   # Revalidate original guard union disjoint interiors, source fitting generated only safe pockets.
   worstOverlap=0.
   for _,x0,y0,x1,y1 in guards:
    ov=np.maximum(0,np.minimum(pockets[:,2],x1)-np.maximum(pockets[:,0],x0))*np.maximum(0,np.minimum(pockets[:,3],y1)-np.maximum(pockets[:,1],y0))
    worstOverlap=max(worstOverlap,float(ov.max(initial=0)))
   assert worstOverlap<1e-12,(s['piece'],f,worstOverlap)
   guardChecks=0
   for t in ti[~cop]:
    mn=uv[t].min(0);mx=uv[t].max(0)
    assert any(a-1e-9<=mn[0] and b-1e-9<=mn[1] and c+1e-9>=mx[0] and d+1e-9>=mx[1] for a,b,c,d in pockets)
    for _,ga,gb,gc,gd in guards:
     assert min(mx[0],gc)-max(mn[0],ga)<=1e-8 or min(mx[1],gd)-max(mn[1],gb)<=1e-8
     guardChecks+=1
   trip.append({'face':f,'stockExact':False,'vertices':len(v),'indices':len(i),'coplanarTriangles':int(cop.sum()),'opaqueReliefTriangles':int((~cop).sum()),'pockets':len(pockets),'maxReliefDepthMeters':float(pd.max()),'guardRects':len(guards),'maxGuardOverlapUV':worstOverlap,'actualReliefTriangleGuardChecks':guardChecks,'projectedUVArea':float(abs(area.sum())/2),'barycentricSamples':int(truth.size),'maxFloatPhaseError':float(np.max(abs(truth-floatAt))),'maxAnalyticPositionPhaseError':float(np.max(abs(truth-analyticAt))),'maxRoundedBytePhaseError':float(np.max(abs(truth-legacy))),'roundedByteBayMismatchSamples':int(np.count_nonzero(np.floor(truth)!=np.floor(legacy)))})
  V.append(v);N.append(n);C.append(c);PH.append(ph);PN.append(pn);PD.append(pd);I.append(i+offset);offset+=len(v)
 p=np.concatenate(V).astype('<f4');n=np.concatenate(N);c=np.concatenate(C);ph=np.concatenate(PH).astype('<f4');pn=np.concatenate(PN);pd=np.concatenate(PD).astype("<f4");i=np.concatenate(I).astype('<u4')
 assert len(p)==len(n)==len(c)==len(ph)==len(pn)==len(pd);assert np.all(pd[(n[:,3].astype("u1")%128)!=16]==0);assert np.all(pn[(n[:,3].astype('u1')%128)!=16]==0);assert np.all(pn[(n[:,3].astype('u1')%128)==16,3]==127);assert np.all(i<len(p));assert trip[2]['stockExact'] and trip[3]['stockExact']
 records.append({**s,'replacement':{'vertices':len(p),'indices':len(i),'pos':b64(p),'nrm':b64(n),'paint':b64(c),'idx':b64(i),'phase':b64(ph),'parentNormal':b64(pn),'reliefDepth':b64(pd)}})
 receipt.append({'piece':s['piece'],'cell':s['cell'],'nativeHash':s['nativeHash'],'perFace':trip,'totalVertices':len(p),'totalIndices':len(i),'protectedTopBottomExact':True})
raw=json.dumps({'format':'nd2-v31-housing-phase-v1','sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','cells':records},separators=(',',':')).encode()
(P/'housing-phase-data.json.gz').write_bytes(gzip.compress(raw,mtime=0,compresslevel=9))
(P/'packing-receipt.json').write_text(json.dumps({'decodedSHA256':hashlib.sha256(raw).hexdigest(),'sourcePlacementsSHA256':hashlib.sha256((old/'placements.json.gz').read_bytes()).hexdigest(),'sourceGuardSHA256':hashlib.sha256((old/'worker-guards.json.gz').read_bytes()).hexdigest(),'records':receipt,'scope':'Exact current H22 group0 native guarded geometry carried into native stock cell geometry with added float phase. CPU interpolation only; original full shader GPU output unverified. Opaque recesses carry coherent tagged original housing or backwall kind and exact parent normal; source shader integration remains opt-in only.'},indent=2)+'\n')
print(len(records), 'owners',sum(r['totalVertices'] for r in receipt),'verts',sum(r['totalIndices']//3 for r in receipt),'triangles')
print('max float error', max(x.get('maxFloatPhaseError',0) for r in receipt for x in r['perFace']), 'max byte error',max(x.get('maxRoundedBytePhaseError',0) for r in receipt for x in r['perFace']))
