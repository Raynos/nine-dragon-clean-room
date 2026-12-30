"""CPU matched native geo review. Uses source geometry and green atlases. Not game framebuffer or actual shaders."""
import bpy, json, math, os, sys
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1]);game=Path(sys.argv[sys.argv.index('--')+2])
which=os.environ.get('SCENE_VIEW','row,walk,counter').split(',')
scans=json.loads((game/'src/look/scans/sets.json').read_text())['sets']
for arm in os.environ.get('SCENE_ARM','stock,on').split(','):
    scene=json.loads((root/arm/'scene.json').read_text())
    C=scene["origin"]
    def xyz(a):return (a[0]-C[0],-(a[2]-C[2]),a[1]-C[1])
    def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='CYCLES'
    sc.cycles.samples=int(os.environ.get('SCENE_SAMPLES','48'));sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.045;sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1;sc.cycles.sample_clamp_indirect=1.25;sc.cycles.sample_clamp_direct=2.5
    sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('SCENE_THREADS','4'))
    sc.render.resolution_x=1184;sc.render.resolution_y=740;sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Neutral open-air');sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.24,.32,1)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.85
    sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.15
    mats={}
    def material(key,kind):
        if (key,kind) in mats:return mats[(key,kind)]
        out=bpy.data.materials.new(str((key,kind)));out.use_nodes=True
        n=out.node_tree.nodes;link=out.node_tree.links.new
        shader=n.get('Principled BSDF')
        tint=n.new('ShaderNodeVertexColor');tint.layer_name='Tint'
        if kind in ['goods','awnings','green','cloth','rock']:
            tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(game/'src/look/green'/({'green':'leaves','cloth':'cloth','rock':'rock'}.get(kind,kind)+'.webp')),check_existing=True)
            mult=n.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;link(tex.outputs['Color'],mult.inputs[1]);link(tint.outputs['Color'],mult.inputs[2]);link(mult.outputs[0],shader.inputs['Base Color'])
            shader.inputs['Roughness'].default_value=.77 if kind=='awnings' else .50
        else:
            layer,wet,glow,metal=key
            mean=scans[layer]['mean'] if layer<255 else [1,1,1]
            rough=scans[layer]['rough'] if layer<255 else .65
            if layer<255:
                # Mean scan × actual native tint, with restrained UV-scale grain for readable local materials.
                uv=n.new('ShaderNodeTexCoord');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=14;noise.inputs['Detail'].default_value=2;link(uv.outputs['UV'],noise.inputs['Vector'])
                ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=tuple(v*.75 for v in mean)+(1,);ramp.color_ramp.elements[1].color=tuple(min(1,v*1.22) for v in mean)+(1,);link(noise.outputs['Fac'],ramp.inputs[0])
                mult=n.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;link(tint.outputs['Color'],mult.inputs[1]);link(ramp.outputs[0],mult.inputs[2]);link(mult.outputs[0],shader.inputs['Base Color'])
                bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.008;link(noise.outputs['Fac'],bump.inputs['Height']);link(bump.outputs['Normal'],shader.inputs['Normal'])
            else:link(tint.outputs['Color'],shader.inputs['Base Color'])
            shader.inputs['Roughness'].default_value=max(.12,rough-wet*.22/255)
            shader.inputs['Metallic'].default_value=metal/255 if layer==255 else (.32 if scans[layer]['kind']=='metal' else 0)
            if glow:
                link(tint.outputs['Color'],shader.inputs['Emission Color']);shader.inputs['Emission Strength'].default_value=2.8*glow/255
        mats[(key,kind)]=out;return out
    for kind,d in scene['geometry'].items():
        if not d['idx']:continue
        ps=d['position']['arr']; ii=d['idx']; col=d.get('aTint',{'arr':[128,128,128,255]*(len(ps)//3)})['arr']; uv=d['uv']['arr']; norm=d['normal']['arr']
        faces=[ii[j:j+3] for j in range(0,len(ii),3)];verts=[xyz(ps[j:j+3]) for j in range(0,len(ps),3)]
        mesh=bpy.data.meshes.new(kind);mesh.from_pydata(verts,[],faces);mesh.update()
        ob=bpy.data.objects.new(kind,mesh);sc.collection.objects.link(ob)
        # Native normal convention: +Y game translates to +Z Blender.
        mesh.normals_split_custom_set_from_vertices([(norm[j]/127,-norm[j+2]/127,norm[j+1]/127) for j in range(0,len(norm),4)])
        ca=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
        import array
        colors=array.array('f')
        for j in range(0,len(col),4):colors.extend([col[j]*2/255,col[j+1]*2/255,col[j+2]*2/255,1])
        ca.data.foreach_set('color',colors)
        uvmap=mesh.uv_layers.new(name='UVMap')
        scale=65535 if d['uv']['normalized'] else 1
        flat=array.array('f')
        for j in (v for tri in faces for v in tri):flat.extend((uv[j*2]/scale,uv[j*2+1]/scale))
        uvmap.data.foreach_set('uv',flat)
        ids={}; surf=d.get('aSurf',{}).get('arr')
        for p,face in zip(mesh.polygons,faces):
            p.use_smooth=True
            if surf is None:key=(0,0,0,0)
            else:
                j=face[0]*4
                # quantize secondary properties to keep shader count bounded
                key=(surf[j],round(col[j+3]/64)*64,round(surf[j+2]/32)*32,round(surf[j+3]/32)*32)
            if key not in ids:ids[key]=len(ids);mesh.materials.append(material(key,kind))
            p.material_index=ids[key]
    # Use authored lantern positions/power as illustrative local emission; this is not game's custom lighting pipeline.
    for i,lamp in enumerate(l for l in scene['lamps'] if l['kind']=='lamp' and l['at'][1]<253.1 and l['at'][0]>-214):
        d=bpy.data.lights.new('Native lamp '+str(i),'POINT');d.energy=lamp['power']*1.2;d.color=lamp['colour'];d.shadow_soft_size=.12
        o=bpy.data.objects.new(d.name,d);sc.collection.objects.link(o);o.location=xyz(lamp['at'])
    # Reproduce the two actual game atlas labels from source, using font only in the preview.
    # A separate thin plane with a bitmap computed from native sign metadata, not a geometry embellishment.
    from PIL import Image,ImageDraw,ImageFont
    fontpath='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
    if not Path(fontpath).exists():fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    if Path(fontpath).exists() and 'NotoSans' in fontpath:
      for i,board in enumerate(scene['boards']):
        if board['id'] not in ['tea','rice']:continue
        text='茶' if board['id']=='tea' else '米舖';bg='#1f7a4c' if board['id']=='tea' else '#e2b53c';fg='#f4f1e0' if board['id']=='tea' else '#2a1a10'
        im=Image.new('RGB',(256,256),bg);dr=ImageDraw.Draw(im);font=ImageFont.truetype(fontpath,135 if len(text)==1 else 98);dr.text((128,128),text,font=font,fill=fg,anchor='mm')
        pathname=root/arm/f'sign-{i}.png';im.save(pathname)
        corners=[board['at'],[board['at'][k]+board['right'][k]*board['wide'] for k in range(3)],[board['at'][k]+board['right'][k]*board['wide']+board['up'][k]*board['tall'] for k in range(3)],[board['at'][k]+board['up'][k]*board['tall'] for k in range(3)]]
        mesh=bpy.data.meshes.new('native board');mesh.from_pydata([xyz(v) for v in corners],[],[(0,1,2,3)]);mesh.update();ob=bpy.data.objects.new('native sign '+str(i),mesh);sc.collection.objects.link(ob)
        uvl=mesh.uv_layers.new(name='UVMap')
        for idx,uvv in enumerate(((0,0),(1,0),(1,1),(0,1))):uvl.data[idx].uv=uvv
        m=bpy.data.materials.new('sign');m.use_nodes=True;n=m.node_tree.nodes;t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(pathname));m.node_tree.links.new(t.outputs['Color'],n.get('Principled BSDF').inputs['Base Color']);mesh.materials.append(m)
    # Directional light from the open gorge; no added scene geometry, no background tower substitution.
    sun=bpy.data.lights.new('Soft open-sky sun','SUN');sun.energy=2.2;sun.angle=.24;sun.color=(1,.87,.73)
    o=bpy.data.objects.new('Sun',sun);sc.collection.objects.link(o);o.location=(11,-10,17);aim(o,(0,0,0))
    for camera in scene['cameras']:
        if camera['id'] not in which: continue
        bpy.ops.object.camera_add(location=xyz(camera['eye']));cam=bpy.context.object;aim(cam,xyz(camera['target']));cam.data.lens=camera['lens'];cam.data.sensor_width=36;cam.data.clip_end=120;sc.camera=cam
        sc.render.filepath=str(root/arm/(camera['id']+'.png'));bpy.ops.render.render(write_still=True)
