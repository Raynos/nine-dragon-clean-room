"""Independent analytic fit check for every placed pocket (not a sampled mask assertion)."""
import sys,gzip,json,math,pathlib,collections
import numpy as np
P=pathlib.Path(sys.argv[1]);R=pathlib.Path(sys.argv[2])
data=json.load(gzip.open(P/'native-faces.json.gz'));D={r['sourceId']:r for r in data['targets']};fits=json.load(gzip.open(P/'placements.json.gz'))
worker=collections.defaultdict(list)
for f in sorted(R.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f,'rt')):
  for r in c['rows']:
   ownerids={str(i[1]) for i in r['o']};f0=r['f'];x,y,z,a=f0[2:6];a=math.radians(a);ca,si=math.cos(a),math.sin(a)
   for b in r['v']:
    u=b[5]+b[9]+b[11]/2;v=b[6]+b[10]+b[12]/2;obj={'address':(f0[0],f0[1],b[0],b[1],b[2]),'center':[x+u*ca+.008*si,y+v,z-u*si+.008*ca],'normal':[si,0,ca],'wide':b[11],'high':b[12],'kind':b[3],'walk':bool(b[13]),'hung':bool(b[22]),'bayCenter':[x+(b[5]+b[7]/2)*ca+.008*si,y+b[6]+b[8]/2,z-(b[5]+b[7]/2)*si+.008*ca],'bayWide':b[7],'bayHigh':b[8]}
    for o in ownerids:worker[o].append(obj)
cnt=collections.Counter();bad=[];coords=[]
def intersect(p,q): return min(p[2],q[2])-max(p[0],q[0])>1e-6 and min(p[3],q[3])-max(p[1],q[1])>1e-6
for r in fits:
 d=D[r['id']]; C=np.asarray(r['corners']);n=np.asarray(r['normal']);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);along=(C[1]-C[0])/L
 lo,hi=d['coords'];B=L/(hi-lo);bottom=C[3,1];top=C[0,1];rect=[]
 V=np.asarray(r['vertices']);F=np.asarray(r['triangles']);U=np.asarray(r['uv'])
 A=C[1]-C[0];Bv=C[3]-C[0];local=V-C[0]
 assert np.max(np.abs((local@A)/(A@A)-U[:,0]))<.000005
 assert np.max(np.abs((local@Bv)/(Bv@Bv)-U[:,1]))<.000005
 cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
 assert (cross@n>1e-9).all(), (r['id'],'winding')
 cnt['allMappedTriangles']+=len(F);cnt['continuousCoordVertices']+=len(V)
 dep=local@n;assert dep.max()<1e-6 and dep.min()>=-r['depth']-.002
 for tri in F:
  if np.max(np.abs(dep[tri]))<.0005:continue
  us=U[tri].min(axis=0);ue=U[tri].max(axis=0)
  assert any(a-1e-6<=us[0] and b-1e-6<=us[1] and c+1e-6>=ue[0] and e+1e-6>=ue[1] for a,b,c,e in r['pockets']), (r['id'],tri)
  cnt['nonplanarTrianglesInsideSinglePocket']+=1

 def nom(t,x0,y0,x1,y1):
  # Rectangles on exact stock parent plane, converting nominal source coord interpolation and phase.
  u0=(t['i']+x0-lo)*B;u1=(t['i']+x1-lo)*B;y=(t['j']+d['phase'])*3
  rect.append((u0,top-y-y1,u1,top-y-y0,'nominal'))
 for t in d['bays']:
  if t.get('pipe'):nom(t,-.025,0,.095,3.)
  if t['kind']=='none':continue
  nom(t,t['x0']-.065,t['y0']-.18,t['x1']+.065,t['y1']+.18)
  if t['kind']=='balcony':nom(t,.005,0,.995,2.94)
  if t['kind']=='shutters':nom(t,t['x0']-.21,t['y0']-.12,t['x1']+.21,t['y1']+.12)
  if t.get('cooler'):nom(t,.42,.13,.90,.92)
  if t.get('hood'):nom(t,t['x0']-.13,t['y1']-.08,t['x1']+.13,t['y1']+.40)
  if t.get('washing'):nom(t,.015,.03,.99,2.9)
 for w in worker[str(d['piece'])]:
  wc=np.asarray(w['center']);wn=np.asarray(w['normal'])
  if wn@n<.995 or abs((wc-C[0])@n)>.065:continue
  xx=(wc-C[0])@along;yy=wc[1]
  if yy+w['high']/2<bottom or yy-w['high']/2>top or xx+w['wide']/2<0 or xx-w['wide']/2>L:continue
  gx,gy=.25,.28
  if 'shutter' in w['kind']:gx=.55
  if 'balcony' in w['kind']:gx=.70;gy=.45
  rect.append((xx-w['wide']/2-gx,top-yy-w['high']/2-gy,xx+w['wide']/2+gx,top-yy+w['high']/2+gy,'worker-aperture'));cnt['workerAddresses']+=1
  if w['hung'] or w['walk']:
   bc=np.asarray(w['bayCenter']);bx=(bc-C[0])@along;by=bc[1]
   rect.append((bx-w['bayWide']/2-.15,top-by-w['bayHigh']/2-.15,bx+w['bayWide']/2+.15,top-by+w['bayHigh']/2+.15,'worker-fixture/walk'))
 for p in r['pockets']:
  a,b,c,e=p;p0=(a*L,b*H,c*L,e*H);cnt['pockets']+=1
  for q in rect:
   cnt[q[4]+'Checks']+=1
   if intersect(p0,q):bad.append((r['id'],p0,q))
 # Explicit continuous coord handoff data for native integrator. Normal displacement doesn't alter source coord.
 coords.append({'id':r['id'],'source':r['source'],'planeOrigin':C[0].tolist(),'normal':n.tolist(),'alongUnit':along.tolist(),'sourceWidth':float(L),'coordSpan':[lo,hi],'own':d['own'],'originalPhase':d['phase']})
(P/'native-coordinate-handoff.json.gz').write_bytes(gzip.compress(json.dumps(coords,separators=(',',':')).encode(),compresslevel=9))
rec={'exactSourceFaces':len(fits),'checks':cnt,'overlaps':len(bad),'scope':'Independent axis-aligned exact continuous plane source nominal and current archive worker protection rectangles; runtime shader derivative guard requires native test.'}
print(rec)
if bad:print('bad',bad[:10]);(P/'fit-overlap-feedback.json').write_text(json.dumps(bad));raise SystemExit(1)
(P/'analytic-fit-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
