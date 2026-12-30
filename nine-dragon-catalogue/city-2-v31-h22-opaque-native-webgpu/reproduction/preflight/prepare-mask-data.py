"""Exact native preview source-owner selection masks, no rendering or GPU."""
import pathlib,sys,json,gzip,base64,hashlib,numpy as np
P=pathlib.Path(sys.argv[1]);N=pathlib.Path(sys.argv[2]);W=pathlib.Path(sys.argv[3]);data=json.load(gzip.open(N/'v31-far-art-pilot-data.json.gz'));source={s['piece']:s for s in data['cells']}
def decode(z):return {k:base64.b64decode(z[k]) if z[k] is not None else b'' for k in ('pos','nrm','paint','idx')}
def find(pos,nrm,paint,ix,expect):
 # Exact continuous native position/normal/paint block + shifted index sequence.
 needle=expect['pos'];n=len(needle)//12;matches=[];offset=-1;want=np.frombuffer(expect['idx'],'<u4')
 while True:
  offset=pos.find(needle,offset+1)
  if offset<0:break
  if offset%12:continue
  v=offset//12
  if nrm[v*4:(v+n)*4]!=expect['nrm'] or paint[v*3:(v+n)*3]!=expect['paint']:continue
  inds=np.where(ix==want[0]+v)[0]
  for i in inds:
   if i%3==0 and i+len(want)<=len(ix) and np.array_equal(ix[i:i+len(want)],want+v):matches.append((v,int(i)))
 assert len(matches)==1,('exact source range ambiguous or absent',n,len(matches))
 return matches[0],n,len(want)
sets=[]
for mode,name in [('service','whole-preview-city-service-decks'),('tower','whole-preview-city-tower-edge-support')]:
 D=json.load(gzip.open(N/(name+'.json.gz')));R=json.load(open(N/(name+'-receipt.json')))
 scopes=set(R['selectedGroups']);held={x['piece']for x in R['held']};S=[s for s in data['cells']if s['sourceGroup']in scopes and s['piece']not in held];assert len(S)==D['accepted']
 masks=[];receipt=[]
 for row in D['rows']:
  rr={'id':row['id'],'sourceOwnerRanges':[]};srows=[s for s in S if s['cell']==row['id']]
  for version in ('stock','candidate'):
   z=decode(row[version]);ix=np.frombuffer(z['idx'],'<u4');tags=np.zeros(len(ix)//3,dtype='u1')
   assert len(ix)%3==0
   owner=[];ranges=[]
   for s in srows:
    assert s['at']==row[version]['at']
    if version=='stock':
     r=s['stock'];expected={'pos':np.array(r['pos'],dtype='<f4').tobytes(),'nrm':np.array(r['nrm'],dtype='i1').tobytes(),'paint':np.array(r['paint'],dtype='u1').tobytes(),'idx':np.array(r['idx'],dtype='<u4').tobytes()}
    else:expected=decode(s['replacement'])
    (v,i),n,k=find(z['pos'],z['nrm'],z['paint'],ix,expected)
    start=i//3;stop=(i+k)//3;assert not np.any(tags[start:stop])
    tags[start:stop]=1
    if version=='stock':
     assert n==24 and k==36
     # Native FACES +Y top 4..5, -Y lower 6..7, original source side remainder.
     tags[start+4:start+6]=3;tags[start+6:start+8]=2
    else:
     # Packed replacement ends with exact stock upper cap. Original full lower cap if preserved.
     tags[stop-2:stop]=3
     if s['preserveBottom']:tags[stop-4:stop-2]=2
     # New deformed underside and side have same combined strict target mask;
     # class 2 labels visibly downward normal facets for diagnostics (all non-top still targeted).
     pn=np.frombuffer(expected['nrm'],'i1').reshape(-1,4).astype(int);ti=np.frombuffer(expected['idx'],'<u4').reshape(-1,3);norm=pn[ti[:,0],:3];lower=norm[:,1]<-.6*np.linalg.norm(norm,axis=1)
     own=tags[start:stop];own[lower & (own!=3)]=2
     # Exact top cap source bytes preserved, and checked against stock source top geometry.
     topv=np.frombuffer(expected['pos'],'<f4').reshape(-1,3)[-4:];sourceTop=np.array(s['stock']['pos'],dtype='<f4').reshape(24,3)[8:12];assert np.array_equal(topv,sourceTop)
    owner.append({'piece':s['piece'],'group':s['sourceGroup'],'vertexStart':v,'vertexCount':n,'indexStart':i,'indexCount':k,'sourceSideTriangles':int((tags[start:stop]==1).sum()),'sourceLowerTriangles':int((tags[start:stop]==2).sum()),'exactTopExcludedTriangles':int((tags[start:stop]==3).sum())})
    ranges.append((v,v+n,i,i+k))
   for a in range(len(ranges)):
    for b in range(a):assert ranges[a][1]<=ranges[b][0] or ranges[b][1]<=ranges[a][0],('overlapping source vertex spans',row['id'])
   assert row['changed']==bool(owner)
   assert int((tags==3).sum())==2*len(owner)
   rr[version+'Tags']=base64.b64encode(tags.tobytes()).decode();rr[version+'Triangles']=len(tags)
   rr['sourceOwnerRanges'].append({'version':version,'owners':owner,'sideTriangles':int((tags==1).sum()),'lowerTriangles':int((tags==2).sum()),'topExcludedTriangles':int((tags==3).sum()),'contextTriangles':int((tags==0).sum())})
  masks.append(rr)
 result={'mode':mode,'sourcePin':data['sourcePin'],'previewOwnerCount':len(S),'rows':masks,'scope':'Exact native preview decoded original selected owner position/normal/paint/index block identity. Side=1, lower=2, exact original upper cap=3 (excluded), unrelated context=0. No GPU/visibility claims; geometry-only projected mask rendering input.'}
 raw=json.dumps(result,separators=(',',':')).encode();fname='mask-'+mode+'.json.gz';(P/fname).write_bytes(gzip.compress(raw,mtime=0));(W/'public'/fname).write_bytes((P/fname).read_bytes());sets.append({'mode':mode,'file':fname,'packedSHA256':hashlib.sha256((P/fname).read_bytes()).hexdigest(),'jsonSHA256':hashlib.sha256(raw).hexdigest(),'selectedNativeOwners':len(S),'rows':[{k:v for k,v in x.items()if k not in ('stockTags','candidateTags')}for x in masks]})
(P/'mask-source-range-receipt.json').write_text(json.dumps({'sourcePin':data['sourcePin'],'sets':sets,'scope':'Exact selected native source byte spans/indices on both stock and candidate data. Mask classes original side/lower and exact upper cap excluded; separate GPU projection proof still required.'},indent=2)+'\n')
print([(s['mode'],s['selectedNativeOwners'],len(s['rows']))for s in sets])
