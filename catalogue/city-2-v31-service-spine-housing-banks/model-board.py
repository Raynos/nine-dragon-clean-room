"""Matched oblique CPU inspection of actual native source face and final GLB-fit geometry.
Each panel uses the real source coordinates and same stock/candidate camera. Not gameplay."""
from pathlib import Path
import json,gzip,numpy as np,subprocess,struct,os,sys,shutil,math
from PIL import Image,ImageDraw,ImageFont
P,W=map(Path,sys.argv[1:3]);B=W/'board';B.mkdir(exist_ok=True);rows={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))};src={r['id']:r for r in json.load(gzip.open(P/'native-faces.json.gz'))['targets']};reps=json.load(open(P/'representatives.json'))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans'
F1=ImageFont.truetype(font+'-Bold.ttf',34);F2=ImageFont.truetype(font+'.ttf',22);F3=ImageFont.truetype(font+'.ttf',19)
W0,H0=860,420;canvas=Image.new('RGB',(1840,166+len(reps)*475),(17,24,35));dr=ImageDraw.Draw(canvas);dr.text((28,18),'SERVICE SPINE / HOUSING • THREE EXACT SOURCE-FIT MODEL SYSTEMS',font=F1,fill=(239,211,154));dr.text((28,65),'Matched source-plane detail, oblique inspection camera / no gameplay or installation claim',font=F2,fill=(213,226,232));dr.text((30,110),'01 / STOCK NATIVE FACE',font=F2,fill='white');dr.text((950,110),'02 / FINAL SOURCE-FIT GLB FACE',font=F2,fill='white')
for j,m in enumerate(reps):
 r=rows[m['faceId']];s=src[r['id']];C=np.asarray(r['vertices'][:4],np.float32);N=np.asarray(r['normal'],float);U=np.asarray(r['uv'][:4]);Fs=np.array([[0,1,2],[0,2,3]],np.uint32)
 if np.cross(C[1]-C[0],C[2]-C[0])@N<0:Fs=Fs[:,::-1].copy()
 def write(f,V,F,U,mode,normals=None):
  V=np.asarray(V,np.float32);F=np.asarray(F,np.uint32)
  packedNorm=np.zeros((len(V),4),np.int8)
  packedNorm[:,:3]=np.rint((np.broadcast_to(N,(len(V),3)) if normals is None else normals)*127).astype(np.int8);packedNorm[:,3]=s['paint']['as']
  paint=np.zeros((len(V),3),np.uint8);paint[:,0]=s['paint']['tint'];paint[:,1]=np.rint(s['coords'][0]+np.asarray(U)[:,0]*(s['coords'][1]-s['coords'][0]));paint[:,2]=s['own']
  f.write(struct.pack('<III',len(V),F.size,mode))
  for x in (V,packedNorm,paint,np.full(len(V),r['id'],np.float32),F):f.write(x.tobytes())
 with open(B/'scene.bin','wb')as f:
  write(f,C,Fs,U,0)
  # Exact representative GLB geometry in native world coordinates, face flat normals.
  v=np.asarray(r['vertices'],np.float32)[np.asarray(r['triangles']).ravel()];u=np.asarray(r['uv'])[np.asarray(r['triangles']).ravel()];t=np.arange(len(v),dtype=np.uint32).reshape(-1,3)
  normals=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);normals/=np.linalg.norm(normals,axis=1)[:,None];write(f,v,t,u,2,np.repeat(normals,3,axis=0))
 target=(C[0]+C[2])*.5;X=C[1]-C[0];L=np.linalg.norm(X);X/=L;H=np.linalg.norm(C[3]-C[0])
 dist=max(L/2.05,H)*1.62;eye=target+N*dist+X*dist*.24+np.array([0,dist*.08,0]);cam={'id':r['id'],'W':W0,'H':H0,'eye':eye.tolist(),'at':target.tolist(),'fov':42}
 (B/'camera.json').write_text(json.dumps(cam));(B/'geometry-ids.txt').write_text(str(r['id'])+'\n');shutil.copy2(W/f"face-{r['id']:03}.npz",B/f"face-{r['id']:03}.npz")
 args=list(map(str,[W0,H0,*eye,*target,42,0,1,0]));subprocess.run([str(W/'raster'),str(B/'scene.bin'),str(B/'stock.bin'),*args],check=True,stdout=subprocess.DEVNULL)
 env={**os.environ,'ND2_RASTER_TRIAL_LIST':str(B/'geometry-ids.txt')};subprocess.run([str(W/'raster'),str(B/'scene.bin'),str(B/'trial.bin'),*args],check=True,env=env,stdout=subprocess.DEVNULL)
 oldargv=sys.argv;sys.argv=['shade.py',str(P),str(B)];g={};s0=(P/'shade.py').read_text();exec(s0[:s0.index('A=preview(info')],g);sys.argv=oldargv
 # Stock and trial share noise, palette, camera and exposure. Oblique model board uses simplified source texture / light proxy.
 out=[g['preview'](g['info'],k)[0] for k in ('stock','trial')];y=166+j*475
 dr.text((28,y),m['design']+'  •  group '+str(r['source']['group'])+' / exact source piece '+str(r['source']['piece'])+f" / {m['triangles']} triangles",font=F3,fill=(231,222,189))
 for i,a in enumerate(out):
  canvas.paste(Image.fromarray(a),(30+i*920,y+35))
canvas.save(P/'02-three-model-systems-spine-housing.jpg',quality=92,optimize=True)
