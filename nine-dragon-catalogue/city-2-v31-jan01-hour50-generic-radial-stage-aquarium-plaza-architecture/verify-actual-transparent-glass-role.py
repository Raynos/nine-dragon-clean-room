"""Original generic binary material transparency/alpha role only. No game."""
from pathlib import Path
import json,struct,hashlib
D=Path(__file__).parent;m=json.load(open(D/'generic-model-manifest.json'));rows=[]
for r in m['models']:
 b=(D/'models'/r['model']).read_bytes();assert hashlib.sha256(b).hexdigest()==r['sha256'];n,_=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+n]);ids=[]
 for i,x in enumerate(j['materials']):
  yes=x['name']=='aquarium-glazed-clear-independent-pane';assert x.get('alphaMode','OPAQUE')==('BLEND'if yes else'OPAQUE')
  if yes:
   assert r['model']=='complete-glazed-aquarium-viewing-corridor.glb' and x.get('doubleSided')is False
   assert 0<x['pbrMetallicRoughness']['baseColorFactor'][3]<1
   ids.append(i)
 nodes=[x for x in j['nodes']if j['meshes'][x['mesh']]['primitives'][0]['material']in ids]
 count=sum(j['accessors'][j['meshes'][x['mesh']]['primitives'][0]['indices']]['count']//3 for x in nodes)
 assert len(ids)==(1 if r['model']=='complete-glazed-aquarium-viewing-corridor.glb'else 0) and (len(nodes)==24 and count>0 if ids else len(nodes)==count==0)
 rows.append({'model':r['model'],'actualModelSHA256':r['sha256'],'actualExplicitBlendMaterialCount':len(ids),'actualExplicitBlendPanelNodeCount':len(nodes),'actualExplicitBlendTriangles':count,'actualOnlyAllowlistedClosedFrontSidedGlass':True,'actualBlendOpacity':[j['materials'][i]['pbrMetallicRoughness']['baseColorFactor'][3]for i in ids]});print(r['model'],len(ids),len(nodes),count,flush=True)
(D/'independent-actual-transparent-glass-role-QA.json').write_text(json.dumps({'scope':'Actual independently generated standard GLB explicit material alpha role check, only one intended glass material allowed. No game, source, refraction or native visual proof.','models':rows,'allPASS':True},indent=2)+'\n')
