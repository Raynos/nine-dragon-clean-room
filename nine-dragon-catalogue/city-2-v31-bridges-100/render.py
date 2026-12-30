"""Offline Cycles inspection of exact native Cells.make triangles at the fixed source
eye, 18-degree re-aim. Both arms share source geometry and daylight. Not gameplay."""
import bpy,sys,pathlib,json,gzip,math,struct,time
import numpy as np
from mathutils import Vector
p=pathlib.Path(sys.argv[sys.argv.index('--')+1]);w=pathlib.Path(sys.argv[sys.argv.index('--')+2])
receipt=json.load(open(w/'context-receipt.json'));models=json.load(gzip.open(w/'model-scene.json.gz'));cam0=next(x for x in receipt['lens'] if x['name']=='detail')
eye=np.array(cam0['eye'],float);aim=np.array(cam0['at'],float);fov=cam0['fov'];fw=aim-eye;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,fw);A=np.array([right,up,fw]);Q=math.tan(math.radians(fov/2))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.samples=64;S.cycles.adaptive_threshold=.025;S.cycles.use_denoising=False;S.cycles.max_bounces=4;S.cycles.diffuse_bounces=2
S.render.resolution_x=1220;S.render.resolution_y=760;S.render.resolution_percentage=100;S.render.threads_mode='FIXED';S.render.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.world=bpy.data.worlds.new('Matched blue sky proxy');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.33,.40,.50,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.55
def R(a):
 a=np.asarray(a,dtype=float)-eye
 return np.c_[a[...,0],-a[...,2],a[...,1]] if a.ndim==2 else (a[0],-a[2],a[1])
pal=np.array([[(c>>k)&255 for k in [16,8,0]] for c in receipt['palette']],float)/255
tone=np.array([[.48,.48,.42],[.56,.53,.48],[.27,.42,.24],[.50,.31,.26],[.41,.47,.40]],float);pal=np.r_[tone,pal]
materials={}
def material(key,col=None,tex=False):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;b=n.get('Principled BSDF');b.inputs['Roughness'].default_value=.87
 if tex:
  t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(w/key));t.extension='EXTEND';t.interpolation='Linear';m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
 else:
  c=np.asarray(col,dtype=float); b.inputs['Base Color'].default_value=(*c,1)
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.9;noise.inputs['Detail'].default_value=2.5
  tc=n.new('ShaderNodeTexCoord');m.node_tree.links.new(tc.outputs['Object'],noise.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(c*.78),1);ramp.color_ramp.elements[1].color=(*(np.minimum(.95,c*1.14)),1)
  m.node_tree.links.new(noise.outputs['Fac'],ramp.inputs[0]);m.node_tree.links.new(ramp.outputs['Color'],b.inputs['Base Color'])
 materials[key]=m;return m
def obj(name,V,F,M,UV=None):
 me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update();slots={}
 for m in M:
  if m.name not in slots:slots[m.name]=len(slots);me.materials.append(m)
 me.polygons.foreach_set('material_index',[slots[m.name] for m in M])
 if UV is not None:
  uv=me.uv_layers.new(name='native owner coordinate UV')
  for i,lo in enumerate(me.loops):uv.data[i].uv=UV[lo.vertex_index]
 o=bpy.data.objects.new(name,me);S.collection.objects.link(o);return o
# Use exact source triangles that overlap a conservative enlarged viewport,
# not approximate boxes. Keep wider view for local surrounding shadows.
VV=[];FF=[];MM=[];nv=0
F=open(w/'context.bin','rb')
while header:=F.read(8):
 n,k=struct.unpack('<II',header)
 pos=np.frombuffer(F.read(n*12),np.float32).reshape(-1,3)
 nrm=np.frombuffer(F.read(n*4),np.int8).reshape(-1,4);paint=np.frombuffer(F.read(n*3),np.uint8).reshape(-1,3)
 idx=np.frombuffer(F.read(k*4),np.uint32).reshape(-1,3)
 ca=(pos-eye)@A.T;cs=ca[idx];x,y,z=cs.transpose(2,0,1)
 # Margin of 2.5x detail frustum includes the surrounding silhouette and key shadows.
 xw=Q*(1220/760)*2.5;yw=Q*2.5
 keep=~((z<.1).all(1)|(z>290).all(1)|(x>z*xw).all(1)|(x<-z*xw).all(1)|(y>z*yw).all(1)|(y<-z*yw).all(1))
 ix=idx[keep]
 if not len(ix):continue
 color=(nrm[ix[:,0],3].astype(np.int32)&255)&127
 color=np.where(color<5,color,5+np.minimum(paint[ix[:,0],0],len(pal)-6))
 used,remap=np.unique(ix.ravel(),return_inverse=True);FF.extend((remap.reshape(-1,3)+nv).tolist());VV.extend(R(pos[used]).tolist());MM.extend(color.tolist());nv+=len(used)
print('Native detail exact context',len(FF),'triangles',len(VV),'vertices',flush=True)
mats=[material('source palette '+str(i),col**2.2) for i,col in enumerate(pal)]
obj('Actual native source triangles',VV,FF,[mats[i] for i in MM])
del VV,FF,MM
colors={'stock':(.24,.26,.23),'edge':(.40,.32,.21),'shadow':(.12,.10,.075),'dark':(.09,.075,.064)}
modelarms=[]
for key in ('stock','candidate'):
 obs=[]
 for m in models:
  V=[];F=[];M=[];U=[]
  for part in m[key]:
   mat=part['mat'];ma=material(mat,colors.get(mat),mat.endswith('.png'));n=len(V)
   V.extend(R(np.array(part['vertices'])).tolist());F.extend([[n+k for k in f] for f in part['triangles']]);M.extend([ma]*len(part['triangles']));U.extend([(a,1-b) for a,b in part.get('uv',[[0,0]]*len(part['vertices']))])
  obs.append(obj(m['design']+' '+m['source']['cell']+' '+key,V,F,M,U))
 modelarms.append(obs)
def orient(o,aim):o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,at):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.065;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=at;orient(o,(0,0,0))
sun('Matched afternoon key',2.7,(1,.87,.70),(65,-100,150));sun('Sky fill',.55,(.62,.76,1),(-55,90,80))
camera=bpy.data.cameras.new('Same-eye detail inspection');ob=bpy.data.objects.new(camera.name,camera);S.collection.objects.link(ob);S.camera=ob;ob.location=(0,0,0);orient(ob,R(aim));camera.sensor_fit='VERTICAL';camera.angle_y=math.radians(fov);camera.clip_start=.1;camera.clip_end=1000
for i,key in enumerate(('stock','candidate')):
 for j,obs in enumerate(modelarms):
  for o in obs:o.hide_render=i!=j
 S.render.filepath=str(w/('detail-'+key+'.png'));bpy.ops.render.render(write_still=True)
print('RECEIPT',json.dumps({'mode':'CyCLES offline 18deg same fixed source eye','eye':eye.tolist(),'at':aim.tolist(),'fovVertical':fov,'dimensions':[1220,760],'samples':64,'sourceCommit':receipt['nativeInfo']['source'],'scope':'Native exact stock context with larger shadow frustum; candidate far model + paint mask approximation, not live gameplay'}),flush=True)
