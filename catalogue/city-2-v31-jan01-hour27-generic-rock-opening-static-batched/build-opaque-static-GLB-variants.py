"""Optional source-neutral exact triangle-attribute static batching of canonical generic GLB models."""
from pathlib import Path
import struct,json,hashlib,copy,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-architecture';O=D/'models';O.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();M=json.loads((G/'generic-model-manifest.json').read_text())
def load(raw):
 n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,typ=struct.unpack_from('<II',raw,20+n);return j,raw[28+n:28+n+ln]
def decode(j,b):
 def view(i):v=j['bufferViews'][i];return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 def acc(i):a=j['accessors'][i];c={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*c,offset=a.get('byteOffset',0)).reshape(-1,c)
 return view,acc
rows=[]
for r in M['models']:
 raw=(G/'models'/r['model']).read_bytes();assert sha(raw)==r['sha256'];j,b=load(raw);view,oldacc=decode(j,b);data=bytearray();views=[];acs=[]
 def add(blob,target=None):
  while len(data)%4:data.append(0)
  i=len(views);v={'buffer':0,'byteOffset':len(data),'byteLength':len(blob)}
  if target:v['target']=target
  views.append(v);data.extend(blob);return i
 def acc(a,typ,ct,target,bounds=False):
  i=len(acs);x={'bufferView':add(a.tobytes(),target),'componentType':ct,'type':typ,'count':len(a)}
  if bounds:x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acs.append(x);return i
 images=copy.deepcopy(j['images'])
 for i in images:i['bufferView']=add(view(i['bufferView']))
 groups={}
 for node in j['nodes']:
  q=j['meshes'][node['mesh']]['primitives'][0];a=q['attributes'];A=np.array(node['matrix']).reshape(4,4).T;P=oldacc(a['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];N=oldacc(a['NORMAL']).astype('f8')@np.linalg.inv(A[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None];U=oldacc(a['TEXCOORD_0']);I=oldacc(q['indices']).reshape(-1,3);inter=np.concatenate([P,N,U],1).astype('<f4');groups.setdefault(q['material'],[]).append(inter[I].reshape(-1,8))
 nodes=[];meshes=[];counts=[]
 for mid,parts in sorted(groups.items()):
  # Exact weld on all 8 float32 attributes (including every UV/normal seam).
  flat=np.concatenate(parts).astype('<f4');flat[flat==0]=0;rec=flat.view('<u4').reshape(-1,8);_,first,reverse=np.unique(rec,axis=0,return_index=True,return_inverse=True);merged=flat[first];I=reverse.astype('<u4');assert np.array_equal(merged[I],flat)
  p=merged[:,:3].astype('<f4');n=merged[:,3:6].astype('<f4');u=merged[:,6:].astype('<f4');q={'attributes':{'POSITION':acc(p,'VEC3',5126,34962,True),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(u,'VEC2',5126,34962)},'indices':acc(I,'SCALAR',5125,34963),'mode':4,'material':mid};meshes.append({'name':'static-group-'+str(mid),'primitives':[q]});nodes.append({'mesh':len(meshes)-1,'name':'static-group-'+str(mid),'matrix':np.eye(4).T.flatten().tolist()});counts.append({'material':mid,'triangles':len(I)//3,'vertexCount':len(merged),'attributeTriangleDigest':sha(flat.tobytes())})
 out={'asset':{'version':'2.0','generator':'Original generic static architecture grouping'},'scene':0,'scenes':[{'nodes':list(range(len(nodes))),'name':r['model']+' / static grouped'}],'nodes':nodes,'meshes':meshes,'materials':j['materials'],'samplers':j['samplers'],'textures':j['textures'],'images':images,'accessors':acs,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
 jb=json.dumps(out,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data
 fn=Path(r['model']).stem+'-static-batched.glb';(O/fn).write_bytes(blob);rows.append({'sameCanonicalArtModel':r['model'],'canonicalSHA256':r['sha256'],'variant':fn,'variantSHA256':sha(blob),'canonicalBytes':len(raw),'variantBytes':len(blob),'actualCanonicalComponentNodes':len(j['nodes']),'actualStaticMaterialGroups':len(nodes),'actualTriangles':sum(x['triangles'] for x in counts),'allOpaque':all(x.get('alphaMode','OPAQUE')=='OPAQUE'for x in j['materials']),'groups':counts});print(fn,len(blob),len(j['nodes']),len(nodes),rows[-1]['actualTriangles'],flush=True)
(D/'generic-static-variant-manifest.json').write_text(json.dumps({'scope':'Optional same-art static grouping variants. Generic independently authored architecture, no new model count, game performance/source fit claim. World-bake components to original material groups, preserve all float32 triangle attributes and embedded material PNG bytes.','variants':rows},indent=2)+'\n');(D/'sha256.txt').write_text('\n'.join(x['variantSHA256']+'  models/'+x['variant'] for x in rows)+'\n')
