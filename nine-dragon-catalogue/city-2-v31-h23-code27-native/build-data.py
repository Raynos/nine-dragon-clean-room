import pathlib,json,gzip,numpy as np,hashlib,base64,re,collections
P=pathlib.Path(__file__).parent; M=P.parent.parent/'nd2-v31-hour23-code27-model'/'publish'; D=json.load(open(M/'source-owner-receipt.json'));L=D['exactPhysicalLedgerRow'];A=json.load(gzip.open(M/'axis-safe-side-mesh.json.gz'));T=np.array(A['triangles'],np.float32);T0=np.array(A['parentTriangles'],np.float32);axis=np.array(A['sourceAlongAxis']); at=np.array(D['nativeLocalStock']['at'],float); stock=D['nativeLocalStock'];W=np.array(D['worldStock']['pos'],np.float32).reshape(24,3);SN=np.array(stock['nrm'],np.int8).reshape(24,4);SP=np.array(stock['paint'],np.uint8).reshape(24,3);SI=np.array(stock['idx'],np.uint32);SV=np.array(stock['pos'],np.float32).reshape(24,3)
v=(T-at).astype(np.float32);src=(T0-at).astype(np.float32);rr=(v.astype(float)+at).astype(np.float32);ss=(src.astype(float)+at).astype(np.float32);ix=np.arange(len(T));assert np.array_equal(rr,T) and np.array_equal(ss,T0);assert np.array_equal(rr[ix,:,axis],ss[ix,:,axis]) and np.array_equal(rr[:,:,1],ss[:,:,1])
N=np.cross(v[:,1].astype(float)-v[:,0],v[:,2].astype(float)-v[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];N=np.rint(N*127).astype(np.int8);n=N.astype(float);n/=np.linalg.norm(n,axis=1)[:,None];assert np.array_equal(np.where(abs(n[:,0])>abs(n[:,2]),2,0),axis) and np.all(abs(n[:,1])<=.6)
# Valid per-corner source binary phase metadata. Code27 uses world along/y, not across/high (the latter for source other materials/near). Exact original corner bits retained.
faceRows=json.load(open(M/'phase-study-receipt.json'))['faceRows'];V=[]; NR=[]; PT=[]; I=[]; seen={};expanded=[];start=0
for fr in faceRows:
 f=fr['face'];stop=start+fr['triangles'];along=0 if fr['sourceAlongWorldAxis']=='x' else 2;w=W[f*4:f*4+4];nw=SN[f*4:f*4+4];pw=SP[f*4:f*4+4];ylo,yhi=w[:,1].min(),w[:,1].max();u0,u1=w[:,along].min(),w[:,along].max();cl=pw[w[:,along]==u0,1];ch=pw[w[:,along]==u1,1];assert len(set(cl))==len(set(ch))==1 and cl[0]!=ch[0]
 for i in range(start,stop):
  for j in range(3):
   u=T0[i,j,along];y=T0[i,j,1];hi=int(y>=(ylo+yhi)/2);ac=int(cl[0] if u<(u0+u1)/2 else ch[0]);nn=np.array([*N[i],-101 if hi else 27],np.int8);pp=np.array([164,ac,152],np.uint8);vv=v[i,j];key=vv.tobytes()+nn.tobytes()+pp.tobytes()
   for k in range(4):
    if np.array_equal(T0[i,j],w[k]):
     assert (nn[3]==nw[k,3]) and np.array_equal(pp,pw[k]),(f,k)
   if key not in seen:seen[key]=len(V);V.append(vv);NR.append(nn);PT.append(pp)
   I.append(seen[key]);expanded.append(key)
 start=stop
assert start==len(T)
# Exact source stock lower first then upper; untouched original bytes and valid source indexing.
for k in [12,8]:
 offset=len(V);V.extend(SV[k:k+4]);NR.extend(SN[k:k+4]);PT.extend(SP[k:k+4]);I.extend(SI[k//4*6:k//4*6+6]-k+offset)
V=np.asarray(V,dtype='<f4');NR=np.asarray(NR,np.int8);PT=np.asarray(PT,np.uint8);I=np.asarray(I,dtype='<u4');assert all(V[I[i]].tobytes()+NR[I[i]].tobytes()+PT[I[i]].tobytes()==x for i,x in enumerate(expanded));assert np.array_equal(V[I[:len(T)*3]].reshape(T.shape),v)
encode=lambda a:base64.b64encode(a.tobytes()).decode()
rep=dict(vertices=len(V),indices=len(I),pos=encode(V),nrm=encode(NR),paint=encode(PT),idx=encode(I));s=dict(cell=L['cell'],piece=L['piece'],nth=L['row'],pieceIndex=L['pieceIndex'],center=L['center'],half=L['half'],sourceGroup=L['group'],sourceShape=D['shape'],sourceKind=D['kind'],design='01-original-timber-panel-shell-axis-safe',phase='code27-axis-safe-original-parent-phase',preserveBottom=True,rot=L['rot'],paint=L['paint'],at=stock['at'],stock={k:stock[k] for k in ('pos','nrm','paint','idx')},nativeHash=D['sourceNativeHash'],replacement=rep)
data=dict(format='nd2-v31-h23-code27-owner20718-proof-v1',sourcePin=D['pin'],cells=[s]);raw=json.dumps(data,separators=(',',':')).encode();(P/'v31-far-art-pilot-data.json.gz').write_bytes(gzip.compress(raw,mtime=0))
# Runtime exact candidate bytes are pinned directly; no generic code27 support / mathematical tolerance to unapproved candidates.
p=P/'opaque-deck-adapter.ts';txt=p.read_text();txt=re.sub(r'^const ALLOWED:.*?;$','const ALLOWED:Record<string,readonly (string|number|boolean)[]> = '+json.dumps({L['piece']:[L['group'],D['sourceNativeHash'],27,s['phase'],s['design'],True,D['shape'],D['kind']]},separators=(',',':'))+';',txt,flags=re.M)
txt=txt.replace("&&([18,19].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=1.2-1e-6);","&&s.paint.as===27&&s.paint.tint===164&&s.phase==='code27-axis-safe-original-parent-phase'&&s.stock.paint[2]===152;")
txt=txt.replace("const d=s.replacement; if(","const d=s.replacement; if(JSON.stringify(d)!==APPROVED_REPLACEMENT)throw Error('Unapproved exact code27 candidate packed bytes'); if(")
txt=txt.replace("function decode(s:Source):Arrays {", "const APPROVED_REPLACEMENT = "+json.dumps(json.dumps(rep,separators=(',',':')))+";\nfunction decode(s:Source):Arrays {")
txt=txt.replace("nd2-v31-h22-opaque-banks-proof-v1",data['format']).replace('data.cells.length>56','data.cells.length>2').replace('H22OpaquePilot','H23Code27Pilot')
# Keep strict source near handling in caller, same source cap/owner/material guard stock API, only dedicated desktop optional.
p.write_text(txt)
receipt=dict(sourcePin=D['pin'],exactOwner=L['piece'],nativeHash=D['sourceNativeHash'],sideTriangles=len(T),candidateVertices=len(V),candidateTriangles=len(I)//3,originalExpandedCornerBytesExact=len(expanded)*19,originalSourceCornerBinaryPhaseExact=True,sourceWorldAlongAndYExact=True,packedSourceAxisNoFlips=True,exactNativeCaps=True,dataSHA256=hashlib.sha256(raw).hexdigest(),approvedPackedReplacementSHA256=hashlib.sha256(b''.join(x.tobytes()for x in (V,NR,PT,I))).hexdigest(),scope='Owner-specific exact preapproved byte gate, source world-space code27 original material no global code27 admission')
(P/'packing-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
