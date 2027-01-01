"""Offline matched source-model reconstruction, NOT game screenshot.
Source packed boxes unchanged. Source archive openings shown as static PBR proxy panels.
All candidate trim rendered at exact placement. No new geometry beyond these modules."""
import bpy, sys, math, gzip,json,collections, pathlib
from mathutils import Vector, Quaternion
src,fit,out=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(out)
d=json.load(gzip.open(src)); ft=json.load(gzip.open(fit))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.025;scene.cycles.use_denoising=False
scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.31,.37,.45,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.62
ORIGIN=(120,112,166)
def C(p):return (p[0]-ORIGIN[0],-(p[2]-ORIGIN[2]),p[1]-ORIGIN[1])
batches=collections.defaultdict(lambda:([],[]))
def box(name,lo,hi,T,color,emit=0,rough=.86):
 V,F=batches[(name,tuple(round(v,3) for v in color),round(emit,2),rough)];i=len(V)
 for x,y,z in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]:
  V.append(C(T([lo[0] if not x else hi[0],lo[1] if not y else hi[1],lo[2] if not z else hi[2]])))
 F.extend(tuple(i+j for j in face) for face in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)])
def world(f,p):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=p;return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def rowT(r,p):
 q=r['rot'];v=Quaternion((q['w'],q['x'],q['y'],q['z']))@Vector(p);return [r['center'][j]+v[j] for j in range(3)]
def rgb(r):
 code=d['palette'][r['paint']['tint']] if r.get('paint') and r['paint'].get('tint',-1)<len(d['palette']) else 0x916c57
 a=[((code>>sh)&255)/255 for sh in (16,8,0)]
 avg=sum(a)/3
 return tuple(.12+(.52*v*v+.12*avg)*.8 for v in a)
targetrows={r['row'] for h in d['targets'] for r in h['rows']}
for h in d['targets']:
 for r in h['rows']:
  half=r['half'];box('stock native box',[-v for v in half],half,lambda p,r=r:rowT(r,p),rgb(r))
 for f in h['fronts']:
  # Exact source facade projection. Both passes use the same proxy window and hung context.
  T=lambda p,f=f:world(f,p)
  for b in f['cutBays']:
   # Base host stays unchanged. Static source-window proxy only, no new openings in stock mesh.
   hole=b.get('hole');fill=b['fill']
   if not hole:continue
   x=b['x']+hole['x'];y=b['y']+hole['y'];w=hole['wide'];high=hole['high'];kind=fill.get('kind',fill['is'])
   if w<=.04 or high<=.04:continue
   behind=fill.get('behind',{});lit=behind.get('lit',0);hue=behind.get('hue',[1,.55,.24]);c=tuple(.016+float(k)*lit*.29 for k in hue)
   box('native aperture context', [x-.025,y-.025,.002],[x+w+.025,y+high+.025,.012],T,(.048,.045,.033))
   box('native aperture context',[x+.035,y+.035,.013],[x+w-.035,y+high-.035,.028],T,c,lit*.65,.43)
   for i in range(1,max(2,round(w/.8))): 
    xx=x+w*i/max(2,round(w/.8));box('native aperture context',[xx-.018,y+.025,.029],[xx+.018,y+high-.025,.034],T,(.058,.052,.042))
   if kind=='shutters':
    e=min(w*.46,(b['wide']-w)/2-.045)
    if e>.10:
     for a in [x-e-.02,x+w+.02]:box('native aperture context',[a,y-.02,.034],[a+e,y+high+.02,.06],T,(.09,.13,.105))
   if kind=='balcony':
    l=b['x']+b['wide']*.06;r=b['x']+b['wide']*.94
    box('native aperture context',[l,y-.16,.003],[r,y-.04,.95],T,(.22,.21,.18))
    if fill.get('rail')=='wall':box('native aperture context',[l,y-.04,.875],[r,y+.96,.95],T,(.15,.18,.16))
    else:
     box('native aperture context',[l,y+.94,.90],[r,y+.99,.955],T,(.08,.08,.07))
     for i in range(max(2,int((r-l)/.22))):
      x0=l+i*(r-l)/max(2,int((r-l)/.22));box('native aperture context',[x0,y-.035,.92],[x0+.025,y+.96,.95],T,(.08,.08,.07))
   else:box('native aperture context',[x-.08,y-.10,.004],[x+w+.08,y,.16],T,(.20,.19,.15))
# Other stock actual group structural rows in the local arc, not unrelated background building substitutes.
context=[]
for r in d['rows']:
 if not r['far'] or r['inside'] or r['hull'] or r.get('tilt') or r['row'] in targetrows or r.get('group')!='627':continue
 x,y,z=r['center'];hx,hy,hz=r['half']
 if not (90<x<170 and 94<y<141 and z>148 and hx>=1.5 and hz>=1.5 and (r.get('paint') or {}).get('as',0)<64):continue
 context.append(r)
for r in context:
 half=r['half'];box('stock structural context',[-v for v in half],half,lambda p,r=r:rowT(r,p),rgb(r))
for p in ft['fits']:
 for q in p['parts']:
  box('trial relief',q['lo'],q['hi'],lambda v,p=p:world(p,v),tuple(q['rgb']))
mats={};objects=[]
for (name,color,emit,rough),(vertices,faces) in batches.items():
 if not vertices:continue
 mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces);mesh.update()
 m=bpy.data.materials.new(name+' '+str(color));m.use_nodes=True;m.diffuse_color=(*color,1);n=m.node_tree.nodes; bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=emit
 if 'box' in name or 'structural' in name or 'trial' in name:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.2;tex.inputs['Detail'].default_value=3.;tex.inputs['Roughness'].default_value=.78
  coord=n.new('ShaderNodeTexCoord');m.node_tree.links.new(coord.outputs['Object'],tex.inputs['Vector']);ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.7 for v in color),1);ramp.color_ramp.elements[1].color=(*(min(.88,v*1.22) for v in color),1);m.node_tree.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);m.node_tree.links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
 mesh.materials.append(m);o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);objects.append((name,o))
def orient(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,color,pos):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=color;l.angle=.11;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=C(pos);orient(o,C(ORIGIN))
sun('warm raking key',2.0,(1,.83,.65),(185,155,210));sun('sky bounce',.22,(.5,.7,1),(75,155,110))
ca=bpy.data.cameras.new('Source-coordinate review camera');cam=bpy.data.objects.new('Source-coordinate review camera',ca);scene.collection.objects.link(cam);scene.camera=cam;ca.type='PERSP';ca.lens=42;ca.clip_start=.05;ca.clip_end=500;cam.location=C((191,146,215));orient(cam,C((128,114,166)))
# Identical render camera/light in each pass.
for lab,trial in [('stock',False),('trial',True)]:
 for name,o in objects:
  if name=='trial relief':o.hide_render=not trial
 scene.render.filepath=str(out/(lab+'.png'));bpy.ops.render.render(write_still=True)
print('native stock target rows',len(targetrows),'native surrounding structural context rows',len(context),'candidate modules',len(ft['fits']))
