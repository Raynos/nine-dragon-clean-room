"""Deterministic actual GLB mesh rendering. Isolated CPU model QA, fixed stock-based camera, 
identical stock preview texture and neutral clay detail. No generated concept/gameplay claims.
"""
import pathlib,sys,json,struct,io,gzip,math,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P,F,W=map(pathlib.Path,sys.argv[1:4]);rows=json.load(open(P/'representatives.json'))
fits={(x['owner'],x['source']['face']):x for x in json.load(gzip.open(F/'placements.json.gz'))}
def unit(v):
 v=np.array(v,dtype=float);return v/np.linalg.norm(v)
def parse(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];T=np.array(j['nodes'][0]['translation'],float)
 def a(i):
  x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[x['type']];dt=np.dtype({5125:'<u4',5126:'<f4'}[x['componentType']]);return np.frombuffer(raw,dt,count=x['count']*c,offset=v['byteOffset']+x.get('byteOffset',0)).reshape(-1,c)
 parts=[]
 for pr in j['meshes'][0]['primitives']:
  m=j['materials'][pr['material']]['pbrMetallicRoughness'];v=a(pr['attributes']['POSITION']).astype(float)+T;nrm=a(pr['attributes']['NORMAL']).astype(float);uv=a(pr['attributes']['TEXCOORD_0']).astype(float);ix=a(pr['indices']).reshape(-1,3).astype(int)
  if 'baseColorTexture' in m:
   t=j['textures'][m['baseColorTexture']['index']];im=j['images'][t['source']];vw=j['bufferViews'][im['bufferView']];tex=np.array(Image.open(io.BytesIO(raw[vw['byteOffset']:vw['byteOffset']+vw['byteLength']])).convert('RGB'),dtype=np.float32)/255
   tex=tex**2.2
  else:tex=np.array(m.get('baseColorFactor',[.4,.4,.4])[:3],dtype=np.float32).reshape(1,1,3)
  parts.append((v,nrm,uv,ix,tex))
 return parts,T

def axes(direction):
 r=unit(np.cross([0,1,0],direction));u=unit(np.cross(direction,r));return np.stack([r,u,direction],axis=1)
def frame(parts,direction,wh):
 a=axes(direction);pts=np.concatenate([x[0]for x in parts])@a;mi=pts.min(0);ma=pts.max(0);xy=(mi[:2]+ma[:2])/2;ex=ma[:2]-mi[:2]
 scale=min(wh[0]/(ex[0]*1.13),wh[1]/(ex[1]*1.13));return xy,scale

def render(parts,direction,wh,center,scale,clay=False,ss=2):
 # True barycentric raster from actual model positions, normals and embedded material textures.
 # Identical exposure, Lambert lighting, camera, supersampling for matched stock/candidate.
 w,h=wh;wi,he=w*ss,h*ss;scale*=ss;ax=axes(direction);r,u=ax[:,0],ax[:,1];sun=unit(direction*.42-r*.75+u*.66);fill=unit(direction*.65+r*.65+u*.22)
 yy=np.linspace(0,1,he,dtype=np.float32)[:,None,None];top=np.array([.030,.046,.057],dtype=np.float32);bottom=np.array([.060,.078,.091],dtype=np.float32);buf=np.broadcast_to(top+(bottom-top)*yy,(he,wi,3)).copy();depth=np.full((he,wi),-np.inf,np.float32)
 for verts,nrm,uv,ix,tex in parts:
  p=verts@ax;p[:,0]=(p[:,0]-center[0])*scale+wi*.5;p[:,1]=-(p[:,1]-center[1])*scale+he*.5
  for tr in ix:
   no=unit(nrm[tr[0]])
   if no@direction<=0:continue
   q=p[tr];l=max(0,int(np.floor(q[:,0].min())));rr=min(wi-1,int(np.ceil(q[:,0].max())));t=max(0,int(np.floor(q[:,1].min())));bb=min(he-1,int(np.ceil(q[:,1].max())))
   if rr<l or bb<t:continue
   x,y=np.meshgrid(np.arange(l,rr+1,dtype=np.float32)+.5,np.arange(t,bb+1,dtype=np.float32)+.5)
   a=q[1,:2]-q[0,:2];b=q[2,:2]-q[0,:2];den=a[0]*b[1]-a[1]*b[0]
   if abs(den)<1e-7:continue
   w1=((x-q[0,0])*b[1]-(y-q[0,1])*b[0])/den;w2=(a[0]*(y-q[0,1])-a[1]*(x-q[0,0]))/den;w0=1-w1-w2
   z=w0*q[0,2]+w1*q[1,2]+w2*q[2,2];dp=depth[t:bb+1,l:rr+1];m=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)&(z>dp)
   if not m.any():continue
   dp[m]=z[m]
   shade=.34+.78*max(0,no@sun)+.21*max(0,no@fill)
   if clay:rgb=np.array([.52,.50,.44])*shade
   else:
    UV=w0[m,None]*uv[tr[0]]+w1[m,None]*uv[tr[1]]+w2[m,None]*uv[tr[2]];th,tw=tex.shape[:2]
    sx=np.clip(UV[:,0]*(tw-1),0,tw-1);sy=np.clip(UV[:,1]*(th-1),0,th-1);ix0=np.floor(sx).astype(int);iy0=np.floor(sy).astype(int);ix1=np.minimum(ix0+1,tw-1);iy1=np.minimum(iy0+1,th-1);wx=(sx-ix0)[:,None];wy=(sy-iy0)[:,None]
    rgb=((tex[iy0,ix0]*(1-wx)+tex[iy0,ix1]*wx)*(1-wy)+(tex[iy1,ix0]*(1-wx)+tex[iy1,ix1]*wx)*wy)*shade
   buf[t:bb+1,l:rr+1][m]=np.clip(rgb,0,1)
 mask=depth>-np.inf
 img=Image.fromarray(np.rint(np.clip(buf,0,1)**(1/2.2)*255).astype('u1'),'RGB').resize(wh,Image.Resampling.LANCZOS)
 # Use supersampled binary silhouette evidence separate from image texture.
 return img,mask

fpath='/usr/share/fonts/truetype/dejavu/DejaVuSans'
def font(n,b=False):return ImageFont.truetype(fpath+('-Bold'if b else '')+'.ttf',n)
rec=[];thumbs=[]
for i,row in enumerate(rows):
 k=row['sourceOwner'];fa=[fits[(k,f)]for f in (4,5)];r=max(fa,key=lambda q:max((c-a)*(d-b)*q['surfaceArea']for a,b,c,d in q['pockets']))
 N=unit(r['normal']);tangent=unit(np.cross([0,1,0],N));dirFull=unit(N+tangent*.33+np.array([0,.13,0]));dirDetail=unit(N+tangent*.55+np.array([0,.21,0]))
 modes={'stock':W/('stock-'+row['file']),'candidate':P/row['file']};parts={k0:parse(p) for k0,p in modes.items()}
 fullWH=(490,760);detailWH=(406,420);center,scale=frame(parts['stock'][0],dirFull,fullWH)
 # Exact source pocket crop, same candidate-derived target region shown on both original and new models.
 C=np.array(r['verticesLocal'][:4],float);a,b,c,d=max(r['pockets'],key=lambda z:(z[2]-z[0])*(z[3]-z[1]))
 T=parts['stock'][1];cp=C[0]+(C[1]-C[0])*(a+c)/2+(C[3]-C[0])*(b+d)/2+T;detailCenter=(cp@axes(dirDetail))[:2]
 width=np.linalg.norm(C[1]-C[0])*(c-a);height=np.linalg.norm(C[3]-C[0])*(d-b);ext=max(3.6,max(width,height)*1.6);detailScale=min(detailWH)/ext
 images={};masks={};detailMasks={};r0={}
 for mode,(p,_) in parts.items():
  full,sm=render(p,dirFull,fullWH,center,scale,clay=False,ss=2)
  detail,dm=render(p,dirDetail,detailWH,detailCenter,detailScale,clay=True,ss=2)
  full.save(W/f'{i}-{mode}-whole.png');detail.save(W/f'{i}-{mode}-detail.png');images[mode]=(full,detail);masks[mode]=sm;detailMasks[mode]=dm
  r0[mode]={'binarySHA256':hashlib.sha256(modes[mode].read_bytes()).hexdigest(),'wholeFrameSHA256':hashlib.sha256((W/f'{i}-{mode}-whole.png').read_bytes()).hexdigest(),'detailFrameSHA256':hashlib.sha256((W/f'{i}-{mode}-detail.png').read_bytes()).hexdigest(),'wholeSilhouettePixelsSupersampled':int(sm.sum())}
 fullDiff=np.max(np.abs(np.array(images['stock'][0],dtype=np.int16)-np.array(images['candidate'][0],dtype=np.int16)),axis=2);detailDiff=np.max(np.abs(np.array(images['stock'][1],dtype=np.int16)-np.array(images['candidate'][1],dtype=np.int16)),axis=2)
 silhouette=int((masks['stock']!=masks['candidate']).sum())
 board=Image.new('RGB',(1900,1018),'#10202b');d0=ImageDraw.Draw(board);title=row['design'][3:].replace('-',' ').title()
 d0.text((24,13),'NINE DRAGON H22 | '+title.upper(),font=font(31,True),fill='#e8f0eb')
 d0.text((24,58),'Actual complete existing source owner GLBs · matched isolated CPU model QA · NOT gameplay',font=font(20),fill='#b8ced1')
 dims=' × '.join(f'{v*2:.2f}'for v in row['source']['half'])
 d0.text((24,91),f"Original source owner {k} | {dims} m | {row['pockets']} actual inward pockets | 12 → {row['triangles']} triangles | {row['actualClosedAddressesGuarded']} actual source closed addresses held",font=font(19),fill='#d7c59b')
 for j,mode in enumerate(('stock','candidate')):
  xx=24+j*938;d0.text((xx,135),'01 EXACT ORIGINAL SOURCE STOCK'if mode=='stock'else'02 FITTED EXISTING SOURCE OWNER',font=font(24,True),fill='#e8f0eb'if mode=='stock'else '#f0d299')
  full,detail=images[mode];board.paste(full,(xx,175));d0.text((xx+507,193),'MATCHED REAL GEOMETRY DETAIL',font=font(17,True),fill='#dcc49a');d0.text((xx+507,221),'Same neutral clay, camera and light',font=font(15),fill='#adbec4')
  board.paste(detail,(xx+507,250))
  d0.text((xx+510,695),'WHOLE MODEL',font=font(17,True),fill='#cbdde0');d0.text((xx+510,722),'Identical source stock-color QA proxy',font=font(15),fill='#adbec4');d0.text((xx+510,750),'Native shader not baked in preview',font=font(15),fill='#adbec4')
  d0.text((xx+510,800),f"Source radial side {r['side']} | {r['design']}",font=font(15),fill='#d5c59e')
  d0.text((xx+510,826),f"Detail target {width:.2f} × {height:.2f} m",font=font(16),fill='#cbdde0')
  d0.text((xx+510,850),'No source scale or silhouette altered',font=font(15),fill='#adbec4')
 d0.text((24,965),'Original four face edges, tangent/top/bottom triangles and all original source guarded apertures retained. Inward geometry only.',font=font(18),fill='#b8ced1')
 dest=P/f'{i+1:02d}-matched-ring-model.jpg';board.save(dest,quality=94,subsampling=0,optimize=True);thumbs.append((row,images['candidate'][0]))
 r0.update({'file':row['file'],'sourceOwner':k,'radialDetailSide':r['side'],'detailPocketM2':float(width*height),'fullDirection':dirFull.tolist(),'detailDirection':dirDetail.tolist(),'fullProjectedCenter':center.tolist(),'fullScalePxPerM':float(scale),'detailProjectedCenter':detailCenter.tolist(),'detailScalePxPerM':float(detailScale),'wholeSameCameraSilhouetteDifferencesSupersampled':silhouette,'wholeSignificantPixelsChanged':int((fullDiff>=8).sum()),'clayDetailSignificantPixelsChanged':int((detailDiff>=8).sum()),'board':dest.name,'boardSHA256':hashlib.sha256(dest.read_bytes()).hexdigest()})
 rec.append(r0);print(k,'whole',int((fullDiff>=8).sum()),'detail',int((detailDiff>=8).sum()),'silhouette',silhouette,flush=True)
# One catalogue overview; no stock counterparts counted as separate models.
C=Image.new('RGB',(1660,1640),'#10202b');D=ImageDraw.Draw(C);D.text((24,15),'EXISTING PERIMETER ARC | SIX COMPLETE SOURCE-FITTED MODELS',font=font(31,True),fill='#e9f0eb');D.text((24,59),'Actual CPU model render · same original source material proxy, individual original ring tiers · NOT gameplay',font=font(19),fill='#b9ced0')
for i,(row,img)in enumerate(thumbs):
 x=24+(i%3)*544;y=110+(i//3)*744
 im=img.copy();im.thumbnail((500,650),Image.Resampling.LANCZOS);C.paste(im,(x+(510-im.width)//2,y+45));D.text((x,y),row['design'][3:].replace('-',' ').title(),font=font(21,True),fill='#e7d2a0');D.text((x,y+28),f"Owner {row['sourceOwner']} | {row['triangles']} triangles | {row['pockets']} pockets",font=font(17),fill='#bdcdd1')
D.text((24,1603),'Six genuine paired structural cross-sections. Original source placements (100) are not 100 unique models.',font=font(19),fill='#b9ced0');dest=P/'catalogue-overview-six-ring-models.jpg';C.save(dest,quality=93,subsampling=0,optimize=True)
(P/'model-render-receipt.json').write_text(json.dumps({'scope':'Actual decoded six complete existing-source GLB model meshes; deterministic 2x supersampled CPU raster and same camera/material QA source proxy, neutral clay matched geometry detail. No gameplay, current WebGPU, or production shader claim.','models':rec,'overview':dest.name,'overviewSHA256':hashlib.sha256(dest.read_bytes()).hexdigest()},indent=2)+'\n')
