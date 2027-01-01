"""Replace the exact H11 validated guarded pocket profiles by shallow rectilinear ones, not new GLBs."""
import pathlib,sys,json,gzip,base64,hashlib,collections,numpy as np
P=pathlib.Path(__file__).parent; old=pathlib.Path(sys.argv[1]); prior=pathlib.Path(sys.argv[2])
load=lambda p:json.load(gzip.open(p))
fits=load(old/'placements.json.gz');raw=load(prior/'housing-phase-data.json.gz');sources=raw['cells']
by={(r['source']['piece'],r['source']['cell'],r['source']['row'],r['source']['face']):r for r in fits}
b64=lambda a:base64.b64encode(a.tobytes()).decode()
records=[];receipt=[]
for s in sources:
 sp=np.array(s['stock']['pos'],dtype='<f4').reshape(-1,3); sn=np.array(s['stock']['nrm'],dtype='i1').reshape(-1,4); sc=np.array(s['stock']['paint'],dtype='u1').reshape(-1,3); si=np.array(s['stock']['idx'],dtype='<u4')
 V=[]; N=[]; C=[]; PH=[]; I=[]; trip=[]; offset=0
 for f in range(6):
  ps=sp[f*4:f*4+4]; ns=sn[f*4:f*4+4]; cs=sc[f*4:f*4+4]; ix=si[f*6:f*6+6]-f*4
  r=by.get((s['piece'],s['cell'],s['nth'],f))
  if not r or not r['pockets'] or r.get('geometryHeld') or r.get('screenGeometryHeld'):
   v,n,c,ph,i=ps,ns,cs,cs[:,1].astype('<f4'),ix
   trip.append({'face':f,'stockExact':True,'vertices':4,'indices':6,'phaseStockExact':True})
  else:
   oldp=np.asarray(r['verticesLocal'],float); oldu=np.asarray(r['uv'],float); oldi=np.asarray(r['triangles'],int); corner=oldp[:4]
   order=np.argmin(np.linalg.norm(corner[:,None,:]-ps[None,:,:],axis=2),axis=1)
   assert sorted(order.tolist())==[0,1,2,3] and np.array_equal(corner.astype('f4'),ps[order])
   co=cs[order,1].astype(float); assert co[0]==co[3] and co[1]==co[2]
   norm=np.array(r['normal'],float);norm/=np.linalg.norm(norm)
   uvec=corner[1]-corner[0];vvec=corner[3]-corner[0];L=np.linalg.norm(uvec);H=np.linalg.norm(vvec)
   dep=(oldp-corner[0])@norm;outer=np.abs(dep[oldi]).max(axis=1)<0.00015
   # Exact prior outer plane triangulation (all 4 corners and every validated pocket rim) is retained.
   U=oldu[:4+4*len(r['pockets'])].tolist();D=[0.0]*len(U);F=oldi[outer].tolist()
   assert np.max(np.abs(dep[:len(U)]))<1e-4 and max(np.array(F).ravel())<len(U)
   pockets=[];quadPairs=[];guardChecks=0
   for k,(a,b,c0,d) in enumerate(r['pockets']):
    A=[4+4*k+j for j in range(4)]
    assert np.allclose(np.asarray(U)[A],[[a,b],[c0,b],[c0,d],[a,d]],atol=1e-9)
    W=(c0-a)*L;HH=(d-b)*H;horizontal=W/HH>=2.2
    # Uniform plane, shallow reveal. No varying depth or diagonal ridges.
    depth=min(.105 if horizontal else .075,.18*min(W,HH),r['depth'])
    inset=min(.07 if horizontal else .055,.16*min(W,HH))
    dx=inset/L;dy=inset/H;B=list(range(len(U),len(U)+4))
    U.extend([[a+dx,b+dy],[c0-dx,b+dy],[c0-dx,d-dy],[a+dx,d-dy]]);D.extend([depth]*4)
    for j in range(4):
     l=(j+1)%4;quadPairs.append([len(F),len(F)+1]);F.extend([[A[j],A[l],B[l]],[A[j],B[l],B[j]]])
    quadPairs.append([len(F),len(F)+1]);F.extend([[B[0],B[1],B[2]],[B[0],B[2],B[3]]])
    pockets.append({'uv':[a,b,c0,d],'widthM':W,'heightM':HH,'depthM':depth,'insetM':inset,'profile':'shallow horizontal spandrel' if horizontal else 'shallow rectangular panel'})
   uv=np.asarray(U,float);dep=np.asarray(D,float);ti=np.asarray(F,int)
   p=(corner[0]+uv[:,0,None]*uvec+uv[:,1,None]*vvec-dep[:,None]*norm).astype('<f4')
   p[:len(oldu[:4+4*len(r['pockets'])])]=oldp[:4+4*len(r['pockets'])].astype('<f4')
   assert np.array_equal(p[:4],ps[order])
   assert np.sum(np.any((abs(uv)<1e-9)|(abs(uv-1)<1e-9),axis=1))==4
   B=p[ti].astype(float);cross=np.cross(B[:,1]-B[:,0],B[:,2]-B[:,0]);flip=cross@norm<0;ti[flip]=ti[flip,::-1]
   B=p[ti].astype(float);cross=np.cross(B[:,1]-B[:,0],B[:,2]-B[:,0]);mag=np.linalg.norm(cross,axis=1)
   assert (mag>1e-8).all() and (cross@norm>1e-8).all()
   cop=dep[ti].max(axis=1)==0
   assert cop.sum()==outer.sum() and (~cop).sum()==10*len(pockets)
   unit=cross/mag[:,None]
   maxPairAngle=max(np.degrees(np.arccos(np.clip(unit[x]@unit[y],-1,1))) for x,y in quadPairs)
   assert maxPairAngle<.02,(r['id'],maxPairAngle)
   # Every triangle projects to the original closed rectangle, and recess interior never reaches any guard.
   T=uv[ti];A=T[:,1]-T[:,0];B0=T[:,2]-T[:,0];area=np.abs(A[:,0]*B0[:,1]-A[:,1]*B0[:,0]).sum()/2
   assert abs(area-1)<1e-7
   for t in ti[~cop]:
    mn=uv[t].min(0);mx=uv[t].max(0)
    assert any(a-1e-9<=mn[0] and b-1e-9<=mn[1] and c+1e-9>=mx[0] and d+1e-9>=mx[1] for a,b,c,d in r['pockets'])
    for _,a,b,c,d in r['guardRects']:
     assert min(mx[0],c)-max(mn[0],a)<=1e-8 or min(mx[1],d)-max(mn[1],b)<=1e-8
     guardChecks+=1
   world=(p+np.asarray(s['at'],dtype='f4')).astype(float); rot=s['rot'] or dict(x=0,y=0,z=0,w=1)
   angle=2*np.arctan2(rot['y'],rot['w']); co0,si0=np.cos(angle),np.sin(angle);dd=world-np.asarray(s['center'])
   test=np.column_stack((dd[:,0]*co0-dd[:,2]*si0,dd[:,1],dd[:,0]*si0+dd[:,2]*co0))
   oob=float(np.max(abs(test)-s['half'])); assert oob<.003
   phase=co[0]+uv[:,0]*(co[1]-co[0]); projected=(p.astype(float)-corner[0])@uvec/np.dot(uvec,uvec)
   analytic=co[0]+projected*(co[1]-co[0])
   assert np.max(abs(phase-analytic))<1e-4
   N0=np.rint(unit*127).astype('i1');N0[cop]=ns[0,:3]
   v=p[ti].reshape(-1,3).astype('<f4');ph=phase[ti].reshape(-1).astype('<f4')
   n=np.zeros((len(v),4),dtype='i1');n[:,:3]=np.repeat(N0,3,axis=0)
   hi=(uv[ti,1].reshape(-1)>=.5).astype(np.uint8);kinds=np.where(cop,s['paint']['as'],16).astype(np.uint8)
   n[:,3]=(np.repeat(kinds,3)+hi*128).view('i1')
   c=np.zeros((len(v),3),dtype='u1');c[:,0]=cs[0,0];c[:,2]=cs[0,2];c[:,1]=np.rint(ph).clip(0,255).astype('u1')
   i=np.arange(len(v),dtype='<u4')
   assert np.max(abs(ph-phase[ti].reshape(-1)))<1e-6
   trip.append({'face':f,'stockExact':False,'vertices':len(v),'indices':len(i),'coplanarTriangles':int(cop.sum()),'opaqueReliefTriangles':int((~cop).sum()),'pockets':pockets,'sourceGuardCount':len(r['guardRects']),'exactGuardChecks':guardChecks,'maxAngleWithinPlanarQuadDeg':float(maxPairAngle),'maxOBBOutsideM':max(oob,0),'maxAnalyticPhaseError':float(np.max(abs(phase-analytic))),'projectedUVArea':float(area),'outerFourExact':True})
  V.append(v);N.append(n);C.append(c);PH.append(ph);I.append(i+offset);offset+=len(v)
 p=np.concatenate(V).astype('<f4');n=np.concatenate(N);c=np.concatenate(C);ph=np.concatenate(PH).astype('<f4');i=np.concatenate(I).astype('<u4')
 assert len(p)==len(n)==len(c)==len(ph) and np.all(i<len(p));assert trip[2]['stockExact'] and trip[3]['stockExact']
 records.append({**s,'replacement':{'vertices':len(p),'indices':len(i),'pos':b64(p),'nrm':b64(n),'paint':b64(c),'idx':b64(i),'phase':b64(ph)}})
 receipt.append({'piece':s['piece'],'cell':s['cell'],'nativeHash':s['nativeHash'],'perFace':trip,'totalVertices':len(p),'totalIndices':len(i),'protectedTopBottomExact':True})
newraw=json.dumps({**raw,'cells':records},separators=(',',':')).encode()
(P/'housing-phase-data.json.gz').write_bytes(gzip.compress(newraw,mtime=0,compresslevel=9))
(P/'rectilinear-packing-receipt.json').write_text(json.dumps({'decodedSHA256':hashlib.sha256(newraw).hexdigest(),'sourcePriorSHA256':hashlib.sha256((prior/'housing-phase-data.json.gz').read_bytes()).hexdigest(),'sourceH11PlacementsSHA256':hashlib.sha256((old/'placements.json.gz').read_bytes()).hexdigest(),'records':receipt,'scope':'Prior exact guarded source faces, unchanged outer planar triangulation, shallow equal-depth rectangular bevel rings and one planar back. New material tags only generated recesses, no new GLBs.'},indent=2)+'\n')
print(len(records),'owners',sum(x['totalVertices'] for x in receipt),'vertices',sum(x['totalIndices']//3 for x in receipt),'triangles',sum(len(f.get('pockets',[])) for x in receipt for f in x['perFace']),'pockets',sum(f.get('exactGuardChecks',0) for x in receipt for f in x['perFace']),'guard checks')
