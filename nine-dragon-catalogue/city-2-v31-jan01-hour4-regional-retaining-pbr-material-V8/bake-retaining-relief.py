"""Generic regional macro retaining relief — physically dimensioned height, linear normal/roughness and standard basecolor."""
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(__file__).parent;N,M=1024,512
u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(M)+.5)/M);X=u*216;Y=v*111.6
def sm(a,b,x):z=np.clip((x-a)/(b-a),0,1);return z*z*(3-2*z)
def interval(x,a,b,e=.035):return sm(a-e,a+e,x)*(1-sm(b-e,b+e,x))
def blend(a,b,w):return a*(1-w[...,None])+np.asarray(b)*w[...,None]
def noise(seed,fx,fy):
 g=np.random.default_rng(seed).random((fy,fx));xx=u*fx;yy=v*fy;i=np.floor(xx).astype(int);j=np.floor(yy).astype(int);dx=xx-i;dy=yy-j;dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy);a=g[j%fy,i%fx];b=g[j%fy,(i+1)%fx];c=g[(j+1)%fy,i%fx];d=g[(j+1)%fy,(i+1)%fx];return (1-dy)*((1-dx)*a+dx*b)+dy*((1-dx)*c+dx*d)
macro=noise(921,5,4);terrain=noise(922,8,6);meso=noise(923,24,20);rough=noise(924,51,37);grain=noise(925,173,121);streak=noise(926,105,12);mineral=noise(927,14,9)
# 4 broad physically coherent construction regimes. Long repetition period 216x111.6m.
# Macro regions not arbitrary hues: pale calcium-bearing aggregate, brown fractured stone, muted
# repaired cast concrete, and dark older wet iron-bearing terrace wall.
tier=np.floor(Y/9.3).astype(int)%12;ty=(Y/9.3)%1;bay=np.floor(X/27).astype(int)%8;bx=(X/27)%1
regions=np.array([
 [0,0,0,1,1,1,2,2],[0,0,0,1,1,1,2,2],[3,3,0,0,1,1,2,2],
 [3,3,3,0,0,2,2,2],[3,3,3,0,0,2,2,1],[3,3,0,0,0,2,1,1],
 [0,0,2,2,2,0,1,1],[0,0,2,2,2,0,1,1],[0,1,1,2,2,3,3,3],
 [2,1,1,1,2,3,3,3],[2,2,1,1,1,3,3,0],[2,2,0,0,1,1,0,0]
],dtype=int)
regTable=regions;regions=regTable[tier,bay]
# Smooth only a short weathered edge near macro repair seams; broad region identities retained.
xside=np.where(bx<.5,-1,1);yside=np.where(ty<.5,-1,1);sx=(1-sm(0,.075,np.minimum(bx,1-bx)))*.5;sy=(1-sm(0,.09,np.minimum(ty,1-ty)))*.5
regionalNeighbors=[regTable[tier,bay],regTable[tier,(bay+xside)%8],regTable[(tier+yside)%12,bay],regTable[(tier+yside)%12,(bay+xside)%8]];regionalWeights=[(1-sx)*(1-sy),sx*(1-sy),(1-sx)*sy,sx*sy]
def byRegion(values):
 vals=np.asarray(values);return sum(vals[r]*w[...,None] for r,w in zip(regionalNeighbors,regionalWeights)) if vals.ndim>1 else sum(vals[r]*w for r,w in zip(regionalNeighbors,regionalWeights))
pal=np.array([[.44,.36,.25],[.32,.225,.13],[.265,.31,.28],[.205,.225,.185]])
body=byRegion(pal)*(.65+.36*macro+.32*meso+.14*rough+.055*grain)[...,None]
# Cross-district macro engineering cadence changes by regime, not every facade the same.
# Some existing original retaining zones show stone beds, another cast-concrete tie-bay form, a
# third heavy collector beam, and another retains irregular largely bare old rock.
long=(Y/18.6)%1;largeX=(X/54)%1;natural=byRegion([0,1,0,1]);engineered=byRegion([1,0,1,0])
phase=(v*14+.55*(terrain-.5)+.37*np.sin(u*2*np.pi*3))%1
rockLedge=interval(phase,.80,.96,.07);rockVoid=interval(phase,.12,.26,.10)*sm(.37,.83,rough)
body*= (1-.34*rockVoid*natural+.28*rockLedge*natural)[...,None]
cap=interval(ty,.79,.94,.025);under=interval(ty,.62,.77,.030);foot=interval(ty,.025,.18,.030)
beamStrength=byRegion([.92,.18,.82,.26])
# In dark old zones use one deeper coarse repair tier every other original source tier, not repeated.
beamStrength=np.where(tier%2==0,beamStrength+byRegion([0,0,0,.40]),beamStrength)
body=blend(body,np.array([.53,.44,.31])*(.78+.34*rough)[...,None],cap*beamStrength)
body=blend(body,np.array([.17,.21,.18])*(.85+.30*meso)[...,None],foot*(.55+.26*beamStrength))
body*= (1-.46*under*beamStrength)[...,None]
# Wider selective collector ribs only on actual engineered macro regimes.
ribphase=((X+(tier%2)*6.75)/27)%1;rd=np.minimum(ribphase,1-ribphase)
rib=(1-sm(.05,.092,rd))*interval(ty,.15,.81,.05)*beamStrength
ribside=sm(.06,.09,rd)*(1-sm(.11,.17,rd))*interval(ty,.14,.81,.07)*beamStrength
body=blend(body,np.array([.43,.40,.31])*(.82+.32*meso)[...,None],rib)
body*= (1-.30*ribside)[...,None]
# Large sparse cast slab seam and rough broken limestone joints, without any false doors/windows.
jointphase=((X+(tier%2)*2.7)/5.4)%1;joint=1-sm(.018,.056,np.minimum(jointphase,1-jointphase));j=joint*interval(ty,.17,.60,.075)*byRegion([.72,.72,.20,.72])
body*= (1-.28*j)[...,None]
# Uneven repair patches and exposed aggregate coherent across several source lots.
patch=sm(.53,.77,terrain*.55+rough*.45)*interval(ty,.16,.68,.11)*byRegion([.28,.28,.28,.62])
body=blend(body,np.array([.28,.30,.25])*(.65+.42*rough)[...,None],patch)
runs=sm(.50,.84,streak)*(.35+.65*under+.25*rockVoid)
body*= (1-.54*runs)[...,None]
lichen=sm(.49,.76,macro*.4+mineral*.6)*(.52*rockLedge+.38*foot)*byRegion([.48,.48,.48,.87])
body=blend(body,np.array([.15,.225,.115]),np.clip(lichen,0,.62))

# Physical macro relief in metres; 0.2-.45m height steps across broad infrastructure ledges.
# Albedo and relief share authored generic regime/silhouette fields, not pixel-derived luminance.
height=(.06*(macro-.5)+.045*(meso-.5)+.025*(rough-.5)+.015*(grain-.5)+
 .29*rockLedge*natural-.18*rockVoid*natural+
 .39*cap*beamStrength-.13*under*beamStrength+.12*foot*beamStrength+
 .27*rib-.062*ribside-.045*j+.018*patch)
# Periodic whole texture derivatives in metre units; exact underlying geometry remains untouched.
hx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*216/N)
hy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*111.6/M)
n=np.stack([-hx,-hy,np.ones((M,N))],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
roughness=byRegion([.77,.87,.69,.84])+.10*(rough-.5)+.09*lichen-.10*runs
roughness=np.clip(roughness,.55,.94)
nr=np.concatenate([np.round((n*.5+.5)*255).astype('u1'),np.round(roughness[...,None]*255).astype('u1')],2)
# GPU raw bottom-first convention matches UV y increasing world-up; PNG standard top-first.
(P/'retaining-normal-roughness.rgba8').write_bytes(nr.tobytes());Image.fromarray(nr[::-1]).save(P/'retaining-normal-roughness.png',optimize=True)
rgb8=nr[:,:,:3];Image.fromarray(rgb8[::-1]).save(P/'retaining-normal-linear.png',optimize=True)
Image.fromarray(nr[:,:,3][::-1]).save(P/'retaining-roughness-linear.png',optimize=True)
hh=np.round(np.clip((height+.25)/1.1,0,1)*65535).astype('u2');Image.fromarray(hh[::-1]).save(P/'retaining-height-16bit.png',optimize=True)
body=np.clip(body,.028,.65);sRGB=lambda a:np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
base=np.round(np.clip(sRGB(body),0,1)*255).astype('u1');Image.fromarray(base[::-1]).save(P/'retaining-basecolor-srgb.png',optimize=True)
# Renderer-neutral Lambert material QA, not a game/city source frame.
ld=np.array([-.32,.55,.775]);ld/=np.linalg.norm(ld);lambert=np.maximum(n@ld,0)
shade=np.round(np.clip(sRGB(body*(.25+.75*lambert[...,None])),0,1)*255).astype('u1')
Image.fromarray(shade[::-1]).save(P/'retaining-relief-lambert-qa.png',optimize=True)
import json,hashlib
d={'scope':'Original generic macro retaining material, physically dimensioned synthetic height -> tangent normal/roughness. Texture QA only; no native source acceptance, geometry, gameplay or model count. Basecolor is sRGB; normal RGB/roughness A/height are linear.','dimensions':[N,M],'worldRepeatM':[216,111.6],'heightMetersMinMax':[float(height.min()),float(height.max())],'heightMetersP05P50P95':[float(x) for x in np.quantile(height,[.05,.5,.95])],'sourceNormalZP01Min':[float(np.quantile(n[:,:,2],.01)),float(n[:,:,2].min())],'normalRoughnessRawBytes':nr.nbytes,'roughnessMinMax':[float(roughness.min()),float(roughness.max())], 'packedLinearRGBA8SHA256':hashlib.sha256(nr.tobytes()).hexdigest(),'normalOrientation':'Tangent RGB = +horizontal u, +world-up v, +surface outward. Renormalize sampled normals before lighting; roughness alpha; raw bottom-first, PNG top-first.','approxHeight16bitDecode':'h metres = normalized16*1.1 - .25'}
(P/'texture-preflight.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))
