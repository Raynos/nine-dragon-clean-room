"""Matched offline actual native geometry context. Includes all stock candidate camera-window boxes from extraction;
palette/paint proxy only, no live renderer, dressed district layers or traversal."""
import bpy,sys,pathlib,json,gzip,math,time
import numpy as np
from mathutils import Vector,Quaternion
p=pathlib.Path(sys.argv[sys.argv.index('--')+1]);w=pathlib.Path(sys.argv[sys.argv.index('--')+2]); mode=sys.argv[sys.argv.index('--')+3] if '--' in sys.argv and len(sys.argv)>sys.argv.index('--')+3 else 'wide'
src=json.load(gzip.open(w/'native-stock.json.gz'));models=json.load(gzip.open(w/'model-scene.json.gz'))
eye=np.array([-55.,150.,60.]);aim=np.array([-40.,140.,-120.]);fov=54
if mode=='detail':
 # Re-aimed closer model inspection from actual stock camera eye, not source route.
 eye=np.array([-40.,155.,15.]);aim=np.array([-88.,116.,-91.]);fov=39
forward=aim-eye;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
R=lambda v:(v[0]-eye[0],-(v[2]-eye[2]),v[1]-eye[1])
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=32;S.cycles.adaptive_threshold=.03;S.cycles.use_denoising=False;S.cycles.max_bounces=3;S.cycles.diffuse_bounces=1
S.render.resolution_x=1220;S.render.resolution_y=760;S.render.resolution_percentage=100;S.render.threads_mode='FIXED';S.render.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.world=bpy.data.worlds.new('Warm gray blue sky proxy');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.33,.40,.50,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.62
materials={}
def material(key,col=None,tex=False):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;b=n.get('Principled BSDF');b.inputs['Roughness'].default_value=.87
 if tex:
  t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(w/key));t.extension='EXTEND';t.interpolation='Linear';m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
 else:
  b.inputs['Base Color'].default_value=(*col,1)
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.4;noise.inputs['Detail'].default_value=2.2
  tc=n.new('ShaderNodeTexCoord');m.node_tree.links.new(tc.outputs['Object'],noise.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(c*.72 for c in col),1);ramp.color_ramp.elements[1].color=(*(min(.9,c*1.2) for c in col),1)
  m.node_tree.links.new(noise.outputs['Fac'],ramp.inputs[0]);m.node_tree.links.new(ramp.outputs['Color'],b.inputs['Base Color'])
 materials[key]=m;return m
pal=src['palette']
def stockmat(r):
 paint=r['paint'];c=pal[paint['tint']] if paint else 0x77776e
 rgb=tuple(max(.02,((c>>k&255)/255.)**2.2) for k in (16,8,0))
 return material(('stock',str(c)),rgb)
corners=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
FACES=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
def transform(r,p):
 q=r['rot'];vv=Quaternion((q['w'],q['x'],q['y'],q['z']))@Vector(p);return R([r['center'][k]+vv[k] for k in range(3)])
def obj(name,V,F,M,UV=None):
 me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update();slots={}
 for m in M:
  if m.name not in slots:slots[m.name]=len(slots);me.materials.append(m)
 for i,f in enumerate(me.polygons):f.material_index=slots[M[i].name]
 if UV:
  uv=me.uv_layers.new(name='native owner coordinate UV')
  for i,lo in enumerate(me.loops):uv.data[i].uv=UV[lo.vertex_index]
 o=bpy.data.objects.new(name,me);S.collection.objects.link(o);return o
def visible(c,h):
 d=np.array(c)-eye;r=np.linalg.norm(h);z=d@forward;t=math.tan(math.radians(fov/2))
 return z+r>0.1 and z-r<550 and abs(d@right)<max(1,z)*t*(1220/760)+r and abs(d@up)<max(1,z)*t+r
targets={(m['source']['piece'],m['source']['cell']) for m in models}
vr=[];ff=[];mm=[];N=0
for row in src['rows']:
 if (row['piece'],row['cell']) in targets and str(row['group']) in ('104','124'):continue
 if mode=='detail' and not (-125<row['center'][0]<-48 and 60<row['center'][1]<170 and -150<row['center'][2]<-49):continue
 if not visible(row['center'],row['half']):continue
 # Coarse tier approximation based on original source far admission; closer stock nearby full.
 if np.linalg.norm(np.array(row['center'])-eye)>125 and not row['far']:continue
 n=len(vr);h=row['half'];hu=row.get('hull')
 for c in corners:
  if hu:k=((c[0]>0)+2*(c[1]>0)+4*(c[2]>0))*3;pt=hu[k:k+3]
  else:pt=[c[k]*h[k] for k in range(3)]
  vr.append(transform(row,pt))
 ff.extend([tuple(n+k for k in f) for f in FACES]);mm.extend([stockmat(row)]*6);N+=1
print('Context rows:',N,flush=True);obj('Actual source packed box context',vr,ff,mm)
landmat=material('land',(.155,.18,.145));v=[];f=[]
for tri in src['land']:
 c=np.mean(tri,axis=0);h=np.ptp(tri,axis=0)/2
 if mode=='detail' and not (-125<c[0]<-48 and 60<c[1]<170 and -150<c[2]<-49):continue
 if not visible(c,h):continue
 n=len(v);v.extend(map(R,tri));f.append((n,n+1,n+2))
obj('Actual packed land crop',v,f,[landmat]*len(f))
colors={'stock':(.24,.26,.23),'edge':(.40,.32,.21),'shadow':(.12,.10,.075),'dark':(.09,.075,.064)}
modelarms=[]
for key in ('stock','candidate'):
 obs=[]
 for m in models:
  V=[];F=[];M=[];U=[]
  for part in m[key]:
   mat=part['mat'];ma=material(mat,colors.get(mat),mat.endswith('.png'))
   n=len(V);V.extend(map(R,part['vertices']));F.extend([tuple(n+k for k in f) for f in part['triangles']]);M.extend([ma]*len(part['triangles']));U.extend([(a,1-b) for a,b in part.get('uv',[[0,0]]*len(part['vertices']))])
  obs.append(obj(m['design']+' '+m['source']['cell']+' '+key,V,F,M,U))
 modelarms.append(obs)
def orient(o,aim):o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,at):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.09;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=at;orient(o,(0,0,0))
sun('Matched afternoon key',2.8,(1,.86,.72),(80,-100,130));sun('Sky fill',.5,(.58,.73,1),(-55,90,60))
cam=bpy.data.cameras.new('Authored source Golden Bridges camera');o=bpy.data.objects.new(cam.name,cam);S.collection.objects.link(o);S.camera=o;o.location=(0,0,0);orient(o,R(aim));cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(fov);cam.clip_start=.1;cam.clip_end=1000
for i,key in enumerate(('stock','candidate')):
 if len(sys.argv)>sys.argv.index('--')+4 and sys.argv[sys.argv.index('--')+4]!=key:continue
 for j,obs in enumerate(modelarms):
  for o in obs:o.hide_render=i!=j
 S.render.filepath=str(w/(mode+'-'+key+'.png'));bpy.ops.render.render(write_still=True)
print('RECEIPT',json.dumps({'mode':mode,'eye':eye.tolist(),'at':aim.tolist(),'fovVertical':fov,'contextRows':N,'contextLandTriangles':len(f),'dimensions':[1220,760],'samples':32,'sourceCommit':src['receipt']['sourceCommit'],'scope':'Native packed geometry crop; candidate far model + proxy source paint; not live gameplay'}),flush=True)
