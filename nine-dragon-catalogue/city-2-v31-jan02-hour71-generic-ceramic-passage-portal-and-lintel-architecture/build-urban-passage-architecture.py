from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models';O.mkdir(exist_ok=True)
# Original authored periodic glaze textures: hand-fired hue drift, dark recessed joints,
# milled edges and small crazing. No external textures.
def glazed(name,colour,cols,rows,rough,seed):
 r=np.random.default_rng(seed);N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N*cols;yy=y/N*rows
 u=xx%1;v=yy%1;i=np.floor(xx).astype(int);j=np.floor(yy).astype(int)
 cell=r.uniform(.88,1.10,(rows,cols))[j,i];edge=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));h=np.clip((edge-.008)/.032,0,1);h=h*h*(3-2*h)
 fine=.010*r.normal(size=(N,N));flow=.5+.5*np.sin(x*.04+y*.08+np.sin(y*.09))
 def periodic(n,seed):
  q=np.random.default_rng(seed).uniform(0,1,(n,n));gx=x/N*n;gy=y/N*n;ii=np.floor(gx).astype(int);jj=np.floor(gy).astype(int);a=gx-ii;b=gy-jj;a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (1-b)*((1-a)*q[jj%n,ii%n]+a*q[jj%n,(ii+1)%n])+b*((1-a)*q[(jj+1)%n,ii%n]+a*q[(jj+1)%n,(ii+1)%n])
 weather=.65*periodic(3,seed+71)+.35*periodic(9,seed+82)
 worn=np.clip((weather-.36)*2.8,0,1);wear=np.clip(.45+.25*np.sin(x*.17+y*.12)+.3*np.sin(y*.03-x*.13),0,1)
 base=np.array(colour);grout=base*.61+np.array([.105,.098,.079])
 finish=base*cell[...,None]*(.94+.06*flow[...,None]+fine[...,None])
 # Broad shallow mineral patina over glazed tile, restrained at mortar and varied by
 # tile. Grout shares body pigment so distant repeated lines do not become black wire.
 finish=finish*(.81+.19*(1-worn[...,None]))+np.array([.07,.055,.037])*worn[...,None]*.26
 rgb=grout+(finish-grout)*h[...,None]
 rgb*=1-.055*wear[...,None]*(1-h[...,None])
 height=.044*h+fine*.13;dy,dx=np.gradient(height);normal=np.stack([-dx*2,-dy*2,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 def png(z):
  b=io.BytesIO();Image.fromarray(np.clip(np.rint(z*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
 Mats[name]={'base':colour,'rough':rough,'metal':0,'textures':(png(rgb),png(.5+.5*normal))}
glazed('deep_jade_glazed_ceramic',[.225,.39,.33],4,4,.50,1231)
glazed('ivory_aged_wall_ceramic',[.68,.625,.505],4,4,.59,1238)
glazed('oxblood_glazed_ceramic',[.365,.15,.098],6,4,.53,1239)
glazed('petrol_aged_ceramic',[.26,.40,.355],4,3,.54,1250)
glazed('soft_jade_weathered_ceramic',[.255,.408,.35],4,4,.53,1233)
glazed('ochre_ivory_weathered_ceramic',[.655,.605,.512],4,4,.62,1241)
mat('dark_weathered_mineral',[.25,.285,.258],'ceramic',.82)
mat('warm_limestone',[.54,.435,.305],'ceramic',.82)
mat('aged_ochre_stone',[.43,.32,.205],'ceramic',.80)
mat('antique_brass',[.54,.37,.15],'metal',.49,.62)
mat('dark_green_iron',[.17,.25,.215],'metal',.58,.55)
mat('deep_oxide_enamel',[.37,.115,.059],'enamel',.49)
mat('smoked_steel',[.15,.18,.168],'metal',.62,.5)
models=[];allparts={}
def maker():
 q=Mesh();parts=[]
 def box(m,lo,hi,be=.012,role=None):
  lo=np.array(lo,dtype=float);hi=np.array(hi,dtype=float);q.box(m,lo,hi,be);parts.append({'role':role,'material':m,'minimum':lo.tolist(),'maximum':hi.tolist()})
 return q,parts,box
def finish(q,parts,name,desc):
 for i,a in enumerate(parts):
  for b in parts[i+1:]:
   lo=np.maximum(a['minimum'],b['minimum']);hi=np.minimum(a['maximum'],b['maximum'])
   assert ((hi-lo)<=1e-8).any(),(a,b)
 result=q.export(O/(name+'.glb'),desc);result.update(designFamily=name,closedDisjointComponents=len(parts));models.append(result);allparts[name]=parts
# Four-layer, 10 m generic ceramic station wall run. The structural substrate is never exposed to
# the corridor; separately closed trim and tile-field components sit inside a 0.3 m envelope.
q,parts,b=maker()
# x front .294, back .006. y strata 0/.8/2.6/2.9/4.9; local z length 10
def span(role,m,x0,x1,y0,y1,z0=.007,z1=9.993,be=.009):
 b(m,[x0,y0,z0],[x1,y1,z1],be,role)
# Backing planes and base plinth.
span('kerb','dark_weathered_mineral',.008,.214,.008,.792)
span('kerb','dark_weathered_mineral',.216,.292,.012,.205,be=.015)
span('kerb','aged_ochre_stone',.216,.277,.209,.682,be=.013)
span('kerb','antique_brass',.216,.29,.686,.725,be=.009)
span('kerb','dark_weathered_mineral',.216,.292,.729,.792,be=.012)
# Deep glazed ceramic field, dark-green tiled pilasters every 2.5m with muted brass center line.
span('lower','dark_weathered_mineral',.006,.214,.809,2.592)
for j in range(4):
 z0=j*2.5+.012;z1=(j+1)*2.5-.091
 span('lower','deep_jade_glazed_ceramic' if j%3!=2 else 'soft_jade_weathered_ceramic',.216,.289,.815,2.589,z0,z1,be=.009)
 if j!=3:
  span('lower','petrol_aged_ceramic',.216,.292,.815,2.589,z1+.003,z1+.052,be=.006)
  span('lower','antique_brass',.216,.288,.815,2.589,z1+.056,z1+.080,be=.005)
# The original continuous belt becomes three rich material layers with slim metallic lip.
span('band','dark_green_iron',.006,.205,2.608,2.892)
span('band','aged_ochre_stone',.207,.287,2.61,2.656,be=.01)
span('band','antique_brass',.207,.294,2.66,2.692,be=.007)
span('band','oxblood_glazed_ceramic',.207,.285,2.696,2.811,be=.013)
span('band','petrol_aged_ceramic',.207,.288,2.815,2.866,be=.011)
span('band','antique_brass',.207,.29,2.870,2.889,be=.004)
# Ivory ceramic upper zone with aligned aged turquoise accent pilasters and restrained bottom crown.
span('upper','warm_limestone',.006,.211,2.908,4.892)
span('upper','dark_green_iron',.213,.284,2.91,2.965,be=.012)
for j in range(4):
 z0=j*2.5+.012;z1=(j+1)*2.5-.091
 span('upper','ivory_aged_wall_ceramic' if j%3!=1 else 'ochre_ivory_weathered_ceramic',.213,.283,2.969,4.888,z0,z1,be=.008)
 if j!=3:
  span('upper','petrol_aged_ceramic',.213,.285,2.969,4.888,z1+.003,z1+.080,be=.007)
finish(q,parts,'heritage-ceramic-station-wall-run','Historic warm and jade glazed ceramic transit corridor wall, stepped mineral dado and weathered oxblood accent belt. Four neutral layer sections for modular fit.')
# Monumental transit portal. Local generic clear aperture 6.6m, outer width 9m.
# Shape is deliberately retained as open gate: no panel or invented signage in the opening.
q,parts,b=maker()
def jbox(role,m,x0,x1,y0,y1,z0,z1,be=.014):b(m,[x0,y0,z0],[x1,y1,z1],be,role)
for s in (-1,1):
 role='jamb-left' if s<0 else 'jamb-right'
 def jb(m,a,c,y0,y1,z0,z1,be=.014):
  xx=sorted([s*a,s*c]);jbox(role,m,*xx,y0,y1,z0,z1,be)
 # Continuous stone core, front layered faces inside stock box envelope.
 jb('warm_limestone',3.324,4.276,.018,6.167,-.162,.269,.022)
 jb('dark_weathered_mineral',3.322,4.277,.025,.47,-.27,-.167,.025)
 jb('aged_ochre_stone',3.337,4.264,.476,.67,-.261,-.167,.018)
 jb('dark_green_iron',3.348,4.253,.676,.765,-.27,-.167,.012)
 # Narrow recesses on the monumental front emphasise vertical weight.
 jb('aged_ochre_stone',3.342,3.437,.774,5.56,-.254,-.167,.013)
 jb('aged_ochre_stone',4.160,4.258,.774,5.56,-.254,-.167,.013)
 jb('petrol_aged_ceramic',3.453,4.145,.790,5.535,-.245,-.167,.013)
 jb('antique_brass',3.455,4.143,5.563,5.645,-.264,-.167,.011)
 jb('warm_limestone',3.329,4.271,5.649,5.976,-.269,-.167,.020)
 jb('dark_green_iron',3.338,4.265,5.982,6.159,-.26,-.167,.015)
# Main lintel, housing the original protected sign (not included).
jbox('lintel','deep_oxide_enamel',-3.277,3.277,4.423,6.177,-.154,.271,.021)
jbox('lintel','dark_green_iron',-3.266,3.266,4.435,4.62,-.265,-.160,.020)
jbox('lintel','antique_brass',-3.259,3.259,4.628,4.682,-.27,-.160,.012)
jbox('lintel','deep_oxide_enamel',-3.257,3.257,4.689,5.81,-.248,-.160,.016)
jbox('lintel','oxblood_glazed_ceramic',-3.262,3.262,5.818,6.00,-.255,-.16,.013)
jbox('lintel','antique_brass',-3.264,3.264,6.008,6.175,-.27,-.16,.018)
# Cornice: stepped broad roof lip, same original volume.
jbox('cornice','dark_green_iron',-4.463,4.463,6.216,6.298,-.459,.266,.019)
jbox('cornice','aged_ochre_stone',-4.456,4.456,6.302,6.440,-.467,.268,.022)
jbox('cornice','antique_brass',-4.446,4.446,6.445,6.528,-.462,.267,.018)
finish(q,parts,'monumental-mineral-transit-portal','Historic monumental transit portal, carved stone jambs, inset glazed ceramic, oxblood lintel and stepped brass cornice. Open passage; original signage not included.')
# Generic lintel 6.6m x .34m x .36m. Existing lamp diffuser sits independently below.
q,parts,b=maker()
def bb(m,x0,x1,y0,y1,z0,z1,be=.009):b(m,[x0,y0,z0],[x1,y1,z1],be,'structural-beam')
bb('warm_limestone',-3.278,3.278,.14,.328,-.168,.168,.009)
bb('dark_green_iron',-3.278,3.278,.073,.134,-.167,.167,.010)
bb('antique_brass',-3.271,3.271,.039,.068,-.156,.156,.008)
# Additional rib sections in the lower optical shadow of the beam but above original lamp.
for j in range(6):
 a=-3.265+j*1.09
 bb('smoked_steel',a+.012,a+1.068,.009,.035,-.145,.145,.006)
finish(q,parts,'ribbed-heritage-station-ceiling-lintel','Historic mineral overhead beam with dark iron lower channel, brass rib and segmented recessed underside. Original lamp independent.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three distinct source-neutral historical urban corridor architectural model families, opaque closed components. No source identifiers, original windows, lamps, signs, placement table or collision.','models':models},indent=2)+'\n')
(D/'component-envelopes.json').write_text(json.dumps({'scope':'Source-neutral author component local bounds and profile roles','models':allparts},indent=2)+'\n')
print([(x['file'],x['triangles'],x['closedDisjointComponents'],x['bytes']) for x in models])
