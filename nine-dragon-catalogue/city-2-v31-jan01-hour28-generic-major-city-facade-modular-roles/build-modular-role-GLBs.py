"""Generic existing art partition into source-neutral, complete opaque component role scenes. No new design geometry."""
from pathlib import Path
import struct,json,hashlib,copy,numpy as np,collections
D=Path(__file__).parent;G=D.parent/'generic-architecture';O=D/'models';O.mkdir(exist_ok=True);M=json.load(open(G/'generic-model-manifest.json'))['models'];sha=lambda b:hashlib.sha256(b).hexdigest()
rows=[]
for r in M:
 name=Path(r['model']).stem;raw=(G/'models'/r['model']).read_bytes();assert sha(raw)==r['sha256'];n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,typ=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln];assert typ==0x004e4942
 def a(i):
  A=j['accessors'][i];v=j['bufferViews'][A['bufferView']];return np.frombuffer(b,dtype={5126:'<f4',5125:'<u4'}[A['componentType']],count=A['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[A['type']],offset=v['byteOffset']+A.get('byteOffset',0)).reshape(A['count'],-1)
 groups=collections.defaultdict(list);bounds={};counts={};g=r['independentGenericLocalClearanceBoxes'][0];mn=np.array(g['localMin']);mx=np.array(g['localMax']);
 for i,node in enumerate(j['nodes']):
  p=j['meshes'][node['mesh']]['primitives'][0];mat=np.array(node['matrix']).reshape(4,4).T;P=a(p['attributes']['POSITION'])@mat[:3,:3].T+mat[:3,3];l=P.min(0);h=P.max(0);c=(l+h)*.5;k=node['name'].split('-',2)[-1];bounds[i]=(l,h);counts[i]=j['accessors'][p['indices']]['count']//3
  # Assign every COMPLETE original opaque component exactly once, using
  # its independently authored generic local architecture role + bounds.
  # Preserve complete flanking supports and no invented source-specific aperture.
  if 'stepped-stairbridge' in name:
   # Complete independent existing route side/canopy tiers; transition bars
   # are separate only if their span actually crosses the generic tier boundary.
   tier=int(np.clip(np.floor((c[0]+13.4)/9),0,2));cross=any(l[0]<x<h[0] for x in [-4.4,4.6]);role='upper-lower-tier-transition-structural-bars'if cross and (h[1]-l[1]>2.4) else 'side-canopy-existing-tier-%d'%(tier+1)
  elif 'ceremonial-processional' in name:
   if any(v in k for v in ['arch-voussoir','spandrel']) or c[1]>5.68:role='continuous-arch-spandrel-and-crown'
   else:role='bearing-pier-%d'%(1+int(np.argmin(abs(np.array([-9.5,-3.4,3.4,9.5])-c[0]))))
  elif 'sawtooth-industrial' in name:
   role='opaque-frontage-and-roof-tooth-%d'%(1+int(np.clip(np.floor((c[0]+14.8)/7.4),0,3)))
  elif 'stacked-glazed' in name:
   role='upper-continuous-crest'if c[1]>=12.12 else 'glazed-opaque-frontage-storey-%d'%(1+int(np.clip(np.floor((c[1]+.24)/4.1),0,2)))
  else:
   deg=np.degrees(np.arctan2(c[0],c[2]+16));idx=int(np.argmin(abs(np.array([-29.,-14.5,0.,14.5,29.])-deg)));between=min(abs(deg-(-21.75+i*14.5))for i in range(4))
   role='upper-curved-coping-connectors'if i>=len(j['nodes'])-12 else 'curved-open-bearing-gallery-bay-%d'%(idx+1)
  groups[role].append(i)
 # Keep assembled generic top/lower groups coherent; very small detached
 # component groups are not individual new art models, remain in flank.
 jt=copy.deepcopy(j);roots=[];mods=[];allnodes=set()
 for role,ii in sorted(groups.items()):
  assert not(allnodes&set(ii));allnodes.update(ii);l=np.min([bounds[i][0]for i in ii],axis=0);h=np.max([bounds[i][1]for i in ii],axis=0);pivot=[float((l[0]+h[0])*.5),float(l[1]),float(l[2])];idx=len(jt['nodes']);jt['nodes'].append({'name':role,'children':ii});roots.append(idx);mods.append({'genericRole':role,'sceneIndex':len(mods)+1,'groupNodeIndex':idx,'childOriginalComponentCount':len(ii),'actualOriginalTriangles':sum(counts[i]for i in ii),'genericLocalBounds':[l.tolist(),h.tolist()],'optionalGenericModulePivotMetres':pivot,'note':'Choose individual module scene; all vertices remain in original independent generic parent local coordinates. Recenter externally by optional generic pivot then restore same pivot for exact original assembly. Actual source fit and route/fixture collision authority required.'})
 assert allnodes==set(range(len(j['nodes'])));jt['scenes']=[{'name':'Original full independent generic assembly','nodes':roots}]+[{'name':x['genericRole'],'nodes':[x['groupNodeIndex']]}for x in mods];jt['scene']=0;jt['asset']['generator']='Original architecture source-neutral modular role scene partition';jb=json.dumps(jt,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);out=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(b))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(b),b'BIN\0')+b;v=name+'-modular-roles.glb';(O/v).write_bytes(out);rows.append({'sameCanonicalArtModel':r['model'],'canonicalSHA256':r['sha256'],'variant':v,'variantSHA256':sha(out),'actualWholeOriginalTriangleCount':r['actualInstanceTriangleCount'],'actualOriginalComponentCount':len(j['nodes']),'actualGenericModuleScenes':len(mods),'actualSameOriginalBINByteSHA256':sha(b),'modules':mods,'variantBytes':len(out)});print(v,len(mods),[(x['genericRole'],x['childOriginalComponentCount'],x['actualOriginalTriangles'])for x in mods],flush=True)
(D/'generic-modular-role-variant-manifest.json').write_text(json.dumps({'scope':'Five original same-art generic GLBs split into logical opaque structural module scenes. BIN geometry/UV/texture bytes unchanged. Each original component exactly one source-neutral module. Default full original assembly same geometry; no new model count, source fit, game placement or native proof claim. Modules are art subassemblies, not guaranteed independently supported physical structures.','variants':rows},indent=2)+'\n');(D/'sha256.txt').write_text('\n'.join(r['variantSHA256']+'  models/'+r['variant'] for r in rows)+'\n')
