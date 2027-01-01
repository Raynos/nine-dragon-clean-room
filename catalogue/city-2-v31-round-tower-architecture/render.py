"""Offline same-camera native-source geometry; not the shipped engine shader or live scene."""
import bpy,json,math,pathlib,sys,gzip
from mathutils import Vector,Quaternion
root=pathlib.Path(sys.argv[sys.argv.index('--')+1])
d=json.load(gzip.open(root/'full.json.gz'));n=json.load(gzip.open(root/'native-render.json.gz'))
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=1;s.cycles.adaptive_threshold=.07;s.cycles.use_denoising=False
s.render.resolution_x=1100;s.render.resolution_y=760;s.render.resolution_percentage=100;s.render.threads_mode='FIXED';s.render.threads=3;s.view_settings.view_transform='AgX';s.view_settings.exposure=.35
s.world=bpy.data.worlds.new('Pale sky over the foundry');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.37,.46,.58,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
def R(p):return (p[0]+126,-(p[2]-122),p[1]-120)
def xyz(p):return (p[0],-p[2],p[1])
def orient(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def chunks(a,n):return [a[i:i+n] for i in range(0,len(a),n)]
materials={}
def mat(key,rgb,rough=.8,metal=0):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.6;noise.inputs['Detail'].default_value=3.;noise.inputs['Roughness'].default_value=.72
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.05;ramp.color_ramp.elements[1].position=.95;ramp.color_ramp.elements[0].color=(*(v*.73 for v in rgb),1);ramp.color_ramp.elements[1].color=(*(min(.95,v*1.26) for v in rgb),1)
 tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],noise.inputs['Vector']);l.new(noise.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],bs.inputs['Base Color']);materials[key]=m;return m
def meshObj(name,v,f,idx,ml):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
 for m in ml:mesh.materials.append(m)
 for q,i in zip(mesh.polygons,idx):q.material_index=i
 ob=bpy.data.objects.new(name,mesh);s.collection.objects.link(ob);return ob
def key(r):return (r['cell'],r['row'],r['piece'],tuple(r['center']))
target={key(r) for r in n['render'] if r['row'] is not None}
def qrot(r):
 q=r['rot'];return Quaternion((q['w'],q['x'],q['y'],q['z']))
def nativePoint(r,v):
 q=qrot(r);p=q@Vector(v)+Vector(r['center']);return R(p)
def sel(r):
 rad=math.hypot(r['center'][0]+126,r['center'][2]-122)
 # Real local game data, not full visible city. 55 m radial context envelope.
 return r['far'] and (r['group']=='4972' or (rad<55 and 55<r['center'][1]<214))
def packed(wanted,name):
 verts=[];faces=[];fmi=[];mats=[];mk={}
 for r in d['rows']:
  if not sel(r) or ((key(r) in target)!=wanted):continue
  hx,hy,hz=r['half'];i=len(verts);q=qrot(r);c=Vector(r['center'])
  for a,b,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
   if r['hull']:
    j=((a>0)+2*(b>0)+4*(z>0))*3;v=r['hull'][j:j+3]
   else:v=(hx*a,hy*b,hz*z)
   verts.append(R(q@Vector(v)+c))
  fs=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
  faces.extend(tuple(i+x for x in f) for f in fs)
  p=r['paint'] or {'as':0,'tint':0};col=d['palette'][p['tint']];rgb=tuple(max(.025,min(.9,((col>>off&255)/255.)**2*1.15)) for off in [16,8,0])
  k=(p['tint'],p['as'])
  if k not in mk:mk[k]=len(mats);mats.append(mat(('stock',*k),rgb,.82))
  fmi.extend([mk[k]]*6)
 return meshObj(name,verts,faces,fmi,mats)
stock=packed(True,'Stock Round Tower target rows')
context=packed(False,'Native packed context: other rows unchanged')
# Actual source land geometry as in extraction; keep local neighborhood only.
ve=[];fa=[]
for tri in d['land']:
 if all(math.hypot(p[0]+126,p[2]-122)>75 for p in tri):continue
 a=len(ve);ve.extend([R(p) for p in tri]);fa.append((a,a+1,a+2))
if fa:meshObj('Native land triangles',ve,fa,[0]*len(fa),[mat('source rock',(.25,.27,.24),.9)])
# Native closed opening footprints from actual archive and authored cuts. Planar proxy windows
# in BOTH images; no new hole, painted pane or gameplay claim. Only exterior facing windows.
verts=[];faces=[];idx=[];mats=[mat('window reveal',(.10,.115,.12),.83),mat('dark glass',(.023,.034,.045),.42),mat('timber shutter',(.12,.20,.19),.75),mat('warm glass',(.45,.27,.09),.53),mat('cold glass',(.14,.25,.37),.52)]
for rec in d['frontsById']:
 f=rec['front'];a=math.radians(f['turn']);ca,si=math.cos(a),math.sin(a);ax,ay,az=f['at'];mid=(ax+ca*f['wide']*.5,az-si*f['wide']*.5)
 # Include outward-facing archive fronts with all exact coordinates; no false interior openings.
 if (mid[0]+126)*si+(mid[1]-122)*ca<2:continue
 for b in f['bays']:
  h=b.get('hole')
  if not h or b['fill']['is'] not in ('window','balcony'):continue
  l,bottom=b['x']+h['x'],b['y']+h['y'];w,hg=h['wide'],h['high'];r,t=l+w,bottom+hg;before=f.get('before',0)
  if w<.09 or hg<.09:continue
  def rect(x0,y0,x1,y1,off,k):
   j=len(verts);z=before+off
   verts.extend([R((ax+ca*x+si*z,ay+y,az-si*x+ca*z)) for x,y in [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]])
   faces.append((j,j+1,j+2,j+3));idx.append(k)
  rect(l,bottom,r,t,.007,0);e=min(.065,w*.12,hg*.12);fill=b['fill'];behind=fill.get('behind') or {};kind=fill.get('kind','wide')
  rect(l+e,bottom+e,r-e,t-e,.013,2 if kind=='shutters' else 3 if behind.get('lit',0)>.5 and behind.get('hue',[1])[0]>.8 else 4 if behind.get('lit',0)>.5 else 1)
  if kind!='shutters':rect((l+r)/2-.025,bottom+e,(l+r)/2+.025,t-e,.019,0)
  if fill['is']=='balcony':rect(l,bottom,r,bottom+min(.45,hg/3),.022,0)
meshObj('Stock archive window footprints unchanged in both arms',verts,faces,idx,mats)
# Exact native Shape trial arrays; merge instance geometry to one offline mesh, not per-window draws.
ve=[];fa=[];mi=[];ml=[];mk={}
for q in n['render']:
 qrot0=qrot(q);c=Vector(q['center']);start=len(ve);p=chunks(q['position'],3)
 ve.extend(R(qrot0@Vector(v)+c) for v in p)
 t=chunks(q['tint'],4);surf=chunks(q['surf'],4)
 for a,b,c0 in chunks(q['index'],3):
  fa.append((start+a,start+b,start+c0));k=tuple(t[a]+surf[a])
  if k not in mk:
   mk[k]=len(ml);a0,b0,c1,wet,sc,grime,glow,metal=k;mean=n['scans'][sc]['mean'] if sc!=255 else [1,1,1];rgb=tuple(max(.003,min(.92,v*k0/127.5)) for v,k0 in zip(mean,[a0,b0,c1]));ml.append(mat(('native',k),rgb,.88-.40*wet/255,metal/255))
  mi.append(mk[k])
trial=meshObj('Exact fitted Round Tower candidate + restored authored crown',ve,fa,mi,ml)
for name,e,col,loc in [('Warm morning raking light',2.8,(1,.82,.61),(-25,240,180)),('Cool gorge fill',.65,(.61,.74,1),(-170,190,50))]:
 l=bpy.data.lights.new(name,'SUN');l.energy=e;l.angle=.17;l.color=col;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=R(loc);orient(o,R((-126,140,122)))
camd=bpy.data.cameras.new('Same fixed camera');cam=bpy.data.objects.new('Same fixed camera',camd);s.collection.objects.link(cam);s.camera=cam;camd.sensor_fit='VERTICAL';camd.clip_start=.1;camd.clip_end=500
# Review camera from source market-halls anchor position, rotated toward Round Tower;
# since the local extraction is not whole-city visibility, explicit review lens (not actual gameplay).
far_review='far' in sys.argv[sys.argv.index('--')+2:]
if far_review:
 eye=(122.75,104.60,112.75);look=(-126,135,122);fov=37;prefix='round-far-';s.cycles.samples=24
else:
 eye=(-14.25,227.60,98.75);look=(-126,130,122);fov=51;prefix='round-'
cam.location=R(eye);orient(cam,R(look));camd.angle_y=math.radians(fov)
for label,show in [('stock',False),('trial',True)]:
 stock.hide_render=show;trial.hide_render=not show;s.render.filepath=str(root/(prefix+label+'.png'));bpy.ops.render.render(write_still=True)
