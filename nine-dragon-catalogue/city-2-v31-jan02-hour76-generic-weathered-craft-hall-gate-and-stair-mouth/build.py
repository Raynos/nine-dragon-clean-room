"""Procedural source-neutral historic urban architectural assemblies.
All dimensions are independent representative metres. +Y vertical. No source IDs or placed world data.
Components have independent closed geometry, embedded PBR pigment/normal, bounded relief.
"""
import math,io,json,random,hashlib,os
from pathlib import Path
import numpy as np
from PIL import Image
from mesh_common import Mesh,Mats
D=Path(__file__).resolve().parent
OUT=Path(os.environ.get('H76_OUTPUT',D/'models'));OUT.mkdir(parents=True,exist_ok=True)
N=192
def png(x):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(x*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
def material(name,base,kind,seed,rough,metal=0,rotate=False):
 n=384 if name.startswith('gallery_')else 320 if kind=='mineral'else N;yy,xx=np.mgrid[:n,:n].astype(float)/n;u,v=(yy,xx) if rotate else (xx,yy)
 rng=np.random.default_rng(seed)
 def noise(nx,ny,k):
  q=np.random.default_rng(k).uniform(0,1,(ny,nx));x=u*nx;y=v*ny;i=x.astype(int);j=y.astype(int);a=x-i;b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (1-b)*((1-a)*q[j%ny,i%nx]+a*q[j%ny,(i+1)%nx])+b*((1-a)*q[(j+1)%ny,i%nx]+a*q[(j+1)%ny,(i+1)%nx])
 coarse=noise(4,5,seed+1);mid=noise(13,11,seed+2);fine=noise(53,51,seed+3);grain=rng.normal(0,1,(n,n))
 if kind=='mineral':
  # Coherent rain streaks, small cast/course texture, and fine aggregate; avoid
  # high-contrast isolated white salt blobs that read like camouflage at distance.
  grain2=noise(94,81,seed+9);mineral2=noise(23,21,seed+10)
  flow=noise(21,3,seed+4);fineflow=noise(57,5,seed+11)
  damp=np.clip((flow*.77+fineflow*.23-.45)*1.65,0,1)*(.35+.65*coarse)
  salt=np.clip((noise(9,4,seed+12)-.64)*1.9,0,1)*np.clip((coarse-.25)*1.6,0,1)
  pits=np.clip((grain2-.78)*4,0,1);layer=.5+.5*np.sin(v*2*np.pi*5+.17*(mid-.5))
  value=.89+.24*(coarse-.5)+.16*(mid-.5)+.11*(mineral2-.5)+.08*(fine-.5)-.39*damp+.10*salt-.12*pits+.045*(layer-.5)+.012*grain
  rgb=np.asarray(base)[None,None,:]*value[...,None]+damp[...,None]*[-.031,.008,.004]+salt[...,None]*[.042,.033,.018]
  h=.05*mid+.06*mineral2+.045*grain2-.10*pits-.04*damp+.009*grain
 elif kind in ('wood','lacquer','hewn','endgrain'):
  wide=noise(24,3,seed+4);narrow=noise(85,8,seed+5);fib=noise(137,14,seed+6);gr=(.53*wide+.31*narrow+.16*fib-.5)
  stain=np.clip((noise(12,3,seed+7)-.60)*3,0,1);crack=np.clip((noise(91,3,seed+8)-.79)*6,0,1)
  value=.91+.24*gr+.19*(coarse-.5)-.21*crack-.18*stain+.011*grain
  rgb=np.asarray(base)[None,None,:]*value[...,None];h=.24*gr-.12*crack+.012*grain
  if kind=='hewn':
   # Long water-worn fibers and split fibers, directional fine-grain pores.
   f2=noise(157,7,seed+21);f3=noise(219,23,seed+22);split=np.clip((.62*f2+.38*f3-.69)*4.7,0,1)*(.45+.55*coarse);coarsegrain=(.61*wide+.25*narrow+.14*f2-.5);var=.97+.42*coarsegrain+.21*(coarse-.5)+.095*(f3-.5)-.21*split-.16*stain+.01*grain;rgb=np.asarray(base)[None,None,:]*var[...,None];h=.31*coarsegrain-.13*split+.02*(f3-.5)+.009*grain
  if kind=='endgrain':
   r=np.sqrt((u-.43)**2+(v-.51)**2);a=np.arctan2(v-.51,u-.43);rings=.5+.5*np.sin(78*r+2.1*np.sin(a*5)*r+2.1*(coarse-.5));checks=np.clip((noise(27,23,seed+26)-.75)*4,0,1)*np.clip(r*1.3,0,1);var=.89+.17*(rings-.5)+.15*(mid-.5)-.20*checks+.014*grain;rgb=np.asarray(base)[None,None,:]*var[...,None];h=.12*(rings-.5)-.12*checks+.012*grain
  if kind=='lacquer':
   chip=np.clip((.55*mid+.45*fine-.65)*8,0,1)*np.clip((coarse-.32)*1.9,0,1)
   bare=np.asarray([.26,.16,.095])[None,None,:]*(1+.3*gr[...,None]);rgb=rgb*(1-chip[...,None])+bare*chip[...,None];h-=.06*chip
 else:
  tarnish=np.clip((.55*coarse+.45*mid-.55)*3.5,0,1);pits=np.clip((fine-.78)*4,0,1)
  value=.87+.28*coarse+.06*fine-.3*tarnish-.14*pits+.01*grain
  rgb=np.asarray(base)[None,None,:]*value[...,None]+tarnish[...,None]*[-.07,.012,.01];h=.055*fine-.11*pits+.012*grain
  if name in ('dark_riveted_iron_binding','gallery_iron_binding'):
   rr=np.minimum((u-.26)**2+(v-.5)**2,(u-.74)**2+(v-.5)**2);peg=np.clip(1-rr/(.052**2),0,1);rim=np.clip(1-abs(np.sqrt(rr)-.052)*120,0,1);rgb+=peg[...,None]*[.07,.055,.034]-rim[...,None]*[.05,.035,.018];h+=.21*peg-.035*rim
 rgb=np.clip(rgb,0,1);dy,dx=np.gradient(h);nn=np.stack([-dx*3.1,-dy*3.1,np.ones_like(dx)],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 Mats[name]={'base':list(base),'rough':rough,'metal':metal,'textures':(png(rgb),png(nn*.5+.5))}
MATERIALS=[
 ('lacquered_oxide_red',[.46,.14,.075],'lacquer',732,.76,0,False),
 ('lacquer_longgrain_red',[.43,.125,.067],'lacquer',736,.79,0,True),
 ('old_red_earth_dark',[.31,.094,.054],'lacquer',740,.85,0,False),
 ('dark_amber_endgrain',[.29,.19,.115],'wood',741,.86,0,False),
 ('warm_weathered_timber',[.36,.245,.15],'wood',743,.82,0,False),
 ('long_weathered_timber',[.365,.245,.15],'wood',745,.82,0,True),
 ('water_marked_deck',[.41,.315,.205],'wood',749,.87,0,True),
 ('salt_washed_granite',[.365,.345,.295],'mineral',752,.92,0,False),
 ('damp_plinth_mineral',[.285,.305,.265],'mineral',755,.94,0,False),
 ('aged_warm_lime_masonry',[.49,.435,.36],'mineral',758,.88,0,False),
 ('old_formwork_joint_silt',[.36,.325,.275],'mineral',760,.94,0,False),
 ('oxidised_bronze_trim',[.52,.34,.15],'metal',762,.57,.73,True),
 ('dark_riveted_iron_binding',[.21,.185,.15],'metal',767,.74,.70,False),
 ('gallery_axial_timbers',[.47,.325,.205],'hewn',771,.84,0,False),
 ('gallery_cap_beams',[.48,.342,.222],'hewn',773,.86,0,True),
 ('gallery_old_planks',[.465,.35,.232],'hewn',775,.89,0,True),
 ('gallery_sunworn_planks',[.515,.383,.249],'hewn',777,.88,0,True),
 ('gallery_endgrain',[.36,.245,.157],'endgrain',779,.87,0,False),
 ('gallery_iron_binding',[.29,.255,.207],'metal',781,.66,.76,False)
]
def init_materials():
 if not Mats:
  for a in MATERIALS:material(*a)
init_materials()
# 16-sided perimeter, split at broad face shoulders: corner bevels and two
# additional visible material bands per face without attached floating ornaments.
P=np.array([[-.76,-1],[-.24,-1],[.24,-1],[.76,-1],[1,-.76],[1,-.24],[1,.24],[1,.76],[.76,1],[.24,1],[-.24,1],[-.76,1],[-1,.76],[-1,.24],[-1,-.24],[-1,-.76]],float)
def section_loft(q,lo,hi,axis,stations,main,edge,cap,*, inset=.0):
 lo=np.array(lo,float);hi=np.array(hi,float);ctr=(lo+hi)*.5;sz=hi-lo;ax=[i for i in range(3)if i!=axis]
 rings=[]
 for pos,r,mat in stations:
  ring=np.empty((len(P),3));ring[:,axis]=lo[axis]+pos*sz[axis];ring[:,ax[0]]=ctr[ax[0]]+.5*sz[ax[0]]*r*P[:,0];ring[:,ax[1]]=ctr[ax[1]]+.5*sz[ax[1]]*r*P[:,1]
  # A shallow continuous inset channel on the central face; never extends past original hull.
  for j in range(len(P)):
   for k in range(2):
    if abs(P[j,k])>.98 and .23<abs(P[j,1-k])<.25:ring[j,ax[k]]-=np.sign(P[j,k])*inset*sz[ax[k]]*(.4 if pos in (0,1)else 1)
  rings.append(ring)
 for i in range(len(rings)-1):
  for j in range(len(P)):
   k=(j+1)%len(P);p0,p1,p2,p3=rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]
   side=(p0+p1+p2+p3)*.25-ctr;side[axis]=0
   m=stations[i][2] or (edge if j in (3,7,11,15) else main)
   q.quad(m,p0,p1,p2,p3,side)
 n=np.eye(3)[axis];q.triangulate_ring(cap,rings[0],-n);q.triangulate_ring(cap,rings[-1],n)
def cube(q,lo,hi,m):
 q.box(m,lo,hi,bevel=min(.018,*((np.array(hi)-np.array(lo))*.07)))
def stylized(role,part,lo,hi):
 # build per-part bounded solid. All component geometry shares a single closed skin.
 q=Mesh();lo=np.array(lo,float);hi=np.array(hi,float);sz=hi-lo
 axis=int(np.argmax(sz))
 stone='salt_washed_granite';dark='damp_plinth_mineral';lime='aged_warm_lime_masonry';wood='warm_weathered_timber';timber='long_weathered_timber';end='dark_amber_endgrain';red='lacquered_oxide_red';redx='lacquer_longgrain_red';rededge='old_red_earth_dark';bronze='oxidised_bronze_trim';iron='dark_riveted_iron_binding';silt='old_formwork_joint_silt'
 if part=='foot':
  st=[(0,.94,dark),(.06,1,dark),(.25,1,None),(.34,.96,None),(.78,.96,None),(.94,.86,stone),(1,.84,stone)]
  section_loft(q,lo,hi,1,st,stone,dark,stone,inset=.015);return q
 if part=='gold':
  section_loft(q,lo,hi,axis,[(0,.86,None),(.025,1,None),(.975,1,None),(1,.86,None)],bronze,bronze,bronze,inset=.025);return q
 if part=='head':
  # Broad continuous wall field, not synthetic windows/grid. Soot-damp foot, chipped
  # raised top perimeter and shallow old formwork ledges in the original silhouette.
  if role=='mouth':
   st=[(0,.95,dark),(.018,1,dark),(.045,.98,None),(.055,.95,None),(.078,.99,None)]
   # Staggered shallow continuous formwork course joints. All relief is
   # sunk inward, no fake bay/window aperture. Restraint at game distance.
   for y in (.285,.515,.755):
    st.extend([(y-.009,.985,None),(y-.004,.974,silt),(y+.002,.974,None),(y+.008,.985,None)])
   st.extend([(.94,.985,None),(.965,1,stone),(1,.96,lime)])
  else:st=[(0,.94,dark),(.025,1,dark),(.075,.97,None),(.105,.945,None),(.14,.985,None),(.75,.985,None),(.89,.985,None),(.94,.995,lime),(1,.96,lime)]
  section_loft(q,lo,hi,1,st,lime,stone,stone,inset=.012);return q
 if part=='post':
  if role=='gate':
   st=[(0,.92,rededge),(.035,1,rededge),(.085,1,None),(.105,.94,None),(.14,.98,None),(.83,.98,None),(.86,.93,None),(.90,1,rededge),(.96,1,rededge),(1,.91,rededge)];section_loft(q,lo,hi,1,st,red,rededge,end,inset=.035)
  else:
   st=[(0,.92,end),(.025,.98,None),(.045,.94,None),(.07,.94,None),(.082,1,iron),(.108,1,iron),(.118,.94,None),(.15,.94,None),(.80,.94,None),(.825,.94,None),(.837,1,iron),(.872,1,iron),(.883,.94,None),(.94,.96,end),(.975,.96,end),(1,.91,end)];section_loft(q,lo,hi,1,st,wood,end,end,inset=.023)
  return q
 if part in ('beam','cap'):
  a=axis;m=redx if role=='gate' or part=='cap' else timber;ed=rededge if m==redx else end
  if role=='underdeck':m='gallery_cap_beams';ed='gallery_endgrain';iron='gallery_iron_binding'
  if role in ('arch','underdeck','mouth') and part=='beam':
   st=[(0,.89,ed),(.012,.96,None),(.042,.93,None),(.055,1,iron),(.076,1,iron),(.087,.93,None),(.13,.94,None),(.87,.94,None),(.913,.93,None),(.924,1,iron),(.945,1,iron),(.958,.93,None),(.988,.96,ed),(1,.89,ed)]
  else:st=[(0,.9,ed),(.018,1,None),(.07,1,None),(.088,.94,None),(.12,.99,None),(.88,.99,None),(.912,.94,None),(.93,1,None),(.982,1,ed),(1,.90,ed)]
  section_loft(q,lo,hi,a,st,m,ed,ed,inset=.023);return q
 if part=='deck':
  # Closed individual water-marked plank leaves with seams into the thickness.
  # Top remains at representative original envelope; under face has rich plank rhythm.
  x0,y0,z0=lo;x1,y1,z1=hi;n=11
  for i in range(n):
   a=z0+(z1-z0)*i/n;b=z0+(z1-z0)*(i+1)/n;gap=.003
   cube(q,[x0,y0,a+gap],[x1,y1,b-gap],'gallery_old_planks' if i%4 else 'gallery_sunworn_planks')
  return q
 raise ValueError((role,part))
def brace_mesh(a,b,r):
 # Exact closed hexagonal octagonal-ish timber sleeve (six-sided base to retain
 # conservative physical diameter); turned end shoulder with exposed grain.
 q=Mesh();a=np.array(a,float);b=np.array(b,float);e=(b-a)/np.linalg.norm(b-a);t=np.cross(e,[0.,0.,1.]);t/=np.linalg.norm(t);u=np.cross(e,t);rings=[]
 for f,s in [(0,.95),(.015,.985),(.035,.96),(.042,1),(.082,1),(.09,.985),(.91,.985),(.918,1),(.958,1),(.965,.96),(.985,.985),(1,.95)]:
  c=a+(b-a)*f;rings.append(np.array([c+r*s*(math.cos(j*math.pi/3)*t+math.sin(j*math.pi/3)*u)for j in range(6)]))
 for i in range(len(rings)-1):
  for j in range(6):
   k=(j+1)%6;points=[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]];m='gallery_iron_binding' if i in (3,7) else 'gallery_endgrain' if i in (0,10) else 'gallery_axial_timbers';center=sum(points)/4;c=a+e*np.dot(center-a,e);q.quad(m,*points,center-c)
 q.triangulate_ring('gallery_endgrain',rings[0],-e);q.triangulate_ring('gallery_endgrain',rings[-1],e)
 # Axial UV for the hewn diagonal brace, with continuous circumference seam
 # and physical grain alignment along the timber. Keep iron and end UV planar.
 pp,nn,uv=q.parts['gallery_axial_timbers'];p=np.asarray(pp).reshape(-1,3,3);vv=p-a;long=vv@e;angle=np.arctan2(vv@u,vv@t)
 first=angle[:,0];ang=first[:,None]+(angle-first[:,None]+np.pi)%(2*np.pi)-np.pi
 xy=np.stack([ang*r*2.7,long*1.2],-1).reshape(-1,2);uv[:]=xy.tolist()
 return q
def rescale_uv(b):
 for m,(_,_,u) in b.parts.items():
  v=np.asarray(u);factor=.51 if m in ('salt_washed_granite','damp_plinth_mineral','aged_warm_lime_masonry','old_formwork_joint_silt') else 1.0 if m.startswith('gallery_')else .66
  u[:]=(v*factor).tolist()
 return b
def merge(a,b):
 for m,(p,n,u) in b.parts.items():
  row=a.parts.setdefault(m,[[],[],[]]);row[0].extend(p);row[1].extend(n);row[2].extend(u)
# Generic canonical layout: +Z faces viewer; older open gateways, broad
# masonry cap, timber frames and braced underdeck. No game location coordinates.
def recipe(role):
 if role=='gate':
  p=[('post',[-2.35,.4,-.34],[-2.0,2.98,.33]),('foot',[-2.44,0,-.41],[-1.91,.4,.42]),('post',[2,.4,-.34],[2.35,2.98,.33]),('foot',[1.91,0,-.41],[2.44,.4,.42]),('beam',[-2.7,2.98,-.34],[2.7,3.4,.36]),('gold',[-1.84,3.08,.36],[1.84,3.3,.39]),('head',[-2.7,3.4,-.25],[2.7,4.55,.05])]
 elif role=='mouth':
  p=[('post',[-1.08,0,-.36],[-.76,2.51,.34]),('post',[.76,0,-.36],[1.08,2.51,.34]),('beam',[-1.3,2.51,-.43],[1.3,2.81,.43]),('head',[-1.3,2.81,-.42],[1.3,7.95,.04])]
 else:raise ValueError(role)
 return p
NAMES={'gate': ('lacquered-open-craft-hall-gateway-with-mineral-head', 'Open red lacquered craft hall entrance with carved timber jambs, stepped plinth, aged brass band and mineral lintel; no board, lamps or door leaf.'), 'mouth': ('tall-rock-stair-mouth-with-solid-weathered-mineral-head', 'Tall solid masonry head carried by a thick timber open passage frame, clear stair mouth; no steps, railing, boards or lamp included.')}
def build_role(role):
 out=Mesh();parts=[]
 for k,(part,lo,hi) in enumerate(recipe(role)):
  m=stylized(role,part,lo,hi)
  merge(out,rescale_uv(m));parts.append(dict(part=part,componentIndex=k,triangleCount=sum(len(p[0])//3 for p in m.parts.values())))
 name,descr=NAMES[role];rec=out.export(OUT/(name+'.glb'),descr);rec.update(role=role,parts=parts,designFamily=name);return rec
if __name__=='__main__':
 r=[build_role(x)for x in NAMES];(OUT.parent/'generic-model-manifest.json').write_text(json.dumps({'scope':'Two independently authored source-neutral historic urban open structural assemblies; only static geometric assets. Original source, source images, real placements and gameplay are excluded.','models':r},indent=2)+'\n');print([(x['file'],x['triangles'],x['bytes'])for x in r])
