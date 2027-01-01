"""Exact source-native Cells.make triangle context, matched camera and texture proxy.
No live GPU or game screenshot. Reinsert only three target rows in both arms."""
import json,gzip,math,pathlib,sys,struct,subprocess,hashlib
import numpy as np
from PIL import Image
p=pathlib.Path(sys.argv[1]); w=pathlib.Path(sys.argv[2])
receipt=json.load(open(w/'context-receipt.json'));mods=json.load(gzip.open(w/'model-scene.json.gz'))
pal=receipt['palette'];palette=np.stack([np.array([(c>>k)&255 for k in [16,8,0]]) for c in pal]).astype(np.float32)/255
tone=np.array([[.48,.48,.42],[.56,.53,.48],[.27,.42,.24],[.50,.31,.26],[.41,.47,.40]],np.float32)
dt=np.dtype([('vs','<f4',(3,5)),('rgb','<f4',(3,)),('tx','<i4'),('owner','<i4')],align=False);assert dt.itemsize==80
sun=np.array([.36,.73,.56]);sun/=np.linalg.norm(sun)
def triangles(pts,uv,rgb,tx=-1,owner=0,eye=None,A=None):
 pts=np.asarray(pts,dtype=np.float32); q=np.empty(len(pts),dt)
 n=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0]);L=np.linalg.norm(n,axis=1);L=np.maximum(L,1e-8)
 shade=.69+.29*np.maximum(0,(n@sun)/L)
 q['vs'][:,:,:3]=(pts-eye)@A.T; q['vs'][:,:,3:]=uv
 q['rgb']=np.clip(rgb*shade[:,None],0,1);q['tx']=tx;q['owner']=owner
 return q
def context(eye,A):
 buf=(w/'context.bin').open('rb');chunks=[]
 while h:=buf.read(8):
  n,k=struct.unpack('<II',h)
  pos=np.frombuffer(buf.read(n*12),np.float32).reshape(-1,3)
  norm=np.frombuffer(buf.read(n*4),np.int8).reshape(-1,4);paint=np.frombuffer(buf.read(n*3),np.uint8).reshape(-1,3)
  idx=np.frombuffer(buf.read(k*4),np.uint32).reshape(-1,3)
  kind=(norm[idx[:,0],3].astype(np.int32)&255)&127
  rgb=tone[np.minimum(kind,4)].copy()
  mask=kind>=5;rgb[mask]=palette[np.minimum(paint[idx[:,0],0][mask],len(pal)-1)]
  chunks.append(triangles(pos[idx],0,rgb,eye=eye,A=A))
 return chunks
subprocess.run(['c++','-O3','-std=c++17',str(p/'raster.cpp'),'-o',str(w/'raster')],check=True)
results={}
for cam in receipt['lens']:
 mode=cam['name'];eye=np.array(cam['eye'],dtype=float);aim=np.array(cam['at'],dtype=float);fw=aim-eye;fw/=np.linalg.norm(fw);r=np.cross(fw,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,fw);A=np.array([r,u,fw]);fov=cam['fov']
 ctx=context(eye,A);results[mode]={};cs=sum(len(x) for x in ctx);masks=[];ims=[]
 for arm in ['stock','candidate']:
  terms=[];texs=[];texdict={}
  cols={'stock':(.53,.55,.51),'edge':(.66,.57,.46),'shadow':(.37,.34,.30),'dark':(.30,.27,.25)}
  for m in mods:
   owner=int(m['source']['piece'])
   for part in m[arm]:
    mat=part['mat'];tex=-1
    if mat.endswith('.png'):
     if mat not in texdict:texdict[mat]=len(texs);texs.append(Image.open(w/mat).convert('RGB'))
     tex=texdict[mat]
    v=np.array(part['vertices']);uv=np.array(part.get('uv',[[0,0]]*len(v)));ix=np.asarray(part['triangles']);col=np.broadcast_to(np.asarray(cols.get(mat,(1.,1.,1.))), (len(ix),3))
    terms.append(triangles(v[ix],uv[ix],col,tex,owner,eye,A))
  out=w/(mode+'-'+arm+'.bin');nt=cs+sum(len(a) for a in terms)
  with out.open('wb') as b:
   b.write(struct.pack('<IIf',nt,len(texs),fov))
   for data in [*ctx,*terms]:b.write(data.tobytes())
   for im in texs:b.write(struct.pack('<II',im.width,im.height));b.write(im.tobytes())
  pix=w/(mode+'-'+arm+'-raster.ppm');mask=w/(mode+'-'+arm+'-mask.bin')
  subprocess.run([str(w/'raster'),str(out),str(pix),str(mask)],check=True)
  image=Image.open(pix).convert('RGB');arr=np.array(image);ims.append(arr);masks.append(np.fromfile(mask,np.uint16).reshape(arr.shape[:2]))
  image.resize((1220,760),Image.Resampling.LANCZOS).save(w/(mode+'-'+arm+'-raster.png'));out.unlink();pix.unlink();mask.unlink()
  results[mode][arm]={'sourceNativeContextTriangles':cs,'targetTriangles':nt-cs,'totalTriangles':nt,'visibleTargetPixels2x':{str(owner):int((masks[-1]==owner).sum()) for owner in [376,377,378]},'imageSHA256':hashlib.sha256((w/(mode+'-'+arm+'-raster.png')).read_bytes()).hexdigest()}
  print(mode,arm,'native tris',nt,'target px',results[mode][arm]['visibleTargetPixels2x'],flush=True)
 d=np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)).max(2)
 both=np.isin(masks[0],[376,377,378])|np.isin(masks[1],[376,377,378]);changed=d>=8
 ys,xs=np.where(both)
 results[mode].update({'changedSupersamplesGte8':int(changed.sum()),'changedWithinStockOrCandidateTarget':int((changed&both).sum()),'changedOutsideTarget':int((changed&~both).sum()),'totalSupersamples':int(d.size),'targetProjectedBounds1220x760':[int(xs.min()//2),int(ys.min()//2),int(xs.max()//2),int(ys.max()//2)],'camera':cam})
 print(mode,'delta >=8',results[mode]['changedSupersamplesGte8'],'bounds',results[mode]['targetProjectedBounds1220x760'],flush=True)
(p/'raster-delta-receipt.json').write_text(json.dumps({'currentPin':receipt['nativeInfo']['source'],'scope':'Exact current packed native source context. CPU perspective raster, 2x resolution fixed lighting and source paint/nominal window proxy. No game shader or live image. Two arms use identical context and lens. Changed target pixels not live render proof.','results':results},indent=2)+'\n')
