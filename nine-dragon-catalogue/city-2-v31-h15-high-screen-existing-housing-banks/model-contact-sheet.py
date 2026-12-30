"""Deterministic local orthographic mesh renders from actual exported/source GLB pairs.
Standalone mesh QA only; not native source camera, not gameplay, no geometry modifications.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, json, gzip, struct, sys, io
P,W=map(Path,sys.argv[1:3]);reps=json.load(open(P/'representatives.json'));fit={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))}
font='/usr/share/fonts/truetype/dejavu/DejaVuSans'
titlef=ImageFont.truetype(font+'-Bold.ttf',34);headf=ImageFont.truetype(font+'-Bold.ttf',21);smallf=ImageFont.truetype(font+'.ttf',17);note=ImageFont.truetype(font+'.ttf',19)
def unpack(path):
 a=path.read_bytes();jlen=struct.unpack_from('<I',a,12)[0];j=json.loads(a[20:20+jlen]);data=a[28+jlen:];result=[]
 def acc(i,n):
  t=j['accessors'][i];v=j['bufferViews'][t['bufferView']];dt='<f4' if t['componentType']==5126 else '<u4';return np.frombuffer(data,dtype=dt,count=t['count']*n,offset=v.get('byteOffset',0)+t.get('byteOffset',0)).reshape(-1,n)
 for p in j['meshes'][0]['primitives']:
  v=acc(p['attributes']['POSITION'],3);n=acc(p['attributes']['NORMAL'],3);uv=acc(p['attributes']['TEXCOORD_0'],2);f=acc(p['indices'],1).reshape(-1,3)
  m=j['materials'][p['material']]['pbrMetallicRoughness'];im=None
  if 'baseColorTexture' in m:
   tex=j['textures'][m['baseColorTexture']['index']];ref=j['images'][tex['source']];b=j['bufferViews'][ref['bufferView']];im=np.array(Image.open(io.BytesIO(data[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']])).convert('RGB'),float)
  color=np.array(m.get('baseColorFactor',[.7,.7,.7,1])[:3],float)*255.;result.append((v,n,uv,f,im,color))
 return result
def pic(data,normal,size=(238,270)):
 w,h=size;N=np.array(normal,float);N/=np.linalg.norm(N);S=np.cross([0,1,0],N);S/=np.linalg.norm(S);E=N+.57*S+np.array([0,.24,0]);E/=np.linalg.norm(E);right=np.cross([0,1,0],E);right/=np.linalg.norm(right);up=np.cross(E,right);up/=np.linalg.norm(up)
 verts=np.vstack([d[0] for d in data]);x=verts@right;y=verts@up;scale=min((w-18)/(x.max()-x.min()),(h-18)/(y.max()-y.min()))
 cx=(x.max()+x.min())*.5;cy=(y.max()+y.min())*.5
 bg=np.array([35,45,60]);img=np.zeros((h,w,3),np.float32);img[:]=bg;Z=np.full((h,w),-1e10,float)
 light=E*.75+up*.5+right*.3;light/=np.linalg.norm(light)
 for v,n,uv,f,tex,col in data:
  px=(v@right-cx)*scale+w*.5;py=h*.5-(v@up-cy)*scale;pz=v@E
  for ids in f:
   if np.dot(n[ids[0]],E)<=0:continue
   X,Y,T=px[ids],py[ids],pz[ids];x0=max(0,int(np.floor(X.min())));x1=min(w-1,int(np.ceil(X.max())));y0=max(0,int(np.floor(Y.min())));y1=min(h-1,int(np.ceil(Y.max())))
   if x0>x1 or y0>y1:continue
   yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
   den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
   if abs(den)<1e-12:continue
   a=((Y[1]-Y[2])*(xx-X[2])+(X[2]-X[1])*(yy-Y[2]))/den;b=((Y[2]-Y[0])*(xx-X[2])+(X[0]-X[2])*(yy-Y[2]))/den;c=1-a-b;dep=a*T[0]+b*T[1]+c*T[2]
   z=Z[y0:y1+1,x0:x1+1];mask=(a>=-1e-7)&(b>=-1e-7)&(c>=-1e-7)&(dep>z)
   if not mask.any():continue
   z[mask]=dep[mask];a,b,c=a[mask],b[mask],c[mask];ns=n[ids[0]];lam=max(float(ns@light),0);illum=.74+.35*lam
   if tex is not None:
    t=a[:,None]*uv[ids[0]]+b[:,None]*uv[ids[1]]+c[:,None]*uv[ids[2]]
    # GLB texture uses UV origin at top-left, exactly as embedded.
    tx=np.clip(np.rint(t[:,0]*(tex.shape[1]-1)).astype(int),0,tex.shape[1]-1);ty=np.clip(np.rint(t[:,1]*(tex.shape[0]-1)).astype(int),0,tex.shape[0]-1);rgb=tex[ty,tx]
   else:rgb=col
   img[y0:y1+1,x0:x1+1][mask]=np.clip(rgb*illum,0,255)
 return Image.fromarray(img.astype(np.uint8),'RGB')
out=Image.new('RGB',(1620,1510),(17,24,35));D=ImageDraw.Draw(out);D.text((24,15),'HOUR 15 · 12 COMPLETE EXISTING OWNER GLBs',font=titlef,fill=(240,212,154));D.text((24,60),'Exact exported model pairs · orthographic, identical per-pair framing and lighting · geometry QA only, NOT GAMEPLAY',font=note,fill=(208,222,232))
for k,r in enumerate(sorted(reps,key=lambda r:r['design'])):
 x=20+(k%3)*538;y=105+(k//3)*348
 D.rounded_rectangle((x,y,x+514,y+337),radius=8,fill=(27,37,50))
 label=r['design'].replace('-',' ').upper()
 D.text((x+10,y+4),label,font=headf,fill=(232,234,236))
 D.text((x+10,y+33),'NATIVE STOCK',font=smallf,fill=(188,205,217));D.text((x+268,y+33),'SOURCE-FIT GLB',font=smallf,fill=(188,205,217))
 norm=fit[r['faceId']]['normal'];A=pic(unpack(W/('stock-'+r['file'])),norm);B=pic(unpack(P/r['file']),norm)
 out.paste(A,(x+7,y+54));out.paste(B,(x+264,y+54))
 D.text((x+8,y+320),f"{r['source']['piece']} · {r['triangles']} triangles · native top/bottom retained",font=smallf,fill=(213,222,228))
out.save(P/'04-actual-whole-owner-glb-catalogue.jpg',quality=94,optimize=True)
