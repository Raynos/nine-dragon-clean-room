"""Exact source pixel ranking for limited opt-in geometry deployment. No runtime admission or live cost assertion."""
import json,gzip,collections,sys,pathlib,numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);area=json.load(open(sys.argv[3]));d=json.load(open(P/'route-proof.json'))['stockCoverageFromCurrentIndependent960x600Raster']
pixels=dict(d['sourceRows']);a=next(g for g in area['ranked'] if g['key']=='group:283')
rankedAreas={ '|'.join(map(str,[r['cell'],r['row'],r['piece']])):r for r in a['rows']}
assert area['pin']==json.load(open(P/'fit-receipt.json'))['sourceCommit']
key=lambda r:'|'.join(map(str,[r['cell'],r['row'],r['piece']]))
def calc(f):
 return dict(rows=len(f),pieces=len(set(r['piece'] for r in f)),trianglesStock=12*len(f),trianglesCandidate=sum(r['candidateTriangles'] for r in f),addedTriangles=sum(r['candidateTriangles']-12 for r in f),addedUnpaddedBytes=sum((r['candidateVertices']-24)*20+(r['candidateTriangles']-12)*12 for r in f),candidateVertices=sum(r['candidateVertices'] for r in f),sourceCoveragePixels=sum(pixels.get(key(r),0) for r in f),sourceFarCellPixels=sum(pixels.get(key(r),0) for r in f if not rankedAreas.get(key(r),{}).get('nearCell',False)),sourceNearCellPixels=sum(pixels.get(key(r),0) for r in f if rankedAreas.get(key(r),{}).get('nearCell',False)))
full=json.load(gzip.open(P/'placements.json.gz'));lean=json.load(gzip.open(P/'lean/placements.json.gz'));assert [key(x) for x in full]==[key(x) for x in lean]
g=collections.defaultdict(list)
for r in lean:g[str(r['piece'])].append(r)
def value(q):return sum(pixels.get(key(r),0) for r in q)
def cost(q):return sum(r['candidateTriangles']-12 for r in q)
ranking=sorted(g.values(),key=lambda q:(-value(q)/cost(q),str(q[0]['piece'])))
priority={}
for cap in (5000,8000,10000):
 F=[];c=0
 for q in ranking:
  n=cost(q)
  if value(q)>0 and c+n<=cap:F.extend(q);c+=n
 sel=set(key(r) for r in F)
 assert all(set(key(r) for r in g[str(p)]).issubset(sel) for p in set(r['piece'] for r in F))
 priority[str(cap)]={'budgetAddedTriangles':cap,'counts':calc(F),'exactKeys':sorted(sel),'completeStablePieceIDs':sorted(set(r['piece'] for r in F))}
out={'full':calc(full),'lean':calc(lean),'priorityLean':priority,'stockGroupPixels960x600':a['total'],'scope':'Upper-bound raw Shape vertices and indices (20 bytes/vertex + 4 bytes/index), no Whole allocation/capacity proof; source pixels are prior current native first-hit row ownership, NOT pixels changed by candidate; all fragment replacements of any selected stable source piece included. Optional 8k priority is fixed-lens proof only; never treat it as general view admission.'}
(P/'capacity-priority.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v if k!='priorityLean' else {q:vv['counts'] for q,vv in v.items()} for k,v in out.items()},indent=2))
# Build exact matched inspection candidate for priority set; all other rows
# stay stock. Keep compact source selection receipt, no duplicate GLBs/scenes.
sel=set(priority['8000']['exactKeys'])
LW=W/'lean';C=np.fromfile(LW/'candidate-pos.bin','<f4').reshape(-1,3);K=np.fromfile(LW/'candidate-rgba.bin','<f4').reshape(-1,4);I=np.fromfile(LW/'candidate-idx.bin','<u4').reshape(-1,3);T=np.fromfile(LW/'candidate-tags.bin','u1')
S=np.fromfile(W/'stock-target-pos.bin','<f4').reshape(-1,3);SK=np.fromfile(W/'stock-target-rgba.bin','<f4').reshape(-1,4);SI=np.fromfile(W/'stock-target-idx.bin','<u4').reshape(-1,3)
CV=[];CC=[];CI=[];CT=[];SV=[];SC=[];ST=[];STAG=[];c=0;st=0;v=0;t=0
for j,r in enumerate(lean):
 n=r['candidateVertices'];m=r['candidateTriangles']
 if key(r) in sel:
  CV.append(C[v:v+n]);CC.append(K[v:v+n]);CI.append(I[t:t+m]-v+c);CT.append(T[t:t+m]);c+=n
 else:
  SV.append(S[24*j:24*j+24]);SC.append(SK[24*j:24*j+24]);ST.append(SI[12*j:12*j+12]-24*j+st);STAG.extend([int(r['design'][:2])]*12);st+=24
 v+=n;t+=m
assert v==len(C) and t==len(I)
def write(prefix,V,K,I,T):
 np.concatenate(V).astype('<f4').tofile(W/(prefix+'-pos.bin'));np.concatenate(K).astype('<f4').tofile(W/(prefix+'-rgba.bin'));np.concatenate(I).astype('<u4').tofile(W/(prefix+'-idx.bin'));np.asarray(T,np.uint8).tofile(W/(prefix+'-tags.bin'))
write('priority-candidate',CV,CC,CI,np.concatenate(CT));write('priority-stock-remainder',SV,SC,ST,STAG)
