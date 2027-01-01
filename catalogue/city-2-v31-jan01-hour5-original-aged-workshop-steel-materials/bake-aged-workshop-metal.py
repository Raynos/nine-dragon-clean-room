"""Original generic periodic aged workshop steel material, no source photos or identifiers."""
from pathlib import Path
import numpy as np,json,hashlib
from PIL import Image
P=Path(__file__).parent;N=768;u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
def noise(seed,xn,yn):
 g=np.random.default_rng(seed).random((yn,xn));x=u*xn;y=v*yn;i=x.astype(int);j=y.astype(int);a=x-i;b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
 return (1-b)*((1-a)*g[j%yn,i%xn]+a*g[j%yn,(i+1)%xn])+b*((1-a)*g[(j+1)%yn,i%xn]+a*g[(j+1)%yn,(i+1)%xn])
def sm(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def mix(a,b,x):return np.asarray(a)*(1-x[...,None])+np.asarray(b)*x[...,None]
def sRGB(x):return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,0)**(1/2.4)-.055)
def lin(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def png(a,name): Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(P/name,optimize=True)
macro=noise(730,5,4);mid=noise(731,16,13);grain=noise(732,81,73);fine=noise(733,210,199);streak=noise(734,57,8);brush=noise(735,13,179);scr0=noise(736,151,5);paintLoss=sm(.57,.76,.40*macro+.42*mid+.18*grain)
# Coherent old oil patina and oxidized paint chips at several physical scales. Sparse long abrasion streaks.
island=sm(.52,.75,.5*mid+.26*grain+.24*fine)*paintLoss;chip=sm(.68,.84,grain*.6+fine*.4)*sm(.42,.72,paintLoss)
hairline=(1-sm(.022,.064,np.abs(np.sin(u*2*np.pi*29+.32*np.sin(v*2*np.pi*3)))))*sm(.48,.76,streak)*sm(.44,.69,scr0)
grime=sm(.47,.77,.46*macro+.30*streak+.24*brush)*(.40+.60*mid)
emerging=np.clip(.62*island+.85*chip+.44*hairline,0,.88)
substrate=lin(np.array([.24,.20,.16]));rust=lin(np.array([.37,.20,.10]));black=lin(np.array([.10,.115,.10]))
metal=np.clip(.16+.46*emerging-.15*grime,.04,.66);rough=np.clip(.61+.20*grime+.14*island+.055*grain-.12*hairline,.54,.94)
heightMM=.09*grain+.07*fine+.07*brush+.18*island-.20*emerging-.045*hairline
# One texture spans about 0.6 metre on the surface; derivatives in physical metres.
dhx=(np.roll(heightMM,-1,1)-np.roll(heightMM,1,1))/1000/(2*.6/N);dhy=(np.roll(heightMM,-1,0)-np.roll(heightMM,1,0))/1000/(2*.6/N)
n=np.stack([-dhx,-dhy,np.ones_like(dhx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
png(n*.5+.5,'aged-painted-steel-normal-linear.png');png(np.stack([np.ones_like(rough),rough,metal],-1),'aged-painted-steel-metallic-roughness-linear.png')
materials=[]
for label,c in [('oxide-teal',np.array([.25,.36,.31])),('muted-petrol-blue',np.array([.22,.30,.36]))]:
 base=lin(c)[None,None,:]*(.69+.54*macro+.14*mid+.08*fine)[...,None]
 raw=mix(substrate,rust,sm(.35,.73,mid));base=mix(base,raw,emerging)
 base=mix(base,black,grime*.40);base=np.clip(base,.005,.8)
 name='aged-painted-steel-'+label+'-basecolor-srgb.png';png(sRGB(base),name);materials.append({'basecolor':name,'normal':'aged-painted-steel-normal-linear.png','metallicRoughness':'aged-painted-steel-metallic-roughness-linear.png','worldRepeatMeters':[.6,.6]})
J={'scope':'Original generic periodic painted steel surface variants, no source art or source data. Standalone texture materials only, zero models, actual scene integration untested.','resolution':[N,N],'roughnessRange':[float(rough.min()),float(rough.max())],'metallicRange':[float(metal.min()),float(metal.max())],'normalOutwardMin':float(n[...,2].min()),'materials':materials}
(P/'material-manifest.json').write_text(json.dumps(J,indent=2)+'\n')
