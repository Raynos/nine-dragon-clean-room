"""Matched offline Cycles geometry renders at actual recorded source eyes, re-aimed /
cropped to inspect two existing shafts. Source-native local far boxes, nominal
painted aperture CPU proxy and exact candidate Shape vertices; not game renderer."""
import bpy,sys,math,gzip,json,collections,pathlib
from mathutils import Vector,Quaternion
source,placements,shape,out=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(out)
d=json.load(gzip.open(source));ft=json.load(gzip.open(placements));g=json.load(gzip.open(shape))
scene=bpy.context.scene
TA={'21788':{'eye':[3.8,281,132],'label':'Canyon source eye','source':'v3/canyon (source FOV58, re-aimed crop)'},'21893':{'eye':[240.4,425.1,-17.7],'label':'Terrace source eye','source':'v3/terrace (source FOV50, re-aimed crop)'}}
faceset=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
def rgb(r):
 val=d['palette'][r['paint']['tint']] if r.get('paint') and r['paint']['tint']<len(d['palette']) else 0x8b8c84
 s=[((val>>k)&255)/255 for k in (16,8,0)]
 return tuple(max(.03,v*v*1.12) for v in s)
def F(f,xyz):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=xyz;return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def R(r,xyz):
 q=r['rot'];v=Quaternion((q['w'],q['x'],q['y'],q['z']))@Vector(xyz);return [r['center'][i]+v[i] for i in range(3)]
def orient(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
all_meta=[]
for target in d['targets']:
 piece=target['piece'];meta=TA[piece];origin=target['center'];eye=meta['eye'];stock=target['rows'][0]
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 def C(p):return p[0]-origin[0],-(p[2]-origin[2]),p[1]-origin[1]
 batches=collections.defaultdict(lambda:([],[]))
 def box(name,lo,hi,T,color,em=0,rough=.82,hull=None):
  if any(hi[j]-lo[j]<=.001 for j in range(3)):return
  V,I=batches[(name,tuple(round(float(v),3) for v in color),round(em,2),rough)];count=len(V)
  for x,y,z in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]:
   k=(x+y*2+z*4)*3
   pt=hull[k:k+3] if hull is not None else [lo[0] if not x else hi[0],lo[1] if not y else hi[1],lo[2] if not z else hi[2]]
   V.append(C(T(pt)))
  I.extend(tuple(count+j for j in face) for face in faceset)
 context=0
 for r in d['rows']:
  if not r.get('far') or r['inside'] or r['piece']==piece:continue
  x,y,z=r['center'];hx,hy,hz=r['half'];pad=math.hypot(hx,hz)
  if math.hypot(x-origin[0],z-origin[2])>pad+25 or abs(y-origin[1])>hy+stock['half'][1]+11:continue
  half=r['half'];box('local stock context',[-v for v in half],half,lambda p,r=r:R(r,p),rgb(r),hull=r.get('hull'));context+=1
 half=stock['half'];box('target stock shell',[-v for v in half],half,lambda p:R(stock,p),rgb(stock))
 for f in target['fronts']:
  T=lambda p,f=f:F(f,p)
  for b in f['nominalWindows']:
   l,y,u,t=b['rect'];W=u-l;H=t-y
   light=b['light'];hue=b['hue'];color=tuple(.027+float(k)*light*.4 for k in hue)
   box('paint aperture proxy',[l,y,.002],[u,t,.013],T,(.028,.031,.035),0,.5)
   m=min(.044,.07*W,.07*H)
   box('paint aperture proxy',[l+m,y+m,.014],[u-m,t-m,.021],T,color,light*.56,.43)
   if b['kind']=='barred':
    for frac in [.28,.5,.72]:
     x=l+W*frac;box('paint aperture proxy',[x-.018,y,.022],[x+.018,t,.025],T,(.02,.025,.025))
   elif b['kind']=='balcony':
    yy=y+(t-y)*.4;box('paint balcony rail proxy',[l,yy,.022],[u,yy+.05,.025],T,(.045,.048,.043))
   elif b['kind']=='shutters':
    v=min(W*.4,.45)
    for x in [l-v-.03,u+.03]:
     box('paint aperture proxy',[x,y,.013],[x+v,t,.022],T,(.10,.18,.15))
   else:
    x=(l+u)*.5;box('paint aperture proxy',[x-.025,y,.022],[x+.025,t,.025],T,(.035,.039,.039))
 idx=g['index'];arr=g['attrs']['position']['array'];tint=g['attrs']['aTint']['array'];countV=0;countI=0
 for p in ft['accepted']:
  nv=p['vertices'];ni=p['triangles']*3
  if p['piece']==piece:
   for j in range(countI,countI+ni,3):
    tri=idx[j:j+3];color=tuple(round(tint[4*tri[0]+k]/127.5,3) for k in range(3));V,I=batches[('trial geometry',color,0,.77)];i=len(V)
    V.extend(C(arr[3*k:3*k+3]) for k in tri);I.append((i,i+1,i+2))
  countV+=nv;countI+=ni
 assert countV==len(arr)//3 and countI==len(idx)
 objects=[]
 for (name,color,em,rough),(vertices,faces) in batches.items():
  if not vertices:continue
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
  m=bpy.data.materials.new(name+str(color));m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=em
  if 'shell' in name or 'context' in name or 'geometry' in name:
   n=m.node_tree.nodes;tc=n.new('ShaderNodeTexCoord');tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.7;tex.inputs['Detail'].default_value=2.5;tex.inputs['Roughness'].default_value=.72
   ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.82 for v in color),1);ramp.color_ramp.elements[1].color=(*(min(.93,v*1.14) for v in color),1);m.node_tree.links.new(tc.outputs['Object'],tex.inputs['Vector']);m.node_tree.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);m.node_tree.links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
  mesh.materials.append(m);o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);objects.append((name,o))
 scene.render.engine='CYCLES';scene.cycles.samples=72;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.025;scene.cycles.use_denoising=False
 scene.render.resolution_x=820;scene.render.resolution_y=1040;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=3
 scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
 scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.32,.40,.52,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.7
 sun=bpy.data.lights.new('Matched key','SUN');sun.energy=2.1;sun.angle=.085;sun.color=(1,.88,.73);o=bpy.data.objects.new('Matched key',sun);scene.collection.objects.link(o);o.location=(90,-95,115);orient(o,(0,0,0))
 fill=bpy.data.lights.new('Matched ambient','SUN');fill.energy=.35;fill.color=(.5,.72,1);o=bpy.data.objects.new('Matched ambient',fill);scene.collection.objects.link(o);o.location=(-60,25,40);orient(o,(0,0,0))
 camdata=bpy.data.cameras.new('Current source eye');cam=bpy.data.objects.new('Current source eye',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.type='PERSP';camdata.sensor_fit='VERTICAL';camdata.sensor_height=32;camdata.clip_start=.1;camdata.clip_end=1500
 cam.location=C(eye);orient(cam,C(origin));rng=math.dist(eye,origin);camdata.lens=32*rng/(stock['half'][1]*2*1.37)
 meta.update({'piece':piece,'center':origin,'rangeToCenter':rng,'renderLensMM':camdata.lens,'localContextRows':context,'sourceNominalProxyApertures':sum(len(f['nominalWindows']) for f in target['fronts']),'candidatePlacements':sum(p['piece']==piece for p in ft['accepted'])});all_meta.append(meta)
 for arm in ['stock','trial']:
  for name,o in objects:
   if name=='trial geometry':o.hide_render=(arm=='stock')
  scene.render.filepath=str(out/(piece+'-'+arm+'.png'));bpy.ops.render.render(write_still=True)
 print('rendered',meta)
(out/'render-receipt.json').write_text(json.dumps({'scope':'offline Cycles native local source boxes + exact candidate Shape mesh, nominal CPU aperture proxy only; fixed identical eye/light/exposure each arm and re-aimed zoom inspection lens; no terrain, game renderer, actual live masks or gameplay','cameras':all_meta},indent=2)+'\n')
