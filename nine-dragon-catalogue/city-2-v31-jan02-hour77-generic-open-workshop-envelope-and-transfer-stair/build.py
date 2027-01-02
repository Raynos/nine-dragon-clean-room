"""Source-neutral historic infrastructure: three representative closed, weathered
structural assemblies. Local coordinates in meters, +Y up; no game data."""
from pathlib import Path
import os,json,math,hashlib
import numpy as np
from mesh_common import Mesh,Mats
D=Path(__file__).resolve().parent;O=Path(os.getenv('MODEL_OUTPUT',D/'models'));O.mkdir(exist_ok=True,parents=True)
from PIL import Image
from io import BytesIO
def mat(name,base,seed,rough,metal):
 n=192;y,x=np.mgrid[:n,:n]/n
 def noise(nx,ny,seed):
  a=np.random.default_rng(seed).random((ny,nx));u=x*nx;v=y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
  return (1-t)*((1-s)*a[j%ny,i%nx]+s*a[j%ny,(i+1)%nx])+t*((1-s)*a[(j+1)%ny,i%nx]+s*a[(j+1)%ny,(i+1)%nx])
 big=noise(5,7,seed+1);mid=noise(22,19,seed+2);p=noise(91,78,seed+3);streak=noise(12,42,seed+4)
 oxide=np.clip((big*.65+mid*.35-.55)*3.7,0,1);pits=np.clip((p-.7)*4,0,1)
 r=np.array(base)[None,None,:]*(.89+.23*(big-.5)+.11*(mid-.5)-.23*oxide-.12*pits)[...,None]
 r+=oxide[...,None]*[.055,.012,-.015];h=.06*p+.08*mid+.035*streak-.12*pits-.05*oxide;dy,dx=np.gradient(h);nn=np.stack([-dx*2.5,-dy*2.5,np.ones_like(dx)],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 def ptex(z):b=BytesIO();Image.fromarray(np.rint(np.clip(z,0,1)*255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
 Mats[name]={'base':base,'rough':rough,'metal':metal,'textures':(ptex(r),ptex(nn*.5+.5))}
mat('faded_oxide_red_steel',[.52,.19,.10],181,.82,.63);mat('blue_black_forged_steel',[.26,.29,.30],182,.74,.79);mat('rusted_sleeve_bronze',[.37,.28,.17],184,.77,.7);mat('old_warm_steel_endcaps',[.33,.31,.27],186,.7,.77)
# Mineral and tile finishes are coherent broad local architecture, not flat swatches.
mat('mottled_old_limestone',[.68,.56,.39],301,.93,0);mat('weathered_cream_tile',[.58,.65,.61],311,.86,0);mat('sage_glazed_iron_trim',[.23,.39,.42],321,.75,.30);mat('warm_ochre_door_trim',[.43,.30,.16],331,.75,.28);mat('oxidised_green_corrugated_sheet',[.30,.36,.32],341,.82,.39);mat('worn_dark_steel_floor',[.30,.28,.24],351,.88,.49);mat('old_iron_vent_louvers',[.24,.29,.28],361,.79,.45);mat('hot_cast_steel_edge',[.58,.40,.19],371,.69,.58);mat('moist_grey_stair_tread',[.47,.46,.36],381,.92,.0)
# Add old grouted tile pattern to the embedded base/normal texture using
# exact repeat-safe seams; broad coherent stain stays visible behind it.
def tiled():
 m=Mats['weathered_cream_tile']; col=Image.open(BytesIO(m['textures'][0])).convert('RGB');norm=Image.open(BytesIO(m['textures'][1])).convert('RGB');c=np.asarray(col).astype(float)/255;nn=np.asarray(norm).astype(float)/255;n=col.width;y,x=np.mgrid[:n,:n];u=x/n;v=y/n
 gr=np.minimum(np.minimum((u*4)%1,1-(u*4)%1),np.minimum((v*5)%1,1-(v*5)%1));j=np.clip(gr/.025,0,1);c=c*j[:,:,None]+np.array([.26,.30,.28])[None,None,:]*(1-j[:,:,None]);nn=nn*j[:,:,None]+np.array([.50,.50,1.])[None,None,:]*(1-j[:,:,None])
 def save(x):b=BytesIO();Image.fromarray(np.rint(np.clip(x,0,1)*255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
 m['textures']=(save(c),save(nn))
tiled()
lim='mottled_old_limestone';tile='weathered_cream_tile';sage='sage_glazed_iron_trim';bronze='warm_ochre_door_trim';tin='oxidised_green_corrugated_sheet';dark='worn_dark_steel_floor';lou='old_iron_vent_louvers';gold='hot_cast_steel_edge';gray='moist_grey_stair_tread'
def box(q,m,lo,hi,b=.008):
 q.box(m,lo,hi,bevel=min(b,min(np.array(hi)-np.array(lo))*.13))
def shell(w,d,h,door,hov,front,trim,vent_off,markside):
 # source-neutral real room assembly: 300mm reveal, 120mm shell.
 q=Mesh();w=w*.5+.12;top=h+.12;s=door*.5
 for a,b in [(-w,-s),(s,w)]:box(q,front,(a,0,-.3),(b,top,0),.012)
 box(q,front,(-s+.002,hov,-.3),(s-.002,top,0),.009)
 # Two enclosed sides and entirely closed original rear with opaque vent.
 box(q,tin,(-w,0,-d+.12),(-w+.12,top,-.30),.0053);box(q,tin,(w-.12,0,-d+.12),(w,top,-.30),.0061);box(q,tin,(-w,0,-d),(w,top,-d+.12),.0091)
 box(q,dark,(-w,-.18,-d),(w,0,-.3),.0104);box(q,tin,(-w,h,-d),(w,top-.028,-.3),.0141)
 # Raised standing-seam rear / side cladding, with irregular weather bands.
 for axis in [-1,1]:
  for j in range(1,int(d/.28)):
   z=-d+.12+j*.28
   if z>-.33:continue
   x=axis*(w-.015);box(q,lou,(x-.014,.04,z-.017),(x+.014,h-.035,z+.017),.004)
 for j in range(1,int(2*w/.28)):
  x=-w+j*.28;box(q,lou,(x-.013,.04,-d-.017),(x+.013,h-.035,-d-.003),.004)
 # Low mineral plinth and high capped shoulder. Entirely outside real aperture.
 for a,b in [(-w,-s-.12),(s+.12,w)]:
  box(q,lim,(a,.022,-.008),(b,.235,.019),.004);box(q,trim,(a,top-.13,-.005),(b,top-.047,.042),.005)
 # Framed open entrance, exact source opening clear, little weathered foot plates.
 for k in [-1,1]:
  x=k*(s+.058)
  box(q,trim,(x-.057,0,-.005),(x+.057,hov+.06,.087),.006)
  box(q,lou,(x-.068,.05,.088),(x+.068,.19,.102),.003)
  box(q,gold,(x-.034,1.19,.087),(x+.034,1.3,.108),.003)
 box(q,trim,(-s-.135,hov,.003),(s+.135,hov+.112,.112),.006)
 # No lamps or lettering fabricated. Real rear closed vent housing, eight louvers.
 v=min(1.16,w-.45);a=vent_off-v;b=vent_off+v
 box(q,dark,(a,1.53,-d-.10),(b,2.42,-d-.005),.006);box(q,trim,(a-.05,1.47,-d-.18),(b+.05,1.56,-d-.10),.004)
 for i in range(8):
  h0=1.57+.85*i/8;box(q,lou,(a+.02,h0,-d-.143),(b-.02,h0+.55/8,-d-.101),.004)
 # No overhang outside roof shell: seam strips remain inside roof silhouette.
 for j in range(1,int(2*w/.33)):
  x=-w+j*.33;box(q,lou,(x-.019,top-.027,-d+.03),(x+.019,top-.002,-.34),.004)
 # Folded perimeter lip stands above shallow roof panels, all within shell height.
 for k in [-1,1]:
  x=k*(w-.024);box(q,tin,(x-.021,top-.029,-d+.015),(x+.021,top,-.32),.004)
 # Narrow original-style inspection tally at latch side; no alphabetic signage.
 x=markside*(s+.268);box(q,dark,(x-.101,1.37,.001),(x+.101,1.884,.047),.005)
 for i in range(1 if front==lim else 2):
  y=1.773-i*.059;box(q,gold,(x-.063,y,.047),(x+.063,y+.032,.063),.003)
 return q
rows=[]
for role,file,params in [
 ('limestone-workshop','old-mineral-hardware-workshop-open-envelope.glb',(3.2,3.52,2.58,1.62,2.24,lim,sage,.28,1)),
 ('glazed-apartment','old-glazed-tile-demo-apartment-open-envelope.glb',(4.4,4.42,2.72,1.86,2.32,tile,bronze,-.28,-1))]:
 q=shell(*params);m=q.export(O/file,role.replace('-',' '));m.update(role=role,description='Complete source-neutral open entrance envelope with real non-solid doorway, enclosed roof and floor, sheet-metal sides, opaque original-style vent, period weathered finish. No fixtures or source data.');rows.append(m)

# Two-flight urban transfer stair, compact 3.4 m floor rise, actual 10+10 tread
# geometry and the perforated screen around the half landing. +Y.
q=Mesh();H=3.4;rise=.17
# Each step independent steel nosed slab with warm worn mineral surface.
for k in range(2):
 x=.84 if k else -.84;y0=1.7 if k else 0;z0=-3.1 if k else 0;dz=.31 if k else -.31
 for i in range(10):
  y=y0+(i+1)*rise;a=z0+i*dz;b=a+dz;zlo,zhi=sorted([a,b]);lo=x-.81;hi=x+.81
  box(q,dark,(lo,y-.214,zlo),(hi,y-.025,zhi),.0097)
  box(q,gray,(lo+.022,y-.026,zlo+.013),(hi-.022,y,zhi-.013),.0035)
  near=zhi if dz<0 else zlo
  box(q,gold if i in (0,9) else lou,(lo+.077,y-.01,near-.012),(hi-.077,y+.004,near+.012),.0024)
 # Slanted companion handrails preserve centerline and leave tread walk width.
 for dside in [-1,1]:
  rx=x+dside*.73
  q.rod(gold,(rx,y0+.97,z0),(rx,y0+1.7+.97,z0+3.1*(1 if k else -1)),.023,12)
  for t in (0,.5,1):q.rod(lou,(rx,y0+.17+t*1.53,z0+3.1*t*(1 if k else -1)),(rx,y0+.97+t*1.7,z0+3.1*t*(1 if k else -1)),.019,10)
# Full-width actual U-turn landing.
box(q,dark,(-1.75,1.48,-4.8),(1.75,1.675,-3.1),.0102);box(q,gray,(-1.72,1.674,-4.77),(1.72,1.7,-3.12),.0052)
# Center divider, only along flight (ends before existing open U-turn).
box(q,sage,(-.05,0,-3.1),(.05,3.4,0),.0114)
# Screens around both sides and back; open vertical grille spaces remain.
for j,z in enumerate(np.linspace(-4.75,-.05,21)):
 for x in [-1.70,1.70]:
  box(q,sage if j%4==0 else lou,(x-.043,.09,z-.043),(x+.043,3.31,z+.043),.0067)
for j,x in enumerate(np.linspace(-1.70,1.70,15)):
 box(q,sage if j%4==0 else lou,(x-.043,.096,-4.793),(x+.043,3.305,-4.707),.0058)
for y in [0,1.7,3.31]:
 for x in [-1.7,1.7]:box(q,sage,(x-.05,y,-4.80),(x+.05,y+.09,0),.0056)
 box(q,sage,(-1.70,y+.003,-4.80),(1.70,y+.087,-4.70),.0047)
for y in [.815,2.515]:
 for x in [-1.7,1.7]:box(q,gold,(x-.056,y,-4.76),(x+.056,y+.038,-.04),.0038)
 box(q,gold,(-1.66,y,-4.807),(1.66,y+.038,-4.695),.0032)
m=q.export(O/'perforated-two-flight-urban-transfer-stair.glb','Perforated two-flight urban transfer stair');m.update(role='transfer-stair',description='Complete two-flight U-return open walkable stair, ten genuine treads in each flight, full-width turn landing and open perforated screens, no collision/runtime data.');rows.append(m)
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three representative source-neutral generic original GLB envelopes, embedded PBR materials, no source data or installations.','models':rows},indent=2)+'\n')
