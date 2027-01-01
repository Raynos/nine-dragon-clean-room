import pathlib,sys,json,gzip,math
import numpy as np
P,O=map(pathlib.Path,sys.argv[1:3])
d=json.load(gzip.open(O/'source-native.json.gz')); g=json.load(gzip.open(O/'native-candidate-scene.json.gz')); fit=json.load(gzip.open(O/'placements.json.gz'))
def arr(a,dtype,file):np.asarray(a,dtype=dtype).tofile(P/file)
arr(g['attrs']['position']['array'],'float32','candidate-pos.bin')
rgba=np.array(g['attrs']['aTint']['array'],np.float32).reshape(-1,4)/127.5;rgba[:,3]=1
arr(rgba,'float32','candidate-rgba.bin');arr(g['index'],'uint32','candidate-idx.bin')
families=sorted(fit['receipt']['fitFamilies']);tags=[]
for a in fit['accepted']:tags.extend([families.index(a['id'])+1]*a['triangles'])
arr(tags,'uint8','candidate-tags.bin')
verts=[];faces=[];colors=[]
for h in d['targets']:
 for f in h['fronts']:
  x,y,z=f['at'];a=math.radians(f['turn']);c=math.cos(a);s=math.sin(a)
  def at(u,v,depth=.006):return [x+u*c+s*depth,y+v,z-u*s+c*depth]
  for w in f['nominalWindows']:
   l,b,u,t=w['rect'];lit=w['light'];hue=w['hue'];n=len(verts)
   verts.extend([at(l,b),at(u,b),at(u,t),at(l,t)]);faces.extend([(n,n+1,n+2),(n,n+2,n+3)]);colors.extend([(.016+hue[0]*lit*.16,.018+hue[1]*lit*.16,.022+hue[2]*lit*.16,1)]*4)
arr(verts,'float32','windows-pos.bin');arr(faces,'uint32','windows-idx.bin');arr(colors,'float32','windows-rgba.bin')
print('Window proxy triangles',len(faces),'candidate',len(tags))
