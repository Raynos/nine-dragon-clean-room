import numpy as np,struct,sys,subprocess,json,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parent;R=Path(sys.argv[1] if len(sys.argv)>1 else P.parent/'recovery');OUT=Path(sys.argv[2] if len(sys.argv)>2 else P)
rec=json.loads((OUT/'validation.json').read_text())
def bin_write(path,t,c,typ):
    x=np.empty(len(t),dtype=[('v','<f4',(3,3)),('c','<f4',(3,)),('t','<u4')]);x['v']=t;x['c']=c;x['t']=typ
    path.write_bytes(struct.pack('<I',len(x))+x.tobytes())
def scene(d,name,focus):
    v=d[name+'V'];i=d[name+'I'];c=d[name+'C'];tri=v[i];mean=c[i].mean(1)
    # distinguish bright stock panel/pane vs other bank solids only for a readability-friendly pass.
    types=np.where((mean[:,0]>.28)&(mean[:,1]<mean[:,0]*.85),2,3)
    terrain=d['terrain'];C=d['centers'];lo=C.min(0)-[7,4,7];hi=C.max(0)+[7,4,7]
    # actual neighbouring source triangles that intersect the local bank volume
    valid=np.all(terrain.max(1)>=lo,axis=1)&np.all(terrain.min(1)<=hi,axis=1)
    land=terrain[valid]
    n=np.cross(land[:,1]-land[:,0],land[:,2]-land[:,0]);n=n/np.maximum(1e-8,np.linalg.norm(n,axis=1))[:,None]
    # source land color approximation, same in both states. Not renderer output.
    col=np.tile([.115,.107,.075],(len(land),1));stone=np.abs(n[:,1])<.5;col[~stone]*=[.68,.82,.57]
    return np.concatenate([land,tri]),np.concatenate([col,mean]),np.concatenate([np.ones(len(land),np.uint32),types.astype(np.uint32)])
def cam(d,detail=False):
    C=d['centers'];rr=np.radians(d['turns']);D=np.c_[np.sin(rr),np.zeros(len(rr)),np.cos(rr)]
    # choose densest coherent orientation within 50°. Native center positions, locally derived review camera.
    agree=D@D.T
    i=np.argmax((agree>.65).sum(1));good=agree[i]>.65;N=D[good].mean(0);N/=np.linalg.norm(N)
    if detail:
      dist=np.linalg.norm(C[:,None,:]-C[None,:,:],axis=2);i=np.argmax(((dist<7)&(agree>.65)).sum(1));q=(dist[i]<8)&(agree[i]>.65);T=C[q].mean(0);N=D[q].mean(0);N/=np.linalg.norm(N);dist=18;fov=46
    else:
      T=C[good].mean(0);dist=69;fov=56
    eye=T+N*dist+[0,dist*.08,0]
    return eye,T,fov
def call(b,d,name,detail):
    W,H=(900,550) if not detail else (900,550);eye,target,fov=cam(d,detail)
    t,c,ty=scene(d,name,detail);infile=R/f'raster-{b}-{name}.bin';bin_write(infile,t,c,ty);outfile=R/f'raster-{b}-{name}-{detail}.rgb'
    subprocess.run([str(R/'raster'),str(infile),str(outfile),str(W),str(H),*map(str,eye),*map(str,target),str(fov)],check=True)
    im=Image.frombytes('RGB',(W,H),outfile.read_bytes())
    owner=np.frombuffer(Path(str(outfile)+'.owner').read_bytes(),np.uint8).reshape(H,W).copy()
    return im,owner,{'eye':eye.tolist(),'target':target.tolist(),'fov':fov,'size':[W,H],'visibleBankPixels':int((owner>1).sum()),'terrainPixels':int((owner==1).sum())}
fonts={'large':ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24),'mid':ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17),'small':ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)}
receipts=[]
for b in range(1,6):
 d=np.load(R/f'bank-{b}-render.npz'); rows=rec['designs'][b-1];imgs=[];r0={}
 for detail in (False,True):
    B,bo,br=call(b,d,'stock',detail);A,ao,ar=call(b,d,'candidate',detail)
    delta=np.max(np.abs(np.array(A,dtype=int)-np.array(B,dtype=int)),axis=2)>2
    r0['detail' if detail else 'wide']={'stock':br,'candidate':ar,'changedPixels':int(delta.sum()),'unchangedTerrainPixels':int(((bo==1)&(ao==1)&~delta).sum()),'terrainBothPixels':int(((bo==1)&(ao==1)).sum())}
    imgs.extend([B,A])
 # 2x2 full bank & detail compare, annotate with exact data.
 panel=Image.new('RGB',(1800,1255),(19,24,28));dr=ImageDraw.Draw(panel)
 dr.text((20,10),f"ROCK DWELLINGS {b:02d}  |  CELL {rows['cell']}  |  {rows['design'].replace('-',' ').upper()}",font=fonts['large'],fill='#e7e8df')
 dr.text((20,43),f"Native world geometry • {rows['records']} actual closed addresses • {rows['fitted']} new LOD seats • {rows['stockTriangles']:,} → {rows['candidateTriangles']:,} triangles",font=fonts['mid'],fill='#afc2bf')
 for j,im in enumerate(imgs):
    x=(j%2)*900;y=77+(j//2)*584
    panel.paste(im,(x,y+27));text=('01 / SOURCE STOCK NEAR MESH' if j%2==0 else '02 / PROPOSED MID DISTANCE BANK')+('   ·   DETAIL CHECK' if j>=2 else '   ·   69M REVIEW')
    dr.text((x+14,y+4),text,font=fonts['small'],fill='#e5e1ce')
 dr.text((20,1243-16),"Matched CPU geometry review; cropped native land. Source scan means approximated, no game GPU / no installed rendering claim. Near mesh stays untouched.",font=fonts['small'],fill='#d0c8ac')
 panel.save(OUT/f'{b:02d}-rock-bank-matched.jpg',quality=89,optimize=True)
 receipts.append(r0); print(b,r0,flush=True)
(OUT/'render-receipts.json').write_text(json.dumps(receipts,indent=2))
