"""Matched actual packed geometry offline. Not the game renderer; stock window mask proxy identical in both images."""
import bpy,sys,json,gzip,math,collections
from mathutils import Vector,Quaternion
from pathlib import Path
P=Path(sys.argv[sys.argv.index('--')+1])
d=json.load(gzip.open(P/'extraction.json.gz')); mounts=json.load(gzip.open(P/'restoration-mounts.json.gz')); trial=json.load(gzip.open(P/'far-native-shape.json.gz'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=36;S.cycles.use_denoising=False;S.render.resolution_x=1050;S.render.resolution_y=1060;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.threads_mode='FIXED';S.render.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.30,.38,.48,1);S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
C=lambda p:(p[0]-120,-(p[2]-140),p[1]-350)
mats={}
def mat(rgb,name='native source palette',emit=0):
 rgb=tuple(round(max(.006,min(.92,v)),3) for v in rgb);key=(rgb,name,round(emit,3))
 if key in mats:return mats[key]
 m=bpy.data.materials.new(name+str(rgb));m.diffuse_color=(*rgb,1);m.use_nodes=True
 n=m.node_tree.nodes['Principled BSDF'];n.inputs['Base Color'].default_value=(*rgb,1);n.inputs['Roughness'].default_value=.82 if not emit else .35
 if emit:n.inputs['Emission Color'].default_value=(*rgb,1);n.inputs['Emission Strength'].default_value=emit
 mats[key]=m;return m
V=[];F=[];MI=[];M=[];IDs={}
def poly(pts,m):
 if m.name not in IDs:IDs[m.name]=len(M);M.append(m)
 n=len(V);V.extend([C(p) for p in pts]);F.append(tuple(range(n,n+len(pts))));MI.append(IDs[m.name])
def make(name):
 g=bpy.data.meshes.new(name);g.from_pydata(V,[],F);g.update()
 for m in M:g.materials.append(m)
 for p,i in zip(g.polygons,MI):p.material_index=i
 o=bpy.data.objects.new(name,g);S.collection.objects.link(o);return o
palette=d['palette']
colors=lambda v:[max(.035,min(.85,(((v>>k)&255)/255)**2*1.2)) for k in (16,8,0)]
def box(r):
 [x,y,z]=r['center'];[hx,hy,hz]=r['half'];q=r['rot'];Q=Quaternion((q['w'],q['x'],q['y'],q['z']))
 # source hull points exactly in row local coordinates if present
 raw=r.get('hull')
 def corner(a,b,c):
  k=(int(a>0)+int(b>0)*2+int(c>0)*4)*3
  p=raw[k:k+3] if raw else [a*hx,b*hy,c*hz];v=Q@Vector(p);return (v.x+x,v.y+y,v.z+z)
 p=r.get('paint') or {};rgb=colors(palette[p['tint']]) if 'tint'in p and p['tint']<len(palette) else [.19,.19,.18]
 m=mat(rgb,'packed house or foundation')
 for axis,sign in [(0,1),(0,-1),(1,1),(1,-1),(2,1),(2,-1)]:
  u=(axis+1)%3;v=(axis+2)%3;pts=[]
  for a,b in ([(-1,-1),(1,-1),(1,1),(-1,1)] if sign>0 else [(-1,-1),(-1,1),(1,1),(1,-1)]):
   p=[0,0,0];p[axis]=sign;p[u]=a;p[v]=b;pts.append(corner(*p))
  rgb2=[a*.82 for a in rgb] if axis==1 else rgb
  poly(pts,mat(rgb2,'packed box or hull'))
for r in d['rows']:
 if not r['far']:continue
 radius=math.hypot(r['center'][0]-120,r['center'][2]-140)
 if str(r['group'])=='2700' or (radius<49 and r.get('owner')=='roofs'):
  box(r)
stock=make('Existing packed far New Tower and native visible roof context')
# Static CPU opening mask proxy from exact current stock seed/phase, no new windows.
V.clear();F.clear();MI.clear();M.clear();IDs.clear()
for w in mounts['stockWindows']:
 x,y,z=w['at'];a=math.radians(w['turn']);c=math.cos(a);s=math.sin(a);W=w['w'];H=w['h'];lit=w['light'];hue=w['hue']; 
 def at(u,v,depth=.001):return [x+u*c+s*depth,y+v,z-u*s+c*depth]
 col=[.021+v*lit*.12 for v in hue]
 poly([at(-W/2,-H/2),at(W/2,-H/2),at(W/2,H/2),at(-W/2,H/2)],mat(col,'stock far CPU frosted window',lit*.65))
 # same native pane border and centre bar in both preview arms, not additional models
 m=mat([.07,.064,.055],'pane visual proxy');th=.055
 for l,r in [(-W/2,-W/2+th),(W/2-th,W/2),(-th*.45,th*.45)]:
  poly([at(l,-H/2,.002),at(r,-H/2,.002),at(r,H/2,.002),at(l,H/2,.002)],m)
 for lo,hi in [(-H/2,-H/2+th),(H/2-th,H/2)]:
  poly([at(-W/2,lo,.002),at(W/2,lo,.002),at(W/2,hi,.002),at(-W/2,hi,.002)],m)
window=make('Stock far CPU window projection; same geometry both arms')
# The native Shape buffer (not a substitute bespoke Blender mesh) is rendered verbatim.
V.clear();F.clear();MI.clear();M.clear();IDs.clear()
a=trial['attrs'];vertices=[a['position']['array'][i:i+3] for i in range(0,len(a['position']['array']),3)]
tint=[a['aTint']['array'][i:i+4] for i in range(0,len(a['aTint']['array']),4)]; ix=trial['index']
for i in range(0,len(ix),3):
 js=ix[i:i+3];rgb=[v/127.5 for v in tint[js[0]][:3]]
 poly([vertices[k] for k in js],mat(rgb,'candidate native packed palette proxy'))
new=make('178 strict fitted source-native geometry segments')
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,p,t):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.08;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=p;orient(o,t)
sun('Matched dusk sun',2.7,(1,.87,.72),(80,-100,120),(0,0,0));sun('Matched skylight edge',.50,(.55,.72,1),(-50,100,75),(0,0,0))
cam=bpy.data.cameras.new('Actual V3 terrace eye; re-aimed crop');o=bpy.data.objects.new(cam.name,cam);S.collection.objects.link(o);S.camera=o;cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(73);cam.clip_end=1000;o.location=C((240.4,425.1,-17.7));orient(o,C((120,353,140)))
for name,enable in [('stock',False),('trial',True)]:
 new.hide_render=not enable;S.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
