"""Matched native-model inspection at source Night Market eye, re-aimed crop.
Same stock geometry & nominal source aperture mask proxies in both frames.
Not gameplay: no full-city geometry, terrain, live renderer or shader effects."""
import bpy,sys,math,gzip,json,collections,pathlib
from mathutils import Vector,Quaternion
src,fit,out=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(out);out.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(src));ft=json.load(gzip.open(fit))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=72;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.02;scene.cycles.use_denoising=False
scene.render.resolution_x=1040;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.threads_mode='FIXED';scene.render.threads=3
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.35
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.26,.32,.41,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.5
ORIGIN=(-191.1,270,1.1);eye=(5.6,228.6,87.4);focus=(-191.1,270.6,1.1)
def C(p):return (p[0]-ORIGIN[0],-(p[2]-ORIGIN[2]),p[1]-ORIGIN[1])
def world(f,p):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=p
 return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def rowT(r,p):
 q=r['rot'];v=Quaternion((q['w'],q['x'],q['y'],q['z']))@Vector(p);return [r['center'][j]+v[j] for j in range(3)]
batches=collections.defaultdict(lambda:([],[]))
def box(name,lo,hi,T,color,emit=0,rough=.84):
 if min(hi[i]-lo[i] for i in range(3))<.0005:return
 V,F=batches[(name,tuple(round(v,3) for v in color),round(emit,2),rough)];i=len(V)
 for x,y,z in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]:
  V.append(C(T([lo[0] if not x else hi[0],lo[1] if not y else hi[1],lo[2] if not z else hi[2]])))
 F.extend(tuple(i+j for j in face) for face in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)])
def tint(r):
 code=d['palette'][r['paint']['tint']] if r.get('paint') and r['paint'].get('tint',-1)<len(d['palette']) else 0x8b7860
 a=[((code>>sh)&255)/255 for sh in (16,8,0)]
 return tuple(.10+.57*v*v+.08*sum(a)/3 for v in a)
hosts=d['targets']+d['foundations']
for h in hosts:
 for r in h['rows']:
  half=r['half'];box('stock source facade',[-v for v in half],half,lambda p,r=r:rowT(r,p),tint(r))
 for f in h['fronts']:
  T=lambda p,f=f:world(f,p)
  for frag in f['fragments']:
   for b in frag['windows']:
    x,y,X,Y=b['rect'];w=X-x;h=Y-y
    if w<.035 or h<.035:continue
    k=b['kind'];behind=b['behind'];lit=behind.get('lit',0);hue=behind.get('hue',[1,.55,.24]);col=tuple(.018+float(v)*lit*.35 for v in hue)
    # Nominal source paint-mask proxy on actual fragment: no new aperture or protruding hardware.
    box('nominal stock mask',[x,y,.001],[X,Y,.011],T,(.038,.035,.029),0,.66)
    pad=min(.025,w*.16,h*.16);box('nominal stock window',[x+pad,y+pad,.012],[X-pad,Y-pad,.020],T,col,lit*.8,.42)
    if w>.25 and h>.25 and k!='shutters':
     for t in (.33,.67):
      u=x+w*t;box('nominal stock frame',[u-.016,y+.025,.0205],[u+.016,Y-.025,.024],T,(.035,.029,.023))
    if k=='balcony' and h>.7:
     for t in range(max(2,int(w/.25))+1):
      u=x+w*t/max(2,int(w/.25));box('nominal stock railing',[u-.009,y+.01,.025],[u+.009,min(Y,y+.8),.031],T,(.07,.07,.051))
     box('nominal stock railing',[x,y+.79,.025],[X,min(Y,y+.84),.035],T,(.07,.07,.051))
# actual neighboring context only below the source foundations and on immediately adjoining rear surfaces;
# deliberately isolated study avoids suggesting a complete cross-district live frame.
targetkeys={(r['cell'],r['row']) for h in hosts for r in h['rows']}
context=[]
for r in d['rows']:
 if not r['far'] or r['inside'] or r['hull'] or r.get('tilt') or (r['cell'],r['row']) in targetkeys:continue
 x,y,z=r['center'];hx,hy,hz=r['half']
 if (x< -196 and x+hx> -215 and y+hy>=247 and y-hy<=295 and z+hz>=-21 and z-hz<=22 and hx>=.65 and hy>=1 and hz>=.65) or (y+hy<=247.999 and y+hy>=235 and x-hx < -187 and x+hx> -195 and z+hz>=-17 and z-hz<=17 and hx>2 and hz>2 and hy<5):
  context.append(r)
  half=r['half'];box('stock actual context',[-v for v in half],half,lambda p,r=r:rowT(r,p),tuple(v*.68 for v in tint(r)))
for p in ft['fits']:
 for q in p['parts']:
  box('candidate facade',q['lo'],q['hi'],lambda v,p=p:world(p,v),tuple(q['rgb']))
objects=[]
for (name,color,emit,rough),(verts,faces) in batches.items():
 if not verts:continue
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 mat=bpy.data.materials.new(name+' '+str(color));mat.use_nodes=True;mat.diffuse_color=(*color,1);n=mat.node_tree.nodes;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=emit
 if 'facade' in name or 'context' in name:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.0;tex.inputs['Detail'].default_value=3.0;tex.inputs['Roughness'].default_value=.8
  coord=n.new('ShaderNodeTexCoord');mat.node_tree.links.new(coord.outputs['Object'],tex.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.68 for v in color),1);ramp.color_ramp.elements[1].color=(*(min(.9,v*1.24) for v in color),1)
  mat.node_tree.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);mat.node_tree.links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
 mesh.materials.append(mat);o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);objects.append((name,o))
def orient(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,color,pos):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=color;l.angle=.09;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=C(pos);orient(o,C(ORIGIN))
sun('warm raking key',2.15,(1,.84,.68),(-134,330,64));sun('sky fill',.24,(.5,.67,1),(-140,305,-44))
ca=bpy.data.cameras.new('Night Market source eye, re-aimed');cam=bpy.data.objects.new('Night Market source eye, re-aimed',ca);scene.collection.objects.link(cam);scene.camera=cam;ca.type='PERSP';ca.lens=125;ca.clip_start=.05;ca.clip_end=600;cam.location=C(eye);orient(cam,C(focus))
for lab,trial in [('stock',False),('trial',True)]:
 for name,o in objects:
  if name=='candidate facade':o.hide_render=not trial
 scene.render.filepath=str(out/(lab+'.png'));bpy.ops.render.render(write_still=True)
print('native target groups',len(hosts),'actual surrounding source context rows',len(context),'candidate modules',len(ft['fits']))
(out/'render-receipt.json').write_text(json.dumps({'source':d['source'],'cameraEye':eye,'aim':focus,'lensMm':125,'sourceCamera':'v3/market actual eye, deliberately re-aimed crop','resolution':[scene.render.resolution_x,scene.render.resolution_y],'targetSourcePieces':len(hosts),'nativeVisualFragments':len(targetkeys),'neighborContextRows':len(context),'modules':len(ft['fits']),'samples':scene.cycles.samples,'scope':'Offline source-model comparison; stock far nominal paint mask proxy, unchanged source boxes; not whole city, gameplay, actual shader/occlusion or renderer.'},indent=2)+'\n')
