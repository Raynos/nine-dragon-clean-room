"""Offline current native Cell boxes / source private window address proxy, before and after. No gameplay."""
import bpy, pathlib,sys,math,gzip,json,runpy
from mathutils import Vector,Quaternion
import numpy as np
argv=sys.argv[sys.argv.index('--')+1:]
root=pathlib.Path(argv[0]); pub=pathlib.Path(argv[1]); reg=pathlib.Path(argv[2]); render_res=int(argv[3]) if len(argv)>3 else 1050
atlasMode=True
routeMode=len(argv)>4 and argv[4]=='route'
if atlasMode:
    atlas=json.loads((root/'atlas-map.json').read_text()); atlasFaces={(a['row'],a['cell'],a['piece'],a['nativeFace']):a for a in atlas['faces']}; atlasPieces={a['piece'] for a in atlas['faces']}; atlasImages=[]
# load only mesh function/data setup (no build execution or file output)
code=(pub/'build.py').read_text().split('# Select candidates;')[0]
legacyWindowProxy='--published-light-proxy' in argv
if legacyWindowProxy:code=code.replace('lit=b[18]','lit=b[17]') # review-only proxy used for the original matched publication; exact register stores actual light separately
old=sys.argv;sys.argv=['build.py',str(pub/'native-stock.json.gz'),str(pub),str(reg)]
G={};exec(code,G);sys.argv=old
rows=G['rows'];palette=G['palette'];design=G['family'];meshfunc=G['mesh'];rgb=G['rgb'];windows=G['windows']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=24 if routeMode else 48
scene.cycles.adaptive_threshold=.035;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=1
scene.render.resolution_x=render_res;scene.render.resolution_y=round(render_res/1.6) if routeMode else round(render_res*1.15);scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=3
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.35
scene.world=bpy.data.worlds.new('Blue ambient proxy');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.43,.53,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
def R(p):return [p[0]-73,-(p[2]+103),p[1]-190]
def orient(o,target):o.rotation_euler=(Vector(R(target))-o.location).to_track_quat('-Z','Y').to_euler()
materials={}
def material(key,col,rough,metal=0,emit=0,tex=True):
    if key in materials:return materials[key]
    m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
    bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if emit:bs.inputs['Emission Color'].default_value=(*col,1);bs.inputs['Emission Strength'].default_value=emit
    if tex:
        no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.8;no.inputs['Detail'].default_value=2.5;no.inputs['Roughness'].default_value=.65
        tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],no.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.12;ramp.color_ramp.elements[1].position=.88
        ramp.color_ramp.elements[0].color=(*(v*.72 for v in col),1);ramp.color_ramp.elements[1].color=(*(min(.9,v*1.22) for v in col),1);l.new(no.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
    materials[key]=m;return m
if atlasMode:
    # Native CPU nominal paint textures on exactly the original source faces.
    atlasMaterial=bpy.data.materials.new('Packed blind-back opaque masked material proxy');atlasMaterial.use_nodes=True
    atlasNode=atlasMaterial.node_tree.nodes.new('ShaderNodeTexImage');atlasNode.interpolation='Linear'
    atlasMaterial.node_tree.links.new(atlasNode.outputs['Color'],atlasMaterial.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    atlasMaterial.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.83
    for name in ['atlas-stock','atlas-trial']:
        atlasImages.append(bpy.data.images.load(str(root/(name+'.png'))))
    atlasNode.image=atlasImages[0]
def stockmat(r):
    p=r['paint']; color=palette[p['tint']] if p else 0x77776e
    col=tuple(((color>>k&255)/255.)**2.2 for k in [16,8,0]);code=p['as'] if p else 0
    return material(('native',color,code),col,.84)
def candmat(r,m):
    if m==0:return stockmat(r)
    c=rgb(r,m);return material(('casing',r['paint']['tint'],m),c,.83-.08*(m==3),.12 if m==3 else .03)
def make_obj(name,V,F,M):
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update()
    keys={}
    for m in M:
        if m.name not in keys:keys[m.name]=len(keys);me.materials.append(m)
    for poly,m in zip(me.polygons,M):poly.material_index=keys[m.name]
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);return ob
# Native box/hull faces: exact transformed solid OBB or actual 8-point hull. Keep all group far rows.
FACES=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
corners=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
def trans(r,p):
    q=r['rot'];Q=Quaternion((q['w'],q['x'],q['y'],q['z']));v=Q@Vector(p);return R([r['center'][k]+v[k] for k in range(3)])
def stockgeom(rr,name):
    V=[];F=[];M=[];UV=[]
    # Blender stock face order -> native source Cells.joinMesh order.
    nativeFaces=[5,4,3,2,1,0]; textureFaces=0
    for r in rr:
        s=len(V);H=r['half']; hull=r.get('hull')
        for c in corners:
            if hull:
                k=((c[0]>0)+2*(c[1]>0)+4*(c[2]>0))*3;p=hull[k:k+3]
            else:p=[H[i]*c[i] for i in range(3)]
            V.append(trans(r,p))
        for i,f in enumerate(FACES):
            indices=[s+k for k in f];F.append(indices)
            a=atlasFaces.get((r['row'],r['cell'],r['piece'],nativeFaces[i])) if atlasMode else None
            if a:
                coords=np.array([R(c) for c in a['corners']]);u0=a['column']*atlas['tile'];v0=a['atlasRow']*atlas['tile']
                t=atlas['tile'];w=atlas['width'];h=atlas['height']
                # UV corners follow high-y low-coordinate, high high, low high, low low.
                uv=[((u0+.5)/w,1-(v0+.5)/h),((u0+t-.5)/w,1-(v0+.5)/h),((u0+t-.5)/w,1-(v0+t-.5)/h),((u0+.5)/w,1-(v0+t-.5)/h)]
                mapped=[]
                for k in indices:
                    delta=np.linalg.norm(coords-np.array(V[k]),axis=1)
                    assert min(delta)<.003,(r['row'],nativeFaces[i],delta)
                    mapped.append(uv[int(delta.argmin())])
                M.append(atlasMaterial);UV.extend(mapped);textureFaces+=1
            else:M.append(stockmat(r));UV.extend([(0,0)]*4)
    ob=make_obj(name,V,F,M)
    if atlasMode:
        uv=ob.data.uv_layers.new(name='native paint atlas')
        assert len(uv.data)==len(UV)
        for i,c in enumerate(UV):uv.data[i].uv=c
        print('Exact textured native face count on',name,textureFaces)
    return ob
# Crop to actual tower and nearest current neighboring packed blocks. No fake scenery.

rr=[r for r in rows if r['far'] and (str(r['group'])=='5053' or (r['center'][1]+r['half'][1]>100 and r['center'][1]-r['half'][1]<260 and math.hypot(r['center'][0]-73,r['center'][2]+103)<22))]
fit=[(r,design(r)) for r in rr if design(r)]
sel={id(r) for r,_ in fit}
if routeMode:
    # Source-native frustum context incl. near/far admission, omits only stock rows
    # that are reintroduced below. Not the entire runtime renderer.
    rr=[r for r in rows if str(r['group'])=='5053' and (id(r) in sel or r['paint'] and r['paint']['as']==80)]
    pos=np.fromfile(root/'route-context-pos.bin',dtype=np.float32).reshape(-1,3)
    pos=(pos-np.array([73,190,-103],dtype=np.float32))[:,[0,2,1]];pos[:,1]*=-1
    ix=np.fromfile(root/'route-context-idx.bin',dtype=np.uint32).reshape(-1,3)
    rgba=np.fromfile(root/'route-context-rgba.bin',dtype=np.float32).reshape(-1,4)
    m=bpy.data.meshes.new('Current native full source frustum')
    m.vertices.add(len(pos));m.vertices.foreach_set('co',pos.ravel());m.loops.add(ix.size);m.loops.foreach_set('vertex_index',ix.ravel());m.polygons.add(len(ix));m.polygons.foreach_set('loop_start',np.arange(0,ix.size,3,dtype=np.int32));m.polygons.foreach_set('loop_total',np.full(len(ix),3,dtype=np.int32));m.update(calc_edges=True)
    mat=bpy.data.materials.new('Native packed palette proxy');mat.use_nodes=True;att=mat.node_tree.nodes.new('ShaderNodeVertexColor');att.layer_name='packed';mat.node_tree.links.new(att.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color']);mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.85;m.materials.append(mat)
    ca=m.color_attributes.new(name='packed',type='FLOAT_COLOR',domain='POINT');ca.data.foreach_set('color',rgba.ravel())
    globalctx=bpy.data.objects.new('Native packed frustum context',m);scene.collection.objects.link(globalctx)
    context=stockgeom([r for r in rr if id(r) not in sel],'Current exact blind-back geometry with masked material')
else:
    context=stockgeom([r for r in rr if id(r) not in sel],'Current native packed neighbors & unchanged housing')
stock=stockgeom([r for r,_ in fit],'Stock opaque structural rows')
V=[];F=[];M=[]
for r,name in fit:
    vs,ts,ms=meshfunc(r,name,'far');base=len(V);V.extend(trans(r,p) for p in vs);F.extend([[base+i for i in t] for t in ts]);M.extend(candmat(r,m) for m in ms)
candidate=make_obj('Five native structural casing designs',V,F,M)
# Use actual native closed-aperture coordinates as same static proxy layer on both sides.
V=[];F=[];M=[]
wmat=[material('matte window frame',(.095,.105,.085),.72,tex=False),material('cool dark glass',(.025,.046,.048),.42,tex=False),material('closed painted shutters',(.13,.21,.17),.83,tex=False),material('warm room lights',(.38,.19,.05),.73,emit=.40,tex=False),material('balcony solid front',(.31,.30,.25),.8,tex=False)]
pieces=set(r['piece'] for r in (rows if routeMode else rr) if r['piece']);windowCount=0
for w in windows:
    if not any(p in pieces for p in w['pieceIds']):continue
    if atlasMode and any(p in atlasPieces for p in w['pieceIds']):continue # far paint proxy; avoid overlapping near worker window art
    x,y,z=w['center']
    if not (35<y<280 and math.hypot(x-73,z+103)<40):continue
    windowCount+=1
    a=math.radians(w['yaw']);ca,si=math.cos(a),math.sin(a);W=w['wide']/2;H=w['high']/2
    def rect(x0,x1,y0,y1,o,mi):
        if x1-x0<=.005 or y1-y0<=.005:return
        s=len(V);V.extend([R((x+ca*u+si*o,y+v,z-si*u+ca*o)) for u,v in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]);F.append([s,s+1,s+2,s+3]);M.append(wmat[mi])
    rect(-W,W,-H,H,0,0);m=min(.1,W*.15,H*.15)
    rect(-W+m,W-m,-H+m,H-m,.008,2 if 'shutter' in w['kind'] else 3 if w['lit']>.65 else 1)
    if 'balcony.wall'==w['kind']:rect(-W,W,-H,-H+min(.8,H),.014,4)
    else:rect(-.035,.035,-H+m,H-m,.015,0);rect(-W+m,W-m,-.025,.025,.015,0)
make_obj('Static register aperture proxies held identical',V,F,M)
# Native land triangles only inside tower context (no proxy cliff geometry)
V=[];F=[];M=[]
for t in ([] if routeMode else G['src']['land']):
    if max(math.hypot(p[0]-73,p[2]+103) for p in t)>32:continue
    s=len(V);V+=list(map(R,t));F.append((s,s+1,s+2));M.append(material('native rock proxy',(.20,.23,.22),.9))
if F:make_obj('Native terrain',V,F,M)
def sun(name,energy,col,where,target):
    d=bpy.data.lights.new(name,'SUN');d.energy=energy;d.angle=.2;d.color=col;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=R(where);orient(o,target)
sun('Matched late daylight',2.6,(1,.85,.68),(115,400,-10),(73,190,-103))
# Broad opposite-side bounce approximates sky ingress; identical both arms.
sun('Matched reflected daylight',.95,(.65,.78,1),(-65,260,-170),(73,190,-103))
# Neutral review-only broad fill to inspect the unstreamed shaft casing; equal stock/candidate.
def point(name,energy,col,where,radius):
    data=bpy.data.lights.new(name,'POINT');data.energy=energy;data.color=col;data.shadow_soft_size=radius
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=R(where)


camera=bpy.data.cameras.new('Stock source train bridge exact lens or re-aimed group crop');cam=bpy.data.objects.new(camera.name,camera);scene.collection.objects.link(cam);scene.camera=cam
if routeMode:
    cam.location=R((70,290,60));orient(cam,(0,270,-120));camera.sensor_fit='VERTICAL';camera.angle_y=math.radians(54)
else:
    cam.location=R((180,275,2));orient(cam,(73,170,-103));camera.sensor_fit='VERTICAL';camera.angle_y=math.radians(55)
camera.clip_start=.1;camera.clip_end=2400
print('Review context',len(rr),'native rows,',len(fit),'fitted rows,',windowCount,'closed window records; matching stock and candidate')
for label,yes in [('stock',False),('candidate',True)]:
    stock.hide_render=yes;candidate.hide_render=not yes
    if atlasMode:atlasNode.image=atlasImages[1 if yes else 0]
    scene.render.filepath=str(root/f'{label}-{render_res}{"-route" if routeMode else "-local"}.png');bpy.ops.render.render(write_still=True)
