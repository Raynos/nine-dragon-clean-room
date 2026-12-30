"""Matched offline source-native isolated group view. Actual authored Canyon eye, re-aimed vertical crop.
Stock housing faces use exact nominal source arithmetic window-footprint proxy, not game shaders.
Same camera/light, original stock world group, no synthetic buildings."""
import bpy,sys,pathlib,gzip,json,math,collections
from mathutils import Quaternion,Vector
src,fit,out=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(out);out.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(src));q=json.load(gzip.open(fit));rows=[r for r in d['rows'] if str(r['group'])=='2634']
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=72;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.022;scene.cycles.use_denoising=False
scene.render.resolution_x=960;scene.render.resolution_y=1180;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.threads_mode='FIXED';scene.render.threads=2
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.22,.29,.40,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.67
ORIGIN=(132,290,-86)
def C(p):return (p[0]-ORIGIN[0],-(p[2]-ORIGIN[2]),p[1]-ORIGIN[1])
def rowT(r,p):
 v=Quaternion((r['rot']['w'],r['rot']['x'],r['rot']['y'],r['rot']['z']))@Vector(p)
 return [r['center'][i]+v[i] for i in range(3)]
def fT(f,p):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=p
 return [f['at'][0]+c*x+s*z,f['at'][1]+y,f['at'][2]-s*x+c*z]
def rgb(r):
 n=d['palette'][r['paint']['tint']] if r.get('paint') else 0x8f8d84
 return tuple(.075+(.65*((n>>k)&255)/255)**2 for k in (16,8,0))
def candidate_rgb(r,design,m):
 base=rgb(r)
 if design.startswith('04'):return [(.21,.19,.158),(.079,.13,.125),(.31,.29,.22),(.24,.36,.32)][m]
 if design.startswith('05'):return [(.26,.16,.095),(.085,.14,.136),(.21,.34,.30),(.38,.29,.18)][m]
 if m==0:return base
 if m==1:return tuple(min(.72,x*1.21+.04) for x in base)
 if m==2:return (.095,.16,.145)
 return (.24,.235,.20) if design.startswith('02') else (.24,.15,.08)
B=collections.defaultdict(lambda:[[],[]])
def push(k,vs,fs,T,color,emit=0,rough=.85):
 key=(k,tuple(round(x,4) for x in color),round(emit,3),rough);v,f=B[key];i=len(v);v.extend(C(T(p)) for p in vs);f.extend(tuple(i+j for j in t) for t in fs)
def box(k,lo,hi,T,col,emit=0,rough=.85):
 if any(hi[i]-lo[i]<1e-3 for i in range(3)):return
 vs=[(lo[0] if not x else hi[0],lo[1] if not y else hi[1],lo[2] if not z else hi[2]) for x,y,z in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]]
 fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
 push(k,vs,fs,T,col,emit,rough)
replace={p['source']['piece']:p for p in q['structural']}
for r in rows:
 h=r['half'];box('replace-stock' if r['piece'] in replace else 'stock',[-x for x in h],h,lambda p,r=r:rowT(r,p),rgb(r))
# Stock nominal far painted masks, copied unchanged in both arms. Raster-like thin PBR proxy labels
# represent only source CPU arithmetic windows, no physical opening or new near household.
for h in d['targets']:
 for f in h['fronts']:
  T=lambda p,f=f:fT(f,p)
  for win in f['stock']['nominalWindows']:
   x,y,X,Y=win['rect'];w=X-x;h0=Y-y
   if w<.04 or h0<.04:continue
   hue=win.get('hue',[1,.56,.24]);lit=win.get('lit',0)
   color=tuple(.04+lit*.64*a for a in hue)
   # Thin plane proxy; no geometric depth in these windows.
   box('shared-window-mask',(x,y,.001),(X,Y,.003),T,(.037,.046,.048))
   pad=.025
   if w>pad*3 and h0>pad*3:
    box('shared-window-mask',(x+pad,y+pad,.006),(X-pad,Y-pad,.008),T,color,lit*.70,.42)
    if w>1.2:
     box('shared-window-mask',((x+X)/2-.018,y+.03,.01),((x+X)/2+.018,Y-.03,.014),T,(.065,.060,.043))
   if win['kind']=='balcony' and h0>.45:
    hbar=min(.90,h0*.35)
    if win['solid']:box('shared-window-mask',(x,y,.016),(X,y+hbar,.020),T,(.14,.17,.16))
    else:
     box('shared-window-mask',(x,y+hbar-.03,.015),(X,y+hbar,.020),T,(.09,.10,.09))
     for i in range(1,max(3,round(w/.26))):
      u=x+i*w/max(3,round(w/.26));box('shared-window-mask',(u-.02,y,.016),(u+.02,y+hbar,.020),T,(.084,.091,.088))
   elif win['kind']=='barred' and w>.3:
    for i in range(1,max(3,round(w/.22))):
     u=x+i*w/max(3,round(w/.22));box('shared-window-mask',(u-.018,y,.012),(u+.018,Y,.016),T,(.075,.08,.065))
for p in q['structural']+q['overlays']:
 r=p['source'];des=p['design']
 if p['mode']=='within-stock-envelope':
  T=lambda v,r=r:rowT(r,v)
 else:
  x,y,X,Y=p['rect'];f={'at':p['faceAt'],'turn':p['turn']}; T=lambda v,f=f,x=x,y=y:fT(f,[v[0]+x,v[1]+y,v[2]])
 for m in sorted(set(p['materials'])):
  fs=[t for t,a in zip(p['indices'],p['materials']) if m==a]
  push('trial' if p['mode']=='far-face-only' else 'replace-trial',p['vertices'],fs,T,candidate_rgb(r,des,m),0,.78)
objects=[]
for (name,color,emit,rough),(vs,fs) in B.items():
 if not vs or not fs:continue
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 mat=bpy.data.materials.new(name+'-'+str(color));mat.use_nodes=True;mat.diffuse_color=(*color,1)
 n=mat.node_tree.nodes;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=emit
 if name!='shared-window-mask':
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=.8;tex.inputs['Detail'].default_value=3.6;tex.inputs['Roughness'].default_value=.78
  coord=n.new('ShaderNodeTexCoord'); links=mat.node_tree.links;links.new(coord.outputs['Object'],tex.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.12;ramp.color_ramp.elements[0].color=(*(x*.72 for x in color),1);ramp.color_ramp.elements[1].position=.87;ramp.color_ramp.elements[1].color=(*(min(.85,x*1.22) for x in color),1)
  links.new(tex.outputs['Fac'],ramp.inputs['Fac']);links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
 mesh.materials.append(mat);ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);objects.append((name,ob))
def orient(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,color,p):
 da=bpy.data.lights.new(name,'SUN');da.energy=power;da.color=color;da.angle=.12;o=bpy.data.objects.new(name,da);scene.collection.objects.link(o);o.location=C(p);orient(o,C(ORIGIN))
sun('soft muted warm key',2.2,(1,.86,.68),(-100,440,30));sun('blue sky bounce',.22,(.54,.68,1),(145,340,210))
ca=bpy.data.cameras.new('actual Canyon eye re-aimed source group crop');cam=bpy.data.objects.new('Canyon eye group 2634',ca);scene.collection.objects.link(cam);scene.camera=cam;ca.type='PERSP';ca.lens=63;ca.sensor_fit='VERTICAL';ca.sensor_height=24;ca.clip_end=800;cam.location=C((3.8,281,132));orient(cam,C((132,289,-86)))
for tag,trial in [('stock',False),('trial',True)]:
 for name,o in objects:
  o.hide_render=(name in ('trial','replace-trial') and not trial) or (name=='replace-stock' and trial)
 scene.render.filepath=str(out/(tag+'.png'));bpy.ops.render.render(write_still=True)
print('Group native stock rows',len(rows),'housing fronts',sum(len(h['fronts']) for h in d['targets']),'structural replacements',len(replace),'face overlay instances',len(q['overlays']))
