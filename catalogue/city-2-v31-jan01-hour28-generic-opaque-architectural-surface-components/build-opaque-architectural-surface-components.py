"""Original source-neutral reversible opaque architectural skins for existing facade integration."""
from pathlib import Path
import numpy as np,struct,json,math,hashlib,sys,io
from PIL import Image
from functools import lru_cache
ROOT=Path(__file__).resolve().parent
P=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT.parent/'city-2-v31-jan01-hour27-generic-chromatic-architectural-materials'
MATERIALS=['cinnabar-lime-render','jade-salt-glazed-tile','kiln-fired-red-brick','ochre-rolled-enamel','indigo-ribbed-spandrel','peach-cream-repaired-render','plum-fine-glazed-ceramic','olive-aggregate-cast-stone']
def sha(b):return hashlib.sha256(b).hexdigest()
def unit(v):
 n=np.linalg.norm(v);assert n>1e-10;return v/n
@lru_cache(maxsize=None)
def original_384(name,file):
    f=P/'materials'/name/file
    arr=np.array(Image.open(f),dtype=float)/255.
    assert arr.shape==(768,768,3)
    def avg(x):return x.reshape(384,2,384,2,3).mean((1,3))
    if file.startswith('albedo'):
        x=np.where(arr<=.04045,arr/12.92,((arr+.055)/1.055)**2.4)
        a=avg(x);a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,0)**(1/2.4)-.055)
    elif file.startswith('normal'):
        n=arr*2-1;n/=np.linalg.norm(n,axis=-1,keepdims=True);n=avg(n);a=(n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*.5
    else:
        arr[:,:,1]**=2;a=avg(arr);a[:,:,1]=np.sqrt(a[:,:,1])
    out=io.BytesIO();Image.fromarray(np.round(np.clip(a,0,1)*255).astype('u1')).save(out,format='PNG');return out.getvalue()
FACES=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]
class Art:
 def __init__(self,name,desc):self.name=name;self.desc=desc;self.parts=[]
 def hex(self,key,mat,v):
  v=np.asarray(v,dtype=float);assert v.shape==(8,3) and mat in MATERIALS
  center=v.mean(0);pos=[];nrm=[];uv=[];idx=[]
  for f0 in FACES:
   f=list(f0);q=v[f];normal=unit(np.cross(q[1]-q[0],q[2]-q[0]))
   if normal@(q.mean(0)-center)<0:f.reverse();q=v[f];normal=-normal
   assert np.max(np.abs((q-q[0])@normal))<2e-7,(key,f)
   # stable tangent orientation and physical repeat scale
   up=np.array([0.,1.,0.]);uvec=np.cross(up,normal)
   if np.linalg.norm(uvec)<1e-5:uvec=np.array([1.,0.,0.])
   uvec=unit(uvec);vvec=unit(np.cross(normal,uvec))
   st=np.stack([q@uvec,q@vvec],axis=-1)/4.8
   i=len(pos);pos.extend(q);nrm.extend([normal]*4);uv.extend(st);idx.extend([i,i+1,i+2,i,i+2,i+3])
  self.parts.append((key,mat,np.array(pos,'<f4'),np.array(nrm,'<f4'),np.array(uv,'<f4'),np.array(idx,'<u4')))
 def box(self,k,m,x,y,z,w,h,d):
  a=x-w/2;b=x+w/2;c=y-h/2;e=y+h/2;f=z-d/2;g=z+d/2
  self.hex(k,m,[[a,c,f],[b,c,f],[b,e,f],[a,e,f],[a,c,g],[b,c,g],[b,e,g],[a,e,g]])
 def tapered(self,k,m,x,y,z,wx,h,d,wtop,dtop):
  b=y-h/2;t=y+h/2
  # vertical cross sections, side faces are planar because both center lines remain fixed.
  self.hex(k,m,[[x-wx/2,b,z-d/2],[x+wx/2,b,z-d/2],[x+wtop/2,t,z-dtop/2],[x-wtop/2,t,z-dtop/2],[x-wx/2,b,z+d/2],[x+wx/2,b,z+d/2],[x+wtop/2,t,z+dtop/2],[x-wtop/2,t,z+dtop/2]])
 def tapered_shift(self,k,m,x,y,z,wx,h,d,wtop,dtop,ztop):
  b=y-h/2;t=y+h/2
  self.hex(k,m,[[x-wx/2,b,z-d/2],[x+wx/2,b,z-d/2],[x+wtop/2,t,ztop-dtop/2],[x-wtop/2,t,ztop-dtop/2],[x-wx/2,b,z+d/2],[x+wx/2,b,z+d/2],[x+wtop/2,t,ztop+dtop/2],[x-wtop/2,t,ztop+dtop/2]])
 def arc(self,k,m,a0,a1,r0,r1,y0,y1):
  def p(a,r,y):return [r*math.sin(a),y,r*math.cos(a)]
  self.hex(k,m,[p(a0,r0,y0),p(a1,r0,y0),p(a1,r0,y1),p(a0,r0,y1),p(a0,r1,y0),p(a1,r1,y0),p(a1,r1,y1),p(a0,r1,y1)])
 def export(self):
  doc={'asset':{'version':'2.0','generator':'Original procedural architectural surface art'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'buffers':[],'images':[],'textures':[],'samplers':[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9987}],'materials':[]};data=bytearray()
  def view(b,target=None):
   while len(data)%4:data.append(0)
   o=len(data);data.extend(b);d={'buffer':0,'byteOffset':o,'byteLength':len(b)}
   if target:d['target']=target
   doc['bufferViews'].append(d);return len(doc['bufferViews'])-1
  def acc(a,typ,target,bounds=False):
   a=np.ascontiguousarray(a);v=view(a.tobytes(),target)
   d={'bufferView':v,'componentType':5126 if a.dtype.kind=='f' else 5125,'count':len(a),'type':typ}
   if bounds:d.update({'min':a.min(0).tolist(),'max':a.max(0).tolist()})
   doc['accessors'].append(d);return len(doc['accessors'])-1
  matmap={}
  for name in sorted(set(p[1]for p in self.parts)):
   texs=[]
   for file in ('albedo-srgb.png','normal-linear.png','orm-linear.png'):
    v=view(original_384(name,file));doc['images'].append({'name':name+'-'+file,'bufferView':v,'mimeType':'image/png'});doc['textures'].append({'source':len(doc['images'])-1,'sampler':0});texs.append(len(doc['textures'])-1)
   a,n,o=texs;matmap[name]=len(doc['materials']);doc['materials'].append({'name':name,'pbrMetallicRoughness':{'baseColorTexture':{'index':a},'metallicRoughnessTexture':{'index':o},'metallicFactor':1,'roughnessFactor':1},'normalTexture':{'index':n,'scale':1},'occlusionTexture':{'index':o,'strength':1},'alphaMode':'OPAQUE','doubleSided':False})
  # Complete closed components, batched per material; preserve physical metre UV and source-neutral local form.
  for m in sorted(matmap):
   ps=[p for p in self.parts if p[1]==m]
   pos=[];nrm=[];uv=[];idx=[];off=0
   for p in ps:
    pos.append(p[2]);nrm.append(p[3]);uv.append(p[4]);idx.append(p[5]+off);off+=len(p[2])
   xyz=np.concatenate(pos);norm=np.concatenate(nrm);st=np.concatenate(uv);ii=np.concatenate(idx)
   doc['meshes'].append({'name':m+'-closed-components','primitives':[{'attributes':{'POSITION':acc(xyz,'VEC3',34962,True),'NORMAL':acc(norm,'VEC3',34962),'TEXCOORD_0':acc(st,'VEC2',34962)},'indices':acc(ii,'SCALAR',34963),'material':matmap[m],'mode':4}]})
   doc['nodes'].append({'name':m+'-closed-components','mesh':len(doc['meshes'])-1});doc['scenes'][0]['nodes'].append(len(doc['nodes'])-1)
  while len(data)%4:data.append(0)
  doc['buffers']=[{'byteLength':len(data)}]
  raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*((-len(raw))%4)
  out=struct.pack('<III',0x46546c67,2,28+len(raw)+len(data))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(data),0x004e4942)+data
  p=ROOT/'models'/(self.name+'.glb');p.write_bytes(out);coords=np.concatenate([x[2]for x in self.parts])
  return {'name':self.name,'description':self.desc,'path':'models/'+p.name,'sha256':sha(out),'bytes':len(out),'closedHexComponents':len(self.parts),'indexedTriangles':sum(len(x[-1])//3 for x in self.parts),'localBoundsM':[coords.min(0).tolist(),coords.max(0).tolist()],'componentParts':[{'part':x[0],'material':x[1],'triangleCount':len(x[-1])//3}for x in self.parts]}
def a1():
 a=Art('long-jade-mineral-spandrel-cassette','Long opaque horizontal wall band, recessed mineral/glazed panels and deep staged coping; no replacement glass or openings.')
 a.box('main opaque back','peach-cream-repaired-render',0,1.2,-.06,12,2.4,.45)
 for i in range(8):
  x=-5.25+i*1.5
  a.box('recessed jade panel '+str(i),'jade-salt-glazed-tile',x,1.22,.23,1.27,1.31,.22)
  for xx in (x-.63,x+.63):a.box('panel jamb','olive-aggregate-cast-stone',xx,1.23,.39,.105,1.45,.24)
  a.box('dark upper return','indigo-ribbed-spandrel',x,1.97,.31,1.25,.11,.14)
  a.box('warm low band','cinnabar-lime-render',x,.43,.37,1.27,.17,.20)
 for i,(y,h,z,d) in enumerate([(.13,.24,.27,.44),(.32,.10,.40,.63),(2.17,.14,.42,.70),(2.33,.16,.31,.58),(2.43,.05,.32,.63)]):
  a.box('continuous shaped stringcourse '+str(i),'peach-cream-repaired-render' if i%2 else 'olive-aggregate-cast-stone',0,y,z,12.18,h,d)
 return a
def a2():
 a=Art('tapered-rain-shedding-opaque-pier-cladding','Tapered vertical opaque pier skin with independent fluted mineral ribs and fired brick joint register; no load or collision claim.')
 a.tapered('main tapered opaque mass','kiln-fired-red-brick',0,5.5,-.12,3.6,11,1.45,2.65,.95)
 for i in range(7):
  x=(i-3)*.44
  a.tapered_shift('vertical mineral flute '+str(i),'peach-cream-repaired-render',x,5.5,.67,.30,10.35,.27,.23,.16,.425)
 for j in range(5):
  y=.50+j*2.47;w=3.8-(y/11)*.70
  a.box('opaque deep collar '+str(j),'olive-aggregate-cast-stone',0,y,.42,w,.28,.55)
  a.box('aged indigo belt '+str(j),'indigo-ribbed-spandrel',0,y+.19,.76,w-.12,.095,.14)
  for i in range(3):
   a.box('collar clay inset','cinnabar-lime-render',(i-1)*.77,y-.012,.75,.62,.13,.15)
 a.box('top stone hood','peach-cream-repaired-render',0,10.99,.47,2.95,.22,.86)
 return a
def a3():
 a=Art('raked-stepped-opaque-revetment-course','Broad independent raked retaining surface, layered mineral beds, staggered ribs and seam coping; no openings or invented landing.')
 a.tapered('primary battered material core','olive-aggregate-cast-stone',0,2.25,-.15,14,4.5,2.05,14,.85)
 for j in range(5):
  y=.45+j*.81;z=.93-j*.10
  n=10
  for i in range(n):
   x=-6.3+i*1.4
   mat='peach-cream-repaired-render' if (i+j)%5==0 else 'olive-aggregate-cast-stone'
   a.box('wide hewn ashlar course '+str(j)+'-'+str(i),mat,x,y,z,1.36,.76,.38)
  a.box('continuous shadow key course '+str(j),'kiln-fired-red-brick',0,y+.39,z+.17,14.1,.075,.10)
 for i in range(5):
  x=-5.6+i*2.8
  a.tapered_shift('deep independent battered buttress '+str(i),'peach-cream-repaired-render',x,2.18,1.02,.78,4.34,.76,.49,.30,.64)
  for j in range(3):a.box('buttress repair collar','olive-aggregate-cast-stone',x,.65+1.45*j,1.23-j*.14,.83,.14,.27)
 a.box('opaque terrace coping top','cinnabar-lime-render',0,4.47,.27,14.23,.21,.90)
 a.box('warm mineral cap','peach-cream-repaired-render',0,4.65,.27,14.28,.16,.97)
 return a
def a4():
 a=Art('long-blind-ribbed-utility-enclosure-skin','Long opaque industrial utility casing panel facade, no equipment internals or operational system.')
 a.box('continuous sealed mineral backing','olive-aggregate-cast-stone',0,1.4,-.08,10.4,2.8,.43)
 for i in range(5):
  x=-4.0+i*2
  a.box('backed indigo panel '+str(i),'indigo-ribbed-spandrel',x,1.4,.18,1.78,2.25,.23)
  a.box('ochre overlay upper panel '+str(i),'ochre-rolled-enamel',x,2.37,.34,1.78,.33,.12)
  for j in range(8):
   xx=x+(j-3.5)*.21
   a.box('art-only closed vertical rib','indigo-ribbed-spandrel',xx,1.31,.36,.055,1.72,.16)
  for dx in (-.94,.94):a.box('red-painted structural divider','cinnabar-lime-render',x+dx,1.41,.32,.11,2.45,.24)
  a.box('generic raised low trim','ochre-rolled-enamel',x,.27,.36,1.88,.16,.16)
 for y in (.09,2.78):a.box('complete enclosing top/bottom frame','peach-cream-repaired-render',0,y,.17,10.6,.16,.80)
 return a
def a5():
 a=Art('curved-opaque-mineral-parapet-coping','Curved opaque crown/coping art, segmented mineral wedge blocks and continuous curved ledge bands, no new supported rooftop or walkway.')
 n=18;r=7.;span=math.radians(60)
 for i in range(n):
  b=-span/2+i*span/n;e=b+span/n
  mat='olive-aggregate-cast-stone' if i%4 else 'peach-cream-repaired-render'
  a.arc('closed core wedge '+str(i),mat,b,e,6.68,7.04,.24,1.23)
  a.arc('raised ceramic band '+str(i),'jade-salt-glazed-tile',b,e,7.04,7.18,.84,1.07)
  a.arc('mineral lower plinth '+str(i),'peach-cream-repaired-render',b,e,6.56,7.17,.02,.24)
  a.arc('upper inward mineral ledge '+str(i),'cinnabar-lime-render',b,e,6.54,7.21,1.23,1.43)
  a.arc('water runoff cap '+str(i),'peach-cream-repaired-render',b,e,6.48,7.30,1.43,1.62)
  if i%3==0:
   a.arc('warm vertical pilaster over existing opaque core '+str(i),'kiln-fired-red-brick',b,e,7.04,7.25,.25,.83)
 return a
def main():
 (ROOT/'models').mkdir(exist_ok=True)
 j=[fn().export()for fn in (a1,a2,a3,a4,a5)]
 (ROOT/'manifest.json').write_text(json.dumps({'scope':'Original generic opaque component art; physical dimensions local metres only, no actual source placement, openings, routes or gameplay.', 'embeddedMapResolution':384,'mapMethod':'Derived from sibling original 768-square material maps by direct 2x2 linear color, normalized tangent normal and RMS roughness filtering.','models':j},indent=2)+'\n')
 print([(r['name'],r['closedHexComponents'],r['indexedTriangles'],r['bytes']) for r in j])
if __name__=='__main__':main()
