from PIL import Image,ImageDraw,ImageFont
import numpy as np,pathlib,sys,json,hashlib,struct,subprocess,itertools
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2])
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(sz,b=False):return ImageFont.truetype(bold if b else font,sz)
def title(canvas,a,b):
    d=ImageDraw.Draw(canvas);d.text((28,18),a,font=F(32,True),fill='#eef4ef');d.text((28,59),b,font=F(20),fill='#9ebfc6');return d
routes=json.load(open(P/'route-proof.json'))['routes'];stats={}
for receipt in routes:
    id=receipt['route']['id'].replace('/','-')
    a=np.asarray(Image.open(W/(id+'-stock.ppm'))).astype(np.int16);b=np.asarray(Image.open(W/(id+'-candidate.ppm'))).astype(np.int16)
    s=np.fromfile(W/(id+'-stock-owners.bin'),np.uint8).reshape(a.shape[:2]);t=np.fromfile(W/(id+'-candidate-owners.bin'),np.uint8).reshape(a.shape[:2])
    diff=np.abs(a-b).max(2);m=diff>=8;union=(s>0)|(t>0)
    assert not np.any((diff>0)&~union)
    stats[id]={'sourceVisibleStockPixels':int(np.count_nonzero(s)),'candidatePixels':int(np.count_nonzero(t)),'stockPixelsRevealingExistingDepth':int(((s>0)&(t==0)).sum()),'framePixels':int(s.size),'changedRGBAtLeast8':int(m.sum()),'changedOutsideTargetOwnerUnion':int(((diff>0)&~union).sum()),'changedByStockDesign':{str(i):int(((s==i)&m).sum()) for i in range(1,28)},'nearOrCoveredTargetsHeld':len(receipt['held'])}
    if not m.any():continue
    cw=2060;pad=28;ww=990;hh=619;top=108
    canvas=Image.new('RGB',(cw,1205),(19,25,30));d=title(canvas,'EXISTING NINE DRAGON CITY — EXISTING SERVICE DECKS, STRUCTURAL TOWERS & TRANSFER SYSTEMS',('Current pin 854c5ef · actual source eye; reaimed/narrowed inspection · ' if id.startswith('inspection-') else 'Current pin 854c5ef · source camera pose · ')+id+(' · advisory proxy hero' if 'silver-' in id else ''))
    # Crop actual target footprint, not magnified off-target or synthetic mesh.
    yy,xx=np.where(union)
    X0,X1=max(0,int(xx.min())-12),min(1280,int(xx.max())+13);Y0,Y1=max(0,int(yy.min())-12),min(800,int(yy.max())+13)
    scale=min(ww/(X1-X0),310/(Y1-Y0))
    for i,(stage,label) in enumerate([('stock','01  CURRENT STOCK PROXY'),('candidate','02  SOURCE-FITTED REMASTER CANDIDATE')]):
        x=pad+i*(ww+24);d.rounded_rectangle((x,top,x+ww,top+40),radius=5,fill='#36454c');d.text((x+12,top+8),label,font=F(21,True),fill='#f4f4ed')
        im=Image.open(W/(id+'-'+stage+'.ppm')).convert('RGB')
        canvas.paste(im.resize((ww,hh),Image.Resampling.LANCZOS),(x,top+40))
        L=(x+X0*ww/1280,top+40+Y0*hh/800,x+X1*ww/1280,top+40+Y1*hh/800)
        d.rectangle(L,outline='#ffcf81',width=3)
        d.text((x,top+hh+49),'MATCHED SOURCE DETAIL',font=F(20,True),fill='#a5c0c4')
        cp=im.crop((X0,Y0,X1,Y1)).resize((round((X1-X0)*scale),round((Y1-Y0)*scale)),Image.Resampling.LANCZOS)
        cx=x+(ww-cp.width)//2;cy=top+hh+83+(310-cp.height)//2;canvas.paste(cp,(cx,cy));d.rectangle((cx,cy,cx+cp.width-1,cy+cp.height-1),outline='#90a7ac',width=2)
    r=stats[id];d.text((pad,1138),f"{r['changedRGBAtLeast8']:,} changed source-camera pixels · {r['stockPixelsRevealingExistingDepth']:,} original proxy pixels reveal existing depth · no changes off-target",font=F(19,True),fill='#edf4eb')
    d.text((pad,1166),'Native geometry CPU comparison; simplified stock-palette directional lighting, no live game shader, integration or gameplay claim.',font=F(18),fill='#e8b477')
    canvas.save(P/('matched-'+id+'.jpg'),quality=91,optimize=True,subsampling=0)
rep=json.load(open(P/'representatives.json'));geom=json.load(open(P/'geometry-independent.json'))['independentBinaryChecks']
def read_glb(path):
    raw=path.read_bytes();jl=struct.unpack('<I',raw[12:16])[0];g=json.loads(raw[20:20+jl]);B=raw[28+jl:]
    def get(k):
        a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(B,{5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    V=[];T=[];C=[];i=0
    for prim in g['meshes'][0]['primitives']:
        p=get(prim['attributes']['POSITION']);ix=get(prim['indices']).reshape(-1,3);col=g['materials'][prim['material']]['pbrMetallicRoughness']['baseColorFactor'];V.append(p);T.append(ix+i);C.append(np.tile(col,(len(p),1)));i+=len(p)
    return np.concatenate(V),np.concatenate(C),np.concatenate(T)
def set_mesh(name,V,C,T):
    for suffix,a,ty in [('pos',V,'<f4'),('rgba',C,'<f4'),('idx',T,'<u4'),('tags',np.ones(len(T)),'u1')]:np.asarray(a,dtype=ty).tofile(W/(name+'-'+suffix+'.bin'))
def fit_cam(h,dir,Wd,Hd,fov):
    dir=np.array(dir,float);dir/=np.linalg.norm(dir);fw=-dir;right=np.cross(fw,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,fw)
    vv=np.array(list(itertools.product(*[(-a,a) for a in h])));foc=Hd*.5/np.tan(np.radians(fov)/2)
    # For a target-centered camera the distance must fit all 8 original
    # corners at 84 percent of the frame. Both compared stages share it.
    z=vv@fw;required=np.maximum(abs(vv@right)*foc/(Wd*.42),abs(vv@up)*foc/(Hd*.42))-z
    return dir*max(required)
for f in ['pos','rgba','idx']:(W/('context-'+f+'.bin')).write_bytes(b'')
for i0 in range(0,len(rep),3):
    batch=tuple(range(i0,min(i0+3,len(rep))))
    height=186+438*len(batch);canvas=Image.new('RGB',(2040,height),(19,24,29));d=title(canvas,'SOURCE-FITTED STRUCTURAL MODEL FAMILIES '+(f'{batch[0]//3+1:02}'),'Actual GLBs fitted to original native source owners; same model-scale camera, no new buildings or gameplay claim')
    d.text((28,94),'CURRENT BOX PROXY',font=F(22,True),fill='#a9c2c8');d.text((1042,94),'PROPOSED SOURCE MODEL',font=F(22,True),fill='#e7bd85')
    for j,i in enumerate(batch):
        r=rep[i];V,C,T=read_glb(P/r['file']);h=np.array(r['half']);x,y,z=h
        vv=np.array([[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]])
        tt=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])
        set_mesh('view-stock-target',vv,np.tile(C[0],(len(vv),1)),tt);set_mesh('view-candidate',V,C,T)
        # Deliberately oblique on the slabs to inspect the under-structure;
        # the tall shaft and open trusses show upper surfaces as well.
        dirs=[[.6,-.48,1] if rr['id'][:2] in ('03','04','05','06','07','11','12','13','14','15','16','17','18') else [.67,.12,1] for rr in rep]
        wd,hd=984,390;eye=fit_cam(h,dirs[i],wd,hd,37)
        id=f'profile-{i}';subprocess.run([str((W/'raster').resolve()),str(W),id,str(wd),str(hd),*map(str,eye),'0','0','0','37'],check=True)
        y0=135+j*438
        name=r['id'][3:].replace('-',' ').title();dim=' × '.join(f'{x*2:.1f}' for x in h)
        d.text((28,y0),f"{i+1:02}  {name} · {dim} m · Group {r['group']} · {len(r['sourceOwners'])} existing owner(s)",font=F(21,True),fill='#eef2ed')
        for k,stage in enumerate(['stock','candidate']):
            image=Image.open(W/(id+'-'+stage+'.ppm'));px=28+k*1014;py=y0+33;canvas.paste(image,(px,py));d.rectangle((px,py,px+wd-1,py+hd-1),outline='#5c777e',width=2)
        for f in W.glob(id+'-*'):f.unlink()
    d.text((28,height-35),'100% original source top and lower boundary retained; new closed soffit interiors are visual only, near/collision untouched.',font=F(19),fill='#e5b97e')
    canvas.save(P/('model-board-'+(f'{batch[0]//3+1:02}')+'.jpg'),quality=92,optimize=True,subsampling=0)
for f in W.glob('view-*'):f.unlink()
for f in W.glob('context-*'):f.unlink()
photos=[]
for f in sorted(P.glob('*.jpg')):photos.append({'file':f.name,'dimensions':Image.open(f).size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
(P/'raster-receipt.json').write_text(json.dumps({'resolution':[1280,800],'renderMode':'FrontSide actual native scene geometry CPU depth raster, recorded source camera, current native desktop cell and conservative cover masking; no live shader or gameplay; actual GLBs isolated separately.','results':stats,'photos':photos},indent=2)+'\n')
print(json.dumps(stats,indent=2))
