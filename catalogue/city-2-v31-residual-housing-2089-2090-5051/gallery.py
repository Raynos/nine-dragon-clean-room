"""Matched representative actual source surface renders, no scene integration.
Re-raster actual fitted triangles and unchanged stock face. Same face-relative camera,
lens, source worker-aware stock material proxy, directional diffuse and exposure.
"""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import numpy as np, gzip,json,struct,subprocess,sys,os
P,W=map(Path,sys.argv[1:3]); R={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))}; D={r['id']:r for r in json.load(gzip.open(P/'native-faces.json.gz'))['targets']}; reps=sorted(json.load(open(P/'representatives.json')),key=lambda r:r['design'])
ww,hh=288,460
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27)
mid=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)

def mesh(r,V,F,U,arm,path):
 src=D[r['id']];V=np.asarray(V,dtype=np.float32);F=np.asarray(F,dtype=np.uint32);U=np.asarray(U,dtype=np.float64)
 vv=V[F.ravel()];uv=U[F.ravel()];Vt=vv.reshape((-1,3,3));cr=np.cross(Vt[:,1]-Vt[:,0],Vt[:,2]-Vt[:,0]);n=cr/np.linalg.norm(cr,axis=1)[:,None];nn=np.zeros((len(vv),4),dtype=np.int8);nn[:,:3]=np.repeat(np.rint(n*127).astype(np.int8),3,axis=0);nn[:,3]=src['paint']['as']
 paint=np.zeros((len(vv),3),np.uint8);paint[:,0]=src['paint']['tint'];paint[:,1]=np.rint(src['coords'][0]+uv[:,0]*(src['coords'][1]-src['coords'][0])).astype(np.uint8);paint[:,2]=src['own'];ids=np.full(len(vv),r['id'],np.float32);ind=np.arange(len(vv),dtype=np.uint32)
 path.write_bytes(struct.pack('<III',len(vv),len(ind),0)+vv.tobytes()+nn.tobytes()+paint.tobytes()+ids.tobytes()+ind.tobytes())

def render(r,arm,eye,target):
 C=np.asarray(r['corners']);N=np.asarray(r['normal']);U=np.asarray(r['uv']);V=np.asarray(r['vertices']);F=np.asarray(r['triangles']);xx=C[1]-C[0];yy=C[3]-C[0]
 if arm=='stock':
  V=C;U=np.asarray([[0,0],[1,0],[1,1],[0,1]]);F=np.asarray([[0,1,2],[0,2,3]])
  if np.cross(C[1]-C[0],C[2]-C[0])@N<0:F=F[:,::-1]
 zpath=W/'gallery-mesh.bin';opath=W/'gallery-render.bin';mesh(r,V,F,U,arm,zpath)
 cmd=[str(W/'raster'),str(zpath),str(opath),str(ww),str(hh),*map(str,eye),*map(str,target),'39']
 subprocess.run(cmd,stdout=subprocess.DEVNULL,check=True)
 im=np.fromfile(opath,dtype=np.float32).reshape((hh,ww,12));valid=im[:,:,6]>=0;point=im[:,:,:3];normal=im[:,:,3:6]
 delta=point-C[0];u=np.einsum('...i,i->...',delta,xx)/(xx@xx);v=np.einsum('...i,i->...',delta,yy)/(yy@yy)
 tex=np.load(W/f"face-{r['id']:03}.npz");a=tex[arm];lamp=tex['lamp'];ny,nx=a.shape[:2];ix=np.clip(np.floor(u*nx).astype(int),0,nx-1);iy=np.clip(np.floor(v*ny).astype(int),0,ny-1)
 # Fixed per-face oblique light; material and lighting rules identical both arms.
 tangent=xx/np.linalg.norm(xx); light_dir=N*.72+tangent*.41+np.array([0,.55,0]);light_dir/=np.linalg.norm(light_dir)
 light=.36+.66*np.maximum(0,normal@light_dir);raw=a[iy,ix]*light[...,None]+lamp[iy,ix]*.75
 rgb=(np.clip(raw,0,1)**(1/2.2)*255).astype(np.uint8);rgb[~valid]=[25,32,41]
 return Image.fromarray(rgb)

canvas=Image.new('RGB',(1810,1240),(20,27,38));draw=ImageDraw.Draw(canvas)
draw.text((22,20),'2089 · 2090 · 5051 SOURCE COMPONENTS / FIVE SOURCE FITS',font=big,fill=(240,215,158))
draw.text((22,61),'Offline native geometry, identical matched model lenses, original worker / painted aperture masks. NOT gameplay.',font=small,fill=(210,219,231))
labels=['Faceted raked stanchion','Vee drainage fascia','Dogleg buttress web','Canted apse cassettes','Gabled spandrel cassettes']
for i,rep in enumerate(reps):
 r=R[rep['faceId']];C=np.asarray(r['corners']);N=np.asarray(r['normal']);target=C.mean(0);xx=C[1]-C[0];L=np.linalg.norm(xx);H=np.linalg.norm(C[3]-C[0]);tangent=xx/L
 dist=max(H/(2*np.tan(np.radians(39/2)))*1.17,L/(2*np.tan(np.radians(39/2))*ww/hh)*1.17)
 eye=target+N*dist+tangent*dist*.20+np.array([0,dist*.02,0]);x=18+(i%3)*598;y=98+(i//3)*560
 draw.text((x,y),f'{i+1:02d}  {labels[i]}',font=mid,fill=(230,235,243))
 draw.text((x,y+24),f"Existing piece {r['source']['piece']} · {L:.2f} × {H:.2f}m · {rep['triangles']} tris",font=small,fill=(193,204,219))
 for j,arm in enumerate(('stock','trial')):
  xx0=x+j*290;draw.text((xx0,y+48),['ORIGINAL','FITTED'][j],font=small,fill=(240,215,158));canvas.paste(render(r,arm,eye,target),(xx0,y+70))
  draw.rectangle((xx0,y+70,xx0+ww,y+70+hh),outline=(73,82,93),width=1)
canvas.save(P/'02-five-source-fitted-models-houses.jpg',quality=94,optimize=True)
for f in (W/'gallery-mesh.bin',W/'gallery-render.bin'):f.unlink(missing_ok=True)
