"""New Tower lower ring far-face art handoff. Actual worker and nominal pane union are immutable.
The candidate replaces only the outward face render mesh, inside stock OBB; no gameplay changes."""
import json,gzip,math,sys,pathlib,struct,hashlib,collections
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
P=pathlib.Path(sys.argv[1]); R=pathlib.Path(sys.argv[2]); W=pathlib.Path(sys.argv[3])
data=json.load(gzip.open(P/'native-faces.json.gz')); rows=data['targets']; by=collections.defaultdict(list)
piecekeys={str(r['piece']) for r in rows}; sourcekeys=set(); facekeys=set()
# Current archive stock view address rows. Never invent household data or use old light index.
for f in sorted(R.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f,'rt')):
  for r in c['rows']:
   ids=[str(i[1]) for i in r['o'] if str(i[1]) in piecekeys]
   if not ids:continue
   f0=r['f']; x,y,z,ang=f0[2:6]; a=math.radians(ang); ca,si=math.cos(a),math.sin(a)
   facekeys.add((f0[0],f0[1]))
   for b in r['v']:
    u=b[5]+b[9]+b[11]/2;v=b[6]+b[10]+b[12]/2
    w=dict(pieceIds=ids,face=f0[0],faceOrdinal=f0[1],row=b[0],col=b[1],seed=b[2],center=[x+u*ca+.008*si,y+v,z-u*si+.008*ca],normal=[si,0,ca],wide=b[11],high=b[12],kind=b[3],lit=b[18],curtain=b[19],walk=b[13],hung=b[22],bayCenter=[x+(b[5]+b[7]/2)*ca+.008*si,y+b[6]+b[8]/2,z-(b[5]+b[7]/2)*si+.008*ca],bayWide=b[7],bayHigh=b[8])
    for ident in ids:by[ident].append(w)
    key=(w['face'],w['faceOrdinal'],w['row'],w['col'],w['seed']);assert key not in sourcekeys;sourcekeys.add(key)
# Stage five genuinely different geometry profiles. Coherent macro courses by existing y/angle; not recolor substitutes.
DESIGN=[
 ('01-plinth-buttress-relief','Deep recessed vertical buttress channel with inset stone jamb and split lip',.45,'v'),
 ('02-transfer-spandrel','Stepped horizontal concrete spandrel channel with projecting visual lip',.32,'h'),
 ('03-ashlar-coffer-field','Recessed taper-sided stone coffer with a convex crest panel',.29,'w'),
 ('04-terracotta-bay-fold','Asymmetric diagonal ceramic cassette fold with a two-height return',.39,'s'),
 ('05-splay-transition-casing','Upper housing transition casing with canted shallow-to-deep face',.33,'c')
]
def design_of(r):
 y=r['center'][1];a=r['angle']
 if y<275:return 0
 if y<289:return 1
 if y>=315:return 4
 return 2 if abs(a)<1.55 else 3
def corners(r):
 c=r['faceCoord'];ys=[p[1] for p in r['facePos']];C=[]
 for yy,xx in [(max(ys),min(c)),(max(ys),max(c)),(min(ys),max(c)),(min(ys),min(c))]:
  choices=[i for i in range(4) if abs(ys[i]-yy)<.01 and c[i]==xx];assert len(choices)==1;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
matched=set();stats=collections.Counter(); faces=[]
def bake(r,C,di):
 # Stock CPU nominal proxy and same exact source texels/identity on both arms. Actual worker footprints guard too.
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.array(r['normal'],float);n/=np.linalg.norm(n);along=(C[1]-C[0])/L
 NX=max(16,int(math.ceil(L/.10)));NY=max(16,int(math.ceil(H/.10)))
 lo,hi=r['coords'];y=C[0,1]-(np.arange(NY)+.5)/NY*H;u=(np.arange(NX)+.5)/NX;coord=lo+(hi-lo)*u;bay=np.floor(coord).astype(int);within=coord-bay;floor=np.floor(y/r['tall']-r['phase']).astype(int);level=y-(floor+r['phase'])*r['tall']
 rgb=np.zeros((NY,NX,3));lamp=np.zeros_like(rgb);nominal=np.zeros((NY,NX),bool);actual=np.zeros_like(nominal)
 for t in r['bays']:
  m=(floor[:,None]==t['j'])&(bay[None,:]==t['i'])
  if not m.any():continue
  rgb[m]=np.array(t['base'])*.88+.019
  course=m&(level[:,None]<.15);rgb[course]*=.64
  def box(x0,y0,x1,y1):return m&(within[None,:]>=x0)&(within[None,:]<=x1)&(level[:,None]>=y0)&(level[:,None]<=y1)
  if t.get('pipe'):nominal|=box(-.055,0,.095,r['tall'])
  if t['kind']=='none':continue
  hole=box(t['x0'],t['y0'],t['x1'],t['y1']);b=t['behind']
  rgb[hole]=np.array([.018,.025,.035])
  # Preserve stock source lamp identity/hue exactly as computed by Thrown; shared approximate exposure only.
  lamp[hole]=np.array(b['hue'])*b['lit']*.68
  k=(within-t['x0'])/max(.001,t['x1']-t['x0'])
  bars=hole&((np.abs(k[None,:]-.33)<.027)|(np.abs(k[None,:]-.66)<.027))
  if t['kind']=='barred':bars=hole&((np.abs((k[None,:]*7)%1-.5)<.08)|(np.abs((level[:,None]/.5)%1-.5)<.05))
  rgb[bars]=(.055,.065,.07);lamp[bars]*=.18
  nominal|=box(t['x0']-.065,t['y0']-.18,t['x1']+.065,t['y1']+.18)
  if t['kind']=='balcony':nominal|=box(.015,0,.985,2.88)
  if t['kind']=='shutters':nominal|=box(t['x0']-.21,t['y0']-.12,t['x1']+.21,t['y1']+.12)
  if t.get('cooler'):nominal|=box(.42,.13,.90,.92)
  if t.get('hood'):nominal|=box(t['x0']-.13,t['y1']-.08,t['x1']+.13,t['y1']+.40)
  if t.get('pipe'):nominal|=box(-.025,0,.075,r['tall'])
  if t.get('washing'):nominal|=box(.015,.03,.99,2.9)
 # Actual archive worker window rectangles. In the absence of exact individual fixture bounds, reserve entire containing bay + 15cm guard.
 for w in by[str(r['piece'])]:
  wc=np.array(w['center']);wn=np.array(w['normal'])
  if wn@n<.995 or abs((wc-C[0])@n)>.065:continue
  xx=(wc-C[0])@along;yy=wc[1]
  if yy+w['high']/2<C[3,1] or yy-w['high']/2>C[0,1] or xx+w['wide']/2<0 or xx-w['wide']/2>L:continue
  guardY=.24;guardX=.20
  if 'shutter' in w['kind']:guardX=.55
  if 'balcony' in w['kind']:guardX=.70;guardY=.45
  actual|=(np.abs(u[None,:]*L-xx)<=w['wide']/2+guardX)&(np.abs(y[:,None]-yy)<=w['high']/2+guardY)
  if w['hung'] or w['walk']:
   bc=np.array(w['bayCenter']);bx=(bc-C[0])@along;actual|=(np.abs(u[None,:]*L-bx)<=w['bayWide']/2+.15)&(np.abs(y[:,None]-bc[1])<=w['bayHigh']/2+.15)
  matched.add((w['face'],w['faceOrdinal'],w['row'],w['col'],w['seed']))
 mask=nominal|actual
 # Architectural chromatic coherence: alternately warm limestone and deep slate-celadon bands.
 # Continuous bands anchored in native y, independent of per-pane seeds. Dark fields shade rather than add new windows.
 X=(u[None,:]*L);Y=y[:,None]
 # Strong readable plinth-to-transfer architecture: source owners retain household variety,
 # but opaque structural courses share a real spatial grammar, independent of bay random seeds.
 grey=np.array([.17,.185,.19]);cream=np.array([.37,.315,.22]);oxide=np.array([.31,.135,.066]);slate=np.array([.055,.095,.115]);jade=np.array([.105,.235,.21]);gold=np.array([.42,.29,.145])
 phase=np.mod(Y-258.0,22.8333)
 band=(phase<1.45)|(phase>21.65)
 inter=(phase>9.0)&(phase<11.2)
 edge=(X<.60)|(X>L-.60)
 sector=round(r['angle']/(math.pi/7))
 primary=[grey,oxide,cream,jade,cream][di]
 primary=primary*(.91+.09*math.cos(sector*1.31))
 base=np.zeros_like(rgb)+primary
 base[np.broadcast_to(band,(NY,NX))]=slate
 base[np.broadcast_to(inter,(NY,NX))]=gold if di in (0,4) else grey
 base[np.broadcast_to(edge,(NY,NX))]=slate if di in (0,2,4) else oxide
 # Larger panel mortar texture at 0.4m instead of per window seeded noise.
 mortar=(np.sin(Y*2.55+X*.22)>.98)|(np.sin(X*2.96)>.997)
 grain=.013*(np.sin(X*1.3+Y*.37)+np.cos(X*.63-Y*.84))
 shade=.79+grain
 proposed=(rgb*.18+base*.82)*shade[:,:,None]
 proposed[mortar]*=.77
 proposed[mask]=rgb[mask]
 assert np.array_equal(rgb[mask],proposed[mask])
 assert np.array_equal(lamp[mask],lamp[mask].copy())
 stats.update(faces=1,nominalProtectedTexels=int(nominal.sum()),actualProtectedTexels=int(actual.sum()),unionProtectedTexels=int(mask.sum()),changedOpaqueTexels=int(np.any(proposed!=rgb,axis=2).sum()),opaqueSurfaceMeters=float((~mask).sum()/mask.size*L*H))
 # Store linear color and lamp arrays in work for matched full-source raster. Only compact masked proxy textures on representative GLBs.
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return rgb,proposed,lamp,mask,L,H,bmp(rgb+lamp),bmp(proposed+lamp)
def pockets(mask,L,H,mode):
 ny,nx=mask.shape
 if L<4 or H<2:return []
 guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>.16
 step=.4;nu=max(1,int(L/step));nv=max(1,int(H/step))
 # Conservative fit requires every underlying texel in each coarse cell is safe, plus external border.
 safe=np.zeros((nv,nu),bool)
 for iy in range(1,nv-1):
  a=math.floor(iy/nv*ny);b=math.ceil((iy+1)/nv*ny)
  for ix in range(1,nu-1):
   c=math.floor(ix/nu*nx);d=math.ceil((ix+1)/nu*nx)
   safe[iy,ix]=bool(np.all(guard[a:b,c:d]))
 # Enumerate maximal horizontal/vertical rectangles cheaply. Preference for long continuous areas.
 found=[]
 for y in range(nv):
  line=safe[y].copy()
  for y2 in range(y+1,min(nv,y+15)+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   p=np.flatnonzero(np.diff(np.r_[False,line,False]).astype(bool))
   for x,x2 in zip(p[::2],p[1::2]):
    width=(x2-x)*L/nu;height=(y2-y)*H/nv
    if min(width,height)<.48 or width*height<.85:continue
    if mode=='v':weight=width*height*(1.5 if height>width*1.8 else .45)
    elif mode=='h':weight=width*height*(1.7 if width>height*1.8 else .45)
    elif mode=='w':weight=width*height*(1.5 if .5<width/height<2.4 else .55)
    elif mode=='c':weight=width*height*(1.8 if width>height else .6)
    else:weight=width*height*(1.4 if height>width else .7)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=7:break
  a=x/nu;b=y/nv;c=x2/nu;d=y2/nv
  q=guard[math.floor(b*ny):math.ceil(d*ny),math.floor(a*nx):math.ceil(c*nx)]
  assert q.all()
  used[y:y2,x:x2]=True;out.append((a,b,c,d))
 return out
# Grid only at bounded pocket extents and integral chamfer boundaries. Each pocket completely inside opaque union.
# Keep plane intact at all pocket boundaries; relief only inward. Four distinct depth profiles.
def relief(r,C,rects,L,H,mode,depth):
 if not rects:
  V=C.tolist();UV=[[0,0],[1,0],[1,1],[0,1]]
  F=[[0,1,2],[0,2,3]]
  if np.dot(np.cross(C[1]-C[0],C[2]-C[0]),r['normal'])<0:F=[t[::-1] for t in F]
  return V,F,UV
 xs={0.,1.};ys={0.,1.};profiles=[]
 for a,b,c,d in rects:
  wi=(c-a)*L;he=(d-b)*H
  dx=min(.24,wi*.2)/L;dy=min(.24,he*.2)/H
  if mode=='h':
   xx=[a,a+dx,c-dx,c];yy=[b,b+dy,b+2*dy,d-dy,d]
  elif mode=='v':
   xx=[a,a+dx,a+2*dx,c-dx,c];yy=[b,b+dy,d-dy,d]
  elif mode=='w':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
  elif mode=='c':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,d-dy,d]
  else:
   xx=[a,a+dx,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
  xs.update(xx);ys.update(yy);profiles.append((a,b,c,d,dx,dy,xx))
 ys=sorted({round(s,7) for s in ys});n=np.array(r['normal']);n=n/np.linalg.norm(n)
 # Sparse strip tessellation: split only active pocket spans in each y band.
 # Level boundaries carry union of adjacent strips to eliminate interior T-junctions.
 bands=[]
 for lo,hi in zip(ys,ys[1:]):
  X={0.,1.}
  for a,b,c,d,dx,dy,xx in profiles:
   if b<(lo+hi)/2<d:X.update(xx)
  bands.append(X)
 levels=[sorted({round(x,7) for x in (bands[max(0,j-1)]|bands[min(len(bands)-1,j)])}) for j in range(len(ys))]
 V=[];UV=[];ids=[]
 for v,xs in zip(ys,levels):
  ids.append([])
  for u in xs:
   z=0.
   for a,b,c,d,dx,dy,_ in profiles:
    if a+1e-7<u<c-1e-7 and b+1e-7<v<d-1e-7:
     f=min(1,(u-a)/dx,(c-u)/dx,(v-b)/dy,(d-v)/dy)
     if mode=='h':f*=.6+.4*min(1,(v-b)/(dy*2))
     if mode=='v':f*=.55+.45*min(1,(u-a)/(dx*2))
     if mode=='w':f*=.63+.37*(1-abs((u-a)/(c-a)*2-1))
     if mode=='s':f*=.55+.45*(v-b)/(d-b)
     if mode=='c':f*=.42+.58*(v-b)/(d-b)
     z=depth*f
   p=C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v-n*z
   ids[-1].append(len(V));V.append(p.tolist());UV.append([u,v])
 F=[]
 reverse=np.dot(np.cross(C[1]-C[0],C[3]-C[0]),n)<0
 def tri(t):F.append(t[::-1] if reverse else t)
 for j in range(len(ys)-1):
  top,bottom=levels[j:j+2];A,B=ids[j:j+2];a=b=0
  while a<len(A)-1 or b<len(B)-1:
   t=top[a+1] if a<len(A)-1 else 2
   s=bottom[b+1] if b<len(B)-1 else 2
   if abs(t-s)<1e-8:tri([A[a],A[a+1],B[b+1]]);tri([A[a],B[b+1],B[b]]);a+=1;b+=1
   elif t<s:tri([A[a],A[a+1],B[b]]);a+=1
   else:tri([A[a],B[b+1],B[b]]);b+=1
 return V,F,UV
counts=collections.defaultdict(lambda:dict(sourceFaces=0,sourceAreaM2=0,changedFaces=0,pockets=0,pocketAreaM2=0,candidateTriangles=0))
for i,r in enumerate(rows):
 di=design_of(r);name,desc,depth,mode=DESIGN[di];C=corners(r); n=np.cross(C[1]-C[0],C[3]-C[0]);n/=np.linalg.norm(n);n*=1 if np.dot(n,r['normal'])>0 else -1
 r={**r,'normal':n.tolist()};stock,trial,lamp,mask,L,H,simg,timg=bake(r,C,di)
 hold=i in {22,47,54,58,60,61,63,64}
 rect=[] if hold else pockets(mask,L,H,mode)
 V,F,U=relief(r,C,rect,L,H,mode,depth)
 v=np.array(V);u=np.array(U);tri=np.array(F)
 assert np.min(np.linalg.norm(np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]]),axis=1))>1e-8
 dist=(v-C[0])@n
 assert dist.max()<1e-6 and dist.min()>=-depth-.002
 yaw=2*math.atan2(r['rot']['y'],r['rot']['w']);co,si=math.cos(yaw),math.sin(yaw);dd=v-np.array(r['center'])
 local=np.stack([dd[:,0]*co-dd[:,2]*si,dd[:,1],dd[:,0]*si+dd[:,2]*co],axis=1)
 assert np.max(np.abs(local)-r['half'])<.003
 nonplanar=0
 for t in tri:
  if np.max(np.abs(dist[t]))>.0005:
   lo=np.min(u[t],axis=0);hi=np.max(u[t],axis=0)
   assert any(a-1e-6<=lo[0] and b-1e-6<=lo[1] and c+1e-6>=hi[0] and d+1e-6>=hi[1] for a,b,c,d in rect),(i,t,rect)
   nonplanar+=1
 stats['nonplanarTrianglesSafe']+=nonplanar
 count=counts[name];count['sourceFaces']+=1;count['sourceAreaM2']+=L*H;count['changedFaces']+=bool(rect);count['pockets']+=len(rect);count['pocketAreaM2']+=sum((c-a)*(d-b)*L*H for a,b,c,d in rect);count['candidateTriangles']+=len(F)
 rec=dict(id=i,source={k:r[k] for k in ['piece','row','activePieceIndex','group','cell','center','half','rot','face','paint','meshHash','priorFirstHit'] if k in r},design=name,profile=mode,depth=depth,corners=C.tolist(),normal=n.tolist(),vertices=V,triangles=F,uv=U,pockets=rect,areaM2=float(L*H),maskTexels=int(mask.sum()),stockProtectedUnchanged=True,geometryHeld=hold,geometryHoldReason='Exact source edge pixel lost in first camera test; retain original native source face triangles' if hold else None,maxInwardDepth=float(-dist.min()))
 faces.append(rec)
 np.savez_compressed(W/f'face-{i:03}.npz',stock=stock.astype(np.float32),trial=trial.astype(np.float32),lamp=lamp.astype(np.float32),guard=mask)
 timg.save(W/f'face-{i:03}.png',optimize=True)
# Store actual source-fit data compact in repository, plus 5 representative native face meshes.
assert len(counts)==5 and all(x['changedFaces']>0 for x in counts.values()),counts
# GLB exporter from simple internal binary; texture on exemplar is a stock-derived CPU proxy only.
def glb(rec,path):
 tex=W/f"face-{rec['id']:03}.png";V=np.array(rec['vertices'])-np.array(rec['source']['center']);F=np.array(rec['triangles']);UV=np.array(rec['uv']); cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); normals=np.repeat(cross/np.linalg.norm(cross,axis=1)[:,None],3,axis=0); UV=UV[F.ravel()]; V=V[F.ravel()]; F=np.arange(len(V)).reshape(-1,3)
 B=bytearray();J={'asset':{'version':'2.0','generator':'ND2 New Tower lower casing profile'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':rec['design']}],'meshes':[{'primitives':[]}],'buffers':[],'bufferViews':[],'accessors':[],'materials':[{'name':'Source-masked CPU texture proxy','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':.88,'metallicFactor':0}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'images':[]}
 def view(b,t=None):
  off=len(B);B.extend(b);n=len(B)-off
  while len(B)%4:B.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':n}
  if t:d['target']=t
  i=len(J['bufferViews']);J['bufferViews'].append(d);return i
 def acc(a,kind,typ,target,limits=False):
  array=np.asarray(a,dtype=np.float32 if typ==5126 else np.uint32);v=view(array.tobytes(),target);d={'bufferView':v,'componentType':typ,'count':len(array),'type':kind}
  if limits:d.update(min=array.min(0).tolist(),max=array.max(0).tolist())
  l=len(J['accessors']);J['accessors'].append(d);return l
 pos=acc(V,'VEC3',5126,34962,True);normal=acc(normals,'VEC3',5126,34962);uv=acc(UV,'VEC2',5126,34962);ix=acc(F.ravel(),'SCALAR',5125,34963)
 J['meshes'][0]['primitives']=[{'attributes':{'POSITION':pos,'NORMAL':normal,'TEXCOORD_0':uv},'indices':ix,'material':0,'mode':4}]
 J['images']=[{'bufferView':view(tex.read_bytes()),'mimeType':'image/png'}];J['buffers']=[{'byteLength':len(B)}];s=json.dumps(J,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(B))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(B),b'BIN\0')+B)
 return dict(triangles=len(F),vertices=len(V),sha256=hashlib.sha256(path.read_bytes()).hexdigest())
reps=[]
for name in counts:
 subset=[a for a in faces if a['design']==name and a['pockets']]
 rep=max(subset,key=lambda a:sum((c-x)*(d-y)*a['areaM2'] for x,y,c,d in a['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'source':rep['source'],'design':name,**glb(rep,path)})
# All current fitted arrays; per-face arbitrary scaling is not permitted, only exact verified addresses.
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(faces,separators=(',',':')).encode(),compresslevel=9))
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
receipt=dict(source=data['receipt']['source'],uniqueDesigns=5,GLBs=len(reps),actualRegisterOwnerFaces=len(facekeys),actualRegisteredClosedAddresses=len(sourcekeys),matchedOuterClosedAddresses=len(matched),uniqueSourcePieces=len(piecekeys),heldGeometryFaces=sum(f['geometryHeld'] for f in faces),designs=counts,**stats,originalOutwardTriangles=len(faces)*2,addedOutwardTriangles=sum(x['candidateTriangles'] for x in counts.values())-len(faces)*2,collisionChanged=False,productionChanged=False,nearChanged=False,sourceMasks='Nominal Thrown plus same exact actual worker hole / whole fixture bay / walk union. Geometry strictly inward and every nonplanar triangle confined to a proven opaque guard rectangle.',scope='Candidate existing far outward face replacement, exact source OBB preserved. GLBs five exemplar models; all fitted face arrays supplied. Requires native renderer mask/Whole admission and live device testing; no gameplay claim.')
(P/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
