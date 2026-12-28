"""Render isolated model A/B, not a game screenshot. Requires the local atlas.png."""
import bpy, json, math
from mathutils import Vector
from pathlib import Path
native=json.loads(Path('native.json').read_text())
trial=json.loads(Path('trial.json').read_text())['result']
meta=json.loads(Path('pin/src/look/catalogue/coffin-row.json').read_text())['props']
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=112
s.cycles.use_denoising=False
s.render.resolution_x=720;s.render.resolution_y=440;s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=5
s.world.color=(.25,.25,.25)
s.view_settings.view_transform='AgX'
img=bpy.data.images.load(str(Path('atlas.png').resolve()))
def mat(tex=True):
    m=bpy.data.materials.new('Pinned Coffin Row atlas' if tex else 'Neutral fabric diagnostic')
    m.use_nodes=True
    n=m.node_tree.nodes;L=m.node_tree.links
    bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=.91
    attr=n.new('ShaderNodeVertexColor');attr.layer_name='Tint'
    if tex:
        im=n.new('ShaderNodeTexImage');im.image=img
        cp=n.new('ShaderNodeMixRGB');cp.blend_type='MULTIPLY';cp.inputs[0].default_value=1
        L.new(im.outputs['Color'],cp.inputs[1]);L.new(attr.outputs['Color'],cp.inputs[2]);L.new(cp.outputs['Color'],bs.inputs['Base Color'])
    else:
        L.new(attr.outputs['Color'],bs.inputs['Base Color'])
    return m
atlas=mat()
def model(n,data,off,paint,tex=atlas):
    m=bpy.data.meshes.new(n)
    verts=data['vertices']; ix=data['index']
    # Remove no vertices; original (x,y,z) metres become Blender (x,-z,y).
    R=lambda p:(p[0],-p[2],p[1])
    m.from_pydata([R(x['position']) for x in verts],[],[ix[i:i+3] for i in range(0,len(ix),3)])
    m.update()
    uv=m.uv_layers.new()
    for k,l in enumerate(m.loops):
        e=verts[l.vertex_index];u,w=e['uv'];uv.data[k].uv=(u+paint*meta[n]['steps'][e['mat']],1-w)
    t=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for q,e in zip(t.data,verts):q.color=[v*v*(.35+.65*e['ao']/255) for v in e['own']]+[1]
    for f in m.polygons:f.use_smooth=True
    m.normals_split_custom_set_from_vertices([R(e['normal']) for e in verts])
    ob=bpy.data.objects.new(n,m);s.collection.objects.link(ob);ob.location=R(off);m.materials.append(tex)
    return ob
# Exact bunk local origin, curtain offset unchanged.
bed=model('bed-home-b',native['bed-home-b'][1],(0,0,0),int(__import__('os').environ.get('COFFIN_PAINT','0')))
bed_trial=model('bed-home-b',json.loads(Path('threshold.json').read_text()),(0,0,0),0)
before=model('bed-curtain-half',native['bed-curtain-half'][1],(0,.81,1.08),0)
after=model('bed-curtain-half',trial,(0,.81,1.08),0)
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(xyz,target,energy,size,color):
    d=bpy.data.lights.new('Area','AREA');d.energy=energy;d.size=size;d.color=color
    o=bpy.data.objects.new('Area',d);s.collection.objects.link(o);o.location=xyz;orient(o,target)
light((1.65,-3,2.35),(0,-.8,.38),155,2.2,(1,.88,.73))
light((-1.7,-2.35,1.65),(0,-.85,.42),150,1.6,(.64,.83,1))
d=bpy.data.cameras.new('Fixed view');c=bpy.data.objects.new('Fixed view',d);s.collection.objects.link(c);s.camera=c
for a,(pos,focus,lens) in enumerate([
 ((1.97,-4.2,1.53),(0,-.17,.41),55),
 ((-.68,-2.93,.92),(-.19,-1.00,.41),61),
]):
    c.location=pos;orient(c,focus);d.lens=lens
    for label,b in [('stock',True),('trial',False)]:
        before.hide_render=not b;after.hide_render=b;bed.hide_render=not b;bed_trial.hide_render=b
        s.render.filepath=str(Path(f'{label}-{a}.png').resolve())
        bpy.ops.render.render(write_still=True)
