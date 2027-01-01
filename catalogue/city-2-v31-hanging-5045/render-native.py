"""Exact loaded packed context + per-row replacement model stock/trial pairs. CPU software raster, no live game."""
import json,gzip,math,pathlib,sys,struct,subprocess,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
src=json.load(gzip.open(W/'native-stock.json.gz'));mods=json.load(gzip.open(W/'model-scene.json.gz'));rec=json.load(open(P/'route-proof.json'))
eye=np.array(rec['route']['eye'],dtype=float);aim0=np.array(rec['route']['target'],dtype=float);fov0=rec['route']['fov']
pos=np.fromfile(W/'route-context-pos.bin',np.float32).reshape(-1,3);colors=np.fromfile(W/'route-context-rgb.bin',np.float32).reshape(-1,3);ix=np.fromfile(W/'route-context-idx.bin',np.uint32).reshape(-1,3)
# Triangles remain exact native vertex coords including tilted hulls/land; flat palette is only a review approximation.
V=pos[ix];C=colors[ix[:,0]];targetset={(r[0],r[1],r[2]) for r in rec['admitted']}
mods=[m for m in mods if (m['source']['cell'],m['source']['row'],m['source']['piece']) in targetset]
assert len(mods)==rec['targetRowsInFrustum']
dtype=np.dtype([('vs','<f4',(3,5)),('rgb','<f4',(3,)),('tx','<i4'),('target','<i4')]);assert dtype.itemsize==80
sun=np.array([.47,.84,.27],np.float32);sun/=np.linalg.norm(sun)
def packet(verts,uv,col,texture,targets,A):
 # Normal lighting identical for both arms.
 n=np.cross(verts[:,1]-verts[:,0],verts[:,2]-verts[:,0]);norm=np.linalg.norm(n,axis=1);nz=norm>1e-8
 n=n[nz]/norm[nz,None];verts=verts[nz];uv=uv[nz];col=col[nz];texture=texture[nz];targets=targets[nz]
 light=.66+.34*np.maximum(0,n@sun)
 p=np.empty(len(verts),dtype=dtype);p['vs'][:,:,:3]=(verts-eye)@A.T;p['vs'][:,:,3:]=uv;p['rgb']=np.clip(col*light[:,None],0,1);p['tx']=texture;p['target']=targets
 return p
def make(mode):
 aim=aim0 if mode=='wide' else np.array([-176.7,370.,-180.]);fov=fov0 if mode=='wide' else 25.
 fw=aim-eye;fw/=np.linalg.norm(fw);r=np.cross(fw,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,fw);A=np.array([r,u,fw],np.float32)
 # Source route frustum is exact; narrower inspection is within same overall source context.
 ctx=packet(V,np.zeros((len(V),3,2),np.float32),C,np.full(len(V),-1),np.zeros(len(V)),A)
 cols={'stock':(.48,.48,.44),'edge':(.67,.49,.33),'shadow':(.30,.43,.4),'dark':(.23,.35,.34)}
 counts={}
 for arm in ['stock','candidate']:
  texs=[];texdict={};pieces=[];cnt=0
  for m in mods:
   for part in m[arm]:
    mat=part['mat'];tex=-1
    if mat.endswith('.png'):
     if mat not in texdict:texdict[mat]=len(texs);texs.append(Image.open(W/mat).convert('RGB'))
     tex=texdict[mat]
    v=np.array(part['vertices'],np.float32);uv=np.array(part.get('uv',[[0,0]]*len(v)),np.float32);tri=np.asarray(part['triangles'],int)
    if mat not in cols:rgb=(1.,1.,1.)
    elif mat=='stock':
     c=src['palette'][m['source']['paint']['tint']];rgb=tuple(((c>>k)&255)/255*.95 for k in [16,8,0])
    else:rgb=cols[mat]
    n=len(tri);pieces.append(packet(v[tri],uv[tri],np.broadcast_to(rgb,(n,3)),np.full(n,tex),np.ones(n),A));cnt+=n
  out=W/(mode+'-'+arm+'.bin')
  with open(out,'wb') as b:
   b.write(struct.pack('<IIf',len(ctx)+sum(map(len,pieces)),len(texs),fov));b.write(ctx.tobytes())
   for p in pieces:b.write(p.tobytes())
   for im in texs:b.write(struct.pack('<II',im.width,im.height));b.write(im.tobytes())
  raw=W/(mode+'-'+arm+'.ppm');mask=W/(mode+'-'+arm+'.pgm');subprocess.run([str(W/'raster'),str(out),str(raw),str(mask)],check=True)
  im=Image.open(raw).convert('RGB');im.resize((1280,800),Image.Resampling.LANCZOS).save(W/(mode+'-'+arm+'-native.png'))
  out.unlink();raw.unlink();counts[arm]=dict(nativeContextTriangles=len(ctx),targetTriangles=cnt,maskPixels=int((np.asarray(Image.open(mask))>0).sum()))
  print(mode,arm,counts[arm],flush=True)
 I=[Image.open(W/(mode+'-'+a+'-native.png')).convert('RGB') for a in ['stock','candidate']]
 old,new=[np.asarray(i,dtype=np.int16) for i in I];diff=np.max(np.abs(old-new),axis=2)
 m=Image.open(W/(mode+'-stock.pgm'));mask=np.asarray(m.resize((1280,800),Image.Resampling.NEAREST))>0
 # Quantify visible effect separately from actual live gameplay.
 result=dict(eye=eye.tolist(),target=aim.tolist(),fovVertical=fov,dimensions=[1280,800],stockFullFrameTargetMaskPixels=int(mask.sum()),targetFrameFraction=float(mask.mean()),changedRGBPixelsGE8=int((diff>=8).sum()),changedFullFrameFractionGE8=float((diff>=8).mean()),targetChangedRGBPixelsGE8=int(((diff>=8)&mask).sum()),arms=counts)
 for arm in ['stock','candidate']:(W/(mode+'-'+arm+'.pgm')).unlink()
 return I,result
subprocess.run(['c++','-O3','-std=c++17',str(P/'raster.cpp'),'-o',str(W/'raster')],check=True)
f=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
photos=[]
for mode in ['wide','detail']:
 I,result=make(mode)
 if mode=='wide':
  # Authored full source framing side by side, with a magnified actual region from each unchanged full view.
  x,y=1280,800;canvas=Image.new('RGB',(1280,2*800+156),(17,25,29));d=ImageDraw.Draw(canvas)
  d.text((23,12),'HANGING HOUSES · EXISTING SOURCE 5045',font=f(32,True),fill=(235,240,232));d.text((23,53),'Exact authored camera + hero mark · candidate proposal on native base only',font=f(19),fill=(181,205,205))
  for j,im in enumerate(I):
   top=82+j*(y+32);d.text((22,top),['01 / STOCK SOURCE PROXY','02 / STRUCTURAL STACK REMASTER'][j],font=f(20,True),fill=(220,219,195) if j==0 else (138,226,198));canvas.paste(im,(0,top+28))
  d.text((22,1693),'Uncut source-row diagnostic only · authored hero near-stream · far-only runtime gate held · not gameplay',font=f(17),fill=(185,207,204))
 else:
  x,y=1280,800;canvas=Image.new('RGB',(2*900+24,800+134),(17,25,29));d=ImageDraw.Draw(canvas)
  d.text((18,12),'HANGING HOUSES · VERTICAL STACK INSPECTION',font=f(32,True),fill=(235,240,232));d.text((18,51),'Unmoved source eye, re-aimed 25° model lens · window/fixture CPU masks; near-stream candidate diagnostic',font=f(19),fill=(181,205,205))
  for j,im in enumerate(I):
   a=j*924;d.text((a+14,79),['01 / STOCK SOURCE PROXY','02 / INWARD RELIEF + FACADE COLOR'][j],font=f(19,True),fill=(220,219,195) if j==0 else (138,226,198));canvas.paste(im.crop((190,0,1090,800)),(a,108))
  d.text((18,912),'Uncut source-row shape preview (18 of 24); six cut-bearing owners held · not installed or gameplay',font=f(18),fill=(185,207,204))
 name=f'5045-{mode}-source-comparison.jpg';canvas.save(P/name,quality=89,optimize=True)
 photos.append(dict(file=name,sha256=hashlib.sha256((P/name).read_bytes()).hexdigest(),**result))
 print(name,result,flush=True)
(P/'render-receipt.json').write_text(json.dumps(dict(pin=src['receipt']['sourceCommit'],scope='Native full stock frustum CPU depth/lighting proxy. no live GPU/district cover/dressed runtime; same exact geometry context for stock and fitted variants.',images=photos),indent=2)+'\n')
