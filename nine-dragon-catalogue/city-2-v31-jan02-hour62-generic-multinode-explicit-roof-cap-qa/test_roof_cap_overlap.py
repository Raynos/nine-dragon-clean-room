from pathlib import Path
from tempfile import TemporaryDirectory
import json,struct,hashlib,numpy as np
from audit_roof_cap_overlap import audit

def build(p,nodespec):
 # Opaque procedural square planes used only as test fixtures, world coords from flat node matrix.
 pack=bytearray();views=[];acc=[];meshes=[];nodes=[]
 def add(a,typ,ct):
  data=a.tobytes();z=len(pack);pack.extend(data);views.append(dict(buffer=0,byteOffset=z,byteLength=len(data)))
  acc.append(dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=typ));return len(acc)-1
 for i,(x,y,z,material) in enumerate(nodespec):
  pos=np.array([[0,0,0],[0,0,1],[1,0,1],[1,0,0]],dtype='<f4')
  ii=np.array([0,1,2,0,2,3],dtype='<u4');P=add(pos,'VEC3',5126);I=add(ii,'SCALAR',5125)
  meshes.append(dict(primitives=[dict(attributes=dict(POSITION=P),indices=I,material=material,mode=4)]))
  M=np.eye(4);M[:3,3]=[x,y,z];nodes.append(dict(mesh=i,name='fixture-'+str(i),matrix=M.T.flatten().tolist()))
 j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=[{},{}],buffers=[dict(byteLength=len(pack))],bufferViews=views,accessors=acc)
 J=json.dumps(j,separators=(',',':')).encode();J+=b' '*((-len(J))%4);pack.extend(b'\0'*((-len(pack))%4))
 b=struct.pack('<4sII',b'glTF',2,28+len(J)+len(pack))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(pack),b'BIN\0')+pack;p.write_bytes(b)
 return dict(glbSHA256=hashlib.sha256(b).hexdigest(),roofNodeIndices=[0])

cases=[
 ('coincident-different',[(0,0,0,0),(.5,0,0,1)],1,1,.5),
 ('edge-only',[(0,0,0,0),(1,0,0,1)],0,0,0),
 ('separate-heights',[(0,0,0,0),(0,.02,0,1)],0,0,0),
 ('hidden-joint',[(0,0,0,0),(.5,0,0,1),(0,.2,0,0)],1,0,.5),
 ('same-material',[(0,0,0,0),(.5,0,0,0)],1,1,.5),
]
out=[]
with TemporaryDirectory()as d:
 for name,spec,potential,visible,area in cases:
  p=Path(d)/(name+'.glb');r=audit(p,build(p,spec));assert r['potentialNodePairs']==potential and r['sampledExposedNodePairs']==visible and abs(r['potentialPairAreaM2']-area)<1e-6,(name,r)
  if name=='same-material':assert r['differentMaterialExposedAreaM2']==0
  out.append(dict(name=name,potentialNodePairs=potential,sampledExposedNodePairs=visible,potentialPairAreaM2=area))
 p=Path(d)/'bad-sha.glb';r=build(p,cases[0][1]);r['glbSHA256']='0'*64
 try:audit(p,r);raise RuntimeError('bad hash not rejected')
 except AssertionError:out.append(dict(name='SHA mismatch refused',pass_=True))
Path(__file__).with_name('synthetic-actual-glb-fixture-proof.json').write_text(json.dumps(dict(scope='Actual tiny generated static GLBs, no game data.',passed=len(out),cases=out),indent=2))
print(len(out),'fixtures passed')
