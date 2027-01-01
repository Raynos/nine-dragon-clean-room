"""Rejoin old camera pixel references through immutable exact old/current native geometry after source nth drift.
Fresh reraster references retain exact current row. Non-unique or stale source physical/mesh/cover identities held.
No claims about live gameplay or geometry that isn't actual stock.
"""
import collections,gzip,json,pathlib,sys
prior=pathlib.Path(sys.argv[1]);raw=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True)
load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
prev=load(prior/'current-native-ranked-rows.json.gz');cur=load(raw/'current-native-ranked-rows.json.gz');refs=load(raw/'current-ranked-refs.json.gz');receipt=load(raw/'source-receipt.json');pin=receipt['nativeInfo']['source']
physical=lambda x:(x['cell'],str(x['piece']),str(x['group']),tuple(x['center']),tuple(x['half']))
full=lambda x:(x['row'],*physical(x))
priorBy=collections.defaultdict(list);curBy=collections.defaultdict(list);curFull=collections.defaultdict(list)
for x in prev:priorBy[full(x)].append(x)
# Raw ranks may predate a prior rebind. Resolve through the previously proven
# observation's original row and exact source/rank measurement, not mutable nth.
def obskey(x,raw=False):return (x['lens'],x.get('rankPin'),x['row'] if raw else x.get('previousRankRow',x['row']),*physical(x),x['pixels'],x['wallPixels'],x['paint'],x['nearCell'],tuple(x['possibleCards130']),tuple(x['possibleCards90']),x['skyline'])
priorObs=collections.defaultdict(list)
for x in load(prior/'current-ranked-refs.json.gz'):priorObs[obskey(x)].append(x)
for x in cur:curBy[physical(x)].append(x);curFull[full(x)].append(x)
flags=('far','phone','near','inside','hull','since','staticSkyline','was','paint','rot')
def obs_ok(x,ref):
 if ref['paint']!=(x['paint'] or {}).get('as'):return False
 if not ref['nearCell'] and not x['far']:return False
 o=next((a for a in x['coverByLens'] if a['lens']==ref['lens']),None)
 return bool(o and all(o[k]==ref[k] for k in ('nearCell','possibleCards130','possibleCards90','skyline')))
newrefs=[];unjoined=[];picked=set();drift=0;fresh=0;hist=0
for ref in refs:
 if ref['rankPin']==pin:
  hits=[x for x in curFull[full(ref)] if obs_ok(x,ref)];prevhits=[]
  if len(hits)==1:fresh+=1
 else:
  before=priorObs[obskey(ref,True)]
  prevhits=[x for y in before for x in priorBy[full(y)] if obs_ok(x,ref)]
  if len(prevhits)!=1:
   unjoined.append(dict(reason='prior-exact-reference-not-unique',ref=ref,previousMatches=len(prevhits)));continue
  old=prevhits[0]
  hits=[x for x in curBy[physical(old)] if x['nativeMeshHash']==old['nativeMeshHash'] and all(x.get(k)==old.get(k) for k in flags) and obs_ok(x,ref)]
  if len(hits)==1:hist+=1
 if len(hits)!=1:
  unjoined.append(dict(reason='current-physical-mesh-and-cover-join-not-unique',ref=ref,currentMatches=len(hits)));continue
 x=hits[0];drift+=x['row']!=ref['row']
 nr=dict(ref,previousRankRow=ref['row'],row=x['row']);newrefs.append(nr);picked.add(id(x))
emit=lambda n,d:(out/n).write_bytes(gzip.compress(json.dumps(d,separators=(',',':'),sort_keys=True).encode(),compresslevel=8,mtime=0))
emit('current-native-ranked-rows.json.gz',[x for x in cur if id(x) in picked]);emit('current-ranked-refs.json.gz',newrefs);emit('rank-historical-remap-held.json.gz',unjoined)
summary=dict(currentPin=pin,inputRefs=len(refs),matchedRefs=len(newrefs),heldRefs=len(unjoined),freshRerasterRefs=fresh,historicalExactMeshAndCoverRefs=hist,changedNativeNthRefs=drift,physicalExtractedNativeRows=len(cur),matchedNativeRows=len(picked),scope='Fresh native physical extraction and immutable historical native mesh/physical/flag/cover proof. Fresh current reraster refs exact row. Unjoined refs withheld.')
receipt['scope']=summary['scope'];receipt['rankSourceRows']=len(newrefs);receipt['matchedNativeRows']=len(picked);receipt['rankRemap']=summary
(out/'source-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');(out/'rank-historical-remap-summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
