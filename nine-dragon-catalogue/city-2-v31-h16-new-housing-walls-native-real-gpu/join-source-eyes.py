"""Exact camera provenance: independently compare current worker source camera receipts
with original H15 native authored-route camera array; no invented eye."""
import pathlib,json,hashlib,sys
P=pathlib.Path(sys.argv[1]);old=json.load(open(sys.argv[2]));by={x['id']:x for x in old};out=[];receipt=[]
for file in sys.argv[3:]:
 p=pathlib.Path(file);x=json.load(open(p));cam=x['author'];prior=by[cam['id']]
 assert x['nativeInfo']['source']=='7b8b3eaf09dc262ff3538e605e7c3244a37980ab'
 assert x['nativeInfo']['releaseSHA256']=='7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c'
 assert cam==prior and x['eye']==cam['eyes'] and x['at']==cam['target'] and x['fov']==cam['fov']
 out.append(cam);receipt.append({'lens':cam['id'],'sourceCameraSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'exactPriorMatch':True,'sourceCurrent':x['nativeInfo']['source'],'originPackage':p.parent.parent.name,'sourceFile':p.name})
(P/'fresh-authored-cameras.json').write_text(json.dumps(out,indent=2)+'\n');(P/'fresh-camera-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
