"""Source-independent optional complete static batching of the same canonical opaque models.
No new design, geometry simplification, runtime performance, source fit or integration claims."""
from pathlib import Path
import struct,json,hashlib,copy,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-architecture';O=D/'models';O.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();M=json.load(open(G/'generic-model-manifest.json'))
rows=[]
SELECTED=['covered-ceramic-tile-imprint-and-repair-workcourt.glb', 'twin-shadow-screen-staged-public-theater-court.glb']
for r in M['models']:
 if r['model'] not in SELECTED:continue
 p=G/'models'/r['model'];raw=p.read_bytes();assert sha(raw)==r['sha256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln];data=bytearray();views=[];access=[];images=copy.deepcopy(j['images']);nodes=[];meshes=[];parts=[]
 def view(i):v=j['bufferViews'][i];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
 def acc(i):
  q=j['accessors'][i];return np.frombuffer(view(q['bufferView']),dtype={5126:'<f4',5125:'<u4'}[q['componentType']],count=q['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[q['type']],offset=q.get('byteOffset',0)).reshape(q['count'],-1)
 def add(b,target=None):
  while len(data)%4:data.append(0)
  v={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:v['target']=target
  i=len(views);views.append(v);data.extend(b);return i
 def ac(a,t,ct,target,bounds=False):
  i=len(access);q={'bufferView':add(a.tobytes(),target),'componentType':ct,'type':t,'count':len(a)}
  if bounds:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  access.append(q);return i
 for x in images:x['bufferView']=add(view(x['bufferView']))
 for node in j['nodes']:
  q=j['meshes'][node['mesh']]['primitives'][0];A=np.array(node['matrix']).reshape(4,4).T;at=q['attributes'];P=acc(at['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];N=acc(at['NORMAL']).astype('f8')@np.linalg.inv(A[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None];U=acc(at['TEXCOORD_0']);I=acc(q['indices']).reshape(-1,3);F=np.concatenate([P,N,U],1).astype('<f4')[I].reshape(-1,8);
  if not parts or parts[-1][0]!=q['material']:parts.append((q['material'],[]))
  parts[-1][1].append(F)
 assert all(x.get('alphaMode','OPAQUE')=='OPAQUE' for x in j['materials'])
 groups=[]
 for groupid,(mid,parts0) in enumerate(parts):
  F=np.concatenate(parts0).astype('<f4');F[F==0]=0;_,first,reverse=np.unique(F.view('<u4').reshape(-1,8),axis=0,return_index=True,return_inverse=True);V=F[first];I=reverse.astype('<u4');assert np.array_equal(V[I],F)
  attr={'POSITION':ac(V[:,:3].astype('<f4'),'VEC3',5126,34962,True),'NORMAL':ac(V[:,3:6].astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':ac(V[:,6:].astype('<f4'),'VEC2',5126,34962)};name='ordered-static-opaque-run-'+str(groupid)+'-material-'+str(mid);meshes.append({'name':name,'primitives':[{'attributes':attr,'indices':ac(I,'SCALAR',5125,34963),'material':mid,'mode':4}]});nodes.append({'mesh':len(meshes)-1,'name':name});groups.append({'materialIndex':mid,'triangles':len(I)//3,'actualTransformedTriangleAttributeSHA256':sha(F.tobytes())})
 assert sum(x['triangles']for x in groups)==r['actualInstanceTriangleCount']
 out={'asset':{'version':'2.0','generator':'Original generic complete static opaque grouping'},'scene':0,'scenes':[{'name':'Same complete original art','nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':j['materials'],'samplers':j['samplers'],'textures':j['textures'],'images':images,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]};jb=json.dumps(out,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));full=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data;name=p.stem+'-static-ordered-material-runs.glb';path=O/name;path.write_bytes(full)
 rows.append({'sameCanonicalModel':r['model'],'canonicalSHA256':r['sha256'],'canonicalBytes':r['bytes'],'originalActualTriangles':r['actualInstanceTriangleCount'],'originalClosedPartCount':r['closedComponents'],'actualStaticOpaqueMeshGroups':len(groups),'sameArtOptionalVariant':name,'variantSHA256':sha(full),'variantBytes':len(full),'groups':groups});print(r['model'],r['closedComponents'],len(groups),r['actualInstanceTriangleCount'],len(full),flush=True)
(D/'generic-static-variant-manifest.json').write_text(json.dumps({'scope':'Optional full same original source-neutral canonical artwork baked into static consecutive opaque material runs preserving exact global triangle order. Preserves exact indexed transformed shape and original UV/material/texture bytes; no new design, runtime performance, collision fit or source installation claim. Canonical individual editor components remain authority. All independent re-verification separately.','sameArtVariants':rows},indent=2)+'\n')
(D/'sha256.txt').write_text('\n'.join(r['variantSHA256']+'  models/'+r['sameArtOptionalVariant']for r in rows)+'\n')
