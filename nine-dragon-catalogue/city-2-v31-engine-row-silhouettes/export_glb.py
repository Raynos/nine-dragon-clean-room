"""Five local GLBs. Scan means are baked as representative vertex colours;
native Shape with actual city scan textures is the preferred runtime pathway."""
import json, struct, sys, math
from pathlib import Path
from collections import defaultdict
import numpy as np
root=Path(sys.argv[1]);dst=Path(sys.argv[2]);dst.mkdir(exist_ok=True)
data=json.loads((root/'source-native.scene.json').read_text()); scans=data['scans']; assets=json.loads((root/'catalogue.json').read_text())
def glb(name,d):
    p=np.asarray(d['pos'],dtype='<f4').reshape(-1,3); n=np.asarray(d['norm'],dtype='<f4').reshape(-1,3)
    ns=np.linalg.norm(n,axis=1); n[ns<.01]=[0,1,0]; n/=np.linalg.norm(n,axis=1)[:,None]
    t=np.asarray(d['tint'],dtype=np.uint8).reshape(-1,4);s=np.asarray(d['surf'],dtype=np.uint8).reshape(-1,4)
    color=np.ones((len(p),4),dtype='<f4');color[:,:3]=t[:,:3]/127.5
    for layer in set(s[:,0]):
        if layer!=255:color[s[:,0]==layer,:3]*=np.asarray(scans[layer]['mean'])
    color=np.clip(color,0,1);f=np.asarray(d['index'],dtype='<u4').reshape(-1,3)
    assert np.all(np.isfinite(p)) and len(p)==len(n)==len(color) and f.min()>=0 and f.max()<len(p)
    bf=bytearray();views=[];access=[]
    def put(x,target,component,k,count,minmax=False):
        while len(bf)%4:bf.append(0)
        off=len(bf);bf.extend(x.tobytes());vi=len(views)
        views.append(dict(buffer=0,byteOffset=off,byteLength=x.nbytes,target=target))
        q=dict(bufferView=vi,componentType=component,count=count,type=k)
        if minmax:q.update(min=x.min(axis=0).tolist(),max=x.max(axis=0).tolist())
        access.append(q);return len(access)-1
    pos=put(p,34962,5126,'VEC3',len(p),True);normal=put(n,34962,5126,'VEC3',len(n));col=put(color,34962,5126,'VEC4',len(color))
    groups=defaultdict(list)
    for tri in f:
        x=tri[0];layer=int(s[x,0]);rough=round((scans[layer]['rough'] if layer!=255 else .76)*(1-.42*t[x,3]/255),3)
        metal=.55 if layer!=255 and scans[layer]['kind']=='metal' else float(s[x,3])/255
        glow=s[x,2]/255;groups[(rough,metal,glow)].extend(tri.tolist())
    mats=[];prim=[]
    for (rough,metal,glow),ix in sorted(groups.items()):
        ids=np.asarray(ix,dtype='<u4');ind=put(ids,34963,5125,'SCALAR',len(ids));mi=len(mats)
        mt=dict(name=f'Scan-mean rough {rough:.3g}, metal {metal:.3g}',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],roughnessFactor=rough,metallicFactor=metal),doubleSided=True)
        if glow:mt['emissiveFactor']=[float(glow),float(glow)*.1,float(glow)*.05]
        mats.append(mt);prim.append(dict(attributes=dict(POSITION=pos,NORMAL=normal,COLOR_0=col),indices=ind,material=mi,mode=4))
    while len(bf)%4:bf.append(0)
    j=dict(asset=dict(version='2.0',generator='Nine Dragon City 2 Engine Row art candidate'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],meshes=[dict(name=name,primitives=prim)],materials=mats,accessors=access,bufferViews=views,buffers=[dict(byteLength=len(bf))])
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
    raw=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(bf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(bf),0x004e4942)+bf
    return raw,len(f),len(p),len(mats)
for a in assets:
    name=a['id'];d=data['scene'][name if name!='head-tail' else 'head-tail-1'];raw,tris,verts,mats=glb(name,d)
    assert tris==a['triangles']
    (dst/a['file']).write_bytes(raw);print(a['file'],len(raw),tris,verts,mats)
