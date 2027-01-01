"""Matched CPU inspection of the native gorge geometry. Offline approximate scan colours; not gameplay."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];root=Path(args[0]);v=args[1];views=args[2].split(',');quality=args[3] if len(args)>3 else 'final'
D=json.loads((root/(v+'.scene.json')).read_text())
def xyz(a):return (a[0],-a[2],a[1])
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def transform(m):return C @ Matrix(tuple(tuple(m[j*4+i] for j in range(4)) for i in range(4))) @ C.inverted()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=12 if quality=='draft' else 24;sc.cycles.adaptive_threshold=.035 if quality=='draft' else .05;sc.cycles.adaptive_min_samples=8
sc.cycles.use_denoising=False
sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=1;sc.cycles.sample_clamp_indirect=3.0
sc.render.resolution_x=640 if quality=='draft' else 850
sc.render.resolution_y=440 if quality=='draft' else 566
sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.55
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
  l.new(tex.outputs['Fac'],ramp.inputs['Fac'])
  # Source scan means plus anisotropic grime proxy. Long vertical streaks differentiate aged wet concrete.
  if scan and scan['kind'] in ('concrete','plaster'):
   vec=n.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=(1.2,1.2,.09);l.new(geo.outputs['Position'],vec.inputs[0])
   damp=n.new('ShaderNodeTexNoise');damp.inputs['Scale'].default_value=2.6;damp.inputs['Detail'].default_value=2.6;l.new(vec.outputs[0],damp.inputs['Vector'])
   dr=n.new('ShaderNodeValToRGB');dr.color_ramp.elements[0].position=.22;dr.color_ramp.elements[0].color=(.31,.38,.38,1);dr.color_ramp.elements[1].position=.68;dr.color_ramp.elements[1].color=(1,1,1,1);l.new(damp.outputs['Fac'],dr.inputs[0])
   comb=n.new('ShaderNodeMixRGB');comb.blend_type='MULTIPLY';comb.inputs[0].default_value=.65;l.new(ramp.outputs[0],comb.inputs[1]);l.new(dr.outputs[0],comb.inputs[2]);l.new(comb.outputs[0],bs.inputs['Base Color'])
  else:l.new(ramp.outputs['Color'],bs.inputs['Base Color'])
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
# Explicitly matched inspection lighting to reveal architecture that the game keeps dark.
area('upstream blue fill',(-89,41,172),(-109,26,220),24,13500,(.70,.80,1))
area('downstream amber fill',(-112,22,227),(-102,43,202),17,8000,(1,.73,.48))
area('midday river bounce',(-102,16,198),(-110,38,218),19,12000,(.78,.86,1))
area('high warm beam',(-113,48,211),(-104,28,202),13,10500,(1,.85,.62))
area('east grazing fill',(-98,35,215),(-121,36,225),18,8000,(.73,.86,1))
viewspec={'gorge':([-89.5,26.3,182.0],[-109.4,36.8,221.0],77)}
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.clip_start=.08;cam.data.clip_end=230;cam.data.sensor_fit='HORIZONTAL';sc.camera=cam
for view in views:
 eye,target,fov=viewspec[view];cam.location=xyz(eye);aim(cam,target);cam.data.angle=math.radians(fov)
 sc.render.filepath=str(root/(v+'-'+view+('-draft' if quality=='draft' else '')+'.png'));bpy.ops.render.render(write_still=True)
