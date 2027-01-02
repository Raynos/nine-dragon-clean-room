"""Independent actual GLB fixtures with known geometric overlap and exposure."""
from pathlib import Path
import tempfile,json,struct,math,sys,numpy as np
from roof_overlap_audit import audit
def quad(x0,x1,z0,z1,y=0,slope=0):
 # upward normals (Y up)
 A=np.array([[x0,y+slope*x0,z0],[x0,y+slope*x0,z1],[x1,y+slope*x1,z1],[x1,y+slope*x1,z0]],'<f4')
 return A[[0,1,2,0,2,3]].reshape(-1,3,3)
def glb(path,rows):
 B=bytearray();buf=[];acc=[];pr=[];mats=[]
 def arr(x,c,t):
  off=len(B);v=x.tobytes();B.extend(v);B.extend(b'\0'*((-len(B))%4))
  buf.append({'buffer':0,'byteOffset':off,'byteLength':len(v)});acc.append({'bufferView':len(buf)-1,'componentType':c,'count':len(x),'type':t});return len(acc)-1
 for mat,T in rows:
  if mat not in mats:mats.append(mat)
  pts=np.asarray(T,'<f4').reshape(-1,3)
  a=arr(pts,5126,'VEC3');acc[a]['min']=pts.min(0).tolist();acc[a]['max']=pts.max(0).tolist()
  i=arr(np.arange(len(pts),dtype='<u2'),5123,'SCALAR')
  pr.append({'attributes':{'POSITION':a},'indices':i,'material':mats.index(mat)})
 g={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':pr}],'materials':[{'name':n}for n in mats],'buffers':[{'byteLength':len(B)}],'bufferViews':buf,'accessors':acc}
 j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B)
with tempfile.TemporaryDirectory() as d:
 D=Path(d);A=quad(0,2,0,2);B=quad(1,3,1,3)
 C=[
 ('positive', [('roof',A),('wall',B)],1,True,None),
 ('edge-only', [('roof',A),('wall',quad(2,4,0,2))],0,False,None),
 ('hidden', [('roof',A),('wall',B),('upper-cap',quad(-1,4,-1,4,1))],1,False,None),
 ('separated', [('roof',A),('wall',quad(1,3,1,3,.001))],0,False,None),
 ('pitched-positive',[('roof',quad(0,2,0,2,0,.5)),('wall',quad(1,3,1,3,0,.5))],1,True,None),
 ('opposite-normal-internal-contact',[('roof',A),('underside',B[:,::-1])],0,False,None),
 ('role-excluded',[('roof',A),('wall',B),('isolated-roof-role',quad(10,11,10,11))],0,False,[[4,6]]),
 ('role-includes-overlap',[('roof',A),('wall',B)],1,True,[[0,2]]),
 ('same-material-overlap',[('roof',A),('roof',B)],1,True,None)]
 R=[]
 for n,F,expected,exposed,rr in C:
  p=D/(n+'.glb');glb(p,F);r=audit(p,rr);a=r['projectedPairAreaSumM2NotUniqueUnion'].get('allPairs',0);e=r['pairCounts'].get('exposedPairs',0)>0
  assert math.isclose(a,expected,abs_tol=1e-6),(n,a,expected);assert e==exposed,(n,e,exposed)
  if n=='same-material-overlap':assert r['pairCounts'].get('sameMaterial',0)>0 and r['pairCounts'].get('differentMaterial',0)==0
  R.append({'test':n,'expectedPairAreaM2':expected,'actualPairAreaM2':a,'expectedExposed':exposed,'actualExposed':e,'actualInputGLBSHA256':r['sha256'],'status':'PASS'})
 print(json.dumps({'scope':'Nine independent source-neutral actual binary synthetic fixture tests; no gameplay claim','tests':R},indent=2))
