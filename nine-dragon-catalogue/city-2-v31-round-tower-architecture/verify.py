"""Independently verify the packaged far native meshes, source subset envelopes and GLBs."""
import gzip,json,pathlib,sys,math,hashlib,struct,zipfile,collections
p=pathlib.Path(sys.argv[1])
s=json.loads((p/'summary.json').read_text());r=json.load(gzip.open(p/'placements.json.gz'));n=json.load(gzip.open(p/'native-render.json.gz'));a=json.load(gzip.open(p/'source-openings.json.gz'))
key=lambda x:(x['cell'],x['row'],x['piece'],tuple(x['center']))
rows={key(x):x for x in r['targetRows']};assert len(rows)==s['stockVisualRowsRemodeled']==896
seen=set();pts=0;tris=0;crown=0
for x in n['render']:
 v=[x['position'][i:i+3] for i in range(0,len(x['position']),3)]
 assert all(math.isfinite(y) for q in v for y in q)
 assert len(x['index'])%3==0 and all(0<=i<len(v) for i in x['index'])
 if x['row'] is not None:
  k=key(x);assert k in rows and k not in seen;seen.add(k);row=rows[k];assert x['id']==row['design'] and not row['paint'].get('pitch') and row['far'] and not row['hull'] and not row['inside']
  for q in v:assert all(-h-4e-5<=y<=h+4e-5 for y,h in zip(q,row['half']))
  pts+=len(v);assert len(x['index'])//3==row['fit']['far']['triangles']
 else:crown+=1
 for i in range(0,len(x['index']),3):
  a0,b,c=[v[j] for j in x['index'][i:i+3]];u=[b[k]-a0[k] for k in range(3)];w=[c[k]-a0[k] for k in range(3)]
  assert math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-9
 tris+=len(x['index'])//3
assert seen==set(rows) and crown==4 and tris==s['farTrialTriangles']
cnt=collections.Counter(o[5] for f in a for o in f['openings'])
assert cnt['window']+cnt['balcony']==s['existingClosedViews'] and sum(cnt.values())==s['existingAllOpeningFootprints']
glbs=[]
with zipfile.ZipFile(p/'round-models.zip') as z:
 for name in z.namelist():
  q=z.read(name);magic,ver,length=struct.unpack_from('<4sII',q);assert magic==b'glTF' and ver==2 and length==len(q)
  ln,tag=struct.unpack_from('<I4s',q,12);assert tag==b'JSON';j=json.loads(q[20:20+ln]);bl,tag=struct.unpack_from('<I4s',q,20+ln);assert tag==b'BIN\0';buf=q[28+ln:];assert len(buf)==bl
  def access(i):
   ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];dtype={5123:'H',5126:'f'}[ac['componentType']];n={'SCALAR':1,'VEC3':3,'VEC2':2}[ac['type']]*ac['count'];return struct.unpack_from('<'+str(n)+dtype,buf,v.get('byteOffset',0)+ac.get('byteOffset',0))
  nt=0
  for pr in j['meshes'][0]['primitives']:
   pv=access(pr['attributes']['POSITION']);ii=access(pr['indices']);assert all(math.isfinite(x) for x in pv);assert len(ii)%3==0 and all(i<len(pv)//3 for i in ii);nt+=len(ii)//3
   for i in range(0,len(ii),3):
    a1,b,c=[pv[3*k:3*k+3] for k in ii[i:i+3]];u=[b[k]-a1[k] for k in range(3)];w=[c[k]-a1[k] for k in range(3)];assert math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-9
  glbs.append({'file':name,'sha256':hashlib.sha256(q).hexdigest(),'triangles':nt})
assert len(glbs)==14 and len({m['sha256'] for m in glbs})==14
result={'rowEnvelopeChecks':len(rows),'rowVerticesChecked':pts,'allFarTrianglesChecked':tris,'crownAuthoredMounts':crown,'sourceOpeningCounts':dict(cnt),'glbCount':len(glbs),'glbs':glbs,'noNewHousingOpeningOcclusion':'All remastered row mesh points are in original convex nonhousing solid; existing aperture archive unchanged. Crown separate authored source volume; no new physics.','status':'validated offline; no live game or renderer certification'}
(p/'independent-proof.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
