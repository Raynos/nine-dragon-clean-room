"""Matched isolated packed-geometry scene views. Not actual game shading, lighting, or gameplay."""
import bpy,json,math,pathlib,sys
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]); 
data=json.loads((root/'native-models.json').read_text()); ctx=json.loads((root/'context.json').read_text()); pl=json.loads((root/'placements.json').read_text()); fit=json.loads((root/'fit.json').read_text())
fitkeys={(r['row'],r['id']) for r in fit['accepted']}
bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.02
scene.render.resolution_x=1100;scene.render.resolution_y=688;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.15
scene.world=bpy.data.worlds.new('Deep blue studio air');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.27,.36,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.38
def R(p):return (p[0],-(p[2]+140),p[1]-302)
def V(p):return (p[0],-p[2],p[1])
def chunk(x,n):return [x[i:i+n] for i in range(0,len(x),n)]
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
materials={}
def material(key, rgb, rough, metal=0, detail=False):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
 bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 bs.inputs['Base Color'].default_value=(*rgb,1)
 if detail:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.6;tex.inputs['Detail'].default_value=3.;tex.inputs['Roughness'].default_value=.7
  r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.15;r.color_ramp.elements[1].position=.85
  r.color_ramp.elements[0].color=(*(v*.76 for v in rgb),1);r.color_ramp.elements[1].color=(*(min(.95,v*1.23) for v in rgb),1)
  tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Geometry'] if 'Geometry' in tc.outputs else tc.outputs['Object'],tex.inputs['Vector']);l.new(tex.outputs['Fac'],r.inputs['Fac']);l.new(r.outputs['Color'],bs.inputs['Base Color'])
 materials[key]=m;return m
# Stock packed boxes; exact original centers, sizes, yaw, palette. The live facade/window textures, moving
# actors, dress, terrain, dynamic masks and atmosphere are NOT depicted. Both variants use the same scene.
verts=[]; faces=[]; mi=[]; mats=[]; mk={}
for r in ctx['context']:
 if math.hypot(r['center'][0],r['center'][2]+140)>38.2:continue # omit neighboring territory not needed for fixture
 x,y,z=r['center'];hx,hy,hz=r['half']; q=r['rot']; c=1-2*q['y']**2; si=2*q['y']*q['w']
 base=len(verts)
 for ix,iy,iz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
   a=ix*hx; b=iz*hz; verts.append(R((x+c*a+si*b,y+iy*hy,z-si*a+c*b)))
 faces.extend([[base+j for j in f] for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
 paint=r['paint'] or {'tint':0,'as':0}; code=paint['as'];tint=paint['tint'];col=ctx['palette'][tint]
 rgb=tuple(min(.85,((col>>off&255)/255.)**2*1.20) for off in [16,8,0])
 # Reflect only authored palette with a modest generic uniform plaster noise. No fake window shader.
 key=('base',tint,code)
 if key not in mk: mk[key]=len(mats);mats.append(material(key,rgb,.83 if code not in [25] else .6,detail=True))
 mi.extend([mk[key]]*6)
mesh=bpy.data.meshes.new('Original native coarse box mesh');mesh.from_pydata(verts,[],faces);mesh.update()
for m in mats:mesh.materials.append(m)
for p,i in zip(mesh.polygons,mi):p.material_index=i
stock=bpy.data.objects.new('White wards original packed boxes - subset',mesh);scene.collection.objects.link(stock)
def objmesh(native):
 attr=lambda k:chunk(native['attrs'][k]['array'],native['attrs'][k]['stride'])
 p=attr('position'); t=attr('aTint'); st=attr('aSurf'); idx=chunk(native['index'],3)
 m=bpy.data.meshes.new(native['id']+' '+native['tier']);m.from_pydata([V(v) for v in p],[],idx);m.update()
 m.normals_split_custom_set_from_vertices([V([n/127 for n in q[:3]]) for q in attr('normal')]);keys={}
 for f,ii in zip(m.polygons,idx):
  j=ii[0]; a,b,c,wet=t[j];sc,grime,glow,metal=st[j]; k=(a,b,c,wet,sc,grime,glow,metal)
  if k not in keys:
   keys[k]=len(keys);mean=data['scans'][sc]['mean'] if sc!=255 else [1,1,1];rgb=tuple(min(.92,v*q/127.5) for v,q in zip(mean,[a,b,c]));m.materials.append(material(('native',k),rgb,.88-.4*wet/255,metal/255,True))
  f.material_index=keys[k];f.use_smooth=True
 return m
models={(d['id'],d['tier']):objmesh(d) for d in data['native']}
tierobjs={'close':[],'far':[]}
for p in pl['placements']:
 for k,mesh in models.items():
  id,tier=k
  if (p['row'],id) not in fitkeys:continue
  o=bpy.data.objects.new(id+' row '+str(p['row'])+' '+tier,mesh);scene.collection.objects.link(o);o.location=R(p['faceCenter']);o.rotation_euler=(0,0,p['yawDeg']*math.pi/180*-1); # +native-Y quaternion becomes Blender +Z, verify below
  # Native +Z converts to Blender -Y; Blender +Z turn of yaw produces X>0 for positive yaw.
  o.rotation_euler.z=p['yawDeg']*math.pi/180; o.scale.z=p['scaleY']
  normal=Vector((0,-1,0));normal.rotate(o.rotation_euler.to_quaternion());assert (normal-Vector(V(p['outward']))).length<2e-5
  o.hide_render=True;tierobjs[tier].append(o)
# matched dusk neutral studio illumination. The renderer is not the game.
sun=bpy.data.lights.new('Warm raking light','SUN');sun.energy=1.8;sun.angle=.22;sun.color=(1,.83,.68);o=bpy.data.objects.new('sun',sun);scene.collection.objects.link(o);o.location=R((-75,365,-60));orient(o,R((0,302,-140)))
rim=bpy.data.lights.new('Cool sky direction','SUN');rim.energy=.65;rim.angle=.35;rim.color=(.66,.8,1);o=bpy.data.objects.new('rim',rim);scene.collection.objects.link(o);o.location=R((100,370,-200));orient(o,R((0,302,-140)))
d=bpy.data.cameras.new('Fixed review cameras');cam=bpy.data.objects.new('Camera',d);scene.collection.objects.link(cam);scene.camera=cam;d.sensor_fit='VERTICAL';d.clip_start=.12;d.clip_end=1000
def shot(name,eye,look,fov,tier,source=False):
 cam.location=R(eye);orient(cam,R(look));d.angle_y=math.radians(fov);scene.render.resolution_x=1440 if source else 1100;scene.render.resolution_y=900 if source else 688;scene.render.use_border=False
 bpy.context.view_layer.update()
 if source:
  pts=[]
  for p in pl['placements']:
   x,y,z=p['center']; h=p['half'][1];
   for dx,dy,dz in [(-4,-h,-3),(-4,h,3),(4,-h,3),(4,h,-3)]:
    a=world_to_camera_view(scene,cam,Vector(R((x+dx,y+dy,z+dz))));pts.append(a)
  scene.render.use_border=True;scene.render.use_crop_to_border=True
  scene.render.border_min_x=max(0,min(q.x for q in pts)-.045);scene.render.border_max_x=min(1,max(q.x for q in pts)+.045);scene.render.border_min_y=max(0,min(q.y for q in pts)-.056);scene.render.border_max_y=min(1,max(q.y for q in pts)+.056)
  assert scene.render.border_min_x<scene.render.border_max_x and scene.render.border_min_y<scene.render.border_max_y
 for label,show in [('stock',False),('trial',True)]:
  for kind,objs in tierobjs.items():
   for o in objs:o.hide_render=not(show and kind==tier)
  scene.render.filepath=str((root/(name+'-'+label+'.png')).resolve());
  if not pathlib.Path(scene.render.filepath).exists():bpy.ops.render.render(write_still=True)
 # hide all new geometry between shots
 for objs in tierobjs.values():
  for ob in objs:ob.hide_render=True
shot('01-ring',(42,328,-26),(0,318,-140),48,'far')
shot('02-skin',(43,315,-72),(12,305,-119),39,'close')
# Exact authored canyon lens, crop of the original game-view-sized frame; only local geometry is drawn.
eye=(3.8,281,132); f=math.radians(188); p=math.radians(-6);look=tuple(a+20*b for a,b in zip(eye,(math.sin(f)*math.cos(p),math.sin(p),math.cos(f)*math.cos(p))))
shot('03-canyon',eye,look,58,'far',True)
