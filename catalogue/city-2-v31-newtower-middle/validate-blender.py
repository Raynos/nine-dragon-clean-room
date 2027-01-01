import bpy,sys,pathlib,json,math
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]);reps=json.load(open(P/'representatives.json'));out=[]
for r in reps:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(P/r['file']));m=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(m)==1;me=m[0].data;me.calc_loop_triangles();assert len(me.loop_triangles)==r['triangles'];assert len(me.vertices)==r['vertices'];assert any(i.size[0]>0 and i.size[1]>0 for i in bpy.data.images)
 out.append(dict(file=r['file'],triangles=len(me.loop_triangles),vertices=len(me.vertices),textureLoaded=True))
(P/'loader-receipt.json').write_text(json.dumps(dict(validGLBs=len(out),models=out,scope='Actual Blender glTF re-import; not installed in game.'),indent=2)+'\n');print('All 5 actual GLBs loaded.')
