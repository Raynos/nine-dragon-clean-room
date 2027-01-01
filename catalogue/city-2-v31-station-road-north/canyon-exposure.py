"""Recheck historical exact source row/piece/centre/cell against current native extraction.
Prior coarse camera base-ray score, not live game screen visibility. Relate accepted owner/face,
without counting a hit as an actual candidate pixel or claiming current draw residency."""
import gzip,json,sys,math,pathlib,collections
src,fit,prior,out=map(pathlib.Path,sys.argv[1:5]);d=json.load(gzip.open(src));q=json.load(gzip.open(fit));w=json.load(gzip.open(prior))
rows={str(r['piece']):r for r in d['rows'] if str(r['group'])=='2634'}
old=[r for r in w['rows'] if str(r.get('group'))=='2634' and r.get('viewScore',0)>0]
over=collections.defaultdict(list)
for p in q['overlays']:over[str(p['source']['piece'])].append(p)
owner=0;whole=0;within=0;related=[];hits=0
for oldr in old:
 p=oldr['piece'];r=rows[p]
 assert r['center']==oldr['at'] and r['cell'] in oldr['cells']
 assert all(abs(2*x-y)<.001 for x,y in zip(r['half'],oldr['dimensions']))
 samples=oldr['samples']['v3/canyon'];hits+=samples['n'];ov=over[p];owner+=bool(ov)
 exact=[]
 for u in samples['pts']:
  # point and normal from prior camera grid. Native archive f.at is actual world frame.
  px,py,pz=u[2:5];nx,ny,nz=u[5:8];matches=[]
  for c in ov:
   a=math.radians(c['turn']);co,si=math.cos(a),math.sin(a);x,y,z=c['faceAt'];dx,dy,dz=px-x,py-y,pz-z
   if abs(dx*si+dz*co)>.035 or nx*si+nz*co<.995:continue
   X=dx*co-dz*si;Y=dy;rect=c['rect']; inside=rect[0]<=X<=rect[2] and rect[1]<=Y<=rect[3]
   matches.append({'design':c['design'],'front':c['front'],'faceLocalHit':[X,Y],'candidateRectContainsCoarsePoint':inside})
  whole+=bool(matches);within+=any(z['candidateRectContainsCoarsePoint'] for z in matches)
  exact.append({'priorSample':u,'candidateSameFaceMatches':matches})
 related.append({'priorRow':oldr['row'],'currentRow':r['row'],'piece':p,'cell':r['cell'],'center':r['center'],'half':r['half'],'priorHits':samples['n'],'acceptedOverlayCountOnOwner':len(ov),'samples':exact})
assert hits==29 and len(old)==28 and owner==18
rec={'currentSource':d['source'],'priorRaySource':w['pin'],'actualOwnerGroup':'2634','priorCanyonSampleRows':len(old),'priorCanyonHits':hits,'currentExactOwnerCenterHalfCellMatches':len(related),'sameRowIds':sum(r['priorRow']==r['currentRow'] for r in related),'hitOwnerPiecesWithAcceptedOverlay':owner,'coarseHitSamplesOnCandidateFace':whole,'coarseHitPointsInsideCandidateRectangle':within,'scope':'Prior fixed-camera 48x30 source-native base rays, rechecked all addresses against current exact source; not current runtime exposure, no live geometry, no full city image or rendered pixels claim. Structural slab/core/plinth candidates not counted in housing ray score.','rows':related}
out.write_text(json.dumps(rec,indent=2)+'\n');print(json.dumps({k:v for k,v in rec.items() if k!='rows'},indent=2))
