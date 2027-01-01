"""Offline isolated existing source group perspective with target-group geometry only.
Other city groups deliberately omitted to inspect all fitted forms. Same train
bridge source eye, re-aimed exact stock/group comparison, no gameplay."""
import bpy,sys,json,gzip,math
import numpy as np
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]); O=Path(sys.argv[sys.argv.index('--')+2]); W=json.load(open(P/'wide-source-geometry.json')); R=W['route']; eye=R['eye']; origin=np.array(eye,dtype=np.float32)
src=json.load(gzip.open(O/'source-native.json.gz')); fits=json.load(gzip.open(O/'placements.json.gz')); mesh=json.load(gzip.open(O/'native-candidate-scene.json.gz'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.025
S.render.resolution_x=790;S.render.resolution_y=1060;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.threads_mode='FIXED';S.render.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.30,.38,.48,1);S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.66
def C(p):return (p[0]-eye[0],-(p[2]-eye[2]),p[1]-eye[1])
mat=bpy.data.materials.new('Native packed palette, offline proxy');mat.use_nodes=True;nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='packed';b=nodes['Principled BSDF'];mat.node_tree.links.new(attr.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.84
def obj(name,pos,ix,rgba):
 m=bpy.data.meshes.new(name);m.vertices.add(len(pos));m.vertices.foreach_set('co',pos.ravel());m.loops.add(ix.size);m.loops.foreach_set('vertex_index',ix.ravel());m.polygons.add(len(ix));m.polygons.foreach_set('loop_start',np.arange(0,ix.size,3,dtype=np.int32));m.polygons.foreach_set('loop_total',np.full(len(ix),3,dtype=np.int32));m.update(calc_edges=True);m.materials.append(mat)
 ca=m.color_attributes.new(name='packed',type='FLOAT_COLOR',domain='POINT');ca.data.foreach_set('color',rgba.ravel())
 o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o
# Use actual source-native stock rows of group 2664 only; both arms
# retain the same existing architecture and paint. No additional shell.
from mathutils import Quaternion
P0=[];I0=[];C0=[]
face_indices=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
nativegroup=[]
for q in src['rows']:
 if not q.get('far') or q.get('inside') or str(q.get('group'))!='2664':continue
 nativegroup.append(q)
 x,y,z=q['center'];hx,hy,hz=q['half'];rot=q['rot'];R0=Quaternion((rot['w'],rot['x'],rot['y'],rot['z']))
 paint=q.get('paint');rgb=(.25,.23,.20)
 if paint:
  value=src['palette'][paint['tint']];rgb=tuple(min(.85,(((value>>k)&255)/255)**2*1.22+.05) for k in (16,8,0))
 n=len(P0)
 for zz in [0,1]:
  for yy in [0,1]:
   for xx in [0,1]:
    pos=q['hull'][3*(xx+2*yy+4*zz):3*(xx+2*yy+4*zz)+3] if q.get('hull') else [(-1+2*xx)*hx,(-1+2*yy)*hy,(-1+2*zz)*hz]
    pt=R0@Vector(pos)+Vector(q['center']);P0.append(C(pt));C0.append((*rgb,1))
 for a,b,c,e in face_indices:I0.extend([(n+a,n+b,n+c),(n+a,n+c,n+e)])
stock=obj('Isolated actual native far group 2664 architecture',np.array(P0,np.float32),np.array(I0,np.uint32),np.array(C0,np.float32))
pos=np.asarray(mesh['attrs']['position']['array'],np.float32).reshape(-1,3);pos=(pos-origin)[:,[0,2,1]];pos[:,1]*=-1
ix=np.asarray(mesh['index'],np.uint32).reshape(-1,3)
rgba=np.asarray(mesh['attrs']['aTint']['array'],np.float32).reshape(-1,4)/127.5;rgba[:,3]=1
new=obj('Exact group2664 native Shape candidates',pos,ix,rgba)
# Identical stock nominal paint proxies across both arms. Native actual worker
# archive preserved in data and fit; geometry here approximates only packed
# procedural apertures on specified group; rest is packed palette shell proxy.
verts=[];faces=[];colors=[]
for h in src['targets']:
 for f in h['fronts']:
  x,y,z=f['at'];a=math.radians(f['turn']);c=math.cos(a);s=math.sin(a)
  def at(u,v,depth=.002):return C([x+u*c+s*depth,y+v,z-u*s+c*depth])
  for w in f['nominalWindows']:
   l,b,u,t=w['rect'];lit=w['light'];hue=w['hue']
   n=len(verts);verts.extend([at(l,b),at(u,b),at(u,t),at(l,t)]);faces.extend([(n,n+1,n+2),(n,n+2,n+3)]);colors.extend([(.016+hue[0]*lit*.16,.018+hue[1]*lit*.16,.022+hue[2]*lit*.16,1)]*4)
window=obj('Same nominal target source paint aperture proxies',np.array(verts,dtype=np.float32),np.array(faces,dtype=np.uint32),np.array(colors,dtype=np.float32))
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,p,t):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.075;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=p;orient(o,t)
sun('Matched late daylight',2.7,(1,.87,.72),(80,-100,120),(0,0,0));sun('Matched sky fill',.54,(.55,.72,1),(-50,100,75),(0,0,0))
cam=bpy.data.cameras.new('Current fixed train bridge source eye');o=bpy.data.objects.new(cam.name,cam);S.collection.objects.link(o);S.camera=o;cam.sensor_fit='VERTICAL';cam.clip_start=.1;cam.clip_end=2400;o.location=C(eye)
# Set random seed same on both arms; otherwise stochastic differences swamp
# tiny actual differences. The view and lighting remain fixed per comparison.
S.cycles.seed=2664
modes=[('isolated',[116,289,-131.5],29)]
for mode,target,fov in modes:
 cam.angle_y=math.radians(fov);orient(o,C(target))
 for arm,enable in [('stock',False),('trial',True)]:
  new.hide_render=not enable;S.render.filepath=str(P/(mode+'-'+arm+'.png'));bpy.ops.render.render(write_still=True)
W.update({'scope':'Isolated actual native stock group2664 architectural rows only; outside groups omitted. Same target-group nominal CPU paint masks both arms, actual Shape candidate overlay, fixed light, no live shaders, near/dressed layers or gameplay.', 'groupRows':len(nativegroup),'groupTriangles':len(I0),'cameras':[{'name':n,'eye':eye,'target':t,'fov':f,'resolution':[790,1060],'samples':48} for n,t,f in modes],'nominalTargetOpeningProxies':len(verts)//4,'candidateTriangles':len(mesh['index'])//3})
(O/'render-receipt.json').write_text(json.dumps(W,indent=2)+'\n')
