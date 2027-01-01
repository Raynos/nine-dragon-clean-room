"""H23 minimal exact complete-face fallback: H22 versus H23 per-face native packed bytes.
No mutation of any other face payload and all four held stock source bytes exact.
"""
import pathlib,sys,json,gzip,base64,hashlib,numpy as np
P,C=map(pathlib.Path,sys.argv[1:3]);load=lambda p:json.load(gzip.open(p));j=lambda p:json.load(open(p));h=lambda b:hashlib.sha256(b).hexdigest()
a={x['piece']:x for x in load(C/'housing-phase-data.json.gz')['cells']};b={x['piece']:x for x in load(P/'housing-phase-data.json.gz')['cells']};assert a.keys()==b.keys()
ra={x['piece']:x for x in j(C/'packing-receipt.json')['records']};rb={x['piece']:x for x in j(P/'packing-receipt.json')['records']}
hold={(x['piece'],x['face']):x for x in j(P/'runtime-screen-holds-receipt.json')['H23AdditionalRuntimeFullFaceHolds']}
dt={'pos':('<f4',3),'nrm':('i1',4),'paint':('u1',3),'phase':('<f4',1),'parentNormal':('i1',4),'reliefDepth':('<f4',1)}
def unpack(x,record):
 r=x['replacement'];data={k:np.frombuffer(base64.b64decode(r[k]),d).reshape(-1,q) for k,(d,q) in dt.items()};ix=np.frombuffer(base64.b64decode(r['idx']),'<u4');off=0;i=0;out={}
 for f in record['perFace']:
  n=f['vertices'];m=f['indices'];out[f['face']]={**{k:d[off:off+n].tobytes() for k,d in data.items()},'idx':(ix[i:i+m]-off).tobytes()};off+=n;i+=m
 assert off==r['vertices'] and i==r['indices']
 return out
same=0;rows=[];fail=[]
for owner in a:
 x,y=a[owner],b[owner];assert {k:v for k,v in x.items() if k!='replacement'}=={k:v for k,v in y.items() if k!='replacement'}
 ao,bo=unpack(x,ra[owner]),unpack(y,rb[owner])
 for face in ao:
  if (owner,face) not in hold:
   assert ao[face]==bo[face],(owner,face);same+=1;continue
  d=hold[(owner,face)];s=y['stock'];exact={'pos':np.asarray(s['pos'],'<f4').reshape(-1,3)[face*4:face*4+4].tobytes(),'nrm':np.asarray(s['nrm'],'i1').reshape(-1,4)[face*4:face*4+4].tobytes(),'paint':np.asarray(s['paint'],'u1').reshape(-1,3)[face*4:face*4+4].tobytes(),'idx':(np.asarray(s['idx'],'<u4')[face*6:face*6+6]-face*4).tobytes(),'phase':np.asarray(s['paint'],'u1').reshape(-1,3)[face*4:face*4+4,1].astype('<f4').tobytes(),'parentNormal':bytes(16),'reliefDepth':bytes(16)}
  assert bo[face]==exact and ao[face]!=bo[face],(owner,face)
  assert rb[owner]['perFace'][face]['stockExact'] and rb[owner]['perFace'][face]['phaseStockExact']
  rows.append({'piece':owner,'face':face,'cell':d['cell'],'sourceNativeHash':y['nativeHash'],'H22FaceVertices':ra[owner]['perFace'][face]['vertices'],'H23FaceVertices':4,'H22PocketsHeld':d['pocketsHeld'],'exactStockTopologyAndAllPackedAttributes':True,'optionalReliefParentAndDepthZero':True,'actualStockAttributeHashes':{k:h(v) for k,v in exact.items()}})
assert len(rows)==4 and same==len(a)*6-4
(P/'four-held-face-exact-stock-byte-receipt.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','sameH22H23OtherFacePayloadsByteExact':same,'sameNativeOwnerMetadata':len(a),'heldFaces':rows,'scope':'Per-face unpacked native source/candidate byte comparisons excluding global offsets, all original stock faces restored exactly on the four target faces, no unrelated face payload change. CPU only.'},indent=2)+'\n')
print('other faces byte exact',same,'held',[(r['piece'],r['face'],r['H22FaceVertices']) for r in rows])
