#!/usr/bin/env python3
"""Extract stock source triangles and independently mark only exact existing whole concrete side faces."""
import gzip, json, base64, numpy as np, hashlib, pathlib, struct, collections, sys
current=pathlib.Path('/tmp/nd2-resume-audit/current/expanded-ledger/current-native-ledger.json.gz')
rank=pathlib.Path('/tmp/nd2-resume-audit/prior/paint-visible-impact-exact-owners.json.gz')
data=pathlib.Path('/tmp/nd2-concrete-root/masks-source/data')
out=pathlib.Path('/tmp/nd2-concrete-root/masks');out.mkdir(exist_ok=True)
rows=json.load(gzip.open(current))['rows']; hist=json.load(gzip.open(rank))
by=collections.defaultdict(list)
for r in rows: by[str(r['piece'])].append(r)
# Candidate whole original sources ranked across existing camera views; source material-only may separately evaluate prior geometry work.
groups={'2','3','8','10','212','4931','2287','2700','627','198','5060','184','2571','297','1675','1443','1963','5061'}
target=json.loads(pathlib.Path('/tmp/nd2-resume-audit/publish/top100-never-selected-targets.json').read_text())['targets'][0]
assert target['sourceGroup']=='212' and target['materialFamily']==16
a=set(target['sourceOwnerIDs'])
ranked={str(r['piece']):{'sourceId':str(r['piece']),'cell':r['cell'],'nativeHash':r['nativeMeshHash']} for r in rows if str(r['piece']) in a and r['group']=='212' and r['paint']['as']==16}
eligible={}
for key, h in ranked.items():
 a=by[key]
 if sum(r['cell']==h['cell'] for r in a)!=1:continue
 a=[r for r in a if r['cell']==h['cell'] and r['nativeMeshHash']==h['nativeHash'] and r['paint']['as']==16 and r['far'] and r['phone'] and r['was'] is None and not (r['hull'] or r['near'] or r['staticSkyline'] or r['inside']) and r['group']!='0']
 if len(a)==1 and key.isdigit(): eligible[(key,a[0]['cell'])]=a[0]
print('eligible exact source row/cell',len(eligible))
npdtype=np.dtype([('pos','<f4',(3,3)),('rgb','<f4',(3,)),('nrm','<f4',(3,)),('id','<i4'),('kind','<i4'),('tag','<i4')])
def dec(s,dtype):return np.frombuffer(base64.b64decode(s),dtype=dtype)
def sha(b):return hashlib.sha256(b).hexdigest()
reports=[]
for name in ['golden-masks']:
 x=json.load(gzip.open(data/(name+'.json.gz')))
 f=open(out/(name+'.bin'),'wb');cam=x['camera'];f.write(struct.pack('<7f',*(cam['eye']+cam['target']+[cam['fov']])))
 f.write(struct.pack('<I',sum(r['triangles'] for r in x['rows'])))
 pal=np.array([[(p>>16)&255,(p>>8)&255,p&255] for p in x['palette']],dtype=np.float32)
 loc=[];tags={}
 for row in x['rows']:
  s=row['stock'];pos=dec(s['pos'],'<f4').reshape(-1,3).copy();pos+=np.array(s['at'])
  nrm=dec(s['nrm'],'i1').reshape(-1,4); col=dec(s['paint'],'u1').reshape(-1,3) if s['paint'] else np.zeros((len(pos),3),np.uint8);idx=dec(s['idx'],'<u4').reshape(-1,3)
  tri=np.empty(len(idx),dtype=npdtype);tri['pos']=pos[idx];tri['nrm']=nrm[idx[:,0],:3].astype(np.float32)/127
  tri['kind']=nrm[idx[:,0],3].astype(np.int32)&127
  tri['rgb']=pal[col[idx[:,0],0]]
  tri['rgb'][tri['kind']==4]=[86,82,72]
  tri['id']=-1;tri['tag']=0;mask=np.zeros(len(pos),dtype=np.float32)
  for o in row['owners']:
   piece=o.get('piece');k=(str(piece),row['id']);a=o['nativeVertexOffset'];t=o['row']*12
   if piece is not None and str(piece).isdigit():tri['id'][t:t+12]=int(piece)
   if k not in eligible or o['kind']!=16:continue
   actual=eligible[k]; assert str(o['group'])==str(actual['group'])
   # Concrete shader excludes red painted steel braces; preserve caps/undersides and all nonconcrete source.
   rgb=pal[col[a,0]]
   if rgb[0]/max(1,rgb[1])>1.45:continue
   normals=nrm[a:a+24,:3].astype(np.float32)/127
   upr=np.abs(normals[:,1])<.48
   # native whole owner geometry uses separate 4-vertex faces; no partial triangle tags
   assert all(np.all(upr[i:i+4]) or not np.any(upr[i:i+4]) for i in range(0,24,4))
   mask[a:a+24]=upr.astype(np.float32)
   names=(str(piece),row['id'])
   indices=idx[t:t+12]
   for q in range(12):
    if np.all(mask[indices[q]]):tri['tag'][t+q]=1
   tags[names]=int(np.sum(tri['tag'][t:t+12]))
   loc.append({'piece':piece,'group':o['group'],'cell':row['id'],'nativeMeshHash':actual['nativeMeshHash'],'stockVertexOffset':a,'taggedTriangles':tags[names],'sourceCenter':actual['center'],'sourceHalf':actual['half']})
  f.write(tri.tobytes())
  # Original source input and immutable stock arrays are unchanged; tags independent.
  if mask.any():
   row['concreteMacroTag']=base64.b64encode(mask.tobytes()).decode()
  else:row['concreteMacroTag']=None
 f.close()
 x['scope']+='; independent stock source concrete side mask; no modified original geometry or paint.'
 y=gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0)
 (out/(name+'.json.gz')).write_bytes(y)
 reports.append({'lens':name,'sourcePin':x['nativeInfo']['source'],'triangles':sum(r['triangles'] for r in x['rows']),'scopeOriginalOwners':len(tags),'taggedTriangles':sum(tags.values()),'sourceStockInputSha256':sha((data/(name+'.json.gz')).read_bytes()),'taggedDataSha256':sha(y),'owners':loc})
 print(name,len(tags),sum(tags.values()),flush=True)
pathlib.Path('nd2-jan01-root/concrete/masks-source-mask-receipt.json').write_text(json.dumps(reports,indent=2)+'\n')
