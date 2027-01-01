"""Compare five exact archive-eye reraster results to prior screen rank.
Do not equate geometry or source row revalidation with screen coverage."""
import json,pathlib,sys,collections,hashlib,gzip
O,N=map(pathlib.Path,sys.argv[1:3]);ids={str(i) for i in range(3378,3392)};r=[]
records=[]
for rec in json.load(open(N/'archived-eye-receipt.json')):
 f=rec['sourceFile'];a=json.load(open(O/f));b=json.load(open(N/f))
 sa,sb=a['source'],b['source']
 assert b["pin"]=="d00d9d57cf9b2e4a14218855803c5b120889d070" and isinstance(a["pin"],str) # original archived ranks may retain source pin H15
 assert all(sa[k]==sb[k] for k in ('id','eye','at','hero','W','H','phone','source'))
 def rowmap(s):
  out={}
  for g in s['ranked']:
   for q in g['rows']:
    # Exact stable source key; null-ID geometry must retain centre/extent to avoid conflating unrelated anonymous owners.
    k=(q['cell'],q['row'],str(q['piece']),str(q['group']),tuple(q['center']) if q['piece'] is None else (),tuple(q['half']) if q['piece'] is None else ())
    x=out.setdefault(k,dict(pixels=0,wallPixels=0,clear=0,clearWall=0,near=0,covered=0,sky=0,rows=0))
    x['rows']+=1;x['pixels']+=q['pixels'];x['wallPixels']+=q['wallPixels'];x['clear']+=q['pixels'] if not q['possibleCards130'] and not q['skyline'] and not q['nearCell'] else 0
    x['clearWall']+=q['wallPixels'] if not q['possibleCards130'] and not q['skyline'] and not q['nearCell'] else 0
    x['near']+=q['pixels']*bool(q['nearCell']);x['covered']+=q['pixels']*bool(q['possibleCards130']);x['sky']+=q['pixels']*bool(q['skyline'])
  return out
 aa,bb=rowmap(a),rowmap(b)
 zero={k:0 for k in ['pixels','wallPixels','clear','clearWall','near','covered','sky','rows']}
 keys=sorted(set(aa)|set(bb),key=str)
 changes=[{'key':k,'before':aa.get(k,zero),'after':bb.get(k,zero),'corrected':k[2] in ids} for k in keys if aa.get(k,zero)!=bb.get(k,zero)]
 def corrected(x):
  relevant=[v for k,v in x.items() if k[2] in ids]
  return {'sourceKeys':len(relevant),**{k:sum(v[k] for v in relevant) for k in zero}}
 entry={'lens':sa['id'],'nativePin':b['pin'],'archivedPin':a['pin'],'archivedEyeExact':True,'proxyHero':not rec['heroActualSource'],'oldRankSHA256':hashlib.sha256((O/f).read_bytes()).hexdigest(),'newRankSHA256':hashlib.sha256((N/f).read_bytes()).hexdigest(),'oldRasterSourceTriangles':sa['triangles'],'currentRasterSourceTriangles':sb['triangles'],'oldRasterSourceCells':sa['cells'],'currentRasterSourceCells':sb['cells'],'oldCorrectedOwners':corrected(aa),'currentCorrectedOwners':corrected(bb),'rankedOwnerKeysOld':len(aa),'rankedOwnerKeysCurrent':len(bb),'rankedOwnerKeysChanged':len(changes),'changedNonCorrectedOwnerKeys':sum(not v['corrected'] for v in changes),'changedCorrectedOwnerKeys':sum(v['corrected'] for v in changes),'nonCorrectedAbsolutePixelCountDelta':sum(abs(v['before']['pixels']-v['after']['pixels']) for v in changes if not v['corrected']),'oldTerrain':a['terrain'],'currentTerrain':b['terrain']}
 records.append(entry); r.append({'lens':sa['id'],'changedOwnerRows':changes})
(N/'reraster-delta-summary.json').write_text(json.dumps({'scope':'Identical archived eye/aim/hero/FOV at new actual native source. Five refreshed ranks for H17 scheduler; prior source rank untouched. Pixel owner count changes describe exact current native CPU first-hit rank; not live gameplay, proxy hero where archived fixed lens had no authored hero.','lenses':records},indent=2)+'\n')
(N/'reraster-owner-deltas.json.gz').write_bytes(gzip.compress(json.dumps(r,separators=(',',':')).encode(),mtime=0))
print(json.dumps(records,indent=2))
