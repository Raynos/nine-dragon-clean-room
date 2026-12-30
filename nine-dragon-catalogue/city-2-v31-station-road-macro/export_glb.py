"""Export equivalent native Y-up geometry for the team's model catalogue; scan mean PBR proxies, not baked game atlas."""
import gzip,json, struct, pathlib, sys, math, collections, zipfile
root=pathlib.Path(sys.argv[1])
data=json.load(gzip.open(root/'native-models.json.gz'))
dirs=root/'models'; dirs.mkdir(exist_ok=True)
results=[]
def chunk(a,n): return [a[i:i+n] for i in range(0,len(a),n)]
for m in data['native']:
    attr=lambda k:chunk(m['attrs'][k]['array'],m['attrs'][k]['stride'])
    pos=attr('position'); nr=[]
    for n in attr('normal'):
        L=math.sqrt(sum(x*x for x in n[:3])); nr.append([x/(L or 1) for x in n[:3]])
    uv=attr('uv'); tint=attr('aTint'); surf=attr('aSurf')
    assert len(pos)==len(nr)==len(uv)==len(tint)==len(surf)
    indices=collections.defaultdict(list)
    for a,b,c in chunk(m['index'],3):
        key=tuple(tint[a])+tuple(surf[a]); assert key==tuple(tint[b])+tuple(surf[b])==tuple(tint[c])+tuple(surf[c])
        indices[key].extend([a,b,c])
    J=dict(asset={'version':'2.0','generator':'Nine Dragon City native Shape interchange'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'mesh':0,'name':m['id']+' '+m['tier']}],meshes=[{'name':m['title'],'primitives':[]}],materials=[],bufferViews=[],accessors=[],buffers=[])
    binary=bytearray()
    def acc(array, dtype, component, typ, count, target, bounds=None):
        offset=len(binary); binary.extend(struct.pack('<'+str(len(array))+dtype,*array)); size=len(binary)-offset
        while len(binary)%4:binary.append(0)
        vi=len(J['bufferViews']);J['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':size,'target':target})
        ai=len(J['accessors']);d={'bufferView':vi,'componentType':component,'type':typ,'count':count}
        if bounds:d.update({'min':bounds[0],'max':bounds[1]})
        J['accessors'].append(d);return ai
    lo=[min(x[k] for x in pos) for k in range(3)];hi=[max(x[k] for x in pos) for k in range(3)]
    p=acc([x for v in pos for x in v],'f',5126,'VEC3',len(pos),34962,(lo,hi));n=acc([x for v in nr for x in v],'f',5126,'VEC3',len(nr),34962);u=acc([x for v in uv for x in v],'f',5126,'VEC2',len(uv),34962)
    for key,idx in sorted(indices.items()):
        a,b,c,wet,sc,grime,glow,metal=key
        scan=data['scans'][sc] if sc!=255 else {'id':'plain','mean':[1.,1.,1.]}
        rgb=[max(.002,min(.92,v*k/127.5)) for v,k in zip(scan['mean'],[a,b,c])]
        mat={'name':scan['id']+'_'+str(len(J['materials'])),'pbrMetallicRoughness':{'baseColorFactor':[*rgb,1.],'metallicFactor':metal/255,'roughnessFactor':.88-.40*wet/255},'extras':{'gameAtlasScan':scan['id'],'nativeTint':[a,b,c],'nativeWet':wet,'nativeGrime':grime,'note':'scan mean PBR proxy; runtime native Shape uses detailed game atlas'}}
        if glow:mat['emissiveFactor']=[k*glow/255 for k in rgb]
        material=len(J['materials']);J['materials'].append(mat)
        i=acc(idx,'H',5123,'SCALAR',len(idx),34963)
        J['meshes'][0]['primitives'].append({'attributes':{'POSITION':p,'NORMAL':n,'TEXCOORD_0':u},'indices':i,'material':material,'mode':4})
    J['buffers']=[{'byteLength':len(binary)}]
    jb=json.dumps(J,separators=(',',':')).encode()
    jb+=b' ' *((4-len(jb)%4)%4)
    path=dirs/(m['id']+'-'+m['tier']+'.glb')
    path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(binary))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(binary),b'BIN\x00')+binary)
    # Read the exported file back; verify header, all accessor byte ranges and indexed triangle count.
    C=path.read_bytes(); magic,ver,total=struct.unpack_from('<4sII',C,0);assert magic==b'glTF' and ver==2 and total==len(C)
    ln,typ=struct.unpack_from('<I4s',C,12);assert typ==b'JSON'; js=json.loads(C[20:20+ln])
    bl,bt=struct.unpack_from('<I4s',C,20+ln);assert bt==b'BIN\x00' and bl==len(binary)
    for a in js['accessors']:
        view=js['bufferViews'][a['bufferView']];width={5123:2,5126:4}[a['componentType']]; stride={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
        assert a['count']*width*stride<=view['byteLength'] and view['byteOffset']+view['byteLength']<=bl
    ntris=sum(js['accessors'][p['indices']]['count']//3 for p in js['meshes'][0]['primitives']);assert ntris==len(m['index'])//3
    results.append({'path':path.name,'triangles':ntris,'bytes':len(C),'bounds':[lo,hi],'paintPrimitives':len(J['materials'])})
(root/'glb-receipt.json').write_text(json.dumps(results,indent=2)+'\n')
print('Exported and re-read',len(results),'GLBs',sum(x['bytes'] for x in results),'bytes')
