"""Create original, repeatable weathered opaque architecture materials; Python 3 + numpy + scipy + Pillow."""
from pathlib import Path
import hashlib,json
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image
N=768; WORLD=4.8
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'materials'
X,Y=np.meshgrid((np.arange(N,dtype=np.float64)+.5)/N,(np.arange(N,dtype=np.float64)+.5)/N)
def noise(seed,scale):
    r=np.random.default_rng(seed)
    a=r.normal(0,1,(scale,scale))
    z=map_coordinates(a,[Y*scale,X*scale],order=3,mode='grid-wrap',prefilter=True)
    return np.clip(z/(np.std(z)+1e-8),-3.5,3.5)
def band(seed):
    return noise(seed,4)*.48+noise(seed+1,9)*.23+noise(seed+2,24)*.13+noise(seed+3,65)*.085+noise(seed+4,180)*.055
def clip(x,a=0,b=1):return np.clip(x,a,b)
def sstep(a,b,x):
    t=clip((x-a)/(b-a));return t*t*(3-2*t)
def rgb(c):return np.asarray(c,dtype=np.float64)/255
def blend(a,b,t):return a*(1-t[...,None])+np.asarray(b)*t[...,None]
def angular_noise(seed):
    return band(seed)+.16*noise(seed+43,130)
def city_runoff(seed):
    # Periodic anisotropic streaks; vertical channel width varies gradually with height.
    phase=2*np.pi*(X*13+.055*noise(seed,4)+.02*np.sin(2*np.pi*Y*3))
    fronts=np.maximum(0,np.sin(phase))**9
    return clip(fronts*sstep(-.6,1.0,noise(seed+1,6))*(.3+.7*sstep(-.8,.85,noise(seed+2,4))))
def cells(nx,ny,seed,stagger=False,seamx=.05,seamy=.06):
    v=Y*ny;row=np.floor(v).astype(int)%ny
    u=X*nx+(.5*(row%2) if stagger else 0)
    col=np.floor(u).astype(int)%nx
    fu=u%1;fv=v%1
    d=np.minimum(np.minimum(fu,1-fu)/seamx,np.minimum(fv,1-fv)/seamy)
    face=sstep(.5,1.3,d)
    rng=np.random.default_rng(seed);arr=rng.uniform(-1,1,(ny,nx))
    # Grain stays attached to material, not a globally tiled photo.
    return face,arr[row,col],fu,fv,d
def painted_lime(seed,base,shadow,repair):
    f=band(seed); run=city_runoff(seed+17)
    repairs=sstep(.85,1.5,noise(seed+7,5))*.52
    c=rgb(base)+rgb((20,17,14))[None,None,:]*f[...,None]*.67
    c=blend(c,rgb(repair),repairs)
    c=blend(c,rgb(shadow),clip(run*.27+sstep(1.45,2.0,f)*.16))
    pores=sstep(1.35,2.4,noise(seed+31,210))
    h=.0008*f+.00025*noise(seed+28,100)-.0013*pores
    return clip(c),h,clip(.81+.08*f+.1*pores,.6,.98),np.zeros_like(f),clip(.98-.07*pores)
def glazed_tiles(seed,base,mortar,alt,nx,ny,stagger=False):
    f=band(seed); fce,v,u,t,d=cells(nx,ny,seed+1,stagger,seamx=.026,seamy=.037)
    panel=rgb(base)[None,None,:]+rgb((13,12,12))*v[...,None]+rgb((13,11,9))*f[...,None]
    variation=sstep(.55,1.5,noise(seed+8,7))*sstep(.15,.9,v)*.46
    panel=blend(panel,rgb(alt),variation)
    salt=clip(city_runoff(seed+14)*.25+sstep(1.2,2.3,noise(seed+15,48))*.16)
    panel=blend(panel,rgb((196,180,151)),salt*.45)
    c=blend(np.broadcast_to(rgb(mortar),panel.shape),panel,fce)
    h=.0038*fce+.0008*fce*(1-u*(1-u)*2)*f+.00025*noise(seed+32,150)
    rough=blend(np.full((*f.shape,1),.86),np.clip(.37+.12*f+.15*salt,.23,.7)[...,None],fce)[...,0]
    return clip(c),h,rough,np.zeros_like(f),clip(.77+.21*fce-.05*salt)
def brickwork(seed,base,mortar,alt):
    f=band(seed);face,v,u,t,d=cells(20,56,seed,True,.055,.07)
    firing=clip((v+1)*.5)
    c=blend(np.broadcast_to(rgb(base),(*f.shape,3)),rgb(alt),firing*.78)
    c+=rgb((17,12,9))*f[...,None]*.7
    eff=sstep(1.2,2.2,noise(seed+11,76))*.35
    c=blend(c,rgb((190,153,112)),eff*.30)
    c=blend(np.broadcast_to(rgb(mortar),c.shape),c,face)
    erosion=noise(seed+5,105)*.0013
    h=(.007+v*.0015+f*.0015+erosion)*face
    return clip(c),h,clip(.83+.095*f+.09*(1-face),.65,.97),np.zeros_like(f),clip(.72+.26*face)
def enamel_sheets(seed,base,oxide,shade,nx,corrugations,flute=False):
    f=band(seed);face,v,u,t,_=cells(nx,4,seed,False,.018,.029)
    wave=(.5+.5*np.cos(2*np.pi*X*corrugations))**(1.2 if flute else 2.7)
    run=city_runoff(seed+13)
    rust=sstep(1.2,2.0,noise(seed+7,41)+.25*run)*sstep(.25,1.,1-face+.35*run+.27*wave)
    panel=rgb(base)[None,None,:]+rgb((9,12,13))*v[...,None]+rgb((11,10,10))*f[...,None]
    panel=blend(panel,rgb(oxide),rust*.88)
    c=blend(np.broadcast_to(rgb(shade),panel.shape),panel,face)
    h=.0012*face+.0085*wave*face-.0015*rust+.00018*noise(seed+19,150)
    rm=clip(.48+.13*f+.29*rust+.14*(1-face),.27,.92)
    metal=clip(.73*face*(1-rust)+.15*(1-face))
    return clip(c),h,rm,metal,clip(.83+.15*face-.06*rust)
def basalt_aggregate(seed,base,alt,grain):
    f=band(seed);g=sstep(.75,1.65,noise(seed+17,120));m=sstep(-.2,1.2,noise(seed+14,8))
    c=blend(np.broadcast_to(rgb(base),(*f.shape,3)),rgb(alt),m*.58)
    c=blend(c,rgb(grain),g*.26); c+=rgb((9,10,11))*f[...,None]
    run=city_runoff(seed+20);c=blend(c,rgb((78,70,51)),run*.22)
    h=.0009*f+.0018*g+.00035*noise(seed+21,145)
    return clip(c),h,clip(.80+.10*f+.06*g,.57,.98),np.zeros_like(f),clip(.96-.10*g)
DESIGNS=[
 ('cinnabar-lime-render','Aged warm cinnabar limewash with muted chalk repairs and deep narrow rain streaks',lambda:painted_lime(111,(154,78,65),(79,48,46),(181,118,100))),
 ('jade-salt-glazed-tile','Muted jade green rectangular ceramic and fine mineral mortar, water streaks and periodic salt',lambda:glazed_tiles(217,(69,110,103),(105,103,91),(118,143,118),18,32,True)),
 ('kiln-fired-red-brick','Running-bond original warm brick, independently fired tiles, recess mortar and micro grain',lambda:brickwork(328,(143,70,50),(91,79,66),(184,110,68))),
 ('ochre-rolled-enamel','Aged golden ochre rolled-sheet opaque metal with shaped vertical folds and oxidation',lambda:enamel_sheets(437,(173,128,55),(112,61,43),(81,62,43),7,52)),
 ('indigo-ribbed-spandrel','Opaque indigo blue narrow-rib enamel steel, oxidized joints, not simulated glass',lambda:enamel_sheets(551,(55,83,104),(119,76,53),(49,54,61),8,32,True)),
 ('peach-cream-repaired-render','Warm peach cream aged render with restrained repair regions and weathered chalk',lambda:painted_lime(649,(189,153,108),(100,76,61),(212,184,140))),
 ('plum-fine-glazed-ceramic','Warm dusty plum opaque ceramic masonry, alternating firing shade and dark mortar',lambda:glazed_tiles(761,(116,78,100),(89,75,70),(159,104,101),22,40,False)),
 ('olive-aggregate-cast-stone','Olive mineral coarse aggregate, muted old gold grain and dark rain aging',lambda:basalt_aggregate(877,(100,110,76),(142,126,82),(187,159,109))),
]
def save_png(p,a):
    Image.fromarray(np.uint8(np.round(clip(a)*255))).save(p,optimize=False)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run():
 OUT.mkdir(exist_ok=True);manifest=[]
 for name,role,gen in DESIGNS:
    print(name,flush=True);base,height,rough,metal,ao=gen()
    # Height derivatives use periodic central differences in physical metres.
    hx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*WORLD/N)
    hy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*WORLD/N)
    normal=np.stack([-hx,hy,np.ones_like(hx)],axis=-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    normal=(normal+1)*.5
    orm=np.stack([ao,rough,metal],axis=-1)
    # Height is texture-only, relative smooth relief not authorizing mesh displacement.
    lo=float(height.min());hi=float(height.max());heightn=(height-lo)/(hi-lo)
    folder=OUT/name;folder.mkdir(exist_ok=True)
    a={'albedo-srgb.png':base,'normal-linear.png':normal,'orm-linear.png':orm,'height-relative-linear.png':heightn}
    for file,arr in a.items():save_png(folder/file,arr)
    manifest.append({'material':name,'role':role,'width':N,'height':N,'repeatMetres':[WORLD,WORLD],
      'relativeHeightMinM':lo,'relativeHeightMaxM':hi,'heightUsage':'relative material-only; do not displace world geometry',
      'mapFiles':[{'path':f'materials/{name}/{file}','sha256':sha(folder/file),'bytes':(folder/file).stat().st_size}for file in a],
      'opaque':True,'baseColorColorSpace':'sRGB','normalColorSpace':'linear','ormChannels':'R ambient occlusion, G roughness, B metallic','normalConvention':'OpenGL +Y'} )
 (ROOT/'manifest.json').write_text(json.dumps({'scope':'Original generic procedural opaque material textures; no existing city source geometry or mappings, no game installation. All textures exact periodic sampling.', 'materials':manifest},indent=2)+'\n')
if __name__=='__main__':run()
