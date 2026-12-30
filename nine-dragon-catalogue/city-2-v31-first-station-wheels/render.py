"""Matched CPU studio previews of exact native hall and moving objects; not game rendering."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];root=Path(args[0]);v=args[1];views=args[2].split(',');quality=args[3] if len(args)>3 else 'final'
D=json.loads((root/(v+'.scene.json')).read_text())
def xyz(a):return (a[0],-a[2],a[1])
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def transform(m):return C @ Matrix(tuple(tuple(m[j*4+i] for j in range(4)) for i in range(4))) @ C.inverted()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=24 if quality=='draft' else 64;sc.cycles.adaptive_threshold=.025 if quality=='draft' else .025
sc.cycles.use_denoising=False
sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2;sc.cycles.sample_clamp_indirect=3.0
sc.render.resolution_x=740 if quality=='draft' else 1100
sc.render.resolution_y=480 if quality=='draft' else 688
sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.8
sc.world=bpy.data.worlds.new('native hall ambient');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.21,.29,.4,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.18
mats={}
def mat(t,special):
 if special:
  key=special
 else:key=tuple(t)
 if key in mats:return mats[key]
 if special=='water': rgb=(.018,.032,.033);metal=.12;rough=.18;glow=0;noise=False
 elif special=='arm':rgb=(.12,.065,.035);metal=.65;rough=.53;glow=0;noise=True
 else:
  r,g,b,wet,kind,grime,glow0,met=t
  base=(r*2/255,g*2/255,b*2/255)
  scan=D['scans'][kind] if kind!=255 else None
  rgb=tuple(base[i]*(scan['mean'][i] if scan else 1) for i in range(3))
  metal=met/255 if scan is None else (.55 if scan['kind']=='metal' else .02)
  rough=(scan['rough'] if scan else .72)*(1-.42*wet/255)
  glow=glow0/255;noise=not glow and (scan is not None or met>0)
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n['Principled BSDF'];bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if glow:bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=4*glow
 if noise:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.7;tex.inputs['Detail'].default_value=3.0;tex.inputs['Roughness'].default_value=.68
  geo=n.new('ShaderNodeNewGeometry');l.new(geo.outputs['Position'],tex.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.11;ramp.color_ramp.elements[0].color=(*(max(0,x*.58) for x in rgb),1);ramp.color_ramp.elements[1].position=.88;ramp.color_ramp.elements[1].color=(*(min(1,x*1.42+.008) for x in rgb),1)
  l.new(tex.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],bs.inputs['Base Color'])
  fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=13;fine.inputs['Detail'].default_value=3;l.new(geo.outputs['Position'],fine.inputs['Vector'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.19;bump.inputs['Distance'].default_value=.028 if metal<.1 else .011
  l.new(fine.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
 mats[key]=m;return m
for k,d in D['scene'].items():
 ps=d['pos'];idx=d['idx'];tint=d['tint'];surf=d['surf'];faces=[idx[j:j+3] for j in range(0,len(idx),3)]
 mesh=bpy.data.meshes.new(k);mesh.from_pydata([xyz(ps[j:j+3]) for j in range(0,len(ps),3)],[],faces);mesh.update()
 for poly in mesh.polygons:poly.use_smooth=True
 ns=d['norm'];mesh.normals_split_custom_set_from_vertices([xyz(ns[j:j+3]) for j in range(0,len(ns),3)])
 obj=bpy.data.objects.new(k,mesh);sc.collection.objects.link(obj);obj.matrix_world=transform(d['matrix']);slots={}
 for poly,f in zip(mesh.polygons,faces):
  if d['material']: key=d['material'];mt=mat(None,key)
  else:
   j=f[0]*4;key=tuple(tint[j:j+4]+surf[j:j+4]);mt=mat(key,None)
  if key not in slots:slots[key]=len(slots);obj.data.materials.append(mt)
  poly.material_index=slots[key]
def aim(o,target):o.rotation_euler=(Vector(xyz(target))-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,p,target,size,energy,col):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=col; o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=xyz(p);aim(o,target)
for i,l in enumerate(D['lamps']):
 # Match source locations and hues, translate game power to an approximate offline exposure.
 if i<3: continue # warns are off in this stage
 d=bpy.data.lights.new('native lamp '+str(i),'POINT');d.energy=l['power']*42;d.shadow_soft_size=.25;d.color=tuple(min(1,max(.02,c)) for c in l['colour'])
 o=bpy.data.objects.new(d.name,d);sc.collection.objects.link(o);o.location=xyz(l['at'])
# Constant soft studio inspection lights, labeled and fixed across stock/candidate.
area('high inspection fill',(-5,25,9),(-10,3,-3),15,18000,(.63,.78,1))
area('rear inspection fill',(-25,13,-11),(-10,5,0),11,7500,(.77,.85,1))
area('pump inspection fill',(11,11,1),(14,0,0),9,7000,(.72,.86,1))
viewspec={
 'walk':([.0,2.15,12.9],[-4.4,4.0,-6],76),
 'wheel':([-25,14.7,13.9],[-8,5,-3.6],74),
 'pump':([10.6,2.9,11.2],[14.6,.65,-2.7],57),
 'gantry':([-17.5,22.2,12.8],[-11.4,17.7,-5.5],72),
}
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.clip_start=.08;cam.data.clip_end=150;cam.data.sensor_fit='HORIZONTAL';sc.camera=cam
for view in views:
 eye,target,fov=viewspec[view];cam.location=xyz(eye);aim(cam,target);cam.data.angle=math.radians(fov)
 sc.render.filepath=str(root/(v+'-'+view+('-draft' if quality=='draft' else '')+'.png'));bpy.ops.render.render(write_still=True)
