"""CPU matched native box context raster. Perspective-correct depth+texture, no GPU or generated background."""
import json,gzip,math,pathlib,sys,struct,subprocess
import numpy as np
from PIL import Image
p=pathlib.Path(sys.argv[1]);w=pathlib.Path(sys.argv[2]);src=json.load(gzip.open(w/'native-stock.json.gz'));mods=json.load(gzip.open(w/'model-scene.json.gz'))
pal=src['palette'];targets={(m['source']['piece'],m['source']['cell']) for m in mods};corners=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])
faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
eyes=np.array([-55.,150.,60.]);a=np.array([-40.,140.,-120.])
contexts={}
def make(mode,arm):
 eye=eyes if mode=='wide' else np.array([-40.,155.,15.]);aim=a if mode=='wide' else np.array([-88.,116.,-91.]);fov=54 if mode=='wide' else 39
 fw=aim-eye;fw/=np.linalg.norm(fw);r=np.cross(fw,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,fw);A=np.array([r,u,fw]);t=math.tan(math.radians(fov/2))
 def visible(c,h):
  d=A@(np.array(c)-eye);rad=np.linalg.norm(h);x,y,z=d
  return z+rad>.1 and z-rad<600 and abs(x)<max(1,z)*t*1.6+rad and abs(y)<max(1,z)*t+rad
 def loc(pts):return (pts-eye)@A.T
 texs=[];texdict={};items=[]
 def tri(v,uv,col,texture=-1):
  # normal lighting and depth haze shared per face. Store triangles in camera coordinates.
  aa=np.cross(v[1]-v[0],v[2]-v[0]);L=np.linalg.norm(aa)
  if L<1e-8:return
  n=aa/L;sun=np.array([.53,.66,.53]);light=.68+.35*max(0,n@sun)
  v=loc(np.array(v));rgb=np.clip(np.array(col)*light,0,1)
  q=np.c_[v,uv].astype(np.float32)
  items.append(q.tobytes()+np.asarray(rgb,dtype=np.float32).tobytes()+struct.pack('<i',texture))
 if mode in contexts:
  items,boxN=contexts[mode];items=items.copy()
 else:
  boxN=0
  for s in src['rows']:
   if str(s['group']) in ('104','124') and (s['piece'],s['cell']) in targets:continue
   c=s['center'];h=s['half']
   if mode=='detail' and not (-125<c[0]<-48 and 60<c[1]<170 and -150<c[2]<-49):continue
   if not visible(c,h):continue
   if np.linalg.norm(np.array(c)-eye)>125 and not s['far']:continue
   q=s['rot'];yaw=2*math.atan2(q['y'],q['w']);co,si=math.cos(yaw),math.sin(yaw)
   if s.get('hull'):pts=np.array([s['hull'][((x>0)+2*(y>0)+4*(z>0))*3:((x>0)+2*(y>0)+4*(z>0))*3+3] for x,y,z in corners.tolist()])
   else:pts=corners*np.array(h)
   M=np.array([[co,0,si],[0,1,0],[-si,0,co]])
   v=pts@M.T+np.array(c)
   pa=s['paint'];col=pal[pa['tint']] if pa else 0x77776e;rgb=[((col>>k)&255)/255 for k in (16,8,0)]
   for a0,b,c0,d in faces:
    tri(v[[a0,b,c0]],np.zeros((3,2)),rgb);tri(v[[a0,c0,d]],np.zeros((3,2)),rgb)
   boxN+=1
  for pts in src['land']:
   ar=np.array(pts);c=ar.mean(0);h=np.ptp(ar,axis=0)/2
   if mode=='detail' and not (-125<c[0]<-48 and 60<c[1]<170 and -150<c[2]<-49):continue
   if not visible(c,h):continue
   tri(ar,np.zeros((3,2)),[.44,.48,.40])
  contexts[mode]=(items.copy(),boxN)
 cols={'stock':(.53,.55,.51),'edge':(.66,.57,.46),'shadow':(.37,.34,.30),'dark':(.30,.27,.25)}
 for m in mods:
  for part in m[arm]:
   mat=part['mat'];tex=-1
   if mat.endswith('.png'):
    if mat not in texdict:texdict[mat]=len(texs);texs.append(Image.open(w/mat).convert('RGB'))
    tex=texdict[mat]
   v=np.array(part['vertices']);uv=np.array(part.get('uv',[[0,0]]*len(v)));col=cols.get(mat,(1,1,1))
   for ix in np.array(part['triangles']):tri(v[ix],uv[ix],col,tex)
 out=w/(mode+'-'+arm+'.bin')
 with out.open('wb') as b:
  b.write(struct.pack('<IIf',len(items),len(texs),fov));b.write(b''.join(items))
  for im in texs:b.write(struct.pack('<II',im.width,im.height));b.write(im.tobytes())
 pix=w/(mode+'-'+arm+'-raster.ppm');subprocess.run([str(w/'raster'),str(out),str(pix)],check=True)
 im=Image.open(pix);im.resize((1220,760),Image.Resampling.LANCZOS).save(w/(mode+'-'+arm+'-raster.png'));out.unlink();pix.unlink()
 print(mode,arm,'native boxes',boxN,'triangles',len(items),'textures',len(texs),flush=True)
subprocess.run(['c++','-O3','-std=c++17',str(p/'raster.cpp'),'-o',str(w/'raster')],check=True)
for mode in ['detail','wide']:
 for arm in ['stock','candidate']:make(mode,arm)
