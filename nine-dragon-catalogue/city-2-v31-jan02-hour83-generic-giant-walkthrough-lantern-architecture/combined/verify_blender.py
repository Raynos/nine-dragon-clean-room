import bpy,sys,json,hashlib,pathlib
D=pathlib.Path(sys.argv[-1]);p=D/'combined/models/complete-open-curved-cane-and-emissive-paper-canopy.glb';bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(p));objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];rows=[]
for ob in objs:
 ob.data.calc_loop_triangles();rows.append({'node':ob.name,'triangles':len(ob.data.loop_triangles),'materialSlots':len(ob.material_slots)})
assert sorted(x['triangles']for x in rows)==[7380,13280];r={'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'componentMeshesImported':rows,'nodeCount':len(rows),'triangles':sum(x['triangles']for x in rows),'importSucceeded':True};(D/'combined/independent-blender-combined-import.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
