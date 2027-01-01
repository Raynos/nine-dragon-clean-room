"""Export ten local (five families x two tiers) source-Shape model candidates as self-contained glTF 2.0 GLBs.
Weights/materials are native Shape plain colours; roughness and metallic are an
approximation of native runtime intent. No rendered texture/surface is substituted.
"""
import json, struct, sys, math
from pathlib import Path
from collections import defaultdict
import numpy as np
src=Path(sys.argv[1]); dst=Path(sys.argv[2]); dst.mkdir(exist_ok=True)
catalogue=json.loads((src/'catalogue.json').read_text())
def glb(name,d):
    p=np.array(d['pos'],dtype='<f4').reshape(-1,3);n=np.array(d['norm'],dtype='<f4').reshape(-1,3);c=np.array(d['color'],dtype='<f4').reshape(-1,4)
    ns=np.linalg.norm(n,axis=1); n[ns<.01]=[0,1,0]; n/=np.linalg.norm(n,axis=1)[:,None]
    f=np.array(d['index'],dtype='<u4').reshape(-1,3)
    assert np.all(np.isfinite(p)) and len(p)==len(n)==len(c)
    assert f.min()>=0 and f.max()<len(p)
    a=np.array(d['surf'],dtype=np.uint8).reshape(-1,4); w=np.array(d['wet'],dtype=np.uint8)
    assert np.all(a[:,0]==255)
    data=bytearray();vs=[];access=[]
    def put(x,target,component,kind,count,minmax=False):
        while len(data)%4:data.append(0)
        off=len(data);data.extend(x.tobytes()); vi=len(vs)
        vs.append(dict(buffer=0,byteOffset=off,byteLength=x.nbytes,target=target))
        q=dict(bufferView=vi,componentType=component,count=count,type=kind)
        if minmax:q.update(min=x.min(axis=0).tolist(),max=x.max(axis=0).tolist())
        access.append(q);return len(access)-1
    pos=put(p,34962,5126,'VEC3',len(p),True); normal=put(n,34962,5126,'VEC3',len(n)); col=put(c,34962,5126,'VEC4',len(c))
    groups=defaultdict(list)
    for i,t in enumerate(f):
      x=int(t[0]); rough=round((.86-.52*w[x]/255)*10)/10;metal=round(a[x,3]/255*10)/10
      groups[(rough,metal)].extend(t.tolist())
    mats=[];pr=[]
    for (rough,metal),ix in sorted(groups.items()):
      ids=np.array(ix,dtype='<u4')
      ind=put(ids,34963,5125,'SCALAR',len(ids))
      m=len(mats);mats.append(dict(name=f'Plain roughness {rough:.1f} metallic {metal:.1f}',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],roughnessFactor=rough,metallicFactor=metal),doubleSided=True))
      pr.append(dict(attributes={'POSITION':pos,'NORMAL':normal,'COLOR_0':col},indices=ind,material=m,mode=4))
    while len(data)%4:data.append(0)
    j=dict(asset=dict(version='2.0',generator='Hanging Village Shape export'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],meshes=[dict(name=name,primitives=pr)],materials=mats,accessors=access,bufferViews=vs,buffers=[dict(byteLength=len(data))])
    js=json.dumps(j,separators=(',',':')).encode()
    js+=b' '*((-len(js))%4)
    raw=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
    return raw,len(f),len(p),len(mats)
for a in catalogue['assets']:
    for fk,tk in [('file','triangles'),('farFile','farTriangles')]:
        filename=a[fk]; n=Path(filename).stem; d=json.loads((src/(n+'.json')).read_text())
        raw,tris,verts,mats=glb(n,d)
        assert tris==a[tk]
        (dst/filename).write_bytes(raw)
        print(filename,len(raw),tris,verts,mats)
