"""Matched offline CPU inspection of exact packed-far source rows + native Shape kit.
Not a gameplay screenshot, no claims about current game's shader or GPU.
"""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector,Matrix,Quaternion
from collections import defaultdict
args=sys.argv[sys.argv.index('--')+1:];root=Path(args[0]);quality=args[1] if len(args)>1 else 'draft'
S=json.loads((root/'stock-source.json').read_text());D=json.loads((root/'source-native.scene.json').read_text())
def xyz(a):return (a[0],-a[2],a[1])
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
def transform(m):return C.to_4x4() @ Matrix(tuple(tuple(m[j*4+i] for j in range(4)) for i in range(4))) @ C.inverted().to_4x4()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=12 if quality=='draft' else 64;sc.cycles.adaptive_threshold=.07 if quality=='draft' else .025;sc.cycles.use_denoising=False
sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=1
sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.resolution_x=900 if quality=='draft' else 1320;sc.render.resolution_y=580 if quality=='draft' else 820;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.28
sc.world=bpy.data.worlds.new('identical daylight');sc.world.use_nodes=True
world=sc.world.node_tree.nodes['Background'];world.inputs[0].default_value=(.31,.48,.64,1);world.inputs[1].default_value=.55
def aim(o,target):o.rotation_euler=(Vector(xyz(target))-o.location).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.lights.new('sun','SUN');sun.energy=3.0;sun.angle=math.radians(5);sun.color=(1,.88,.71)
o=bpy.data.objects.new('same daylight',sun);sc.collection.objects.link(o);o.location=xyz([10,610,-18]);aim(o,[-235,465,-154])
mats={}
def material(key,rgb,metal=.08,rough=.82,emission=0):
 if key in mats:return mats[key]
 m=bpy.data.materials.new(str(key));m.diffuse_color=(*rgb,1);m.use_nodes=True;bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if emission:bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=emission*.8
 mats[key]=m;return m
def stock_material(b):
 paint=b.get('paint',{});col=S['palette'][paint.get('tint',0)];rgb=tuple((((col>>k)&255)/255)**2.0 for k in (16,8,0));a=paint.get('as',16)
 return material(('stock',col,a),rgb,.35 if a==19 else .02,.62 if a==19 else .84)
faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
heads={b['nth'] for b in S['context'] if str(b.get('of')) in {'2556','2557','2558','2559','2560'} and abs(b['y']-475)<.01 and abs(b['hx']-1.1)<.01 and abs(b['hy']-1)<.01 and abs(b['hz']-1.7)<.01}; assert len(heads)==5
def stock_boxes(rows,name):
 vs=[];fs=[];mi=[];ml=[];maps={}
 for b in rows:
  # native box corner order x-first, y-next, z-last. Same quaternion, local hull if available.
  h=(b['hx'],b['hy'],b['hz']);q=b.get('rot');Q=Quaternion((q['w'],q['x'],q['y'],q['z'])) if q else Quaternion((1,0,0,0))
  ctr=Vector((b['x'],b['y'],b['z']))
  points=[(x,y,z) for z in [-h[2],h[2]] for y in [-h[1],h[1]] for x in [-h[0],h[0]]]
  if b.get('hull'):points=[tuple(b['hull'][i:i+3]) for i in range(0,24,3)]
  a=len(vs);vs.extend(xyz(ctr+Q@Vector(p)) for p in points);fs.extend(tuple(a+j for j in f) for f in faces)
  mt=stock_material(b); key=mt.name
  if key not in maps:maps[key]=len(ml);ml.append(mt)
  mi.extend([maps[key]]*len(faces))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update();obj=bpy.data.objects.new(name,mesh);sc.collection.objects.link(obj)
 for m in ml:mesh.materials.append(m)
 for p,k in zip(mesh.polygons,mi):p.material_index=k
 return obj
rows=S['renderContext'];old=stock_boxes([b for b in rows if b['nth'] in heads],'five exact stock head boxes')
fixed=stock_boxes([b for b in rows if b['nth'] not in heads],'identical source far rows')
land=S['land'];verts=[xyz((land['x0']+i*land['step'],land['h'][k*land['nx']+i],land['z0']+k*land['step'])) for k in range(land['nz']) for i in range(land['nx'])]
ng=land['nx'];fs=[(k*ng+i,(k+1)*ng+i,(k+1)*ng+i+1,k*ng+i+1) for k in range(land['nz']-1) for i in range(ng-1)]
geo=bpy.data.meshes.new('source RockLand sampled 2m');geo.from_pydata(verts,[],fs);geo.update();obj=bpy.data.objects.new('native sampled cliff',geo);sc.collection.objects.link(obj);geo.materials.append(material('rock',(.21,.19,.17),.0,.94))
def native_material(t):
 r,g,b,wet,layer,grime,glow,metal=t; scan=D['scans'][layer] if layer!=255 else None
 rgb=tuple((v*2/255)*(scan['mean'][i] if scan else 1) for i,v in enumerate([r,g,b]))
 return material(('shape',t),rgb,.55 if scan and scan['kind']=='metal' else metal/255,scan['rough'] if scan else .76,glow/255)
def native_mesh(key,d):
 ps=d['pos'];idx=d['index'];norm=d['norm'];tint=d['tint'];surf=d['surf'];tri=[idx[k:k+3] for k in range(0,len(idx),3)]
 mesh=bpy.data.meshes.new(key);mesh.from_pydata([xyz(ps[i:i+3]) for i in range(0,len(ps),3)],[],tri);mesh.update()
 for p in mesh.polygons:p.use_smooth=True
 mesh.normals_split_custom_set_from_vertices([xyz(norm[i:i+3]) for i in range(0,len(norm),3)])
 slots={}
 for face,p in zip(tri,mesh.polygons):
  k=face[0]*4;t=tuple(tint[k:k+4]+surf[k:k+4]);mt=native_material(t)
  if t not in slots:slots[t]=len(slots);mesh.materials.append(mt)
  p.material_index=slots[t]
 return mesh
meshes={k:native_mesh(k,d) for k,d in D['scene'].items()};new=[]
for t in D['transforms']:
 o=bpy.data.objects.new(t['engine']+'-'+t['module'],meshes[t['module']]);sc.collection.objects.link(o);o.matrix_world=transform(t['matrix']);new.append(o)
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.clip_start=1;cam.data.clip_end=750;cam.data.sensor_fit='HORIZONTAL';sc.camera=cam
cam.location=xyz([-44,503,-102]);aim(cam,[-234,466,-153]);cam.data.lens=46
for stage in ('stock','candidate'):
 old.hide_render=(stage=='candidate')
 for o in new:o.hide_render=(stage=='stock')
 sc.render.filepath=str(root/(stage+'-'+quality+'.png'));bpy.ops.render.render(write_still=True)
