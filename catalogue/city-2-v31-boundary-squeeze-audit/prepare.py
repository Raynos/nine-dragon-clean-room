"""Summarize candidate placement and native target geometry without writing duplicate heavy mesh buffers."""
import sys,pathlib,json,gzip,hashlib,collections,numpy as np
ROOT=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(sys.argv[2]); OUT.mkdir(exist_ok=True,parents=True)
def load(f):return json.loads(gzip.decompress(f.read_bytes()) if f.suffix=='.gz' else f.read_bytes())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def exact_key(s):return json.dumps([s['cell'],s['row'],str(s['piece']),s.get('face'),s['center'],s['half']],separators=(',',':'))
def slim(s):return {k:s[k] for k in ['cell','row','piece','group','center','half','rot','paint','face','activePieceIndex','pieceIndex','meshHash','nativeHash'] if k in s}
def extent(vertices):
 a=np.asarray(vertices,dtype=np.float64).reshape((-1,3))
 if not len(a):return None
 over=np.maximum.reduce([np.abs(a[:,0])-250,np.abs(a[:,2])-250,a[:,1]-500,-a[:,1]])
 i=int(np.argmax(over));return dict(maxPastM=float(max(0,over[i])),outsideCount=int((over>1e-4).sum()),maxPastVertex=a[i].tolist(),vertexCount=len(a))
packages={}; refs=[]
for f in sorted(ROOT.glob('nd2-v31-hour[789]-*/publish/placements.json.gz')):
 p=f.parent;name=p.parent.name
 try:rows=load(f)
 except Exception as e:
  packages[name]={'readError':str(e)};continue
 rec=dict(placementSHA256=sha(f),placementCount=len(rows))
 n=p/'native-faces.json.gz'; ni={}
 if n.exists():
  try:
   dd=load(n);targets=dd['targets'] if isinstance(dd,dict) else dd
   ni={exact_key(a):a for a in targets}
   rec.update(nativeTargets=len(targets),nativeFacesSHA256=sha(n))
  except Exception as e:rec['nativeTargetReadError']=str(e)
 scene=p/'candidate-scene.json.gz';sc=None;offset=0
 if scene.exists():
  try:
   sc=np.asarray(load(scene)['positions']).reshape((-1,3));rec['candidateSceneSHA256']=sha(scene);rec['candidateSceneVertices']=len(sc)
  except Exception as e:rec['sceneError']=str(e)
 seen=set()
 for i,r in enumerate(rows):
  s=r.get('source',r);k=exact_key(s);t=ni.get(k,{})
  seen.add(k);s0=slim(s)
  nref={v:t[v] for v in ['faceLocalPos','facePos','origin','cellMeshHash','meshHash'] if v in t}
  vert=r.get('vertices')
  if 'verticesLocal' in r and 'cellOrigin' in r:vert=(np.array(r['verticesLocal'],dtype=float)+np.array(r['cellOrigin'],dtype=float)).tolist()
  if sc is not None and 'candidateVertices' in r:
   vert=sc[offset:offset+r['candidateVertices']];offset+=r['candidateVertices']
  candidateCornerLocal=None
  if 'verticesLocal' in r:
   v=np.array(r['verticesLocal']);c=np.array(r['corners'])-np.array(r['cellOrigin'])
   candidateCornerLocal=v[np.argmin(np.linalg.norm(c[:,None,:]-v[None,:,:],axis=2),axis=1)].tolist()
  refs.append(dict(package=name,recordType='placement',id=r.get('id',i),source=s0,geometryHeld=bool(r.get('geometryHeld',False)),holdReason=r.get('geometryHoldReason'),design=r.get('design'),corners=r.get('corners'),candidateCornerLocal=candidateCornerLocal,cellOrigin=r.get('cellOrigin'),vertexExtent=extent(vert) if vert is not None else None,native=nref))
 for k,t in ni.items():
  if k in seen:continue
  refs.append(dict(package=name,recordType='native-target-not-placed',id=t.get('id'),source=slim(t),native={v:t[v] for v in ['faceLocalPos','facePos','origin','cellMeshHash','meshHash'] if v in t}))
 if sc is not None:rec['candidateSceneCoverageExact']=offset==len(sc)
 h=p/'squeeze-hold-receipt.json'
 if h.exists():
  hh=load(h);rec['priorSqueezeHoldsFileSHA256']=sha(h);rec['priorSqueezeHolds']=hh.get('holds',[])
  qfile=p/'source-owner-queue.json.gz'
  if qfile.exists():
   queue=load(qfile)
   rec['priorHoldQueueSHA256']=sha(qfile)
   for idx,hold in enumerate(rec['priorSqueezeHolds']):
    ss=[a for a in queue if str(a['piece'])==str(hold['piece']) and a['cell']==hold['cell'] and a['row']==hold['row']]
    assert len(ss)==1,(name,hold,len(ss))
    ss=ss[0].copy();ss['face']=hold['face']
    assert exact_key(ss) not in seen,(name,hold,'held source face was placed!')
    refs.append(dict(package=name,recordType='prior-squeeze-held-face',id=idx,source=slim(ss),geometryHeld=True,holdReason=hold['reason'],expectedExistingHold=True))

 packages[name]=rec
f=ROOT/'nd2-v31-hour7-renderer/publish/source-carriers.json.gz'
if f.exists():
 rows=load(f)['rows'];packages['nd2-v31-hour7-renderer']={'materialOnlySourceCarrierSHA256':sha(f),'materialOnlyRows':len(rows)}
 for i,s in enumerate(rows):refs.append(dict(package='nd2-v31-hour7-renderer',recordType='material-only-carrier',id=i,source=slim(s)))
meta=dict(packages=packages,references=len(refs),scope='Immutable snapshot of recent H7-H9 placement, extracted native-face rows and material-only carrier records. Some H9 packs may be unfinalized; placement hash allows recheck. Candidate extents measured in world coordinates from published verticesLocal+cellOrigin (preferred) or world candidate vertices.')
(OUT/'source-input-snapshot.json').write_text(json.dumps(meta,indent=2)+'\n')
(OUT/'audit-refs.json.gz').write_bytes(gzip.compress(json.dumps(refs,separators=(',',':')).encode(),mtime=0,compresslevel=6))
print('refs',len(refs),'packages',len(packages),[(k,v.get('placementCount')) for k,v in packages.items()])
