"""Matched actual packed context, re-aimed inspection. Camera eye and stock controls identical; no gameplay claim."""
import bpy,sys,pathlib,json,gzip,math,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from mathutils import Vector
p=pathlib.Path(sys.argv[sys.argv.index('--')+1]);w=pathlib.Path(sys.argv[sys.argv.index('--')+2])
rec=json.load(open(p/'route-proof.json'));src=json.load(gzip.open(w/'native-stock.json.gz'));models=json.load(gzip.open(w/'model-scene.json.gz'))
targetset={(a[0],a[1],a[2]) for a in rec['admitted']};models=[m for m in models if (m['source']['cell'],m['source']['row'],m['source']['piece']) in targetset]
assert len(models)==18
eye=np.array(rec['route']['eye'],dtype=float);aim=np.array([-176.7,370.,-180.]);fov=25.
forward=aim-eye;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
R=lambda v:(v[0]-eye[0],-(v[2]-eye[2]),v[1]-eye[1])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=56;S.cycles.adaptive_threshold=.019;S.cycles.use_denoising=False;S.cycles.max_bounces=3;S.cycles.diffuse_bounces=1
S.render.resolution_x=1152;S.render.resolution_y=800;S.render.resolution_percentage=100;S.render.threads_mode='FIXED';S.render.threads=2
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.world=bpy.data.worlds.new('Gorge light review');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.46,.60,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.55
mats={}
def material(k,col=None,tex=False,vertex=False):
 if k in mats:return mats[k]
 m=bpy.data.materials.new(str(k));m.use_nodes=True;n=m.node_tree.nodes;b=n.get('Principled BSDF');b.inputs['Roughness'].default_value=.83
 if tex:
  t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(w/k));t.extension='EXTEND';t.interpolation='Linear';m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
 elif vertex:
  t=n.new('ShaderNodeVertexColor');t.layer_name='source-palette';m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
 else:b.inputs['Base Color'].default_value=(*col,1)
 mats[k]=m;return m
def obj(name,V,F,M,UV=None,colors=None):
 me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update();slots={}
 for m in M:
  if m.name not in slots:slots[m.name]=len(slots);me.materials.append(m)
 if len(slots)==1:pass
 else:
  for i,f in enumerate(me.polygons):f.material_index=slots[M[i].name]
 if UV:
  uv=me.uv_layers.new(name='source UV')
  for i,lo in enumerate(me.loops):uv.data[i].uv=UV[lo.vertex_index]
 if colors is not None:
  ca=me.color_attributes.new(name='source-palette',type='FLOAT_COLOR',domain='POINT')
  ca.data.foreach_set('color',np.c_[np.clip(colors,0,1)**2.2,np.ones(len(colors))].astype(np.float32).ravel())
 o=bpy.data.objects.new(name,me);S.collection.objects.link(o);return o
V=np.fromfile(w/'route-context-pos.bin',np.float32).reshape(-1,3);C=np.fromfile(w/'route-context-rgb.bin',np.float32).reshape(-1,3);I=np.fromfile(w/'route-context-idx.bin',np.uint32).reshape(-1,3)
# Retain exact source primitives if they intersect a conservative projected crop around the inspection lens; main context source frustum unchanged.
D=V[I]-eye;xx=D@right;yy=D@up;zz=D@forward;t=math.tan(math.radians(fov/2));zmax=zz.max(axis=1);radX=zmax*t*1152/800;radY=zmax*t
keep=(zmax>.1)&(xx.min(axis=1)<radX)&(xx.max(axis=1)>-radX)&(yy.min(axis=1)<radY)&(yy.max(axis=1)>-radY)
F=I[keep];used,rev=np.unique(F.ravel(),return_inverse=True);F=rev.reshape(-1,3)
meshV=V[used]-eye;meshV=meshV[:,[0,2,1]];meshV[:,1]*=-1
ctxmat=material('Actual source palette',vertex=True)
obj('Native stock frustum exact faces',meshV.tolist(),F.tolist(),[ctxmat],colors=C[used]);print('context',len(F),flush=True)
cols={'stock':(.24,.26,.23),'edge':(.4,.31,.18),'shadow':(.105,.17,.15),'dark':(.043,.075,.075)}
arms=[]
for key in ('stock','candidate'):
 obs=[]
 for m in models:
  V=[];F=[];M=[];UV=[]
  for part in m[key]:
   mat=part['mat']
   if mat=='stock':
    c=src['palette'][m['source']['paint']['tint']];color=tuple(max(.01,((c>>k&255)/255.)**2.2) for k in [16,8,0]);ma=material(('stock',color),color)
   else:ma=material(mat,cols.get(mat),mat.endswith('.png'))
   n=len(V);V.extend(map(R,part['vertices']));F.extend([tuple(n+k for k in f) for f in part['triangles']]);M.extend([ma]*len(part['triangles']));UV.extend([(a,1-b) for a,b in part.get('uv',[[0,0]]*len(part['vertices']))])
  obs.append(obj(m['design']+' '+m['source']['piece']+' '+key,V,F,M,UV))
 arms.append(obs)
def orient(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,at):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.09;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=at;orient(o,(0,0,0))
sun('Matched warm key',3.2,(1,.85,.68),(80,60,115));sun('Blue gorge fill',.42,(.62,.77,1),(-55,-90,60))
cam=bpy.data.cameras.new('Exact source eye, detail examination');o=bpy.data.objects.new(cam.name,cam);S.collection.objects.link(o);S.camera=o;o.location=(0,0,0);orient(o,R(aim));cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(fov);cam.clip_start=.1;cam.clip_end=1000
for i,key in enumerate(('stock','candidate')):
 for j,obs in enumerate(arms):
  for o in obs:o.hide_render=i!=j
 S.render.filepath=str(w/(key+'-cycles.png'));bpy.ops.render.render(write_still=True)
I=[Image.open(w/(key+'-cycles.png')).convert('RGB') for key in ('stock','candidate')]
f=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
W=950;h=800;im=Image.new('RGB',(W*2+24,h+140),(18,26,30));d=ImageDraw.Draw(im)
d.text((19,10),'HANGING HOUSES · EXISTING 5045 STRUCTURAL STACKS',font=f(31,True),fill=(235,240,231));d.text((19,49),'Matched 56-sample Cycles inspection · same authored source eye · native packed geometry',font=f(19),fill=(170,197,193))
for i,a in enumerate(I):
 x=i*(W+24);d.text((x+16,79),['01 / STOCK SOURCE MODEL','02 / OPAQUE WALL & INWARD RELIEF'][i],font=f(20,True),fill=(231,219,187) if i==0 else (132,226,199));im.paste(a.crop((101,0,1051,800)),(x,108))
d.text((18,916),'18 uncut candidate source rows previewed; six cut owners held. All are near stream at authored mark. Not gameplay.',font=f(18),fill=(182,205,201))
im.save(p/'5045-detail-cycles-comparison.jpg',quality=89,optimize=True)
(p/'cycles-receipt.json').write_text(json.dumps({'pin':src['receipt']['sourceCommit'],'contextNativeTriangles':int(len(F)),'candidateRows':len(models),'fov':25.,'eye':eye.tolist(),'target':aim.tolist(),'samples':56,'photo':'5045-detail-cycles-comparison.jpg','sha256':hashlib.sha256((p/'5045-detail-cycles-comparison.jpg').read_bytes()).hexdigest(),'scope':'Native packed source geometry; source palette and procedural window proxy, no real gameplay, near admission held.'},indent=2)+'\n')
