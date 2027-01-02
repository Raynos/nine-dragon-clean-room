"""Exact, deterministic binary concatenation of independent cane and paper local-metre components.
No mesh repacking, vertex processing, transforms, or texture re-encoding.
The components can be generated in a temporary directory from the original source-neutral builders.
"""
from pathlib import Path
import argparse,copy,hashlib,json,struct
D=Path(__file__).resolve().parents[1]
H=lambda b:hashlib.sha256(b).hexdigest()
FRAME='long-open-curved-cane-lantern-architectural-frame.glb'
PAPER='partially-covered-large-curved-warm-emissive-paper-canopy.glb'
OUT='complete-open-curved-cane-and-emissive-paper-canopy.glb'

def read(path):
 b=path.read_bytes();magic,version,total,n,kind=struct.unpack_from('<5I',b);assert (magic,version,total,kind)==(0x46546C67,2,len(b),0x4e4f534a)
 j=json.loads(b[20:20+n]);bl,typ=struct.unpack_from('<2I',b,20+n);assert typ==0x004e4942;data=b[28+n:28+n+bl];assert len(data)==bl and len(j['buffers'])==1 and 0<=bl-j['buffers'][0]['byteLength']<=3 and not any(data[j['buffers'][0]['byteLength']:])
 return j,data,b

def concat(frame,paper,out):
 inputs=[(frame,*read(frame)),(paper,*read(paper))];A=copy.deepcopy(inputs[0][1]);data=bytearray(inputs[0][2]);B=copy.deepcopy(inputs[1][1]);bdata=inputs[1][2];offsets={k:len(A[k])for k in ['bufferViews','accessors','materials','textures','images','samplers','meshes','nodes']};shift=len(data);assert shift%4==0;data.extend(bdata)
 for q in B['bufferViews']:assert q['buffer']==0;q['byteOffset']=q.get('byteOffset',0)+shift
 for q in B['accessors']:q['bufferView']+=offsets['bufferViews'];assert 'sparse'not in q
 for q in B['images']:q['bufferView']+=offsets['bufferViews']
 for q in B['textures']:q['source']+=offsets['images'];q['sampler']+=offsets['samplers']
 for m in B['materials']:
  for q in m.get('pbrMetallicRoughness',{}).values():
   if isinstance(q,dict)and 'index'in q:q['index']+=offsets['textures']
  for k in ['normalTexture','occlusionTexture','emissiveTexture']:
   if k in m:m[k]['index']+=offsets['textures']
 for mesh in B['meshes']:
  for p in mesh['primitives']:
   p['indices']+=offsets['accessors'];p['material']+=offsets['materials'];p['attributes']={k:v+offsets['accessors']for k,v in p['attributes'].items()};assert 'targets'not in p
 for q in B['nodes']:
  q['mesh']+=offsets['meshes'];assert 'children'not in q and 'matrix'not in q and not any(k in q for k in ['translation','rotation','scale'])
 for k in offsets:A[k].extend(B[k])
 A['nodes'][0]['name']='Cane structure';A['nodes'][1]['name']='Warm paper panels';A['meshes'][0]['name']='Cane frame geometry';A['meshes'][1]['name']='Emissive paper geometry';A['scenes']=[{'nodes':[0,1]}];A['scene']=0;A['asset']['generator']='Independent environment geometry — exact component container';A['buffers']=[{'byteLength':len(data)}]
 if B.get('extensionsUsed'):A['extensionsUsed']=sorted(set(A.get('extensionsUsed',[])+B['extensionsUsed']))
 text=json.dumps(A,separators=(',',':')).encode();text+=b' '*((-len(text))%4);data.extend(b'\0'*((-len(data))%4));result=struct.pack('<III',0x46546c67,2,12+8+len(text)+8+len(data))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(data),0x004e4942)+data;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(result)
 return {'inputs':[H(x[3])for x in inputs],'output':H(result),'bytes':len(result)}
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--frame',type=Path,default=D/'v2/models'/FRAME);ap.add_argument('--paper',type=Path,default=D/'paper-only/models'/PAPER);ap.add_argument('--out',type=Path,default=D/'combined/models'/OUT);a=ap.parse_args();print(json.dumps(concat(a.frame,a.paper,a.out),indent=2))
