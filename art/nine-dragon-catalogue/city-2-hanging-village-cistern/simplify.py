"""Run inside Blender. Keep UV-split topology; collapse the stock high form to a trial mid-form."""
import bpy, json, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1])
native=json.loads((out/'native-meshes.json').read_text())
m=native['assets']['cistern'][1]
triples=lambda a,n:[a[i:i+n] for i in range(0,len(a),n)]
mesh=bpy.data.meshes.new('Packed cistern high')
mesh.from_pydata(triples(m['pos'],3),[],triples(m['index'],3))
mesh.update()
uv=mesh.uv_layers.new()
colors=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
for l in mesh.loops: uv.data[l.index].uv=m['uv'][2*l.vertex_index:2*l.vertex_index+2]
for c,col in zip(colors.data,triples(m['paint'],4)): c.color=col
for p in mesh.polygons: p.use_smooth=True
mesh.normals_split_custom_set_from_vertices(triples(m['normal'],3))
ob=bpy.data.objects.new('Existing Hanging Village cistern mid-form trial',mesh)
bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
for candidate in ['Cube','Camera','Light']:
    o=bpy.data.objects.get(candidate)
    if o: bpy.data.objects.remove(o,do_unlink=True)
d=ob.modifiers.new('Trial collapse, atlas splits retained','DECIMATE')
d.ratio=.25; d.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier=d.name)
mesh=ob.data
mesh.calc_loop_triangles()
pos=[]; normal=[]; uv=[]; paint=[]; index=[]
# Preserve per-corner normals and atlas coordinates even when points are shared.
for t in mesh.loop_triangles:
    for li in t.loops:
        v=mesh.loops[li].vertex_index
        pos.extend(mesh.vertices[v].co)
        normal.extend(Vector(mesh.corner_normals[li].vector).normalized())
        uv.extend(mesh.uv_layers.active.data[li].uv)
        paint.extend(mesh.color_attributes['Tint'].data[v].color)
        index.append(len(index))
bounds=[[min(pos[i::3]) for i in range(3)],[max(pos[i::3]) for i in range(3)]]
trial=dict(form='mid-trial',triangles=len(index)//3,bounds=bounds,pos=pos,normal=normal,uv=uv,paint=paint,index=index)
assert 216<trial['triangles']<950, trial['triangles']
assert max(abs(trial['bounds'][i][j]-m['bounds'][i][j]) for i in range(2) for j in range(3))<.025
(out/'mid-trial.json').write_text(json.dumps(trial)+'\n')
print('Trial',trial['triangles'],bounds)
