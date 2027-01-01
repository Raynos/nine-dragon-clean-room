"""Source exact housing remaster: complete current source owners, material-only opaque macro
plus deep guarded architectural geometry. No runtime install. CPU proxy only."""
from pathlib import Path
import sys,json,gzip,math,collections,hashlib,struct,os
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image
P,W,R=map(Path,sys.argv[1:4])
W.mkdir(parents=True,exist_ok=True)
data=json.load(gzip.open(P/'native-faces.json.gz')); rows=data['targets']
worker=json.load(gzip.open(P/'worker-guards.json.gz'));workby={(str(r['owner']),r['f']['id'].split()[-1]):r for r in worker['rows']}
names={0:'x+',1:'x-',4:'z+',5:'z-'}
stats=collections.Counter();guardkeys=set();fixturekeys=set();walkkeys=set();workerfaces=set()
def corners(r):
 c=r['faceCoord'];ys=[p[1] for p in r['facePos']];C=[]
 for yy,xx in [(max(ys),min(c)),(max(ys),max(c)),(min(ys),max(c)),(min(ys),min(c))]:
  choices=[i for i in range(4) if abs(ys[i]-yy)<.01 and c[i]==xx];assert len(choices)==1;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
def bake(r,C,di):
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.array(r['normal'],float);n/=np.linalg.norm(n);axis=(C[1]-C[0])/L
 NX=max(24,int(math.ceil(L/.16)));NY=max(24,int(math.ceil(H/.16)))
 lo,hi=r['coords'];ys=C[0,1]-(np.arange(NY)+.5)/NY*H;u=(np.arange(NX)+.5)/NX; coord=lo+(hi-lo)*u; bay=np.floor(coord).astype(int);within=coord-bay
 phase=r['phase'];tall=r['tall'];floor=np.floor(ys/tall-phase).astype(int);level=ys-(floor+phase)*tall;X=u[None,:]*L;Y=ys[:,None]
 rgb=np.zeros((NY,NX,3));lamp=np.zeros_like(rgb);nominal=np.zeros((NY,NX),bool);actual=np.zeros_like(nominal);write_mask=[]
 if r['paint']['as'] in (16,18):
  color=data['palette'][r['paint']['tint']]
  base=np.array([min(.85,(((color>>shift)&255)/255)**2*1.2) for shift in (16,8,0)])
  # Shared stock proxy only: real native concrete has stain/patch/roughness; this approximates its base palette.
  rgb[:]=base*(.89+.04*np.sin(Y*.67))[:,:,None]
  if r['paint']['as']==16:rgb[np.broadcast_to((np.mod(Y,.6)<.035),(NY,NX))]*=.83
  if r['paint']['as']==19:rgb[np.broadcast_to((np.mod(X,.5)<.15),(NY,NX))]*=.8
  if r['paint']['as']==27:rgb[np.broadcast_to((np.mod(X,1.5)<.12),(NY,NX))]*=.55
 def rect(kind,x0,x1,yl,yh):
  # exact metre bounds in plane, texel centers + half texel on each edge; every rectangle also stored in normalized uv so geometry can be independently exact-validated.
  if x0>=L or x1<=0 or yl>=C[0,1] or yh<=C[3,1] or x1<=x0 or yh<=yl:return np.zeros((NY,NX),bool)
  arr=(X>=x0-L/NX*.5)&(X<=x1+L/NX*.5)&(Y>=yl-H/NY*.5)&(Y<=yh+H/NY*.5)
  write_mask.append([kind,max(0.,x0/L),max(0.,(C[0,1]-yh)/H),min(1.,x1/L),min(1.,(C[0,1]-yl)/H)])
  return arr
 for t in r['bays']:
  m=(floor[:,None]==t['j'])&(bay[None,:]==t['i'])
  # A nominal aperture/bounce/fixture may intersect the face despite no source bay texel center.
  # Keep all continuous source address guard rectangles; empty color masks are harmless.
  by0=(t['j']+phase)*tall;bx0=(t['i']-lo)/(hi-lo)*L;bw=L/(hi-lo)
  rgb[m]=np.array(t['base'])*.87+.029
  course=m&(level[:,None]<.13);rgb[course]*=.62
  # Use given source procedural nominal addresses for exact mask bounds. CPU texture only.
  def box(a,b,c,d):return m&(within[None,:]>=a)&(within[None,:]<=c)&(level[:,None]>=b)&(level[:,None]<=d)
  def protect(typ,a,b,c,d):
   return rect(typ,bx0+a*bw,bx0+c*bw,by0+b,by0+d)
  if t['pipe']:nominal|=protect('nominal-pipe',-.045,0,.10,tall)
  # Alternate native bricksOf pipe2 is a second thin branch at bay 2; conservatively reserve this stripe for every eligible second bay.
  shift=math.floor(r['own']*1.7)
  if (t['i']+shift)%4==2:nominal|=protect('nominal-pipe2',0,0,.10,tall)
  if t['kind']=='none':continue
  hole=box(t['x0'],t['y0'],t['x1'],t['y1']);b=t['behind']
  rgb[hole]=[.018,.031,.044]
  k=(within-t['x0'])/max(.001,t['x1']-t['x0'])
  bars=hole&((np.abs(k[None,:]-.33)<.04)|(np.abs(k[None,:]-.66)<.04))
  if t['kind']=='barred':bars=hole&((np.abs((k[None,:]*7)%1-.5)<.11)|(np.abs((level[:,None]/.5)%1-.5)<.095))
  rgb[bars]=[.070,.074,.068]
  lamp[hole]=np.array(b['hue'])*b['lit']*.56;lamp[bars]*=.14
  # New current shader has bounce up to .32m and sill stains. Preserve ±.34m.
  a=t['x0']-.34/bw;c=t['x1']+.34/bw
  nominal|=protect('nominal-aperture-bounce',a,t['y0']-.34,c,t['y1']+.34)
  if t['kind']=='balcony':
   rail=box(.06,.14,.94,1.06);rgb[rail]=[.07,.09,.10]
   slab=box(.06,0,.94,.16);rgb[slab]=[.22,.23,.22]
   lamp[rail]*=.35;nominal|=protect('nominal-balcony',.015,-.06,.985,2.90)
  if t['kind']=='shutters':
   wings=box(t['x0']-.17,t['y0'],t['x0']-.02,t['y1'])|box(t['x1']+.02,t['y0'],t['x1']+.17,t['y1'])
   rgb[wings]=[.13,.17,.17];nominal|=protect('nominal-shutter',t['x0']-.21,t['y0']-.12,t['x1']+.21,t['y1']+.12)
  if t['cooler']:
   co=box(.48,.24,.85,.86);rgb[co]=[.34,.34,.33];nominal|=protect('nominal-cooler',.40,-.10,.90,.98)
  if t['hood']:nominal|=protect('nominal-hood',t['x0']-.14,t['y1']-.08,t['x1']+.14,t['y1']+.40)
  if t['washing']:nominal|=protect('nominal-washing',.015,0,.985,2.90)
 # Protect entire worker bays when doors, balconies, shop, or walkway; directly project all raw and clipped hung fixture bounding rectangles and hole bounds.
 w=workby.get((str(r['piece']),names[r['face']]))
 geometryHeld=w is None and r['paint']['as']>=64
 if w:
  f=w['f'];ang=math.radians(f['turn']);fn=np.array([math.sin(ang),0,math.cos(ang)]); along=np.array([math.cos(ang),0,-math.sin(ang)]);origin=np.array(f['at'])+fn*f['before'];
  if np.dot(fn,n)<.995 or abs((origin-C[0])@n)>.18:
   geometryHeld=True
  else:
   workerfaces.add((w['owner'],f['id']))
   # All nonplanar triangles restricted beyond exact guard rectangles. A fixture may reach outside its bay, so bounds are actual transformed h.
   def wf(typ,x0,x1,y0,y1,margin=.18):
    a=(origin+along*x0-C[0])@axis;b=(origin+along*x1-C[0])@axis
    return rect(typ,min(a,b)-margin,max(a,b)+margin,origin[1]+y0-margin,origin[1]+y1+margin)
   for band in w['bands']:actual|=wf('actual-cut',band['left'],band['right'],band['low'],band['high'],.25)
   for stage in ['raw','clipped']:
    for b in w[stage]:
     key=(w['owner'],f['id'],b['row'],b['col'],b['seed'])
     if b['hole']:
      h=b['hole'];guardkeys.add(key)
      actual|=wf('actual-hole-'+b['kind'],b['x']+h['x'],b['x']+h['x']+h['wide'],b['y']+h['y'],b['y']+h['y']+h['high'],.24 if b['window']!='shutters' else .52)
     if b['walk'] or b['kind'] in ('door','shop','balcony'):
      actual|=wf('actual-bay-'+b['kind'],b['x'],b['x']+b['wide'],b['y'],b['y']+b['high'],.22)
      if b['walk']:walkkeys.add(key)
     for kind,x,y,wide,high,out,seed in b['hung']:
      mx=b['x']+b['wide']/2+x;my=b['y']+y
      actual|=wf('actual-fixture-'+kind,mx-wide/2,mx+wide/2,my,my+high,.20)
      fixturekeys.add((*key,kind,seed))
 mask=nominal|actual
 # Architecture hierarchy visible between districts, not merely subtle paint. 
 # Broad source phase-aligned spandrel bands, vertical load-bearing piers and large material bays.
 # No stock hole, fixture, walk, rail, nominal lamp-bounce or near geometry is substituted.
 d=r["design"]; variant=d["variant"];ori=d["axis"]
 yy=Y-C[3,1]; floor_y=np.mod(Y-phase*tall,tall)
 # Two-storey/three-storey massing instead of fine mottling; a few warm/cool shifts remain tonal, not arbitrary recolours.
 tierfloors=2+(variant%3); tier=tall*tierfloors
 tierphase=np.mod(Y-phase*tall,tier)/tier
 baywide=2.9*(2 if variant%4 in (0,1) else 3)
 xblock=np.mod(X+baywide*(.10 if variant%2 else .35),baywide)/baywide
 def sm(x,a,b):
  t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
 hb=1-sm(np.minimum(tierphase,1-tierphase),.035,.10)
 vb=1-sm(np.minimum(xblock,1-xblock),.035,.12)
 lintel=(1-sm(np.minimum(floor_y,tall-floor_y),.06,.23))
 # broad panel field shade and concrete/brick pigment from existing hue with weather exposure
 coarse=np.sin(Y/tier*math.pi+X/baywide*.9)
 grime=.05*np.sin(Y*.67+X*.21)+.04*np.cos(X*.7-Y*.16)
 if ori=='H': shape=.18*vb-.44*hb-.20*lintel+.19*(tierphase>.30)
 elif ori=='V':shape=-.46*vb-.16*hb-.12*lintel+.18*(xblock>.22)
 else:shape=-.36*np.maximum(hb,vb)-.13*lintel+.14*((tierphase>.15)&(xblock>.14))
 shade=np.clip(1+coarse*.13+grime+shape,.38,1.35)
 # Neutral mineral render layer only partly blended with stock source colour, strongest over coherent masonry macro fields.
 grey=(rgb@np.array([.32,.52,.16]))[...,None]
 pigment=(np.array([1.12,1.01,.88]) if variant%3==0 else np.array([.91,1.04,1.11]) if variant%3==1 else np.array([1.09,.97,.84]))
 panel_rgb=(rgb*.65+np.clip(grey*.85+.045,0,1)*pigment*.35)*shade[...,None]
 # Deep recessed face edge shadow / cast ledge effect at metre scale, never on stock guards.
 # The actual native physical geometry has no new surface outside the original stock envelope.
 dist=distance_transform_edt(~mask,sampling=(H/NY,L/NX))
 blend=np.clip(dist/.24,0.,1.)
 blend[mask]=0
 proposed=rgb*(1-blend[:,:,None])+panel_rgb*blend[:,:,None]
 proposed[mask]=rgb[mask]
 if geometryHeld:proposed[:]=rgb
 assert np.array_equal(rgb[mask],proposed[mask])
 stats['nominalProtectedTexels']+=int(nominal.sum());stats['actualProtectedTexels']+=int(actual.sum());stats['unionProtectedTexels']+=int(mask.sum());stats['changedOpaqueTexels']+=int(np.any(proposed!=rgb,axis=2).sum());stats['opaqueSurfaceM2']+=float((~mask).sum()/mask.size*L*H)
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return rgb,proposed,lamp,mask,L,H,bmp(proposed+lamp),geometryHeld,write_mask
def overlap(p,q):
 return min(p[2],q[2])-max(p[0],q[0])>1e-9 and min(p[3],q[3])-max(p[1],q[1])>1e-9
def choose_pockets(mask,L,H,d,guardRects):
 if L<1.1 or H<1.5:return []
 ny,nx=mask.shape;dist=distance_transform_edt(~mask,sampling=(H/ny,L/nx));guard=dist>.095
 # cell rectangles entirely on guard-free source footprint, chosen at architectural scale, not decorative pixel scale.
 nu=max(1,int(L/.15));nv=max(1,int(H/.18))
 safe=np.zeros((nv,nu),bool)
 # integral mask check O(1) for exact conservative texel inclusion
 a=np.pad((~guard).astype(np.int32),((1,0),(1,0))).cumsum(0).cumsum(1)
 for i in range(1,nv-1):
  y0=int(i/nv*ny);y1=math.ceil((i+1)/nv*ny)
  for j in range(1,nu-1):
   x0=int(j/nu*nx);x1=math.ceil((j+1)/nu*nx)
   safe[i,j]=a[y1,x1]-a[y0,x1]-a[y1,x0]+a[y0,x0]==0
 found=[]
 for y in range(1,nv-1):
  line=safe[y].copy()
  for y2 in range(y+1,min(nv,y+48)+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   p=np.flatnonzero(np.diff(np.r_[False,line,False]).astype(bool))
   for x,x2 in zip(p[::2],p[1::2]):
    w=(x2-x)*L/nu;h=(y2-y)*H/nv
    if min(w,h)<.32 or max(w,h)<.75 or w*h<.37:continue
    # Prioritize broad continuous safe spans, avoid sparse tiny microprops.
    orient=d['axis'];weight=w*h*(1.7 if (orient=='H' and w>h*1.5) or (orient=='V' and h>w*1.5) or (orient=='G' and .5<w/h<2.) else .65)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for weight,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=min(16,max(5,int(L*H/26))):break
  u0=x/nu;v0=y/nv;u1=x2/nu;v1=y2/nv
  ww=(u1-u0)*L;hh=(v1-v0)*H;mode=d['variant']
  # distinct geometry partition logic: asymmetric split, triple shaft, four grid, stepped panel, single deep field.
  rects=[]
  def splitU(n,weights=None):
   gap=.14/L;weights=weights or [1/n]*n;v=u0
   for i,w in enumerate(weights):
    e=v+(u1-u0)*w
    rects.append((v+(gap*.5 if i else 0),v0,e-(gap*.5 if i<n-1 else 0),v1));v=e
  def splitV(n,weights=None):
   gap=.14/H;weights=weights or [1/n]*n;v=v0
   for i,w in enumerate(weights):
    e=v+(v1-v0)*w
    rects.append((u0,v+(gap*.5 if i else 0),u1,e-(gap*.5 if i<n-1 else 0)));v=e
  if mode in (3,13,22,25,28) and ww>1.8:splitU(3 if mode in (13,25) and ww>2.8 else 2,[.37,.63] if mode==28 else None)
  elif mode in (1,2,7,11,15,17,19,21,26,27) and hh>1.5:splitV(3 if mode in (1,27) and hh>2.4 else 2,[.35,.65] if mode in (7,15,17,21,26) else None)
  elif mode in (5,6,9,12,14,20,24) and ww>1.8 and hh>1.6:
   if mode in (6,14,20,24):
    gu=.16/L;gv=.16/H;m=(u0+u1)/2;n=(v0+v1)/2
    rects=[(u0,v0,m-gu/2,n-gv/2),(m+gu/2,v0,u1,n-gv/2),(u0,n+gv/2,m-gu/2,v1),(m+gu/2,n+gv/2,u1,v1)]
   else:splitU(3 if ww>2.8 else 2)
  else:rects=[(u0,v0,u1,v1)]
  rects=[z for z in rects if (z[2]-z[0])*L>=.24 and (z[3]-z[1])*H>=.24 and not any(overlap(z,g[1:]) for g in guardRects)]
  if not rects:continue
  used[y:y2,x:x2]=True
  out.extend(rects)
 return out
faces=[];counts=collections.defaultdict(collections.Counter)
for ii,r in enumerate(rows):
 C=corners(r);n=np.cross(C[1]-C[0],C[3]-C[0]);n/=np.linalg.norm(n);n*=1 if np.dot(n,r['normal'])>0 else -1
 r={**r,'normal':n.tolist()};stock,trial,lamp,mask,L,H,img,hold,rects=bake(r,C,r['design']['variant'])
 pd=r['design']; depth=min(pd['depth'],min(r['half'][0],r['half'][2])*.32)
 pockets=[] if hold else choose_pockets(mask,L,H,pd,rects)
 assert all(not overlap(a,b[1:]) for a in pockets for b in rects)
 # cell-local stock corners identified from actual original native joined position values.
 loc=np.asarray(r['faceLocalPos']);wp=np.asarray(r['facePos']);C0=np.asarray([loc[np.argmin(np.linalg.norm(wp-p,axis=1))] for p in C]);O=np.asarray(r['origin']);assert np.array_equal((C0.astype('f')+O.astype('f')).astype('f'),C.astype('f'))
 source={k:r[k] for k in ('piece','row','activePieceIndex','group','cell','center','half','rot','face','paint','meshHash','cellMeshHash','phase','coords','own')}
 rec={'id':r['id'],'source':source,'design':pd['name'],'program':pd,'depth':depth,'corners':C.tolist(),'cornersLocal':C0.tolist(),'cellOrigin':O.tolist(),'normal':n.tolist(),'pockets':pockets,'areaM2':L*H,'guardRects':rects,'guardMaskTexels':int(mask.sum()),'materialChangedTexels':int(np.any(stock!=trial,axis=2).sum()),'geometryHeld':hold,'firstHitByLens':r['firstHitByLens']}
 faces.append(rec);ct=counts[pd['name']];ct.update(faces=1,pockets=len(pockets),changedFaces=bool(pockets),sourceAreaM2=float(L*H),physicalPocketM2=sum((c-a)*(d-b)*L*H for a,b,c,d in pockets))
 np.savez_compressed(W/f'face-{r["id"]}.npz',stock=stock.astype('f'),trial=trial.astype('f'),lamp=lamp.astype('f'),guard=mask)
 img.save(W/f'face-{r["id"]}.png')
 if ii%75==0:print('baked',ii,'pockets',sum(c['pockets'] for c in counts.values()),flush=True)
(P/'fit-planned.json.gz').write_bytes(gzip.compress(json.dumps(faces,separators=(',',':')).encode(),mtime=0))
(P/'guard-build-receipt.json').write_text(json.dumps({'sourcePin':data['receipt']['source']['source'],'sourceFaces':len(faces),'workerExactFaces':len(workerfaces),'rawAndClippedHoleKeys':len(guardkeys),'actualFixtures':len(fixturekeys),'walkBays':len(walkkeys),'designs':{k:dict(c) for k,c in counts.items()},'scope':'Current source nominal aperture + exact archived raw/clipped worker masks, conservative physical rectangle separation. Material is phase-aligned opaque-only, exact guard texels held. No runtime install.',**stats},indent=2))
# Record actual closed address identities, not merely hole count.
sel={r['source']['piece'] for r in faces};closed=set()
for w in worker['rows']:
 if str(w['owner']) not in sel:continue
 for b in w['clipped']:
  if b['hole'] and b['kind'] in ('window','balcony'):closed.add((str(w['owner']),w['f']['id'],b['row'],b['col'],b['seed'],b['kind']))
(P/'exact-closed-addresses.json.gz').write_bytes(gzip.compress(json.dumps(sorted(closed),separators=(',',':')).encode(),mtime=0))
print('completed masks',len(faces),'physical candidate faces',sum(bool(r['pockets']) for r in faces),'closed addresses',len(closed),'pockets',sum(len(r['pockets']) for r in faces),'designs',len([d for d,v in counts.items() if v['pockets']]),flush=True)
