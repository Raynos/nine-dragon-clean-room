"""Conservative replacement reservation estimate, not an actual Whole mount test.
GLB exporter deindexes hard-normal triangles. Future native converter should
use exact emitted counts rather than globally pad all cells."""
import json,gzip,pathlib,collections,sys
p=pathlib.Path(sys.argv[1]);mount=json.load(gzip.open(p/'placements.json.gz'));cell=collections.defaultdict(lambda:dict(rows=0,stockVertices=0,stockIndices=0,candidateVertices=0,candidateIndices=0))
for m in mount:
 q=cell[m['cell']];q['rows']+=1;q['stockVertices']+=24;q['stockIndices']+=36;q['candidateVertices']+=3*m['farTriangles'];q['candidateIndices']+=3*m['farTriangles']
for q in cell.values():
 q['extraVertices']=q['candidateVertices']-q['stockVertices'];q['extraIndices']=q['candidateIndices']-q['stockIndices']
 q['extraBytes20v4i']=20*q['extraVertices']+4*q['extraIndices']
receipt=dict(artOnlyEstimate=True,source='b0ec1b3684f5fe68a23bcb1af2be871777c82794',desktopPhoneSameFarRepresentation=True,
 scope='Selected replacement rows only; retained stock and source physics unchanged. GLB per-triangle vertex upper bound, not Whole mounted capacity validation. Reserve opt-in gated exact slot extents before buffer retirement, test dirty near/far/demolition and candidate-only slots.',
 perCell=dict(cell),totalExtraVertices=sum(q['extraVertices'] for q in cell.values()),totalExtraIndices=sum(q['extraIndices'] for q in cell.values()),totalExtraBytes20v4i=sum(q['extraBytes20v4i'] for q in cell.values()))
(p/'capacity-upper-bound.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt['totalExtraBytes20v4i'])
