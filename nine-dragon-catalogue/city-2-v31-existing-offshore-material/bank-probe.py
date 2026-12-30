#!/usr/bin/env python3
"""Stock runtime instance attributes, source-camera software painter, source equation
probe. Not a live renderer. GPU derivatives/sky, dressing, grade not reproduced.
"""
import argparse, hashlib, json, math, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
P=Path(__file__).parent
W,H=960,600
F=np.float32
def sha(b): return hashlib.sha256(np.ascontiguousarray(b).tobytes()).hexdigest()
def sm(a,b,x):
    z=np.clip((x-a)/(b-a),0,1);return z*z*(3-2*z)
def fract(x): return x-np.floor(x)
def step(a,x): return (x>=a).astype(F)
def mix(a,b,t):return a+(b-a)*t
def hsh(s):
    x=np.maximum(0,np.asarray(s,dtype=F)).astype(np.uint32)
    with np.errstate(over='ignore'):
        state=x*np.uint32(747796405)+np.uint32(2891336453)
        word=((state>>((state>>np.uint32(28))+np.uint32(4)))^state)*np.uint32(277803737)
        return ((word>>np.uint32(22))^word).astype(F)*F(1/2**32)
def rgb(c,n=None):return np.array(c,dtype=F)
def col(a):
    return mix(mix(rgb([1,.53,.21]),rgb([.48,.82,1]),step(.61,a)[:,None]),rgb([1,.25,.18]),step(.91,a)[:,None])
def norm(x):return x/np.linalg.norm(x,axis=-1,keepdims=True)
def colors(a):return np.uint8(np.clip(a,0,1)*255+.5)
def display(linear, exposure):return colors(np.power(np.clip(1-np.exp(-np.maximum(0,linear)*exposure),0,1),1/2.2))
def tosun(b,e):
    b,e=np.radians([b,e]);return np.array([np.sin(b)*np.cos(e),np.sin(e),-np.cos(b)*np.cos(e)],dtype=F)
def classes(rec):
    _,cy,__,seed,d,h,w,pier,c,s,vel,part=rec.T
    base=cy-h/2
    out=np.zeros(len(rec),np.int8)
    out[pier<-1.5]=1
    out[part<-1.5]=2
    out[part>.5]=3
    out[(pier>=0)&(out==0)]=4
    out[(base>=.5)&(part>=-.5)&(out==0)]=5
    out[(out==0)&(h<=20)]=6
    return out
NAME={0:'eligible outer architecture',1:'promenade',2:'terminal',3:'ferry',4:'quay',5:'roof plant',6:'short outer architecture'}
# Five faces of the real BoxGeometry, outward CCW.
faces=[((1,0,0),[(1,-1,1),(1,-1,-1),(1,1,-1),(1,1,1)]),
       ((-1,0,0),[(-1,-1,-1),(-1,-1,1),(-1,1,1),(-1,1,-1)]),
       ((0,1,0),[(-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)]),
       ((0,0,1),[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]),
       ((0,0,-1),[(1,-1,-1),(-1,-1,-1),(-1,1,-1),(1,1,-1)])]
def geometry(r, points):
    # Same stock sailing/hoist at tide=0, before vertexNode forces far-plane depth.
    x,cy,z,seed,d,h,w,pier,c,s,vel,part=r.astype(np.float64)
    u=np.asarray(points,dtype=np.float64)*.5
    p=u*np.array([d,h,w])
    if part < -8.5:
        slope=(20.4/50 if part==-9 else -20.4/30 if part==-10 else 0.)
        swing=np.sin(seed*43);reach=sm(-.65,.65,swing)*46-23
        high=sm(.965,.67,abs(swing))*19
        paid=(.5-u[:,1] if part==-12 else 1. if part==-13 else 0.)
        bow=(u[:,2]+.5) if part==-14 else 0.
        carriage=(-13<=part<=-10.5)
        old=p.copy();p[:,0]+=reach*carriage-old[:,0]*bow*.84;p[:,1]+=slope*old[:,0]+high*paid+bow*1.46
    bow=1 if part==2 else -1 if part==3 else 0
    taper=np.maximum(0,bow*u[:,2]*2*np.sign(vel))
    low=.5-u[:,1]
    slim=low if .5<=part<=3 else 0
    loose=(-u[:,2]*np.sign(vel)+.5) if part==10 else 0
    flap=loose*np.sin(seed*31)
    xx=p[:,0]*(1-taper*.73)*(1-slim*.13)+flap*.32
    yy=p[:,1]+taper*.48*(1-low)+flap*.18-loose*.22
    wave=np.sin(seed*21)*.09 if part>=.5 else 0.
    return np.stack([xx*c-p[:,2]*s+x,cy+yy+wave,p[:,2]*c+xx*s+z],axis=-1),u*np.array([d,h,w])
def pose(s):
    eye=np.array(s['eyes']);f=norm(np.array(s['target'])-eye);r=norm(np.cross(f,[0,1,0]));up=np.cross(r,f)
    focal=H*.5/np.tan(np.radians(s['fov']/2))
    xx,yy=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
    rays=f+((xx-W*.5)/focal)[:,:,None]*r-((yy-H*.5)/focal)[:,:,None]*up
    return eye,f,r,up,focal,rays
def raster(rec,s):
    eye,f,R,U,focal,rays=pose(s)
    owner=np.full((H,W),-1,np.int32);face=np.full((H,W),-1,np.int8)
    local=np.zeros((H,W,3),F);world=np.zeros((H,W,3),F)
    clipCount=0;drawn=0
    for i,row in enumerate(rec):
        # Most boxes are static, and exact vertex transform still applied to
        # the time-0 terminal/ferry. Cull only provably offside boxes.
        c0=np.array([row[0],row[1],row[2]])-eye
        rad=np.linalg.norm(row[4:7])/2+45 if abs(row[11])>1.5 else np.linalg.norm(row[4:7])/2
        dep=np.dot(c0,f);rr=np.dot(c0,R);uu=np.dot(c0,U)
        if dep+rad<.1 or abs(rr)-rad>(dep+rad)*W/(2*focal) or abs(uu)-rad>(dep+rad)*H/(2*focal):continue
        for j,(_,corners) in enumerate(faces):
            w,p=geometry(row,corners);cv=w-eye;zz=cv@f;rx=cv@R;uy=cv@U
            for tri in [[0,1,2],[0,2,3]]:
                v=w[tri];q=p[tri];dd=zz[tri];lx=rx[tri];ly=uy[tri]
                if np.dot(np.cross(v[1]-v[0],v[2]-v[0]),v[0]-eye)>=0:continue
                # Clip against near W, while far Z is forced to 1 (or 0).
                if np.min(dd)<.1:
                    if np.max(dd)<.1:continue
                    # exact general near clip for bank unexpectedly near eye
                    clipCount+=1
                    poly=[(v[k],q[k],dd[k]) for k in range(3)];out=[]
                    for k in range(3):
                        a,b=poly[k],poly[(k+1)%3]
                        if a[2]>=.1:out.append(a)
                        if (a[2]>=.1)!=(b[2]>=.1):
                            t=(.1-a[2])/(b[2]-a[2]);out.append((mix(a[0],b[0],t),mix(a[1],b[1],t),.1))
                    ts=[([out[0][0],out[k][0],out[k+1][0]],[out[0][1],out[k][1],out[k+1][1]]) for k in range(1,len(out)-1)]
                else:ts=[(v,q)]
                for vv,pp in ts:
                    vv=np.asarray(vv);pp=np.asarray(pp);cv=vv-eye;dd=cv@f
                    x=W*.5+focal*(cv@R)/dd;y=H*.5-focal*(cv@U)/dd
                    a0=max(0,int(np.floor(x.min())));a1=min(W,int(np.ceil(x.max())))
                    b0=max(0,int(np.floor(y.min())));b1=min(H,int(np.ceil(y.max())))
                    if a1<=a0 or b1<=b0:continue
                    xx,yy=np.meshgrid(np.arange(a0,a1)+.5,np.arange(b0,b1)+.5)
                    div=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
                    if abs(div)<1e-10:continue
                    k0=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/div
                    k1=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/div;k2=1-k0-k1
                    mask=(k0>=-1e-12)&(k1>=-1e-12)&(k2>=-1e-12)
                    if not mask.any():continue
                    # Forced constant far depth: later instance wins, not nearest box.
                    k=np.stack([k0[mask],k1[mask],k2[mask]],axis=-1)/dd
                    k/=k.sum(axis=-1,keepdims=True)
                    owner[b0:b1,a0:a1][mask]=i;face[b0:b1,a0:a1][mask]=j
                    local[b0:b1,a0:a1][mask]=k@pp
                    world[b0:b1,a0:a1][mask]=k@vv
                    drawn+=1
    return owner,face,local,world,clipCount,drawn
def shade(rec,s,owner,face,local,world,visible,hour):
    # Analytical continuation of the planar footprint for fwidth. The
    # candidate is enabled only for static boxes; dynamic/ferry/terminal
    # use neutral protected context pixels, not fabricated exact stock color.
    oy,ox=np.where(visible);oi=owner[visible];r=rec[oi];a=r[:,3];deep,h,wide,pier=r[:,4:8].T;c,ss,vel,part=r[:,8:12].T
    p=local[visible];wp=world[visible];n=np.array([faces[i][0] for i in face[visible]],F)
    wn=np.stack([n[:,0]*c-n[:,2]*ss,n[:,1],n[:,2]*c+n[:,0]*ss],axis=-1)
    eye,f,R,U,focal,rays=pose(s)
    to=wp-eye;dist=np.linalg.norm(to,axis=-1);ray=(to/dist[:,None]).astype(F)
    direction,under,lamps,exposure=(tosun(262,11),rgb([.22,.2,.31]),.6,3.) if hour=='evening' else (tosun(205,58),rgb([2,2.25,2.6]),0.,.65)
    east=wn@direction;lit=np.maximum(0,east);roof=step(.5,n[:,1]);tank=step(.5,r[:,1]-h*.5)*step(-.5,part)
    side=np.abs(n[:,2]);kind=fract(a*57.77);facing=np.maximum(0,-np.sum(wn*ray,axis=-1))
    x=p[:,0]*n[:,2]-p[:,2]*n[:,0];y=p[:,1]+h*.5
    fw=mix(wide,deep,side);margin=fw*.5-np.abs(x)
    inland=1-step(0,pier);street=step(.5,h-20);tower=step(68,h)
    office=np.maximum(step(.52,kind)*tower,step(.936,a)*step(part,-.5))
    balcony=step(.63,fract(a*21))*(1-office)
    period=mix(a*1.9+2.6,2.25,office)
    uvx=x/period;uvy=y/3.4;roomx=np.floor(uvx);roomy=np.floor(uvy);qx=np.abs(fract(uvx)-.5);qy=np.abs(fract(uvy)-.5)
    # World plane, exact adjacent-pixel ray intersection for static faces.
    dd=rays[oy,ox].astype(F)
    plane=np.sum(wn*(wp-eye),axis=-1)
    xx=[]
    for delta in [R/focal,-U/focal]:
        ray2=dd+delta
        denom=np.sum(wn*ray2,axis=-1)
        t=np.divide(plane,denom,out=np.full_like(plane,100000),where=np.abs(denom)>1e-8)
        change=eye+t[:,None]*ray2-wp
        dx=change[:,0]*c+change[:,2]*ss;dz=-change[:,0]*ss+change[:,2]*c
        xx.append(np.stack([(dx*n[:,2]-dz*n[:,0])/period,change[:,1]/3.4],-1))
    pixel=np.abs(xx[0])+np.abs(xx[1]);thick=np.linalg.norm(pixel,axis=-1)
    half=np.clip(thick*.22,.04,.29);clear=sm(1.9,.74,thick)
    w=office*.12+balcony*.18+.25;hh=office*.07+.28
    pane=sm(w+half,w-half,qx)*sm(hh+half,hh-half,qy)
    row=hsh(roomy+a*997);line=hsh(roomx+1024+a*851);who=hsh((roomx+1024)*421+roomy+a*7999)
    stair=step(.93,line)*(1-office);occupied=step(row*.32+.53,who)
    lights=mix(occupied*(who*who*1.6+.05),step(.65,row)*.74,office*.65)
    officeLight=mix(mix(col(fract(row*131)),col(a),.7),rgb([.97,.86,.67]),step(.72,fract(who*23))[:,None])
    glow=officeLight*mix(.093,np.maximum(lights,stair*.25)*pane,clear)[:,None]
    bays=np.maximum(1,np.floor(fw/(a*6+9)+.5));pitch=fw/bays;bay=fract((x+fw*.5)/pitch)-.5
    shaft=mix(.25,1,step(.39,fract(a*19)))*(1-office*.85)
    resolve=sm(.9,.2,pixel[:,0]*period/pitch)*shaft
    recess=sm(.22,.105,np.abs(bay))*resolve*(1-tank)
    along=wn[:,2]*direction[0]-wn[:,0]*direction[2]
    reveal=sm(.095,.015,np.abs(np.abs(bay)-.168))*resolve;cheek=sm(-.06,.1,bay*along)*reveal
    tint=mix(rgb([.95,.85,.73]),rgb([.52,.69,.73]),a[:,None])
    pigment=mix(tint,rgb([.66,.46,.35]),(step(.88,fract(a*37))*.72)[:,None])
    open_=sm(0,120,wp[:,1]);landing=mix(.21,.38,tower)*(open_*.65+.46)
    daylight=sm(.05,.75,direction[1]);raking=(lit*1.27+cheek*.42)*(daylight*.74+.26)
    wall=pigment*under*(landing+raking)[:,None]
    grate=sm(.36,.49,qy)*balcony*clear;shadow=1-(recess*.65+stair*clear*.23)
    concrete=wall*((1-grate*.56)*shadow)[:,None]
    glint=np.maximum(0,ray@direction+east*facing*2)**74;reflection=(1-facing)**2*.54+.10
    sky=under*rgb([.46,.77,.94])*(open_*.71+.29)[:,None]
    glass=sky*(reflection+line*.095)[:,None]+rgb([1,.84,.54])*(glint*(daylight*1.2+.24))[:,None]
    glazing=mix(office*.46+.27,pane+office*(1-pane)*.37,clear)
    belt=sm(1.3,.22,np.abs(fract(y/41)-.5)*12)*office*step(.55,fract(a*14))
    # Actual stock emission terms, same expression for every trial strength.
    signal_id=hsh(pier+491);hue=fract(signal_id*131)
    signal=mix(mix(mix(rgb([1,.53,.21]),rgb([.21,.71,1]),step(.40,hue)[:,None]),rgb([1,.095,.13]),step(.68,hue)[:,None]),rgb([.19,1,.71]),step(.87,hue)[:,None])*(signal_id*signal_id*2.8+.17)[:,None]
    river=signal*(1-inland)[:,None]
    low=sm(3.1,.5,np.abs(y-4.8));border=sm(2.4,.25,margin)*sm(7,45,y);cap=sm(2.4,.6,np.abs(y-h+2.7))
    edge=border*office*step(.42,fract(a*36))
    electric=col(fract(kind*18))*(step(.73,a)*(edge+cap*tower)*.94)[:,None]
    strip=river*(low*1.7+cap*.84)[:,None]
    shops=col(kind)*(low*street*.4*(who*who+.25))[:,None]
    window=(glow*(shadow*(1-belt))[:,None]+shops+electric+strip)*((1-tank)*lamps)[:,None]
    slab=np.stack([deep,wide],-1)*.5-np.abs(p[:,[0,2]]);rim=np.min(slab,axis=-1)
    q=np.floor((p[:,[0,2]]+80)/4);painted=hsh(q[:,0]+337*q[:,1]+a*8191)
    runs=sm(.11,.06,np.abs(fract(p[:,2]/2.1)-.5))*sm(2.2,.85,thick)
    plate=painted*.20+.22-step(.935,painted)*.17-runs*.09
    top=under*pigment*(plate*(sm(1,3.6,rim)*.48+.53)+sm(1,.2,rim)*.29)[:,None]
    sunset=np.maximum(0,ray@direction)**8
    through=np.exp(-dist/3420)
    air=under*.64+rgb([1,.53,.21])*(sunset*lamps*.87)[:,None]
    outer=step(np.abs(pier+1),.001)*step(-1.5,part)*step(part,.5)
    eligible=outer*(1-tank)*(1-roof)*sm(20,48,h)
    metresAcross=pixel[:,0]*period;metresUp=pixel[:,1]*3.4
    macroAA=sm(24,7,np.maximum(metresAcross,metresUp))
    podium=(1-sm(5,17,y))*tower;capBand=sm(13,3,h-y)*tower
    tier=mix(20.4,30.6,office);rr=np.abs(fract(y/tier)-.5)*tier
    transfer=sm(5,1.2,rr)*sm(15,26,h)
    shaftField=sm(.29,.07,np.abs(bay))*shaft;frameField=sm(7,1.2,margin)*(office*.45+.55)
    cheekField=sm(.27,.15,np.abs(np.abs(bay)-.35))*shaft
    hierarchy=cheekField*.38+frameField*.19-shaftField*.42-transfer*.38-podium*.27+capBand*.28
    style=hierarchy*macroAA*eligible
    output=[];linear=[];glass_part=glazing*(1-tank)
    protected=(pier<-1.5)|(part<-1.5)|(part>.5)
    def body_for(strength):
        concrete2=concrete*np.maximum(.46,1+style*strength)[:,None]
        body=mix(concrete2,glass*shadow[:,None],glass_part[:,None])*(1-belt*.47)[:,None]
        result=mix(air,mix(body+window,top,roof[:,None]),through[:,None])
        if strength==1:
            extra_through=(np.exp(-dist/4600)-through)*eligible
            result+=(concrete2*(1-belt*.47)[:,None]-air)*((1-glass_part)*extra_through)[:,None]
        # Non-architecture classes are fixed muted context, exact unchanged as arrays.
        result[protected]=mix(air[protected],under*.28,through[protected,None])
        return result
    for strength in [0,.65,1]:
        value=body_for(strength);output.append(display(value,exposure));linear.append(value)
    base,quiet,strong=linear
    scope=(eligible>0)&(~protected);delta=strong-base
    assert np.array_equal(base[~scope],strong[~scope]),"excluded owner or roof changed"
    fullwindow=(glass_part>=1)&(roof==0)&scope
    assert np.array_equal(base[fullwindow],strong[fullwindow]),"fully glazed sample changed"
    # Verify independently that RGB delta equals only the signed opaque contribution;
    # source glass, all emissive terms and stock extinction cancel algebraically.
    expected=concrete*(np.maximum(.46,1+style)-1)[:,None]*(1-glass_part)[:,None]*(1-belt*.47)[:,None]*(1-roof)[:,None]*through[:,None]
    expected+=(concrete*np.maximum(.46,1+style)[:,None]*(1-belt*.47)[:,None]-air)*((1-glass_part)*(np.exp(-dist/4600)-through)*eligible)[:,None]
    err=np.max(np.abs(delta-expected),initial=0)
    assert err<1e-6,err
    scount=int(scope.sum());ch=[int(np.count_nonzero((q!=output[0]).any(axis=-1))) for q in output]
    info={'scopePixels':scount,'scopeOwners':int(len(set(oi[scope]))),'stockGlassHash':sha(glass),'stockEmissionHash':sha(window),'stockThroughHash':sha(through),'fullGlazingGuardPixels':int(fullwindow.sum()),'fullyExcludedPixels':int((~scope).sum()),'unchangedExcludedPixels':int(np.count_nonzero(np.all(base[~scope]==strong[~scope],axis=-1))),'changedDisplayPixels':ch,'expectedOpaqueDeltaMaxAbsError':float(err),'meanSignedLinearLumaDelta':float(np.mean(delta[scope]@rgb([.2126,.7152,.0722]))) if scount else 0.,'maxAbsLinearDelta':float(np.max(np.abs(delta),initial=0)),'meanAbsLinearDelta':float(np.mean(np.abs(delta[scope]))) if scount else 0.,'strongStyleMinMax':[float(style[scope].min(initial=0)),float(style[scope].max(initial=0))]}
    return output,scope,info,exposure
def font(n,b=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
def txt(d,x,y,s,n=20,c=(200,212,222),b=False):d.text((x,y),s,font=font(n,b),fill=c)
def board(imgs,scope,owner,hit,tag,info,path):
    bg=(15,23,33);base=Image.new('RGB',(1500,1010),bg);d=ImageDraw.Draw(base)
    txt(d,23,17,'Existing far bank | '+tag,36,(239,223,185),True)
    txt(d,23,65,'SOURCE CAMERA | stock harbour instance attributes + native FrontSide occluders | CPU MATERIAL PROBE',17)
    txt(d,23,92,f"{info['scopePixels']:,} eligible façade samples • {info['scopeOwners']:,} visible stock instances • strong changes {info['changedDisplayPixels'][2]:,} RGB samples",19)
    txt(d,24,128,'01 | STOCK OPAQUE MATERIAL',22,(229,231,226),True)
    txt(d,760,128,'02 | TRANSFER / SHAFT + OPAQUE AIR',22,(229,231,226),True)
    size=(716,448)
    for k,pos in [(0,(23,160)),(2,(760,160))]:
        base.paste(Image.fromarray(imgs[k]).resize(size,Image.Resampling.LANCZOS),pos)
    ys,xs=np.where(scope)
    # Select largest actual visible cluster without invented framing; enlarge
    # within original source camera sub-image. Use density from fixed 160x120 bins.
    if len(xs):
        bins=np.zeros((5,6),int);np.add.at(bins,(np.minimum(4,ys//120),np.minimum(5,xs//160)),1);cy,cx=np.unravel_index(bins.argmax(),bins.shape);cx=cx*160+80;cy=cy*120+60
        ww,hh=300,150;left=max(0,min(W-ww,cx-ww//2));top=max(0,min(H-hh,cy-hh//2));crop=(left,top,left+ww,top+hh)
        txt(d,24,626,'MATCHED STOCK-CAMERA DETAIL CROP',18)
        txt(d,760,626,'MATCHED STRONG ART + CLEARER SUBSTRATE',18)
        for k,pos in [(0,(23,659)),(2,(760,659))]:
            base.paste(Image.fromarray(imgs[k]).crop(crop).resize((570,285),Image.Resampling.LANCZOS),pos)
        mask=np.zeros((H,W,3),np.uint8);mask[hit]=[57,67,77];mask[(owner>=0)&(~hit)]=[75,106,127];mask[scope]=[237,166,72]
        base.paste(Image.fromarray(mask).resize((134,84),Image.Resampling.NEAREST),(600,659));txt(d,600,748,'Art scope',15)
        base.paste(Image.fromarray(mask).crop(crop).resize((134,67),Image.Resampling.NEAREST),(1338,659));txt(d,1338,732,'Detail mask',15)
    txt(d,23,963,'Fixed native geometry/sky context colors, source-equation material only. No gameplay/GPU or district dressing. Not new buildings.',16)
    base.save(path,quality=94,subsampling=0)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('raw',type=Path);ap.add_argument('--study',default='both');args=ap.parse_args()
    recs=[];shots=json.loads((P/'route-lenses.json').read_text())
    for dev in ['desktop','phone']:
        bank=np.fromfile(args.raw/f'{dev}-attrs.bin',dtype='<f4').reshape(-1,12);cl=classes(bank)
        for s in shots:
            if s['id'] not in ('zone/hanging-village','zone/mill-roofs'):continue
            tag=s['id'].split('/')[1].split('-')[0]
            fname=args.raw/f'{tag}-native-{dev}.npz'
            if not fname.exists():continue
            native=np.load(fname);hit=native['hit'];owner,face,local,world,clips,drawn=raster(bank,s)
            visible=(owner>=0)&(~hit)
            info_base={'lens':s['id'],'device':dev,'W':W,'H':H,'totalPixels':W*H,'nativeOcclusionPixels':int(hit.sum()),'bankPixelsWithoutNativeMask':int((owner>=0).sum()),'bankOccludedByNativePixels':int(((owner>=0)&hit).sum()),'bankVisibleAfterMask':int(visible.sum()),'unownedSkyPixels':int((~hit&(owner<0)).sum()),'visibleOwners':int(len(set(owner[visible]))),'bankOwnerHash':sha(owner),'nativeMaskHash':sha(hit),'sourceTriangleNearClips':clips,'sourceTrianglesDrawn':drawn,'classCounts':{NAME[k]:int(np.count_nonzero(cl[owner[visible]]==k)) for k in NAME}}
            for hour in ['evening','noon']:
                values,scope_1d,info,exposure=shade(bank,s,owner,face,local,world,visible,hour)
                scope=np.zeros_like(hit);scope[visible]=scope_1d
                imgs=[]
                # Same context for each arm, physically separate from bank shader.
                # Native source geometry projected, neutral directional lighting.
                native_n=native['n'];native_color=np.array([.18,.22,.25],F) if hour=='evening' else np.array([.30,.34,.37],F)
                facing=np.clip(native_n@np.array([.47,.8,.3]),-.5,1)*.25+.75
                nativeRGB=colors(native_color*facing[:,:,None])
                sky_top=np.array([.20,.25,.37] if hour=='evening' else [.45,.67,.83],F);sky_bottom=np.array([.46,.37,.43] if hour=='evening' else [.75,.83,.88],F)
                base=np.tile(mix(sky_top,sky_bottom,(np.arange(H,dtype=F)/H)[:,None])[:,None,:],(1,W,1));base=colors(base);base[hit]=nativeRGB[hit]
                for arm in values:
                    a=base.copy();a[visible]=arm;imgs.append(a)
                assert np.array_equal(imgs[0][~scope],imgs[2][~scope])
                info['changedFullFramePixels']=int(np.count_nonzero((imgs[0]!=imgs[2]).any(-1)))
                info['scopeMaskHash']=sha(scope);info['unchangedOutsideScope']=int((~scope).sum())
                item={**info_base,'hour':hour,**info};recs.append(item)
                if dev=='desktop' and (hour=='evening' or tag=='mill'):
                    label=s['id'].split('/')[1].replace('-',' ').title()+' / '+hour.title()
                    filename=f'0{1 if tag=="hanging" else 2}-{tag}-offshore.jpg' if hour=='evening' else '03-mill-offshore-noon.jpg'
                    board(imgs,scope,owner,hit,label,info,P/filename)
                print(json.dumps(item),flush=True)
            # Keep only compressed receipts. Raw owner arrays are held in RAM.
    (P/'source-view-receipt.json').write_text(json.dumps({'scope':'CPU exact stock instance attrs, current native Cells depth mask and analytic material equations. Native neutral context; other protected offshore elements are neutral; sky approximate. No GPU/gameplay.','views':recs},indent=2)+'\n')
if __name__=='__main__':main()
