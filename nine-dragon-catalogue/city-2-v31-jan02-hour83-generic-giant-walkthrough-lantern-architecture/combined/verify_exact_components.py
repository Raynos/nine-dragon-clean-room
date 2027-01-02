"""Independent semantic and raw binary parity test for a two-node packed canopy GLB."""
from pathlib import Path
import copy,json,hashlib,struct,argparse
H=lambda b:hashlib.sha256(b).hexdigest();D=Path(__file__).resolve().parents[1]
def rd(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);n2=struct.unpack_from('<I',b,20+n)[0];return j,b[28+n:28+n+n2],b

def verify(frame,paper,out):
 parts=[(p,*rd(p))for p in (frame,paper)];C,buf,whole=rd(out);assert len(C['nodes'])==len(C['meshes'])==2 and C['scene']==0 and C['scenes']==[{'nodes':[0,1]}];assert C['nodes']==[{'mesh':0,'name':'Cane structure'},{'mesh':1,'name':'Warm paper panels'}];keys=('bufferViews','accessors','materials','textures','images','samplers','meshes','nodes');offset={k:0 for k in keys};base=0;rows=[]
 def view(doc,b,i):
  v=doc['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
 for component,P,data,raw in parts:
  assert buf[base:base+len(data)]==data;component_index=offset['meshes'];old=P['meshes'][0];new=C['meshes'][component_index];assert len(old['primitives'])==len(new['primitives']);pr=[];tri=0
  # BufferViews exact byte data, metadata with only buffer offset/index addressing adjustment.
  for i,a in enumerate(P['bufferViews']):
   b=copy.deepcopy(C['bufferViews'][offset['bufferViews']+i]);b['byteOffset']=b.get('byteOffset',0)-base;assert a==b;assert view(P,data,i)==view(C,buf,offset['bufferViews']+i)
  for i,a in enumerate(P['accessors']):
   b=copy.deepcopy(C['accessors'][offset['accessors']+i]);b['bufferView']-=offset['bufferViews'];assert a==b
  for i,a in enumerate(P['images']):
   b=copy.deepcopy(C['images'][offset['images']+i]);b['bufferView']-=offset['bufferViews'];assert a==b;assert view(P,data,a['bufferView'])==view(C,buf,C['images'][offset['images']+i]['bufferView'])
  for i,a in enumerate(P['textures']):
   b=copy.deepcopy(C['textures'][offset['textures']+i]);b['source']-=offset['images'];b['sampler']-=offset['samplers'];assert a==b
  for i,a in enumerate(P['samplers']):assert a==C['samplers'][offset['samplers']+i]
  for i,a in enumerate(P['materials']):
   b=copy.deepcopy(C['materials'][offset['materials']+i]);
   for q in b.get('pbrMetallicRoughness',{}).values():
    if isinstance(q,dict)and'index'in q:q['index']-=offset['textures']
   for k in ['normalTexture','occlusionTexture','emissiveTexture']:
    if k in b:b[k]['index']-=offset['textures']
   assert a==b
  for a,b in zip(old['primitives'],new['primitives']):
   r=copy.deepcopy(b);r['indices']-=offset['accessors'];r['material']-=offset['materials'];r['attributes']={k:v-offset['accessors']for k,v in r['attributes'].items()};assert a==r;count=P['accessors'][a['indices']]['count'];assert count%3==0;tri+=count//3
   pr.append({'triangles':count//3,'indicesSHA256':H(view(P,data,P['accessors'][a['indices']]['bufferView'])),'attributeViewSHA256':{k:H(view(P,data,P['accessors'][v]['bufferView']))for k,v in a['attributes'].items()},'materialSemanticallyExact':True})
  node=C['nodes'][offset['nodes']];assert node['mesh']==component_index and not any(k in node for k in ('scale','rotation','translation','matrix','children'))
  rows.append({'component':component.name,'sourceSHA256':H(raw),'componentNode':node['name'],'triangles':tri,'bufferChunkSHA256':H(data),'entireBufferChunkByteIdentical':True,'allBufferViewsAccessorsImagesTexturesMaterialSemanticsExact':True,'primitiveSemanticsExact':True,'identityTransform':True,'primitives':pr,'materialCount':len(P['materials']),'imageCount':len(P['images'])});base+=len(data)
  for k in keys:offset[k]+=len(P[k])
 assert set(C['extensionsUsed'])==set().union(*(set(x[1].get('extensionsUsed',[]))for x in parts));assert all(offset[k]==len(C[k])for k in keys);assert base==len(buf);assert [x['triangles']for x in rows]==[13280,7380]
 return {'file':out.name,'sha256':H(whole),'bytes':len(whole),'triangles':sum(x['triangles']for x in rows),'nodes':2,'materials':len(C['materials']),'images':len(C['images']),'sourceBufferChunksExactlyConcatenated':True,'noVertexOrIndexReencode':True,'noTransformsChanged':True,'components':rows}
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--frame',type=Path,default=D/'v2/models/long-open-curved-cane-lantern-architectural-frame.glb');a.add_argument('--paper',type=Path,default=D/'paper-only/models/partially-covered-large-curved-warm-emissive-paper-canopy.glb');a.add_argument('--out',type=Path,default=D/'combined/models/complete-open-curved-cane-and-emissive-paper-canopy.glb');a.add_argument('--receipt',type=Path,default=D/'combined/exact-component-parity.json');a=a.parse_args();r=verify(a.frame,a.paper,a.out);a.receipt.write_text(json.dumps(r,indent=2)+'\n');print({k:v for k,v in r.items()if k!='components'})
