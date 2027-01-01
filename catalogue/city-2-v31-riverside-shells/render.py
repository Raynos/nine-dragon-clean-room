"""Matched isolated actual packed native box/hull scene. Not game shader, gameplay or full city rendering."""
import bpy,json,math,pathlib,sys
from mathutils import Vector
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]); data=json.loads((root/'native-models.json').read_text());exact=json.loads((root/'native-exact.json').read_text()); rows=json.loads((root/'rows.json').read_text()); pl=json.loads((root/'placements.json').read_text())
ids={(r['row'],r['cell'],tuple(r['center'])) for r in pl['placements'] if r.get('mode')!='overlay'}; key=lambda r:(r['row'],r['cell'],tuple(r['center']));bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=1;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.045;scene.render.resolution_x=1100;scene.render.resolution_y=662;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=3
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.3;scene.world=bpy.data.worlds.new('Cool river atmosphere');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.26,.34,.46,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def R(p):return (p[0]+75,-(p[2]+100),p[1]-64)
def V(p):return (p[0],-p[2],p[1])
def chunk(x,n):return [x[i:i+n] for i in range(0,len(x),n)]
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
materials={}
def mat(key,rgb,rough,metal=0):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
 bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.7;tex.inputs['Detail'].default_value=3.;tex.inputs['Roughness'].default_value=.72
 r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.12;r.color_ramp.elements[1].position=.88
 r.color_ramp.elements[0].color=(*(v*.77 for v in rgb),1);r.color_ramp.elements[1].color=(*(min(.95,v*1.23) for v in rgb),1)
 tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],tex.inputs['Vector']);l.new(tex.outputs['Fac'],r.inputs['Fac']);l.new(r.outputs['Color'],bs.inputs['Base Color']);materials[key]=m;return m
# Construct exact original box & hull geometry. Target rows are separate stock subset and swapped only in trial.
def coarse(sel,name):
 verts=[];faces=[];mi=[];mats=[];mk={}
 for r in rows['rows']:
  if not sel(r):continue
  x,y,z=r['center'];hx,hy,hz=r['half'];q=r['rot'];c=1-2*q['y']**2;si=2*q['y']*q['w'];base=len(verts)
  for ix,iy,iz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
   if r['hull']:
    j=((ix>0)+2*(iy>0)+4*(iz>0))*3;a,h,b=r['hull'][j:j+3]
   else:a,h,b=ix*hx,iy*hy,iz*hz
   verts.append(R((x+c*a+si*b,y+h,z-si*a+c*b)))
  faces.extend([[base+j for j in f] for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
  paint=r['paint'] or {'tint':0,'as':0};code=paint['as'];tint=paint['tint'];col=rows['palette'][tint];rgb=tuple(min(.85,((col>>off&255)/255.)**2*1.2) for off in [16,8,0]);material_key=('stock',tint,code)
  if material_key not in mk:mk[material_key]=len(mats);mats.append(mat(material_key,rgb,.83))
  mi.extend([mk[material_key]]*6)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 for m in mats:mesh.materials.append(m)
 for p,i in zip(mesh.polygons,mi):p.material_index=i
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj);return obj
stock=coarse(lambda r:r['far'] and key(r) in ids,'Stock selected rows');context=coarse(lambda r:r['far'] and key(r) not in ids,'Packed scene context incl original arch hulls')
# Actual terrain triangles from current packed land file. No made-up terrain or new skyline.
verts=[];faces=[]
for tri in rows['land']:
 base=len(verts);verts.extend([R(v) for v in tri]);faces.append((base,base+1,base+2))
land=bpy.data.meshes.new('Packed land current exact triangles');land.from_pydata(verts,[],faces);land.update();land.materials.append(mat('actual rock',(.23,.265,.22),.9));o=bpy.data.objects.new('Actual packed land',land);scene.collection.objects.link(o)
# Source-dice-derived window openings on original coarse paint-bearing faces. These are static proxy window panels used
# equally in both proof pictures, not changes to the live shader, or a claim of actual room/occlusion in gameplay.
windows=json.loads((root/'windows-context.json').read_text());verts=[];faces=[];keys=[]
wmat=[mat('stock window trim',(.18,.20,.17),.68),mat('stock dark glass',(.021,.036,.041),.42),mat('stock shutters',(.10,.22,.15),.75),mat('stock warm lit proxy',(.34,.21,.07),.62)]
for r in windows:
 x,y,z=r['center'];a=math.radians(r['yaw']);ca=math.cos(a);si=math.sin(a);w=r['width'];h=r['height'];
 def rect(x0,x1,y0,y1,o,key):
  p=len(verts);verts.extend([R((x+ca*u+si*o,y+v,z-si*u+ca*o)) for u,v in [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]]);faces.append((p,p+1,p+2,p+3));keys.append(key)
 rect(-w/2,w/2,-h/2,h/2,0,0);e=min(.085,w*.12,h*.12);rect(-w/2+e,w/2-e,-h/2+e,h/2-e,.007,2 if r['kind']=='shutters' else 3 if r['lit']>.7 else 1)
 if r['kind']!='shutters':rect(-.035,.035,-h/2+e,h/2-e,.011,0);rect(-w/2+e,w/2-e,h*.15,h*.15+.04,.011,0)
m=bpy.data.meshes.new('Native deterministic opening context');m.from_pydata(verts,[],faces);m.update()
for mat0 in wmat:m.materials.append(mat0)
for p,i in zip(m.polygons,keys):p.material_index=i
o=bpy.data.objects.new('Stock derived window plan, unchanged in pair',m);scene.collection.objects.link(o)

placements={r['row']:r for r in pl['placements']}; objects=[]
for native in exact['native']:
 if native['tier']!='far':continue
 attr=lambda k:chunk(native['attrs'][k]['array'],native['attrs'][k]['stride']);p=attr('position');t=attr('aTint');st=attr('aSurf');idx=chunk(native['index'],3)
 m=bpy.data.meshes.new(native['id']+' '+str(native['row']));m.from_pydata([V(v) for v in p],[],idx);m.update();m.normals_split_custom_set_from_vertices([V([n/127 for n in q[:3]]) for q in attr('normal')]);keys={}
 for f,ii in zip(m.polygons,idx):
  j=ii[0]; a,b,c,wet=t[j];sc,grime,glow,metal=st[j]; k=(a,b,c,wet,sc,grime,glow,metal)
  if k not in keys:
   keys[k]=len(keys);mean=data['scans'][sc]['mean'] if sc!=255 else [1,1,1];rgb=tuple(min(.92,v*q/127.5) for v,q in zip(mean,[a,b,c]));m.materials.append(mat(('native',k),rgb,.88-.4*wet/255,metal/255))
  f.material_index=keys[k];f.use_smooth=True
 r=placements[native['row']];o=bpy.data.objects.new(m.name,m);scene.collection.objects.link(o);o.location=R(r['center']);o.rotation_euler.z=2*math.atan2(r['rot']['y'],r['rot']['w']);objects.append(o)
for name,energy,col,loc in [('Warm eastern raking sunlight',2.4,(1,.82,.60),(-28,145,-65)),('Blue river fill',.65,(.64,.77,1),(-45,111,-145))]:
 l=bpy.data.lights.new(name,'SUN');l.energy=energy;l.angle=.24;l.color=col;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=R(loc);orient(o,R((-76,72,-100)))
d=bpy.data.cameras.new('Fixed quay review camera');cam=bpy.data.objects.new('Review camera',d);scene.collection.objects.link(cam);scene.camera=cam;d.sensor_fit='VERTICAL';d.clip_start=.1;d.clip_end=500
# Distinct review angles, compare only same camera/lighting per pair.
eye=(-31,88,-99);look=(-75,74,-99);cam.location=R(eye);orient(cam,R(look));d.angle_y=math.radians(44)
for label,show in [('stock',False),('trial',True)]:
 stock.hide_render=show
 for o in objects:o.hide_render=not show
 scene.render.filepath=str(root/('quay-'+label+'.png'));bpy.ops.render.render(write_still=True)
