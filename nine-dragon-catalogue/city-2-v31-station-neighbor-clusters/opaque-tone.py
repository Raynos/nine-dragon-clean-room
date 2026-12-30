"""Separate optional CPU opaque-material field diagnostic, not model geometry.
Only exact stock full source owner faces, preserving an enlarged union of worker
holes, walk/shop/door/shutter bays, fixtures and nominal far openings/fixtures.
No actual game shader, collider, stock material, or production lifecycle change.
Rectangular planar visualization tessellates conservative masked fields; not
additional art-model designs or installed triangles.
"""
import collections,gzip,json,math,sys,pathlib
import numpy as np
p,out=map(pathlib.Path,sys.argv[1:3]);d=json.load(gzip.open(out/'source-native.json.gz'))
P=[];I=[];C=[];by=[];counts=collections.Counter()
def forbid(f):
 near=[]
 for b in f['cutBays']:
  if b.get('walk') or b['fill']['is'] in ('shop','door','shutter'):
   near.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']]);continue
  h=b.get('hole')
  if h:
   l=b['x']+h['x'];r=l+h['wide'];lo=b['y']+h['y'];hi=lo+h['high']
   if b['fill'].get('kind')=='shutters':l-=b['wide']*.18;r+=b['wide']*.18
   if b['fill']['is']=='balcony':l=b['x']+.035;r=b['x']+b['wide']-.035;lo-=.25;hi=max(hi,b['y']+2.75)
   near.append([l,lo,r,hi])
  # Existing actual worker fixtures, plus whole fixture containing bay for
  # conservative verification of this optional palette diagnostic.
  if b.get('hung'):
   near.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']])
   for k in b['hung']:
    x=b['x']+b['wide']/2+k['x'];near.append([x-k['wide']/2-.04,b['y']+k['y']-.04,x+k['wide']/2+.04,b['y']+k['y']+k['high']+.04])
 return near+[a['rect'] for a in f['nominalHazards']]
def overlap(a,b):return min(a[2],b[2])-max(a[0],b[0])>1e-7 and min(a[3],b[3])-max(a[1],b[1])>1e-7
def color(g,u,v,w,h,base):
 # Coordinated facade bands at metrically large y periods; warm cream ceramic,
 # muted copper and deep blue-green. Vertical edges form deep shadow-like
 # pigment bands. No window-shaped new motifs.
 edge=min(u,w-u)<min(.42,w*.075)
 band=(base+v)%9
 block=(int(math.floor((base+v)/9)))%4
 if edge:return [.14,.19,.19,1.] if g=='2668' else [.16,.20,.14,1.]
 if band<.40:return [.50,.40,.26,1.]
 if band<1.50:return [.24,.17,.11,1.] if g=='2668' else [.15,.23,.19,1.]
 if g=='2668': col=[[.44,.36,.28],[.38,.46,.43],[.48,.39,.30],[.34,.38,.40]][block]
 else: col=[[.36,.40,.28],[.42,.33,.23],[.24,.38,.33],[.44,.42,.32]][block]
 return [*col,1.]
for t in d['targets']:
 for f in t['fronts']:
  if not f['phaseMatch'] or f['bands'] or f['bays']!=f['cutBays']:
   counts['heldFronts']+=1;continue
  w,h=f['wide'],f['high'];base=f['at'][1];g=str(t['group'])
  original=forbid(f);guard=[]
  m=.09
  for z in original:
   q=[max(.035,z[0]-m),max(.035,z[1]-m),min(w-.035,z[2]+m),min(h-.035,z[3]+m)]
   if q[2]>q[0] and q[3]>q[1]:guard.append(q)
  ys={.035,h-.035}
  for k in range(math.floor(base/9)-1,math.ceil((base+h)/9)+2):
   for a in (0,.40,1.50):
    y=k*9+a-base
    if .035<y<h-.035:ys.add(y)
  for z in guard:ys.update([z[1],z[3]])
  xs={.035,w-.035}
  for tX in [min(.42,w*.075),w-min(.42,w*.075)]:
   if .035<tX<w-.035:xs.add(tX)
  # Partition guard intervals by y; split opaque complements along the broad vertical pigment bands.
  ys=sorted(ys);xy=[];turn=math.radians(f['turn']);c,s=math.cos(turn),math.sin(turn);ax,ay,az=f['at']
  def at(u,v):return [ax+c*u+s*.002,ay+v,az-s*u+c*.002]
  for b,Y in zip(ys,ys[1:]):
   if Y-b<.003:continue
   active=sorted((z[0],z[2]) for z in guard if z[1]<Y-1e-9 and z[3]>b+1e-9)
   spans=[];lo=.035
   for l,u in active:
    if l>lo:spans.append((lo,l))
    lo=max(lo,u)
   if lo<w-.035:spans.append((lo,w-.035))
   for l,u in spans:
    sx=sorted(set([l,u]+[v for v in xs if l<v<u]))
    for X,U in zip(sx,sx[1:]):
     if U-X<.003:continue
     q=[X,b,U,Y]
     counts['guardComparisons']+=len(original)
     assert not any(overlap(q,z) for z in original),(t['piece'],f['id'],q)
     for z in xy:assert not overlap(q,z)
     xy.append(q);n=len(P);P.extend([at(X,b),at(U,b),at(U,Y),at(X,Y)]);I.extend([n,n+1,n+2,n,n+2,n+3])
     col=color(g,(X+U)/2,(b+Y)/2,w,h,base);C.extend([col]*4)
  if xy:
   area=sum((z[2]-z[0])*(z[3]-z[1]) for z in xy);by.append({'group':g,'piece':t['piece'],'activeIndex':t['activeIndex'],'row':t['rows'][0]['row'],'cell':t['rows'][0]['cell'],'sourceCenter':t['rows'][0]['center'],'sourceHalf':t['rows'][0]['half'],'front':f['id'],'seed':f['seed'],'at':f['at'],'yaw':f['turn'],'faceArea':w*h,'candidateOpaqueArea':area,'guardCount':len(original),'rects':len(xy)})
def write(a,t,n):np.asarray(a,dtype=t).tofile(p/f'tone-{n}.bin')
write(P,'float32','pos');write(I,'uint32','idx');write(C,'float32','rgba')
# CPU raster only, tag 6 to isolate it from the five genuine designs.
write([6]*(len(I)//3),'uint8','tags')
r={'source':d['source'],'groups':['2668','2669'],'faces':len(by),'rectangles':len(I)//6,'areaM2':sum(x['candidateOpaqueArea']for x in by),'stockFaceAreaM2':sum(x['faceArea']for x in by),'heldConstructedFronts':counts['heldFronts'],'guardComparisons':counts['guardComparisons'],'protectedOverlapFailures':0,'scope':'Separate optional pigment-only CPU mock; exact stock face offset 2mm for visualization, NOT new models, native geometry, GPU shader or runtime. A future integration must use the opaque current material path and exact owner/face guard, preserve original lit window identities and texture/near lifecycle. Geometry proxy tessellation is only for this offline experiment.','addresses':by}
(out/'opaque-tone-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print({k:v for k,v in r.items() if k!='addresses'})
