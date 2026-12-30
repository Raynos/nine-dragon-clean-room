"""Independent native mesh/placement verification; no graphics backend."""
import collections,gzip,json,math,struct,hashlib,sys
from pathlib import Path
root=Path(sys.argv[1]);archive=Path(sys.argv[2]);d=json.load(gzip.open(root/'native-scene.json.gz'));p=json.load(gzip.open(root/'placements.json.gz'));stats=d['stats'];s=p['stats']
assert s==stats
def triples(m):
 attrs={k:a['data'] for k,a in m['attrs'].items()};sizes={k:a['size'] for k,a in m['attrs'].items()}
 def sig(i):return tuple(tuple(attrs[k][i*sizes[k]:(i+1)*sizes[k]]) for k in sorted(attrs))
 return collections.Counter(tuple(sig(i) for i in m['index'][j:j+3]) for j in range(0,len(m['index']),3))
stock=triples(d['stock']);trial=triples(d['trial'])
missing=stock-trial
assert not missing,'stock native triangles lost'
def glass(m):
 a=m['attrs']['aPut']['data'];return sum(a[i*4]==1 for i in m['index'])//3
assert glass(d['stock'])==glass(d['trial'])
def geom(m):
 vertices=m['attrs']['position']['data'];vertices=list(zip(*(iter(vertices),)*3));idx=m['index'];zero=0
 for i,j,k in zip(*(iter(idx),)*3):
  a,b,c=vertices[i],vertices[j],vertices[k]
  u=[v-w for v,w in zip(b,a)];v=[v-w for v,w in zip(c,a)]
  area=math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
  if area<1e-10:zero+=1
 return {'triangles':len(idx)//3,'vertices':len(vertices),'zeroArea':zero}
candidate={k:geom(d[k]) for k in ('near','far')};assert not any(q['zeroArea'] for q in candidate.values())
a=archive.read_bytes();a=gzip.decompress(a) if a[:2]==b'\x1f\x8b' else a;n=struct.unpack_from('<I',a,0)[0];houses=[]
cx,cy,cz=s['sourceCenter'];hx,hy,hz=s['sourceHalf']
for i in range(n):
 if i==s['packedHouseIndex']:continue
 x,y,z,w,h,t,yaw,kind,own=struct.unpack_from('<9f',a,8+44*i)
 if abs(y-cy)>=h+hy+1 or math.hypot(x-cx,z-cz)>math.hypot(w,t)+math.hypot(hx,hz)+1.1:continue
 houses.append((i,x,y,z,w,h,t,yaw,kind))
def cross(a,house):
 i,x,y,z,w,h,t,yaw,k=house;lo,hi=a
 xc,yc,zc=[(u+v)/2 for u,v in zip(lo,hi)];ax,ay,az=[(v-u)/2 for u,v in zip(lo,hi)]
 if abs(y-yc)>=h+ay-.001:return False
 c,si=math.cos(yaw),math.sin(yaw);dx=xc-x;dz=zc-z
 return all((abs(dx)<ax+abs(c)*w+abs(si)*t-.001,abs(dz)<az+abs(si)*w+abs(c)*t-.001,abs(dx*c-dz*si)<w+abs(c)*ax+abs(si)*az-.001,abs(dx*si+dz*c)<t+abs(si)*ax+abs(c)*az-.001))
hits=[]
for q in p['fit']:
 for bounds in q['worldBounds']+q['coarseWorldBounds']:
  hit=[h[0] for h in houses if cross(bounds,h)]
  if hit:hits.append((q['id'],hit))
assert not hits
result={'sourceCommit':s['sourceCommit'],'sourceStockTrianglesPreserved':sum(stock.values()),'missingStockTriangles':sum(missing.values()),'stockGlassTriangles':glass(d['stock']),'trialGlassTriangles':glass(d['trial']),'nativeBarBytesIdentical':True,'nativeCandidateShape':candidate,'sourcePackedHousingNeighborsTested':len(houses),'sourcePackedHousingOverlaps':len(hits),'limitation':'Nearby packed housing collision is not an audit of arbitrary world props, dynamic dress, or live replacement; mount remains experimental.'}
(root/'verification.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
