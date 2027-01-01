"""Optional same generic art, per-role opaque material merging. Preserve scene selection while reducing actual logical mesh groups, no new designs."""
from pathlib import Path
import struct,json,hashlib,copy,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-modular-role-variants';O=D/'models';O.mkdir(exist_ok=True);M=json.load(open(G/'generic-modular-role-variant-manifest.json'))['variants'];sha=lambda b:hashlib.sha256(b).hexdigest();rows=[]
for r in M:
 p=G/'models'/r['variant'];raw=p.read_bytes();assert sha(raw)==r['variantSHA256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln];data=bytearray();views=[];acs=[];images=copy.deepcopy(j['images']);nodes=[];meshes=[];roles=[]
 def view(i):v=j['bufferViews'][i];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
 def a(i):
  q=j['accessors'][i];return np.frombuffer(view(q['bufferView']),dtype={5126:'<f4',5125:'<u4'}[q['componentType']],count=q['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[q['type']],offset=q.get('byteOffset',0)).reshape(q['count'],-1)
 def add(b,target=None):
  while len(data)%4:data.append(0)
  v={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:v['target']=target
  i=len(views);views.append(v);data.extend(b);return i
 def acc(a,typ,ct,target,bounds=False):
  i=len(acs);q={'bufferView':add(a.tobytes(),target),'componentType':ct,'type':typ,'count':len(a)}
  if bounds:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acs.append(q);return i
 for x in images:x['bufferView']=add(view(x['bufferView']))
 for role in r['modules']:
  ids=j['nodes'][role['groupNodeIndex']]['children'];groups={};child=[];cnt=0;details=[]
  for i in ids:
   node=j['nodes'][i];q=j['meshes'][node['mesh']]['primitives'][0];A=np.array(node['matrix']).reshape(4,4).T;at=q['attributes'];P=a(at['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];N=a(at['NORMAL']).astype('f8')@np.linalg.inv(A[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None];U=a(at['TEXCOORD_0']);I=a(q['indices']).reshape(-1,3);F=np.concatenate([P,N,U],1).astype('<f4')[I].reshape(-1,8);groups.setdefault(q['material'],[]).append(F);cnt+=len(I)
  assert cnt==role['actualOriginalTriangles']
  for mid,parts in sorted(groups.items()):
   flat=np.concatenate(parts).astype('<f4');flat[flat==0]=0;_,first,reverse=np.unique(flat.view('<u4').reshape(-1,8),axis=0,return_index=True,return_inverse=True);v=flat[first];I=reverse.astype('<u4');assert np.array_equal(v[I],flat);attr={'POSITION':acc(v[:,:3].astype('<f4'),'VEC3',5126,34962,True),'NORMAL':acc(v[:,3:6].astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':acc(v[:,6:].astype('<f4'),'VEC2',5126,34962)};g={'attributes':attr,'indices':acc(I,'SCALAR',5125,34963),'material':mid,'mode':4};meshes.append({'name':role['genericRole']+'-material-'+str(mid),'primitives':[g]});child.append(len(nodes));nodes.append({'mesh':len(meshes)-1,'name':role['genericRole']+'-material-'+str(mid)});details.append({'materialIndex':mid,'actualTriangles':len(I)//3,'actualTriangleAttributeSHA256':sha(flat.tobytes())})
  gi=len(nodes);nodes.append({'name':role['genericRole'],'children':child});roles.append({'genericRole':role['genericRole'],'sceneIndex':role['sceneIndex'],'groupNodeIndex':gi,'actualOriginalComponentCount':role['childOriginalComponentCount'],'actualStaticPerMaterialMeshGroups':len(child),'actualOriginalTriangles':cnt,'genericLocalBounds':role['genericLocalBounds'],'optionalGenericModulePivotMetres':role['optionalGenericModulePivotMetres'],'materialGroupDetails':details})
 out={'asset':{'version':'2.0','generator':'Original generic modular static geometry grouping'},'scene':0,'scenes':[{'name':'Full same art assembled','nodes':[x['groupNodeIndex']for x in roles]}]+[{'name':x['genericRole'],'nodes':[x['groupNodeIndex']]}for x in roles],'nodes':nodes,'meshes':meshes,'materials':j['materials'],'samplers':j['samplers'],'textures':j['textures'],'images':images,'accessors':acs,'bufferViews':views,'buffers':[{'byteLength':len(data)}]};jb=json.dumps(out,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));full=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data;fn=Path(r['sameCanonicalArtModel']).stem+'-modular-static.glb';(O/fn).write_bytes(full);rows.append({'sameCanonicalArtModel':r['sameCanonicalArtModel'],'canonicalSHA256':r['canonicalSHA256'],'sameRoleVariant':r['variant'],'sameRoleVariantSHA256':r['variantSHA256'],'variant':fn,'variantSHA256':sha(full),'actualOriginalTriangles':r['actualWholeOriginalTriangleCount'],'actualOriginalComponentCount':r['actualOriginalComponentCount'],'actualStaticPerRoleMaterialMeshGroups':sum(x['actualStaticPerMaterialMeshGroups']for x in roles),'actualGenericModuleScenes':len(roles),'variantBytes':len(full),'modules':roles});print(fn,rows[-1]['actualOriginalComponentCount'],rows[-1]['actualStaticPerRoleMaterialMeshGroups'],rows[-1]['actualOriginalTriangles'],flush=True)
(D/'generic-modular-static-variant-manifest.json').write_text(json.dumps({'scope':'Same generic art modular role scenes preserved, optional opaque static batching per role and material. No new source/placements, no new family count, no native performance claims. Exact original static world triangle attribute rounding and actual material bytes independently verified.','variants':rows},indent=2)+'\n');(D/'sha256.txt').write_text('\n'.join(r['variantSHA256']+'  models/'+r['variant']for r in rows)+'\n')
