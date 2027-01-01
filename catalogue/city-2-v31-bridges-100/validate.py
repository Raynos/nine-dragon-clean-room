"""Re-import every exported GLB into Blender, including embedded textures. Check exact source OBB after import.
This is interchange QA, not native game mounted capacity."""
import bpy,sys,pathlib,json,gzip,hashlib,math,collections
from mathutils import Quaternion,Vector
p=pathlib.Path(sys.argv[sys.argv.index('--')+1]);rows=json.load(gzip.open(p/'placements.json.gz')); reps=json.load(open(p/'module-representatives.json')); out=[];cost=collections.defaultdict(lambda:dict(stockTriangles=0,candidateTriangles=0,stockVertices=0,candidateVertices=0))
for e in rows+reps:
 f=p/e['glb'];assert hashlib.sha256(f.read_bytes()).hexdigest()==e['glbSha256']
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(f))
 r=e['source'];q=r['rot'];rot=Quaternion((q['w'],q['x'],q['y'],q['z'])).inverted();tris=0;meshes=0;verts=0;err=-100
 for o in bpy.context.scene.objects:
  if o.type!='MESH':continue
  meshes+=1;me=o.data;me.calc_loop_triangles();tris+=len(me.loop_triangles);verts+=len(me.vertices)
  # glTF Y-up -> Blender Z-up conversion. World after import remains centered at the native source center.
  for v in me.vertices:
   p0=o.matrix_world@v.co;xyz=rot@Vector((p0.x,p0.z,-p0.y))
   err=max(err,max(abs(x)-h for x,h in zip(xyz,r['half'])))
   assert all(math.isfinite(x) for x in xyz)
 assert tris==e['triangles'],(tris,e['triangles'])
 assert err<.004,err
 imgs=[i for i in bpy.data.images if i.source!='GENERATED' and i.size[0]>0]
 if r['paint']['as']==80:assert len(imgs)>=(1 if e in reps else 4),len(imgs)
 if e not in reps:
  c=cost[r['cell']];c['stockTriangles']+=12;c['candidateTriangles']+=tris;c['stockVertices']+=24;c['candidateVertices']+=verts
 out.append(dict(file=f.name,triangles=tris,meshes=meshes,vertices=verts,embeddedImages=len(imgs),maxEnvelopeErrorMeters=err,representative=e in reps))
for c in cost.values():
 c['incrementalTriangles']=c['candidateTriangles']-c['stockTriangles']
 c['incrementalReservedBytesEstimate']=20*(c['candidateVertices']-c['stockVertices'])+12*c['incrementalTriangles']
(p/'loader-receipt.json').write_text(json.dumps(dict(validGLBs=len(out),models=out,scope='Blender glTF import with embedded textures; actual source OBB validated, not a game mount'),indent=2)+'\n')
(p/'cell-cost-receipt.json').write_text(json.dumps(dict(cells=cost,incrementalBytesEstimate=sum(c['incrementalReservedBytesEstimate'] for c in cost.values()),scope='Imported GLB vertex counts plus 3 indices/triangle (20 bytes per native vertex,4 bytes/index). Estimate only; UV and texture memory additional; no Whole allocation proven.'),indent=2)+'\n')
print('Validated',len(out),'GLBs',sum(o['triangles'] for o in out),'tris')
