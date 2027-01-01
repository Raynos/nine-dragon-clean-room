"""Losslessly share embedded image bytes across standalone standard GLB art models.
Produces standard external glTF 2.0 + .bin + content-addressed PNG/JPEG images.
No geometry, material, source pose or runtime installation assumptions.
"""
from pathlib import Path
from collections import Counter
import argparse, copy, hashlib, json, struct
H=lambda b:hashlib.sha256(b).hexdigest()
def unpack_glb(path):
 raw=path.read_bytes();magic,version,size=struct.unpack_from('<4sII',raw);assert magic==b'glTF' and version==2 and size==len(raw);n,typ=struct.unpack_from('<I4s',raw,12);assert typ==b'JSON';j=json.loads(raw[20:20+n]);n2,typ2=struct.unpack_from('<I4s',raw,20+n);assert typ2==b'BIN\0' and 28+n+n2==len(raw);b=raw[28+n:];assert len(j['buffers'])==1 and j['buffers'][0]['byteLength']<=len(b);assert not j.get('extensionsUsed') and not j.get('extensionsRequired'),'unsupported extensions: fail closed';return j,b

def view(j,b,i):
 v=j['bufferViews'][i];assert v['buffer']==0;start=v.get('byteOffset',0);end=start+v['byteLength'];assert 0<=start<=end<=len(b);return b[start:end]

def rewrite(path,result):
 j,b=unpack_glb(path);changes=copy.deepcopy(j);images={i['bufferView'] for i in j['images']};assert len(images)==len(j['images']);assert all(a.get('bufferView') is not None and 'sparse'not in a for a in j['accessors']);assert not images.intersection(a['bufferView'] for a in j['accessors']);assert all('extensions' not in x for x in j['bufferViews']);mapping={};views=[];binary=bytearray()
 for k,old in enumerate(j['bufferViews']):
  if k in images:continue
  binary.extend(bytes((-len(binary))%4));v=copy.deepcopy(old);v['byteOffset']=len(binary);mapping[k]=len(views);views.append(v);binary.extend(view(j,b,k))
 changes['bufferViews']=views
 for a in changes['accessors']:a['bufferView']=mapping[a['bufferView']]
 shared=[]
 for a in changes['images']:
  old=a.pop('bufferView');data=view(j,b,old);ext={'image/png':'.png','image/jpeg':'.jpg'}.get(a['mimeType']);assert ext;digest=H(data);dest=result/'textures'/(digest+ext)
  if dest.exists():assert dest.read_bytes()==data
  else:dest.write_bytes(data)
  a['uri']='../textures/'+dest.name;shared.append((digest,len(data)))
 binary.extend(bytes((-len(binary))%4));bn=path.stem+'.bin';changes['buffers']=[{'uri':bn,'byteLength':len(binary)}];gp=result/'models'/(path.stem+'.gltf');bp=result/'models'/bn;gp.write_text(json.dumps(changes,separators=(',',':'))+'\n');bp.write_bytes(binary)
 # Independently verify every original full buffer view, complete accessor, image and preserved JSON field.
 v=json.loads(gp.read_text());newb=bp.read_bytes();assert newb==binary and len(v['buffers'])==1 and v['buffers'][0]['byteLength']==len(newb)
 for old,new in mapping.items():
  assert view(j,b,old)==view(v,newb,new)
  expect=copy.deepcopy(j['bufferViews'][old]);received=copy.deepcopy(v['bufferViews'][new]);expect.pop('byteOffset',None);received.pop('byteOffset',None);assert expect==received
 for a0,a1 in zip(j['accessors'],v['accessors']):
  c=copy.deepcopy(a1);c['bufferView']=a0['bufferView'];assert c==a0 and view(j,b,a0['bufferView'])==view(v,newb,a1['bufferView'])
 for a0,a1 in zip(j['images'],v['images']):
  c=copy.deepcopy(a1);uri=c.pop('uri');c['bufferView']=a0['bufferView'];assert c==a0 and (gp.parent/uri).read_bytes()==view(j,b,a0['bufferView'])
 for key in j:
  if key not in {'accessors','bufferViews','buffers','images'}:assert j[key]==v[key]
 return {'input':path.name,'inputSHA256':H(path.read_bytes()),'inputBytes':path.stat().st_size,'outputGltfSHA256':H(gp.read_bytes()),'outputBufferSHA256':H(newb),'outputGltfBytes':gp.stat().st_size,'outputBufferBytes':bp.stat().st_size,'originalImageCount':len(shared),'originalImageBytes':sum(k[1]for k in shared),'exactGeometryBufferViews':len(mapping),'exactAccessorCount':len(j['accessors']),'allOtherJSONExact':True,'allOriginalImagesByteExact':True},shared

def main():
 p=argparse.ArgumentParser();p.add_argument('--output',required=True,type=Path);p.add_argument('glbs',type=Path,nargs='+');a=p.parse_args();assert len({x.name for x in a.glbs})==len(a.glbs);a.output.mkdir(parents=True,exist_ok=True);assert not list(a.output.iterdir()),'output must be empty';(a.output/'models').mkdir();(a.output/'textures').mkdir();rows=[];count=Counter();unique={}
 for path in sorted(a.glbs):
  r,ims=rewrite(path,a.output);rows.append(r)
  for h,s in ims:count[h]+=1;unique[h]=s
 assets=sum(r['inputBytes']for r in rows);out=sum(r['outputGltfBytes']+r['outputBufferBytes']for r in rows)+sum(unique.values());rec={'scope':'Optional standard external glTF image sharing for independently authored existing generic art; no model geometry changes, no new designs, no source game information or integration, no native performance proof. All original image/accessor/geometry bytes and unrelated JSON fields proven exact.','newDistinctDesigns':0,'modelFiles':len(rows),'originalModelBytes':assets,'externalBundleAssetBytesExcludingReceipt':out,'totalModelAssetByteReductionPercent':100*(1-out/assets),'originalEmbeddedImageOccurrences':sum(count.values()),'uniqueImageFiles':len(unique),'originalEmbeddedImageBytes':sum(r['originalImageBytes']for r in rows),'uniqueImageBytes':sum(unique.values()),'imageStorageByteReductionPercent':100*(1-sum(unique.values())/sum(r['originalImageBytes']for r in rows)),'verifiedGeometryBufferViews':sum(r['exactGeometryBufferViews']for r in rows),'verifiedAccessors':sum(r['exactAccessorCount']for r in rows),'rows':rows,'status':'PASS'};(a.output/'bundle-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');print(json.dumps({k:v for k,v in rec.items()if k!='rows'},indent=2))
if __name__=='__main__':main()
