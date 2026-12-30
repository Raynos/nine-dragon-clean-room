#!/usr/bin/env python3
"""Offline CPU source-window diagnostic, not a game shader or screenshot.
Preserve native geometry, exact eye and projection; proxy materials, isolated slab.
Also export disjoint exact worker opening class masks in front-local metres.
"""
from pathlib import Path
import json,gzip,sys,math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
root=Path(sys.argv[1])
d=json.load(gzip.open(root/'proof.json.gz'))
P=64
def colour(c,shade=1):return tuple(max(0,min(255,round(v*shade))) for v in c)
def srgb(c,shade=1):return tuple(max(0,min(255,round((max(v,0)**.5)*255*shade)))for v in c)
def hexcol(c):return tuple(bytes.fromhex(c))
wall=(129,123,110);slab=(108,105,94)
def draw_window(draw,rect,t,kind,wallshade,whole=False):
    x0,y0,x1,y1=rect;w=x1-x0;h=y1-y0
    if w<1 or h<1:return
    frame=(66,66,61)
    b=t.get('behind') or {};lit=b.get('lit',0);hue=b.get('hue',[1,.56,.24]);pane=(29,39,43)
    if lit>0:pane=tuple(int(v*(.60+.40*lit)+hv*115*lit) for v,hv in zip((37,39,38),hue))
    # Same conservative day/dusk proxies in all arms. Do not assert true WGSL output.
    bw=max(1,round(.06*P));draw.rectangle((x0-bw,y0-bw,x1+bw,y1+bw),fill=colour((91,91,82),wallshade))
    draw.rectangle((x0,y0,x1,y1),fill=pane)
    # depth from shaded reveal, reflected cool upper glass, not a new opening
    draw.rectangle((x0,y0,x1,y0+max(2,int(.125*h))),fill=colour(pane,.60))
    draw.rectangle((x0,y0,x0+max(2,int(.07*w)),y1),fill=colour(pane,.68))
    curtain=b.get('curtain',0)
    if curtain>.25:
        cw=min(.64,curtain*.68)*w;cc=colour((91,80,64),(.84+lit*.55));draw.rectangle((x0+1,y0+2,x0+cw,y1-1),fill=cc)
        for xx in range(int(x0)+4,int(x0+cw),max(3,round(P*.07))):draw.line((xx,y0+2,xx,y1-1),fill=colour(cc,.78),width=1)
    for f in ([1/3,2/3] if kind=='wide' else [.5]):
        xx=x0+w*f;draw.line((xx,y0,xx,y1),fill=frame,width=max(1,round(P*.045)))
    if kind in ('shutters','balcony'):draw.line((x0,y0+h*.35,x1,y0+h*.35),fill=frame,width=max(1,round(P*.045)))
    if kind=='barred':
        for j in range(1,7):
            xx=x0+w*j/7;draw.line((xx,y0,xx,y1),fill=(73,76,74),width=max(1,round(P*.028)))
        for j in range(1,3):
            yy=y0+h*j/3;draw.line((x0,yy,x1,yy),fill=(73,76,74),width=2)
    if kind=='shutters':
        e=min(w*.41,.44*P);color=(72,94,91)
        for l,r in [(x0-e-bw,x0-bw),(x1+bw,x1+e+bw)]:
            draw.rectangle((l,y0-2,r,y1+2),fill=color)
            for yy in range(int(y0),int(y1),max(2,round(.11*P))):draw.line((l,yy,r,yy),fill=colour(color,.64),width=1)
    if kind=='balcony':
        # Existing type's rail; whole native bay masks retained. Balconies' low strip is decorative proxy.
        l=x0-.22*P;r=x1+.26*P;rail=max(y0,y1-.9*P)
        solid=t.get('solid',True)
        if solid:draw.rectangle((l,rail,r,y1),fill=colour((123,111,88),wallshade));draw.rectangle((l,rail,r,rail+.06*P),fill=(160,148,119))
        else:
            for j in range(13):
                xx=l+(r-l)*j/12;draw.line((xx,rail,xx,y1),fill=(51,59,56),width=2)
            draw.line((l,rail,r,rail),fill=(61,65,61),width=3)
        draw.rectangle((l,y1,r,y1+.13*P),fill=colour(slab,.68))
    else:draw.rectangle((x0-.08*P,y1+1,x1+.08*P,y1+.095*P),fill=slab)
def source_texture(face,arm):
    lo,hi,yl,yh=face['lo'],face['hi'],face['yl'],face['yh'];W=round((hi-lo)*P);H=round((yh-yl)*P)
    img=Image.new('RGB',(W,H),wall);draw=ImageDraw.Draw(img)
    shade=.79 if face['n']==2 else 1.05
    armk='before' if arm=='stock' else 'after'
    bay=(hi-lo)/face['count']
    def rect(a,y,b,z):return (round(a*P),round((yh-z)*P),round(b*P),round((yh-y)*P))
    # Every window follows the canonical/stock native thrown() record; visual surface is a proxy.
    for row in face['rows']:
        t=row[armk];y=row['y'];no=row['no'];x=no*bay
        co=srgb(row['washBefore' if arm=='stock' else 'washAfter'],shade*1.11)
        draw.rectangle(rect(x,y,x+bay,y+3),fill=co)
        draw.rectangle(rect(x,y,x+bay,y+.10),fill=colour(co,.73))
        draw.rectangle(rect(x,y+2.92,x+bay,y+3),fill=colour(co,.82))
        if t['kind']!='none':
            box=rect(x+t['x0']*bay,y+t['y0'],x+t['x1']*bay,y+t['y1'])
            draw_window(draw,box,t,t['kind'],shade)
            if t.get('hood'):
                a,b,c,_=box;draw.polygon([(a-4,b-6),(c+4,b-6),(c+8,b+2),(a-8,b+2)],fill=(77,84,80))
            if t.get('cooler'):
                r=rect(x+.54*bay,y+.3,x+.8*bay,y+.72);draw.rectangle(r,fill=(113,119,113));a,b,c,e=r;draw.ellipse((a+3,b+3,c-3,e-3),fill=(67,77,74))
        if t.get('pipe'):draw.rectangle(rect(x,y,x+.09,y+3),fill=(67,72,67))
    return img
def worker_texture(f):
    W=round(f['wide']*P);H=round(f['high']*P);img=Image.new('RGB',(W,H),wall);draw=ImageDraw.Draw(img)
    shade=.79 if f['id'].endswith(' z+') else 1.05
    def rect(a,y,b,z):return (round(a*P),round((f['high']-z)*P),round(b*P),round((f['high']-y)*P))
    for b in f['bays']:
        # Exact source native geometry, local footprint and existing post-Passages state. Shade approximation only.
        row=b['row'];house=b.get('dice',{}).get('house',.5)
        base=colour(wall,(.89+.2*house)*shade)
        draw.rectangle(rect(b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']),fill=base)
        draw.rectangle(rect(b['x'],b['y'],b['x']+b['wide'],b['y']+.105),fill=colour(base,.77))
        h=b.get('hole')
        if not h:continue
        q=b['fill'];k=q.get('kind') or q['is'];t={'behind':q.get('behind',{}),'solid':q.get('rail')=='wall'}
        draw_window(draw,rect(b['x']+h['x'],b['y']+h['y'],b['x']+h['x']+h['wide'],b['y']+h['y']+h['high']),t,k,shade)
    return img
# Four analytical, mutually exclusive opening-class mask channels. These encode existing source holes,
# NOT art placements, recolors or new GLB designs. No RGB/occupancy bake necessary for renderer.
mask_dir=root/'worker_masks';mask_dir.mkdir(exist_ok=True)
manifest=[]
for f in d['actual']:
    W=round(f['wide']*P);H=round(f['high']*P);bits=np.zeros((H,W,4),dtype=np.uint8);owners=np.full((H,W),-1,dtype=np.int16);tot=[0,0,0,0];held=0;records=[]
    for i,b in enumerate(f['bays']):
        h=b.get('hole');q=b['fill'];k=q.get('kind') or q['is']
        if not h:continue
        if b.get('walk') or k not in ['wide','barred','shutters','balcony']:held+=1;continue
        # Sample center inclusion, max edge-error half texel. Whole-face source height row origin bottom.
        l=b['x']+h['x'];r=l+h['wide'];low=b['y']+h['y'];high=low+h['high']
        x0=max(0,math.ceil(l*P-.5));x1=min(W,math.ceil(r*P-.5));y0=max(0,math.ceil((f['high']-high)*P-.5));y1=min(H,math.ceil((f['high']-low)*P-.5))
        assert x1>x0 and y1>y0, (f['id'],i)
        assert np.all(owners[y0:y1,x0:x1]<0), (f['id'],i,'positive mask overlap')
        channel=['wide','barred','shutters','balcony'].index(k)
        bits[y0:y1,x0:x1,channel]=255;owners[y0:y1,x0:x1]=i;tot[channel]+=1
        records.append({'bay':i,'col':b['col'],'row':b['row'],'seed':b['seed'],'dice':b.get('dice'),'channel':channel,'boundsMetres':[l,low,r,high],'pixelBounds':[x0,y0,x1,y1],'behind':q.get('behind'),'rail':q.get('rail')})
    assert np.max((bits>0).sum(2))<=1
    # PNG RGBA channels are independent masks, alpha is balcony rather than opacity.
    name=f['id'].split()[-1].replace('+','-pos').replace('--','-neg')
    if name in ['x-','z-']:name=name.replace('-','-neg')
    Image.fromarray(bits,'RGBA').save(mask_dir/(name+'.png'),optimize=True)
    manifest.append({'front':f['id'],'width':W,'height':H,'counts':tot,'walkOrOtherHeld':held,'pixelAreaByChannel':(bits>0).sum((0,1)).tolist(),'records':records,'file':name+'.png'})
(root/'worker-mask-manifest.json.gz').write_bytes(gzip.compress(json.dumps({'sourcePin':json.load(open(root/'receipt.json'))['pin'],'archiveRow':6080,'scalePxMetre':P,'channels':['wide','barred','shutters','balcony'],'fronts':manifest,'scope':'analytical occupancy/identity masks for existing four faces, no ambient/emissive baking and no shader integration; not unique models'}).encode(),compresslevel=9))
# Actual market frame geometry projection; no surrounding city rendered. Crop only for comparison,
# same source eye, yaw, pitch and fov. Native worker reference projected on the original wall plane.
eye=np.array([5.6,228.6,87.4]);pitch=math.radians(-4);forward=np.array([-math.cos(pitch),math.sin(pitch),0]);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward);tan=math.tan(math.radians(25))
def project(pt):
    q=np.array(pt)-eye;depth=q@forward
    return [(1+(q@right)/depth/tan/1.6)*720,(1-(q@up)/depth/tan)*450]
def project_to(im,texture,points,crop):
    # texture corners (lower-left, lower-right, upper-right, upper-left in world source horizontal coordinate).
    ox,oy,scale=crop;dst=np.array([[(project(p)[0]-ox)*scale,(project(p)[1]-oy)*scale] for p in points])
    src=np.array([[0,texture.height],[texture.width,texture.height],[texture.width,0],[0,0]])
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);B.extend([u,v])
    co=np.linalg.solve(A,B)
    rgba=texture.convert('RGBA').transform(im.size,Image.Transform.PERSPECTIVE,tuple(co),resample=Image.Resampling.BICUBIC)
    poly=Image.new('L',im.size,0);ImageDraw.Draw(poly).polygon([tuple(p) for p in dst],fill=255)
    # precise polygon edge from actual geometry, no invented geometry. Mask alpha after perspective warp.
    im.paste(rgba.convert('RGB'),(0,0),poly)
def render(arm,crop,size):
    im=Image.new('RGB',size,(45,58,65))
    if arm=='worker':
        for f in [q for q in d['actual'] if q['id'].endswith(' z+') or q['id'].endswith(' x+')]:
            def world(x,y):
                a=math.radians(f['turn']);return [f['at'][0]+math.cos(a)*x,f['at'][1]+y,f['at'][2]-math.sin(a)*x]
            pts=[world(0,0),world(f['wide'],0),world(f['wide'],f['high']),world(0,f['high'])]
            project_to(im,worker_texture(f),pts,crop)
    else:
        for q in [q for q in d['faceDraw'] if max(q['normal'])==127 and (q['n']==0 or q['n']==2)]:
            c=q['pts'][0][q['n']]
            def world(x,y):return [c,y,x] if q['n']==0 else [x,y,c]
            pts=[world(q['lo'],q['yl']),world(q['hi'],q['yl']),world(q['hi'],q['yh']),world(q['lo'],q['yh'])]
            project_to(im,source_texture(q,arm),pts,crop)
    return im
# Real 1440x900 frame inset and enlarged common crop, with a seam annotation outside model.
bg=(17,27,33);paper=Image.new('RGB',(1660,1250),bg);draw=ImageDraw.Draw(paper)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda s,b=False:ImageFont.truetype(boldpath if b else fontpath,s)
draw.text((45,28),'NIGHT MARKET · PACKED FAR IDENTITY',font=font(40,True),fill=(232,235,225))
draw.text((45,83),'Existing slab 68.3 m  |  group 1963 / piece 18786  |  current source 6918843',font=font(23),fill=(175,192,196))
draw.text((45,116),'Actual v3/market eye (5.6, 228.6, 87.4), FOV 50° · isolated packed surfaces; CPU proxy materials only',font=font(22),fill=(175,192,196))
labels=[('01  STOCK PACKED FAR','211 lower / 82 upper','stock'),('02  RENDER-ONLY PILOT','123 both fragments','trial'),('03  NATIVE WORKER TARGET','123 + authored overrides','worker')]
crop=(1025,230,2.02);size=(505,890)
for i,(a,b,arm)in enumerate(labels):
    x=45+i*535;draw.text((x,165),a,font=font(23,True),fill=(224,229,219));draw.text((x,198),b,font=font(20),fill=(167,190,190))
    img=render(arm,crop,size);paper.paste(img,(x,235));draw.rectangle((x,235,x+size[0]-1,235+size[1]-1),outline=(101,116,118),width=2)
    seam=project([-152.2,192,16.9]);sy=235+(seam[1]-crop[1])*crop[2]
    # Marker to screen edge, not through existing window artwork.
    draw.line((x+size[0]-70,sy,x+size[0]-12,sy),fill=(228,183,93),width=2)
    draw.text((x+size[0]-100,sy-23),'192m seam',font=font(14,True),fill=(228,183,93))
draw.text((45,1150),'Same side planes and phase; 32 seed bytes changed, zero mesh triangles added.',font=font(23,True),fill=(234,223,191))
draw.text((45,1187),'NOT GAMEPLAY · Worker view is a planar aperture-state reference, not live near geometry. Surrounding city and GPU effects omitted.',font=font(18),fill=(169,186,189))
paper.save(root/'01-night-market-far-identity.jpg',quality=94,optimize=True)
# Full actual framing and 160px check (not gameplay), useful for assessing how small the seed change reads.
frame=render('trial',(0,0,1),(1440,900));frame.thumbnail((480,300));f=Image.new('RGB',(560,360),bg);f.paste(frame,(40,15));dd=ImageDraw.Draw(f);dd.text((22,323),'Full actual frame · isolated target only · CPU proxy',font=font(16),fill=(220,224,216));f.save(root/'02-actual-frame-inset.jpg',quality=90)
print('mask counts', [m['counts'] for m in manifest], 'held', sum(m['walkOrOtherHeld'] for m in manifest))
