"""Source-independent historic noodle stall architectural fixtures. Materials and meshes generated from first principles, no external asset inputs."""
from pathlib import Path
from io import BytesIO
import math,json,hashlib
import numpy as np
from PIL import Image
from mesh_common import Mesh,Mats
D=Path(__file__).resolve().parent; O=D/'models'; O.mkdir(exist_ok=True)
# Ceramic tile has kiln variation within each tile, irregular hairline cracks, slightly eased glaze edges, discoloration in joints, and low-frequency steam soot.
def tex(name,base,seed,rough,metal=0,kind='tile',columns=24,rows=24):
 n=384 if kind=='tile' else 192;y,x=np.mgrid[:n,:n]/n; r=np.random.default_rng(seed)
 def no(nx,ny,s):
  a=np.random.default_rng(s).random((ny,nx));u=x*nx;v=y*ny;i=u.astype(int);j=v.astype(int);s0=u-i;t=v-j;s0=s0*s0*(3-2*s0);t=t*t*(3-2*t);return(1-t)*((1-s0)*a[j%ny,i%nx]+s0*a[j%ny,(i+1)%nx])+t*((1-s0)*a[(j+1)%ny,i%nx]+s0*a[(j+1)%ny,(i+1)%nx])
 grain=no(11,7,seed+1);low=no(3,4,seed+2);fine=no(68,73,seed+3);flow=no(16,4,seed+4);rgb=np.zeros((n,n,3));h=np.zeros((n,n))
 if kind=='tile':
  cols=columns; tx=(x*cols)%1;ty=(y*rows)%1;sep=np.minimum(np.minimum(tx,1-tx),np.minimum(ty,1-ty));t=np.clip((sep-.009)/.032,0,1);t=t*t*(3-2*t);tone=r.uniform(.90,1.06,(rows,cols))[(y*rows).astype(int),(x*cols).astype(int)]
  glaze=np.array(base)[None,None,:]*(tone*(.98+.07*(grain-.5)+.035*(fine-.5)))[...,None]
  # Discontinuous run-off and tiny worn edges, no overly bold tile-to-tile rainbow pattern.
  grime=np.clip((.46*low+.34*flow+.20*fine-.39)*2.1,0,.68)*(0.60+.40*np.maximum(0,1-y));glaze*=1-grime[...,None]*np.array([.24,.37,.43]);joint=(np.array(base)*.72+np.array([.05,.035,.015]))*(.91+.17*grain+.05*fine)[...,None]
  rgb=joint*(1-t[...,None])+glaze*t[...,None];h=.21*t+.028*fine+.018*grain
 elif kind=='wood':
  flow=no(3,57,seed+4);streak=no(4,99,seed+5);rgb=np.array(base)*(.91+.25*(flow-.5)+.11*(streak-.5)+.11*(low-.5))[...,None];h=.1*flow+.045*streak
 elif kind=='steel':
  sc=no(7,91,seed+4);oxide=np.clip((grain*.55+low*.3+fine*.15-.58)*3,0,.55);rgb=np.array(base)*(.86+.21*(sc-.5)+.09*(fine-.5)-.25*oxide)[...,None]+oxide[...,None]*np.array([.085,.015,-.02]);h=.04*sc+.025*fine-.11*oxide
 else:
  rgb=np.array(base)*(.83+.21*grain+.12*(fine-.5)+.12*(low-.5))[...,None];h=.04*grain+.04*fine
 dy,dx=np.gradient(h);nn=np.stack([-dx*.65,-dy*.65,np.ones_like(dx)],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 def png(z): f=BytesIO();Image.fromarray(np.rint(np.clip(z,0,1)*255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
 Mats[name]={'base':base,'rough':rough,'metal':metal,'textures':(png(rgb),png(nn*.5+.5))}
tex('warm_ivory_steam_glazed_ceramic',[.83,.77,.63],103,.54,columns=26,rows=25);tex('muted_oxide_green_glazed_ceramic',[.23,.41,.33],104,.52,columns=26,rows=25);tex('tea_brown_ceramic_trim',[.37,.19,.11],105,.48,columns=20,rows=18);tex('mineral_shadow_joints',[.29,.30,.25],107,.90,kind='mineral');tex('brown_ash_work_shelf',[.34,.23,.13],108,.78,kind='wood');tex('darkened_brushed_steel',[.34,.38,.37],109,.51,.7,kind='steel');tex('stove_white_glazed_ceramic',[.73,.70,.59],110,.55,columns=20,rows=6);tex('celadon_counter_glaze',[.20,.38,.29],111,.52,columns=20,rows=6);tex('counter_cream_coping',[.82,.77,.65],112,.51,columns=20,rows=6);tex('counter_brown_trim',[.39,.21,.12],113,.51,columns=20,rows=6);tex('shelf_bracket_oxide_steel',[.25,.26,.24],114,.70,.65,kind='steel')
rows=[]
def exp(q,f,name,role,desc):
 # Non-repeating UV atlas across each real full ceramic frontage rather than repeated high-contrast tiles.
 # Every positive-Z face uses the same coordinate origin; patterns continue across visible courses.
 w={'wall-lining':3.31,'customer-counter':3.15,'preparation-counter':3.6}.get(role);h={'wall-lining':3.2,'customer-counter':.87,'preparation-counter':.85}.get(role)
 if w:
  for key,(P,Nm,UV) in q.parts.items():
   if key in ('mineral_shadow_joints','darkened_brushed_steel','brown_ash_work_shelf'):continue
   for i,(p,n) in enumerate(zip(P,Nm)):
    if abs(n[2])>.55:UV[i]=[p[0]/w+.5,p[1]/h]
 m=q.export(O/f,name);m.update(role=role,description=desc);rows.append(m)
# Partition with ceramic relief fields and two narrow horizontal edging bands. Backing is a complete closed module, tile/cladding surfaces are solid inset, open shop route not blocked.
q=Mesh();W,H,T=3.31,3.2,.07
q.box('mineral_shadow_joints',[-W/2,0,-T/2],[W/2,H,T/2-.010],.001)
for y0,y1,m in [(0,.79,'muted_oxide_green_glazed_ceramic'),(.794,.845,'tea_brown_ceramic_trim'),(.849,2.965,'warm_ivory_steam_glazed_ceramic'),(2.969,3.012,'tea_brown_ceramic_trim'),(3.016,H,'warm_ivory_steam_glazed_ceramic')]:
 # Broad coherent color geometry, actual eased edge. Separate inset course panel face.
 q.box(m,[-W/2+.002,y0+.001,T/2-.008],[W/2-.002,y1-.001,T/2],.0015)
 # Base mold remains within physical partition depth.
q.box('darkened_brushed_steel',[-W/2+.004,.012,T/2-.0085],[W/2-.004,.043,T/2-.002],.0007)
exp(q,'aged-celadon-dado-hygienic-shop-wall-lining.glb','Aged celadon dado and steam-glazed ceramic shop partition','wall-lining','Complete closed 3.31 m partition substrate with real layered cladding and high-quality repeating glazed tiles, tea-brown tile coping and restrained dark steel skirting. Front +Z.')
# Customer counter: 3.15m long body, steel shadow kick (distinct inset base, not countertop), broad dark celadon ceramic with narrow brown edging. Caps for standalone model; separately preserve existing worn stainless top in receiving.
q=Mesh();W,H,T=3.15,.87,.59
q.box('mineral_shadow_joints',[-W/2,0,-T/2],[W/2,H,T/2-.009],.0014)
for y0,y1,m in [(0,.045,'darkened_brushed_steel'),(.049,.108,'counter_brown_trim'),(.113,.764,'celadon_counter_glaze'),(.769,.827,'counter_brown_trim'),(.831,.87,'counter_cream_coping')]:
 q.box(m,[-W/2+.002,y0+.001,T/2-.008],[W/2-.002,y1-.001,T/2],.0014)
# Closed narrow return strips each side, with coordinated tile field.
for s in [-1,1]:
 lo=[s*(W/2-.007),.05,-T/2+.005];hi=[s*W/2,.825,T/2-.012];lo[0],hi[0]=sorted((lo[0],hi[0]));q.box('celadon_counter_glaze',lo,hi,.001)
exp(q,'celadon-tiled-street-eating-counter-base.glb','Celadon tiled customer counter with shadow kick','customer-counter','Complete long ceramic-clad counter body with steel lower rail, tea-brown ceramic border and white glazed top-edge course. Intended below existing independent worktop, not a replacement for equipment or seating.')
# Full three level loaded shelf board bank. No pots or dishes included, fixture ownership stays independent. Solid ash boards with folded steel noses contact the original supports.
q=Mesh();W,dep,th=3.95,.3,.03
for y in [0,.45,.9]:
 q.box('brown_ash_work_shelf',[-W/2,y-th,-dep/2],[W/2,y,dep/2-.007],.001)
 q.box('darkened_brushed_steel',[-W/2+.002,y-th+.002,dep/2-.006],[W/2-.002,y-.001,dep/2],.0008)
 # Complete model ships with the dark original-style angled supports. Receiving existing sites may substitute only marked shelf boards and retain all source-owned brackets.
 for x in [-W/2+.25,-W/2+1.45,-W/2+2.65,-W/2+3.85]:
  q.rod('shelf_bracket_oxide_steel',[x,y-.23,-dep/2+.02],[x,y-th-.003,dep/2-.04],.008,8)
  q.box('shelf_bracket_oxide_steel',[x-.015,y-.243,-dep/2+.005],[x+.015,y-.211,-dep/2+.018],.001)
  q.box('shelf_bracket_oxide_steel',[x-.012,y-th-.010,dep/2-.052],[x+.012,y-th-.002,dep/2-.025],.001)
exp(q,'three-tier-long-ash-and-steel-kitchen-shelf-bank.glb','Three-tier long kitchen shelf bank with folded steel nosing','shelf-bank','Three separate complete full-length 3.95 m work shelves, reinforced steel nose and aged ash surfaces. Complete ash and steel support assembly; source-owned loose goods, supports or emissive fixtures may be held independently when fitting only shelf boards.')
# Cooking prep furniture with pale cream tile front, brick-brown lower stripe, celadon upper course and recessed lower edge. Top steel is a separate held role in fitted source.
q=Mesh();W,H,T=3.60,.85,.69
q.box('mineral_shadow_joints',[-W/2,0,-T/2],[W/2,H,T/2-.009],.0013)
for y0,y1,m in [(0,.071,'darkened_brushed_steel'),(.075,.128,'counter_brown_trim'),(.132,.706,'stove_white_glazed_ceramic'),(.710,.758,'celadon_counter_glaze'),(.762,H,'counter_cream_coping')]:q.box(m,[-W/2+.002,y0+.001,T/2-.008],[W/2-.002,y1-.001,T/2],.0013)
exp(q,'glazed-ceramic-three-burner-preparation-counter-base.glb','Glazed ceramic preparation counter base','preparation-counter','Full closed preparation block with high quality pale glazed body, celadon coping, steel toe and brown accent course. Existing pots and top retain separate identity.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Four original distinct source-neutral historic kitchen architectural fixture design families with closed local meshes and embedded PBR; no original game data or activation.', 'models':rows},indent=2)+'\n');print([(m['role'],m['triangles'],m['bytes'])for m in rows])
