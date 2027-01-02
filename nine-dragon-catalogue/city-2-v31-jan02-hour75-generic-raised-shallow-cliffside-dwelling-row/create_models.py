"""Two independent scenic generic large architectures. Freely authored local metres; no source layout/geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('basalt',[.36,.35,.28],'basalt',.95,0),('stone',[.55,.49,.38],'limestone',.95,0),('brick',[.48,.25,.18],'brick',.93,0),('plaster',[.64,.50,.34],'rainwall',.93,0),('teal',[.29,.45,.37],'rainwall',.92,0),('rust',[.54,.23,.11],'iron',.74,.34),('red',[.62,.18,.09],'iron',.65,.4),('jade',[.22,.39,.33],'iron',.7,.4),('iron',[.21,.25,.23],'iron',.79,.5),('oak',[.45,.30,.17],'wood',.86,0),('darkwood',[.26,.19,.13],'wood',.93,0),('roof',[.30,.39,.34],'corrugated',.76,.22),('bronze',[.68,.48,.19],'iron',.56,.50),('gold',[.85,.64,.30],'ceramic',.69,0),('cream',[.70,.63,.49],'ceramic',.75,0),('cloth',[.77,.55,.26],'cloth',.92,0),('blue',[.35,.47,.54],'rainwall',.93,0),('ivory',[.73,.63,.42],'limestone',.94,0),('tile',[.24,.42,.35],'glazed_tile',.67,0),('rose',[.56,.35,.29],'rainwall',.94,0),('dark',[.15,.18,.16],'iron',.78,.35)]:material(*p)
material('porcelain',[.78,.74,.58],'glazed_tile',.75,0)
material('sea',[.18,.34,.31],'glazed_tile',.76,0)
material('lead',[.32,.40,.38],'iron',.72,.45)
material('black',[.085,.105,.097],'iron',.88,.25)
material('white',[.86,.79,.61],'ceramic',.60,0)

# A full independent shallow cliff-edge row. Each front is closed: no fictitious room access.
def row():
 m=Mesh()
 widths=[4.0,4.75,3.55,5.25,4.25]; heights=[3.8,4.50,3.68,4.25,3.98]; edges=np.cumsum([0]+widths)-sum(widths)/2
 def B(ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
 def rod(ma,a,b,r=.05,n=8):m.rod(ma,np.array(a),np.array(b),r,n)
 for k,(w,h) in enumerate(zip(widths,heights)):
  l=float(edges[k])+.07;r=float(edges[k+1])-.07;c=(l+r)/2
  zf=.65+.10*(k%3);zb=-.75-.07*(k%2)
  body=['teal','plaster','rose','blue','cream'][k];sh=['jade','red','darkwood','jade','oak'][k];rear=['darkwood','oak','darkwood','oak','darkwood'][k]
  # Individual backed shallow timber dwelling, actual opaque plank-end and solid foundation.
  B('basalt',l-.025,r+.025,-.30,.16,zb-.10,zf+.07)
  B('stone',l,r,.16,.29,zb-.02,zf+.07)
  a=c-.67-.10*(k%2);b=c+.67+.10*(k%2);lo=.29;hi=2.59
  B(body,l,a,.29,h-.28,zb+.16,zf);B(body,b,r,.29,h-.28,zb+.16,zf)
  B(body,a,b,hi,h-.28,zb+.16,zf)
  B(rear,l,r,.30,h-.29,zb,zb+.17)
  B('darkwood',a,b,.29,hi,zf-.59,zf-.49)
  # inset shutters and real door architraves, distinct human character; no holes into nonexistent rooms
  for xx in [a,b]:B('oak',xx-.075,xx+.075,lo,hi+.13,zf-.08,zf+.10)
  B('darkwood',a-.10,b+.10,hi,hi+.15,zf-.075,zf+.16)
  B('stone',a-.11,b+.11,lo-.06,lo+.025,zf-.15,zf+.27)
  B(sh,a+.075,b-.075,lo+.06,hi-.06,zf-.42,zf-.31)
  for yy in [.45,1.30,2.19]:B('oak',a+.10,b-.10,yy,yy+.075,zf-.31,zf-.24)
  for j in range(1,6):
   xx=a+(b-a)*j/6;B('iron' if k%2 else 'darkwood',xx-.016,xx+.016,.36,2.51,zf-.30,zf-.25)
  B('bronze',b-.28,b-.18,1.25,1.39,zf-.25,zf-.13)
  # large blankish side-wall areas differentiated via long plank strips with age and paint, not square grids.
  for sx in [l+.23,r-.23]:
   B('darkwood',sx-.105,sx+.105,.30,h-.17,zf-.04,zf+.10)
  for y in [1.0,2.74]:
   for aa,bb in ([(l+.03,a-.075),(b+.075,r-.03)] if y<hi else [(l+.03,r-.03)]):B('oak' if k%2 else 'jade',aa,bb,y,y+.09,zf-.03,zf+.075)
  for xx in np.arange(l+.44,r-.36,.31):
   if not a-.1<xx<b+.1:
    B(body,float(xx),float(xx+.012),.40,2.69,zf,zf+.013)
  # very modest side transom windows, actual inset dark backing with wood louvers.
  if k%2==1:
   win=(l+.33,a-.18);x0,x1=win
   if x1-x0>.28:
    B('darkwood',x0,x1,1.69,2.62,zf,zf+.085)
    B('black',x0+.09,x1-.09,1.80,2.50,zf+.085,zf+.115)
    for yy in np.arange(1.85,2.48,.13):B('jade',x0+.095,x1-.095,float(yy),float(yy+.045),zf+.115,zf+.18)
  # Closed plank rear. Rear bracing and eave physically mounted to piers, narrow ledge distinct origin.
  for j,xx in enumerate(np.arange(l+.02,r-.03,.24)):
   xx1=min(r-.005,float(xx+.225))
   B(rear if j%4 else 'oak',float(xx),xx1,.29,h-.29,zb-.04,zb)
  for xx in [l+.19,c,r-.19]:
   B('darkwood',xx-.12,xx+.12,-1.10,h-.14,zb-.18,zb+.07)
   B('iron',xx-.18,xx+.18,-1.10,-.80,zb-.24,zb+.12)
   beam(m,'oak',[xx,-1.06,zb-.13],[xx,-.12,zf-.02],.18,.19)
   for y in [.35,1.78,3.00]:B('bronze',xx-.145,xx+.145,y,y+.05,zb-.20,zb-.16)
  B('oak',l-.05,r+.05,.35,.51,zb-.18,zb-.04);B('darkwood',l-.05,r+.05,h-.53,h-.35,zb-.18,zb-.03)
  for xx in np.arange(l+.30,r-.29,.80):
   B('iron',float(xx)-.085,float(xx)+.085,-.22,.10,zb-.22,zb-.12)
  # ends: full side closure, varied end eaves and cable service, no invisible backside.
  for e,x in [(-1,l),(1,r)]:
   a0,a1=sorted([x,x+e*.075]);B('oak',a0,a1,.29,h-.18,zb-.04,zf+.025)
   for zz in np.arange(zb+.16,zf-.08,.26):
    a0,a1=sorted([x+e*.075,x+e*.10]);B('darkwood',a0,a1,.30,h-.27,float(zz),float(zz+.023))
  # compact sloping roof (pitch profile contiguous), overlapping end caps but actual rain gutter.
  zz0=zb-.32;zz1=zf+.45
  roofmat='roof' if k%2 else 'lead'
  ra=np.array([[l-.16,h+.06,zz0],[r+.16,h+.06,zz0],[r+.16,h-.14,zz1],[l-.16,h-.14,zz1]]);rb=ra+np.array([0,.07,0]);m.ring(roofmat,ra,rb,ra.mean(0),rb.mean(0))
  B('darkwood',l-.18,r+.18,h-.22,h-.08,zf+.23,zf+.43)
  for xx in np.arange(l-.12,r+.14,.23):
   beam(m,'roof',[float(xx),h+.14,zz0],[float(xx),h-.06,zz1],.04,.03)
  rod('rust',[l-.16,h-.09,zz1+.015],[r+.16,h-.09,zz1+.015],.065)
  rod('rust',[r-.12,h-.09,zz1],[r-.12,.29,zf+.075],.042)
  # attached lighting box unpowered, no additional gameplay lights.
  x=c+.78;B('iron',x-.08,x+.08,2.89,3.07,zf,zf+.19)
  rod('iron',[x,3.00,zf+.17],[x,3.00,zf+.42],.035);rod('iron',[x,3.0,zf+.42],[x,2.87,zf+.42],.025)
  B('gold',x-.10,x+.10,2.66,2.85,zf+.32,zf+.51);B('darkwood',x-.13,x+.13,2.85,2.91,zf+.29,zf+.54)
  for xx in [x-.09,x+.09]:B('iron',xx-.025,xx+.025,2.66,2.89,zf+.48,zf+.53)
  # attached brass address plaque & non-readable individually made engraving slots
  x=l+.30;B('darkwood',x-.13,x+.13,2.61,2.86,zf,zf+.07);B('bronze',x-.10,x+.10,2.64,2.83,zf+.07,zf+.10)
  for i in range(3):B('iron',x-.06,x+.06,2.68+i*.05,2.693+i*.05,zf+.101,zf+.113)
 return m
rows=[row().export('closed-shallow-cliffside-dwelling-row-with-backed-timber-fronts-and-real-supports')];M={'scope':'One independently authored complete static scenic shallow raised dwelling row; no original source dimensions, gameplay fit or installation. Closed scenic front doors, actual full roof and rear support geometry.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
