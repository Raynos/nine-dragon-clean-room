"""Export native page joinMesh arrays to standalone GLBs. Palette-derived PBR only, not live game shaders."""
import json,struct,sys,pathlib,math,collections,zipfile
root=pathlib.Path(sys.argv[1]);backed='backed' in sys.argv[2:];data=json.loads((root/('native-backed.json' if backed else 'native-models.json')).read_text());out=root/('models-backed' if backed else 'models');out.mkdir(exist_ok=True)
def chunks(a,n):return [a[i:i+n] for i in range(0,len(a),n)]
def export(d):
 m=d['mesh'];pos=chunks(m['pos'],3);nrm=chunks(m['nrm'],4);paint=chunks(m['paint'],3);idx=m['idx']
 norm=[]
 for x,y,z,k in nrm:
  l=math.sqrt(x*x+y*y+z*z);assert l>.01;norm.append([x/l,y/l,z/l])
 assert len(pos)==len(norm)==len(paint)
 assert all(math.isfinite(v) for p in pos for v in p)
 keys=[(n[3]&127,p[0]) for n,p in zip(nrm,paint)]
 groups=collections.defaultdict(list)
 for a,b,c in chunks(idx,3):
  assert keys[a]==keys[b]==keys[c];groups[keys[a]].extend([a,b,c])
 J={'asset':{'version':'2.0','generator':'Nine Dragon City 2 native page joinMesh export'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':d['id']+' '+d['tier']}],'meshes':[{'name':d['title'],'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]}
 binary=bytearray()
 def acc(arr,dtype,ctype,typ,count,target,bounds=None):
  start=len(binary);binary.extend(struct.pack('<'+str(len(arr))+dtype,*arr));size=len(binary)-start
  while len(binary)%4:binary.append(0)
  vi=len(J['bufferViews']);J['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':size,'target':target})
  ai=len(J['accessors']);a={'bufferView':vi,'componentType':ctype,'type':typ,'count':count}
  if bounds:a.update({'min':bounds[0],'max':bounds[1]})
  J['accessors'].append(a);return ai
 lo=[min(p[i] for p in pos) for i in range(3)];hi=[max(p[i] for p in pos) for i in range(3)]
 p=acc([x for v in pos for x in v],'f',5126,'VEC3',len(pos),34962,(lo,hi));n=acc([x for v in norm for x in v],'f',5126,'VEC3',len(norm),34962)
 for (kind,tint),arr in sorted(groups.items()):
  c=data['palette'][tint];rgb=[max(.012,((c>>off&255)/255.)**2.2) for off in (16,8,0)]
  material={'name':f'paint_{kind}_palette_{tint}','pbrMetallicRoughness':{'baseColorFactor':[*rgb,1.],'metallicFactor':.35 if kind==38 else 0,'roughnessFactor':.59 if kind==38 else .83},'extras':{'nativePaintKind':kind,'nativePaletteIndex':tint,'note':'palette approximation, runtime uses original native shader'}}
  mi=len(J['materials']);J['materials'].append(material)
  ii=acc(arr,'I',5125,'SCALAR',len(arr),34963)
  J['meshes'][0]['primitives'].append({'mode':4,'attributes':{'POSITION':p,'NORMAL':n},'indices':ii,'material':mi})
 J['buffers']=[{'byteLength':len(binary)}];jb=json.dumps(J,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4)
 path=out/(d['id']+'-'+d['tier']+'.glb');path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(jb)+len(binary))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(binary),b'BIN\x00')+binary)
 # Parse file from storage, verify all buffer ranges and index count.
 blob=path.read_bytes();magic,ver,total=struct.unpack_from('<4sII',blob);assert (magic,ver,total)==(b'glTF',2,len(blob))
 l,typ=struct.unpack_from('<I4s',blob,12);assert typ==b'JSON';js=json.loads(blob[20:20+l]);bl,ty=struct.unpack_from('<I4s',blob,20+l);assert ty==b'BIN\x00' and bl==len(binary)
 for a in js['accessors']:
  v=js['bufferViews'][a['bufferView']];sz={'VEC3':12,'SCALAR':4}[a['type']];assert a['count']*sz==v['byteLength'] and v['byteOffset']+v['byteLength']<=bl
 tris=sum(js['accessors'][x['indices']]['count']//3 for x in js['meshes'][0]['primitives']);assert tris==len(idx)//3
 return {'path':path.name,'tier':d['tier'],'design':d['id'],'triangles':tris,'bounds':[lo,hi],'bytes':len(blob)}
results=[export(d) for d in data['native']]
assert len(results)==(5 if backed else 10) and len(set(x['design'] for x in results))==5
(root/('glb-backed-receipt.json' if backed else 'glb-receipt.json')).write_text(json.dumps(results,indent=2)+'\n')
print('GLBs',len(results),'unique designs',len(set(x['design'] for x in results)),'bytes',sum(x['bytes'] for x in results))
