"""Offline matched native Middle mesh render. No live scene, fake camera, or shader claim.
Stock geometry and window/rail state come from current worker source; simplified
CPU visual material evaluation approximates its WebGPU shaders identically in both views.
"""
import bpy, sys, os, math, json,gzip
from mathutils import Vector
from pathlib import Path
inp,out=sys.argv[sys.argv.index('--')+1:]; out=Path(out)
d=json.load(gzip.open(inp)); center=d['cityCenter']
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.03
scene.render.resolution_x=1200;scene.render.resolution_y=850;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False;scene.render.threads_mode='FIXED';scene.render.threads=4
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.world.color=(.13,.18,.23)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.28,.37,.50,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
def C(p):return (p[0]-center[0],-(p[2]-center[2]),p[1]-center[1])
def chunks(a,n):return list(zip(*(iter(a),)*n))
materials={};lamp=((1,.43,.12),(1,.56,.22),(.62,.86,1),(1,.24,.12),(.5,1,.74),(1,.6,.31),(1,.83,.62))
def mat(rgb,kind='surface',emit=0):
 rgb=tuple(max(.001,min(1,round(v,3))) for v in rgb);key=(rgb,kind,round(emit,2))
 if key in materials:return materials[key]
 m=bpy.data.materials.new('%s %s'%(kind,rgb));m.diffuse_color=(*rgb,1);m.use_nodes=True
 n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=.88 if kind!='glass' else .4
 if kind=='glass':p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emit
 if kind=='wall':
  # Uniform weathered plaster approximation, same for stock/trial.
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3.;noise.inputs['Detail'].default_value=2.5;noise.inputs['Roughness'].default_value=.72
  coord=n.new('ShaderNodeTexCoord');m.node_tree.links.new(coord.outputs['Object'],noise.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.12;ramp.color_ramp.elements[1].position=.85
  ramp.color_ramp.elements[0].color=(*(v*.68 for v in rgb),1);ramp.color_ramp.elements[1].color=(*(min(.95,v*1.28) for v in rgb),1)
  m.node_tree.links.new(noise.outputs['Fac'],ramp.inputs['Fac']);m.node_tree.links.new(ramp.outputs['Color'],p.inputs['Base Color'])
 materials[key]=m;return m
def built(name,q,bar=False):
 v=chunks(q['attrs']['position']['data'],3);put=chunks(q['attrs']['aPut']['data'],4);by=chunks(q['attrs']['aBy']['data'],4);tone=chunks(q['attrs']['tone']['data'],4);ind=chunks(q['index'],6)
 V=[];F=[];M=[];mats=[];keys={}
 def append(points,material):
  k=material.name
  if k not in keys:keys[k]=len(mats);mats.append(material)
  i=len(V);V.extend([tuple(p) for p in points]);F.append([i,i+1,i+2,i+3]);M.append(keys[k])
 for a,b,c,aa,cc,four in ind:
  # Native Middle emits quads, no triangle reshaping. Render approximated
  # material and true window/rail UV from the original quads.
  if (a,c)!=(aa,cc):raise ValueError('unexpected index')
  pt=[Vector(C(v[j])) for j in [a,b,c,four]];p=put[a];y=by[a];t=tone[a];typ=p[0]
  uvec=pt[1]-pt[0];vvec=pt[3]-pt[0];normal=uvec.cross(vvec)
  if normal.length<1e-7:continue
  normal.normalize()
  def region(u0,v0,u1,v1,m,z=.0008):
   if u1-u0<.00001 or v1-v0<.00001:return
   append([pt[0]+uvec*u+vvec*w+normal*z for u,w in [(u0,v0),(u1,v0),(u1,v1),(u0,v1)]],m)
  if typ==3:
   w=max(t[0]/40,.03);h=max(t[1]/40,.03);color=tuple((v/255)**2 for v in y[:3]);metal=mat(color,'bars')
   n=math.floor(w/.13)+1
   for i in range(n):
    x=i*.13/w;delta=.013/w;region(max(0,x-delta),0,min(1,x+delta),1,metal,0)
   for i in range(math.floor(h/.5)+1):
    yy=i*.5/h;dy=.0175/h;region(0,max(0,yy-dy),1,min(1,yy+dy),metal,.001)
   region(0,max(0,1-.05/h),1,1,metal,.0015);region(0,0,1,min(1,.04/h),metal,.0015)
   continue
  if typ==1:
   # room state lamp/curtain preserved from native aBy/aPut;
   # approximation of game glass shader, no fake occupied rooms.
   W=max(y[0]/40,.1);H=max(y[1]/40,.1);hue=min(6,y[3]//8);drawn=(y[3]%8)/7;lit=p[3]/255
   glow=lamp[hue];rgb=tuple((.020,.025,.032)[i]+glow[i]*lit*.34 for i in range(3));glass=mat(rgb,'glass',lit*1.9)
   region(0,0,1,1,glass,0)
   if drawn>.25:region(0,.025,min(.80,drawn*.8),.975,mat(tuple(v*(.83+.1*lit) for v in (.16,.115,.08)),'glass',lit*.45),.001)
   frame=mat((.055,.06,.057),'wood frame')
   n=max(1,round(W/.8));dx=.045/W;dy=.05/H
   for j in range(n+1):region(max(0,j/n-dx),0,min(1,j/n+dx),1,frame,.002)
   region(0,0,1,min(.5,dy),frame,.002);region(0,max(.5,1-dy),1,1,frame,.002);region(0,max(.0,.70-.025/H),1,min(1,.70+.025/H),frame,.0022)
   continue
  # Middle aBy stores square-root encoded linear RGB and aPut.w face light.
  crowd=sum(put[j][3] for j in [a,b,c,four])/(4*255)
  col=tuple((v/255)**2*(.70+.3*crowd) for v in y[:3])
  region(0,0,1,1,mat(col,'wall' if typ==0 else 'surface'),0)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(V,[],F);mesh.update()
 for m in mats:mesh.materials.append(m)
 for p,i in zip(mesh.polygons,M):p.material_index=i
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj);return obj
stock=built('Actual native flat Middle stock geometry',d['stock']);trial=built('Same actual native geometry + six relief designs',d['trial']);rail=built('Unchanged native railing masks',d['bars'],True)
# Real original source context boxes, kept identical stock/trial. For selected
# native worker front owners, retain source cores tucked 2 cm behind actual
# window-facing surface (CPU-only preview of wall draw). No new city blocks.
sel={int(q['piece']):q for q in d['selected']}
# Piece indices are separate from IDs. Match exact authored original envelope by center.
selected=[q['p'] for q in d['selected']]
V=[];F=[];M=[];mats=[];keys={}
def addbox(cx,cy,cz,hx,hy,hz,yaw,rgb,kind='wall'):
 if min(hx,hy,hz)<.001:return
 t=yaw;co,si=math.cos(t),math.sin(t)
 corners=[(cx+co*x+si*z,cy+y,cz-si*x+co*z) for x,y,z in [(-hx,-hy,-hz),(hx,-hy,-hz),(hx,hy,-hz),(-hx,hy,-hz),(-hx,-hy,hz),(hx,-hy,hz),(hx,hy,hz),(-hx,hy,hz)]]
 idx=len(V);V.extend(C(v) for v in corners)
 F.extend([[idx+j for j in f] for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
 key=tuple(round(c,3) for c in rgb)
 if key not in keys:keys[key]=len(mats);mats.append(mat(rgb,kind))
 M.extend([keys[key]]*6)
for r in d['context']:
 # Explicit diagnostic cutaway: hide NONSELECTED source architecture; only
 # selected existing housing cores remain. Actual context image is separate.
 if not any(abs(r['x']-q['c'][0])<.01 and abs(r['z']-q['c'][2])<.01 and abs(r['y']-q['c'][1])<=q['size'][1]/2+.01 for q in selected): continue
 # Keep real context massing. Native target housing surfaces use worker draw;
 # original selected cores must not z-fight with the stock and trial.
 cx,cy,cz=r['x'],r['y'],r['z']; hx,hy,hz=r['hx'],r['hy'],r['hz']
 if any(abs(cx-q['c'][0])<.01 and abs(cz-q['c'][2])<.01 and abs(cy-q['c'][1])<=q['size'][1]/2+.01 for q in selected):hx=max(.002,hx-.028);hz=max(.002,hz-.028)
 paint=r['paint'] or {'tint':0,'as':0};col=d['palette'][paint.get('tint',0) or 0]
 rgb=tuple(min(.85,((col>>off&255)/255.)**2*1.2) for off in [16,8,0])
 addbox(cx,cy,cz,hx,hy,hz,r['ang'],rgb)
mesh=bpy.data.meshes.new('Native source context');mesh.from_pydata(V,[],F);mesh.update()
for m in mats:mesh.materials.append(m)
for p,i in zip(mesh.polygons,M):p.material_index=i
ctx=bpy.data.objects.new('Verified original White Wards context subset; CPU approximation',mesh);scene.collection.objects.link(ctx)
# Raking afternoon shade, matched between passes. Not the game's light.
def orient(o,look):o.rotation_euler=(Vector(look)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,p,target):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.12;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=p;orient(o,target)
sun('Warm dusk key',2.5,(1,.82,.64),(65,-40,75),(0,0,0))
sun('Cool sky rim',.35,(.52,.71,1),(-60,65,40),(0,0,0))
# Source camera eye verified; reroute optical axis to existing house, crop to target.
# Same eye, focal width and light for matched before/after; not game full FOV or screenshot.
camdata=bpy.data.cameras.new('Market-eye review crop');cam=bpy.data.objects.new('Market-eye review crop',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.sensor_fit='VERTICAL';camdata.angle_y=math.radians(16.8);camdata.clip_start=.05;camdata.clip_end=900
cam.location=C(d["eye"]);orient(cam,(0,0,0))
for label,isTrial in [('stock',False),('trial',True)]:
 stock.hide_render=isTrial;trial.hide_render=not isTrial;scene.render.filepath=str(out/('cutaway-'+label+'.png'));bpy.ops.render.render(write_still=True)
