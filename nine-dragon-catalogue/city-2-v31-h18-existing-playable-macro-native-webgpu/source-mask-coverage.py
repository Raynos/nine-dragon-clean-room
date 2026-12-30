"""Exact native source surface area and subset triangle counts. No camera visibility claim."""
import json,gzip,numpy as np,base64,pathlib
P=pathlib.Path(__file__).resolve().parent;r=json.load(open(P/'macro-extraction-receipt.json'));out=[]
for l in r['lenses']:
 d=json.load(gzip.open(P/(l['name']+'.json.gz')));areas={};tri=verts=0
 for row in d['rows']:
  m=row['stock'];p=np.frombuffer(base64.b64decode(m['pos']),'<f4').reshape(-1,3);n=np.frombuffer(base64.b64decode(m['nrm']),'i1').reshape(-1,4);i=np.frombuffer(base64.b64decode(m['idx']),'<u4').reshape(-1,3);a=np.frombuffer(base64.b64decode(row['mask']),'<f4');k=a[i[:,0]]>0;t=p[i[k]];area=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2;codes=n[i[k,0],3]&127
  for code in set(codes):areas[str(code)]=areas.get(str(code),0)+float(area[codes==code].sum())
  tri+=len(i);verts+=len(p)
 out.append({'lens':l['name'],'uniqueSourceOwners':len(l['admitted']),'actualNativeFARTriangles':tri,'actualNativeFARVertices':verts,'taggedUprightSourceAreaM2':round(sum(areas.values()),2),'areaByPaint':areas,'archivedRankWallPixels':sum(a['wallPixelsArchived'] for a in l['admitted'])})
(P/'source-mask-coverage.json').write_text(json.dumps({'scope':'Actual current native source triangle areas (including hidden faces), not citywide or gameplay view coverage; ranked wall pixels are older source original evidence and do not measure current render.', 'lenses':out},indent=2)+'\n');print(out)
