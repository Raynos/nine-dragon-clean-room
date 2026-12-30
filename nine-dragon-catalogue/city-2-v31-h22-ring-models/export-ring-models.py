"""Actual complete existing source owner GLBs with exact cell-local Float32 positions.
Same stock proxy materials for stock/candidate, not actual renderer or collision replacements.
"""
import sys,pathlib,json,gzip,hashlib,struct,math,io,collections
import numpy as np
from PIL import Image
P,F,R,W=map(pathlib.Path,sys.argv[1:5]);W.mkdir(exist_ok=True,parents=True)
selected=json.load(open(P/'selected-representatives.json'))['rows']
sourceData=json.load(gzip.open(F/'native-faces.json.gz'));src={(a['piece'],a['face']):a for a in sourceData['targets']}
fits={(a['owner'],a['source']['face']):a for a in json.load(gzip.open(F/'placements.json.gz'))}
sourceOwners={x['piece']:x for x in json.load(gzip.open(F/'current-housing-source.json.gz'))}
addresses=json.load(gzip.open(F/'group0-exact-closed-address-guards.json.gz'))
# Read only frozen source geometry/masks. Import the matching stock proxy evaluator without its candidate planning loop.
save=sys.argv[:];sys.argv=[sys.argv[0],str(F),str(R)]
ns={'__name__':'stock_proxy'};exec((P/'stock-proxy-functions.py').read_text(),ns);sys.argv=save
bake,corners=ns['bake'],ns['corners']
palette=sourceData['palette'];nameOf={0:'x+',1:'x-',2:'top',3:'bottom',4:'z+',5:'z-'}

def writeGLB(J,B,path):
 J['buffers']=[{'byteLength':len(B)}];jb=json.dumps(J,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);B+=b'\0'*((-len(B))%4);J['buffers'][0]['byteLength']=len(B);jb=json.dumps(J,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4)
 blob=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(B))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(B),b'BIN\0')+B
 path.write_bytes(blob);return hashlib.sha256(blob).hexdigest()

def stockface(s,f):
 stock=s['stock'];V=np.array(stock['pos'],dtype='<f4').reshape(6,4,3)[f];N=np.array(stock['nrm'],dtype='i1').reshape(6,4,4)[f];C=np.array(stock['paint'],dtype='u1').reshape(6,4,3)[f];I=np.array(stock['idx'],dtype='<u4').reshape(6,2,3)[f]-4*f
 assert I.max()<4 and I.min()>=0
 return V,N,C,I

def nativeUV(s,f,a):
 V,N,C,I=stockface(s,f)
 if a is None:return np.array([[0,0],[1,0],[1,1],[0,1]],dtype=float)
 ordered=corners(a);loc=np.array(a['faceLocalPos'],dtype='<f4');wp=np.array(a['facePos'],dtype='<f4')
 order=[int(np.argmin(np.linalg.norm(wp.astype(float)-x,axis=1)))for x in ordered]
 target=loc[order];assert len(set(order))==4 and {tuple(x)for x in target}=={tuple(x)for x in V}
 m={tuple(x):uv for x,uv in zip(target,[[0,0],[1,0],[1,1],[0,1]])}
 return np.array([m[tuple(x)]for x in V],dtype=float)

def stockProxy(row,s):
 cache={};facts=[]
 for f in (0,1,4,5):
  a=src[(s['piece'],f)];C=corners(a);N=np.cross(C[1]-C[0],C[3]-C[0]);N/=np.linalg.norm(N);N*=1 if N@np.array(a['normal'])>0 else -1
  a={**a,'normal':N.tolist()}
  stock,trial,lamp,mask,L,H,im,hold,rects=bake(a,C,0)
  # Use stock unchanged for both meshes including guarded apertures and lamp proxy.
  rgb=np.rint(np.clip(stock+lamp,0,1)**(1/2.2)*255).astype('u1')
  b=io.BytesIO();Image.fromarray(rgb,'RGB').save(b,format='PNG',optimize=True);tex=b.getvalue();cache[f]=tex
  facts.append({'face':f,'stockTextureProxySHA256':hashlib.sha256(tex).hexdigest(),'width':len(rgb[0]),'height':len(rgb),'guardedTexels':int(mask.sum()),'sourceWorkerGuardMatched':not hold,'sourceNominalAndActualGuardRects':len(rects),'scope':'Same exact source nominal source stock-color/lamp QA proxy texture in both stock and candidate; never substitute actual native source procedural shader.'})
 return cache,facts

def make(row,s,cache,path,candidate):
 center=np.array(s['center'],dtype=float);origin=np.array(s['at'],dtype='<f4')
 # glTF accessor positions are EXACT native cell-local Float32. Node translation centers the preview.
 # At source replay, replace preview centering with native source cell origin; no reconstructive rounding.
 J={'asset':{'version':'2.0','generator':'ND2 H22 actual current source ring tier complete-owner fit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':row['design'],'translation':(origin.astype(float)-center).tolist(),'extras':{'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','sourcePiece':s['piece'],'sourceCell':s['cell'],'sourceNth':s['nth'],'nativeMeshHash':s['nativeHash'],'sourcePlacementCellOrigin':s['at'],'sourceOwnerCenter':s['center'],'geometryPositionFrame':'Exact native source cell-local Float32; preview node translation centers at original owner center. Native integration uses exact cell-origin + source arrays, not proxy GLB shader.','sourcePaint':s['paint'],'scope':'Complete original visual owner; original physics/collision/near unchanged in source; isolated QA texture proxy, not actual original city shader.'}}],'meshes':[{'primitives':[]}],'bufferViews':[],'accessors':[],'materials':[],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'textures':[],'images':[]}
 B=bytearray()
 def view(b,target=None):
  off=len(B);B.extend(b);n=len(b)
  while len(B)%4:B.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':n}
  if target:d['target']=target
  i=len(J['bufferViews']);J['bufferViews'].append(d);return i
 def acc(a,kind,typ,target,limits=False):
  x=np.ascontiguousarray(a,dtype='<f4' if typ==5126 else '<u4');v=view(x.tobytes(),target);d={'bufferView':v,'componentType':typ,'count':len(x),'type':kind}
  if limits:d.update(min=x.min(0).tolist(),max=x.max(0).tolist())
  i=len(J['accessors']);J['accessors'].append(d);return i
 allV=[];allF=[];cursor=0;faces=[]
 for f in range(6):
  V,N,C,I=stockface(s,f);a=src.get((s['piece'],f));fit=fits.get((s['piece'],f))
  changed=candidate and fit is not None and bool(fit['pockets']) and not fit.get('screenGeometryHeld')
  if changed:
   X=np.array(fit['verticesLocal'],dtype='<f4');UV=np.array(fit['uv'],dtype='<f4');IX=np.array(fit['triangles'],dtype='<u4')
   assert {tuple(x)for x in X[:4]}=={tuple(x)for x in V}
  else:X=V;UV=nativeUV(s,f,a).astype('<f4');IX=I
  F=X[IX.ravel()];U=UV[IX.ravel()];I0=np.arange(len(F),dtype='<u4').reshape(-1,3);cross=np.cross(F[I0[:,1]].astype(float)-F[I0[:,0]],F[I0[:,2]].astype(float)-F[I0[:,0]])
  magnitude=np.linalg.norm(cross,axis=1);assert magnitude.min()>1e-10;assert np.min(cross@N[0,:3].astype(float))>0
  normal=np.repeat(cross/magnitude[:,None],3,axis=0).astype('<f4')
  pos=acc(F,'VEC3',5126,34962,True);norm=acc(normal,'VEC3',5126,34962);uv=acc(U,'VEC2',5126,34962);ix=acc(I0.ravel(),'SCALAR',5125,34963)
  mat={'name':nameOf[f]+' identical stock QA proxy','pbrMetallicRoughness':{'roughnessFactor':.88,'metallicFactor':0}}
  if f in cache:
   tex=cache[f];J['images'].append({'bufferView':view(tex),'mimeType':'image/png'});J['textures'].append({'source':len(J['images'])-1,'sampler':0});mat['pbrMetallicRoughness']['baseColorTexture']={'index':len(J['textures'])-1}
  else:
   c=palette[s['paint']['tint']];rgb=[min(.85,(((c>>z)&255)/255)**2*1.2)*.84 for z in (16,8,0)]
   mat['pbrMetallicRoughness']['baseColorFactor']=rgb+[1.]
  J['materials'].append(mat)
  meta={'sourceFace':f,'sourceLocalCoordinateFrame':'native cell-local Float32','nativeStockSurfaceUnchanged':not changed,'stockSourceKind':s['paint']['as'],'stockVerticalPitchM':3.2,'legacyStockCornerAcross':C[:,1].tolist(),'stockOwn':int(C[0,2]),'stockTint':int(C[0,0]),'sourceRealPhaseMapping':'Exact planar UV and source original across boxes; use native phase packed data for actual source shader.', 'candidatePocketCount':len(fit['pockets'])if changed else 0}
  J['meshes'][0]['primitives'].append({'attributes':{'POSITION':pos,'NORMAL':norm,'TEXCOORD_0':uv},'indices':ix,'mode':4,'material':len(J['materials'])-1,'extras':meta})
  allV.extend(F.tolist());allF.extend((I0+cursor).tolist());cursor+=len(F);faces.append({'face':f,'triangles':len(I0),'candidate':changed,'stockExact':not changed,'pockets':meta['candidatePocketCount'],'originalBoundaryCornersExact':4})
 # Entire actual visual owner is closed manifold including exact source tangent/top/bottom.
 weld={};ids=[]
 for v in allV:ids.append(weld.setdefault(tuple(v),len(weld)))
 edge=collections.Counter();direct=collections.Counter()
 for a,b,c in allF:
  a,b,c=ids[a],ids[b],ids[c];assert len({a,b,c})==3
  for x,y in ((a,b),(b,c),(c,a)):edge[tuple(sorted((x,y)))]+=1;direct[(x,y)]+=1
 assert set(edge.values())=={2},(row['design'],candidate,collections.Counter(edge.values()))
 assert all(direct[(a,b)]==direct[(b,a)]for a,b in edge);assert len(weld)-len(edge)+len(allF)==2
 sha=writeGLB(J,B,path)
 return {'sha256':sha,'triangles':len(allF),'vertices':len(allV),'weldedVertices':len(weld),'weldedEdges':len(edge),'closedCompleteManifold':True,'Euler':2,'originalSourceFaceBoundaryCornersExact':24,'faces':faces,'sourceNativeCellOrigin':s['at'],'previewCenterNodeTranslation':(origin.astype(float)-center).tolist()}

rows=[]
qa={}
for row in selected:
 s=sourceOwners[row['sourceOwner']];assert s['nativeHash']==row['source']['meshHash'] and s['cell']==row['source']['cell'] and s['nth']==row['source']['row']
 addrs=[(k,v)for k,v in addresses if v['originalOwner']==s['piece']];radial=sum(v['side']in ('z+','z-')for k,v in addrs);assert len(addrs)==row['sourceOriginalClosedAddressAssociations']
 cache,texfacts=stockProxy(row,s)
 before=make(row,s,cache,W/('stock-'+row['file']),False);after=make(row,s,cache,P/row['file'],True)
 assert before['triangles']==12 and after['triangles']>12 and sum(x['candidate']for x in after['faces'])==2 and sum(x['stockExact']for x in after['faces'])==4
 assert after['faces'][2]['stockExact']and after['faces'][3]['stockExact']
 rows.append({**row,**after,'actualClosedAddressesGuarded':len(addrs),'actualRadialClosedAddressesGuarded':radial,'actualTangentStockAddressesHeld':len(addrs)-radial,'stockPreviewSHA256':before['sha256'],'sourceStockAndCandidateSameExactMaterialProxy':True,'materialProxyFacts':texfacts})
 qa[s['piece']]=addrs
 print(row['design'],s['piece'],after['triangles'],'closed',len(addrs),'guards',flush=True)
(P/'representatives.json').write_text(json.dumps(rows,indent=2)+'\n')
(P/'representative-closed-addresses.json.gz').write_bytes(gzip.compress(json.dumps(qa,separators=(',',':')).encode(),mtime=0))
print('complete existing geometric models',len(rows))
