"""Standalone source-free traditional monumental public-architecture model kit.
All modelling takes place in ordinary local generic artist coordinates; no game source input."""
import pathlib,struct,json,math,hashlib
import numpy as np
OUT=pathlib.Path(__file__).parent/'models'
P={
 'limestone':([.47,.39,.27],.82,0),'vermilion':([.36,.032,.018],.51,0),'brass':([.60,.32,.075],.48,.74),
 'redwood':([.20,.048,.024],.69,0),'jade':([.045,.22,.15],.57,0),'ceramic':([.17,.31,.26],.54,0),
 'plaster':([.67,.50,.28],.91,0),'concrete':([.29,.275,.225],.87,0),'dark-stone':([.14,.18,.165],.91,0),
 'rust':([.26,.10,.045],.74,.17)}
MAT=list(P)
def st(a,b,z):
 t=np.clip((z-a)/(b-a),0,1);return t*t*(3-2*t)
def relief(style,u,v):
 # All genuine profile is recessed, never expands the generic mount.
 if style=='plain':return 0
 if style=='coffer':
  cell=(u+.5)*4;detail=abs(cell-math.floor(cell)-.5)
  return .17*st(.27,.04,detail)*st(.29,.18,abs(v))
 if style=='mould':
  return .08*st(.10,.05,abs(v+.12))+.045*st(.12,.04,abs(v-.16))
 if style=='tile':
  x=abs(((u+.5)*7)%1-.5);y=abs(((v+.5)*3)%1-.5)
  return .055+.15*st(.39,.49,max(x,y))
 if style=='arcade':
  inset=st(.29,.15,abs(u))*st(.38,.24,abs(v))
  flute=abs(math.sin((u+.37)*math.pi*7.8))
  return inset*(.07+.12*flute**2)
 if style=='post':
  return .11*st(.33,.18,abs(u))*st(.36,.26,abs(v))*(.55+.45*math.cos(v*math.pi*5)**2)
 if style=='foot':
  return .12*st(.36,.17,abs(u))*st(-.43,-.32,v)*st(-.06,-.18,v)
 return 0
def make_box(style,faces,metric_dims,b=.19):
 # A nearly equal metric bevel rather than a destructive percentage cut on long thin pieces.
 # The canonical model proportions are generic art proportions; source component fitting is separate.
 bevel_m=.047+.032*(b-.14)/.11
 bv=np.clip(bevel_m/np.array(metric_dims,dtype='f8'),.003,.24)
 qs=[sorted(set(round(x,7)for x in [-.5,-.5+e,-.34,-.18,0,.18,.34,.5-e,.5]if -.5<=x<=.5))for e in bv]
 verts=[];normals=[];uv=[];cols=[];inds=[]
 for ax in range(3):
  ua,va=([2,1] if ax==0 else [0,2] if ax==1 else [0,1]);qu,qv=qs[ua],qs[va]
  for sign in (-1,1):
   si=len(verts);F=(ax,sign);N0=np.eye(3)[ax]*sign
   for v in qv:
    for u in qu:
     x=np.zeros(3);x[ax]=sign*.5;x[ua]=u;x[va]=v;core=np.clip(x,-.5+bv,.5-bv);d=x-core
     x=core+d/max(np.sum(abs(d/bv)),1e-9)
     # No relief at mount perimeter or bevel. Clear closed bearing zones remain.
     f=st(.5-bv[ua],.5-bv[ua]-.045,abs(u))*st(.5-bv[va],.5-bv[va]-.045,abs(v))
     rr=relief(style,u,v)*f if F in faces else 0.;x[ax]-=rr*sign
     shade=.94-.26*min(1,rr/.17)+.06*abs(v)
     verts.append(x);uv.append([u+.5,v+.5]);cols.append([shade,shade,shade,1])
   l=len(qu);fidx=[]
   for j in range(len(qv)-1):
    for i in range(l-1):
     a=si+j*l+i;c=a+l+1
     fidx.extend([(a,a+1,c),(a,c,a+l)])
   for a,b0,c in fidx:
    A=np.array(verts[a]);B=np.array(verts[b0]);C=np.array(verts[c]);nn=np.cross(B-A,C-A)
    if np.linalg.norm(nn)<1e-9:continue
    if nn@N0<0:b0,c=c,b0
    inds.append((a,b0,c))
 return packmesh(verts,uv,cols,inds)
def packmesh(verts,uv,cols,inds):
 v=np.asarray(verts,dtype='f4');idx=np.asarray(inds,np.int64);assert len(idx)>0 and idx.max()<len(v)<65535
 n=np.zeros(v.shape,dtype='f8');cross=np.cross(v[idx[:,1]]-v[idx[:,0]],v[idx[:,2]]-v[idx[:,0]])
 for i in range(3):np.add.at(n,idx[:,i],cross)
 norm=np.linalg.norm(n,axis=1);n/=np.maximum(norm,1e-10)[:,None]
 if np.any(norm<1e-10):n[norm<1e-10]=[0,1,0]
 return {'p':v,'n':n.astype('f4'),'uv':np.asarray(uv,dtype='f4'),'col':np.uint8(np.clip(cols,0,1)*255+.5),'idx':idx.astype('u2')}
def lathe(kind,segments=16):
 # Independently designed turned/corded columns, fully closed, with original bearing ends explicit.
 if kind=='stone':layers=[(-.5,.5),(-.38,.5),(-.25,.44),(-.17,.45),(.1,.37),(.31,.43),(.4,.5),(.5,.5)]
 elif kind=='band':layers=[(-.5,.5),(-.38,.5),(-.15,.42),(.15,.42),(.38,.5),(.5,.5)]
 elif kind=='gate-shaft':layers=[(-.5,.5),(-.33,.5),(-.20,.48),(-.10,.48),(.10,.48),(.20,.48),(.33,.5),(.5,.5)]
 else:layers=[(-.5,.5),(-.34,.5),(-.24,.48),(-.06,.48),(.12,.47),(.23,.48),(.34,.5),(.5,.5)]
 v=[];u=[];c=[];ind=[]
 for j,(y,r) in enumerate(layers):
  for k in range(segments+1):
   theta=k*2*math.pi/segments
   f=st(.35,.20,abs(y))
   if kind=='gate-shaft':rad=r*(1-.19*f*(k%2))
   elif kind=='temple-shaft':rad=r*(1-.15*f*((k+1)%2)*(.7+.3*math.sin(y*math.pi*3)**2))
   else:rad=r
   v.append([rad*math.cos(theta),y,rad*math.sin(theta)]);u.append([k/segments,y+.5]);shade=.96-.19*(1-rad/max(r,.01));c.append([shade,shade,shade,1])
 m=segments+1
 for j in range(len(layers)-1):
  for k in range(segments):
   a=j*m+k;b=a+1;l=a+m;ll=l+1
   # Viewed outward, +x at theta0, y up, angular +z; actual triangle winding outward.
   ind.extend([(a,l,b),(b,l,ll)])
 for sign,j in [(-1,0),(1,len(layers)-1)]:
  a=len(v);v.append([0,layers[j][0],0]);u.append([.5,.5]);c.append([.93,.93,.93,1]);r0=layers[j][1]
  si=len(v)
  for k in range(segments+1):
   th=k*2*math.pi/segments;v.append([r0*math.cos(th),layers[j][0],r0*math.sin(th)]);u.append([.5+.5*math.cos(th),.5+.5*math.sin(th)]);c.append([.93,.93,.93,1])
  for k in range(segments):ind.append((a,si+k+1,si+k) if sign>0 else (a,si+k,si+k+1))
 return packmesh(v,u,c,ind)
def node(mesh,mat,pos,scale,turn=0):return dict(mesh=mesh,mat=mat,pos=pos,scale=scale,turn=turn)
def post_at(x,z,height,rad,kind):
 # Public canonical generic post/plinth proportions intentionally ordinary and not a source fit.
 return [node(lathe('stone',12),'limestone',(x,.17,z),(rad*2.9,.34,rad*2.9)),
         node(lathe(kind,16),'vermilion',(x,(height+.34)*.5,z),(rad*2,height-.34,rad*2)),
         node(lathe('band',16),'brass',(x,height-.41,z),(rad*2.16,.12,rad*2.16)),
         node(lathe('band',16),'brass',(x,.4,z),(rad*2.16,.12,rad*2.16))]
def B(style,faces,mat,pos,scale,turn=0,b=.20):return node(make_box(style,faces,scale,b),mat,pos,scale,turn)
X=[(0,-1),(0,1)];Z=[(2,-1),(2,1)];WALL=X+Z
def gate():
 out=[]
 for x in [-3.5,3.5]:
  out.extend(post_at(x,0,5.15,.33,'gate-shaft'))
  out.append(B('mould',WALL,'limestone',(x,.23,0),(1.05,.46,1.45),b=.23))
 out.extend([B('coffer',Z,'redwood',(0,5.31,0),(8.7,.50,.45)),
             B('mould',Z,'redwood',(0,3.87,0),(7,.30,.29)),
             B('mould',Z,'jade',(0,5.58,0),(8.7,.1,.52))])
 for e in [-1,1]:
  for i in range(3):out.append(B('mould',X,'redwood',(e*(3.1-i*.58),5.76,0),(.24,.28,1.02)))
 return out
def temple():
 out=[]
 for x,z,r in [(-8,-5,.30),(-1.6,-5,.23),(1.6,-5,.23),(8,-5,.30),(-8,5,.30),(0,5,.30),(8,5,.30)]:out.extend(post_at(x,z,5.1,r,'temple-shaft'))
 for z in [-5,5]:
  out.extend([B('coffer',Z,'redwood',(0,4.78,z),(17.2,.46,.35)),
              B('mould',Z,'jade',(0,4.53,z),(17.2,.09,.40))])
 for x in [-8,8]:out.append(B('coffer',X,'redwood',(x,4.78,0),(.35,.42,10.0)))
 return out
def valve():
 out=[]
 for turn,cx,cz,width in [(-90,-6,0,6),(90,6,0,6),(0,0,3,12)]:
  out.extend([B('tile',[(2,1)],'ceramic',(cx,.65,cz),(width,1.4,.17),turn,b=.19),
    B('plain',[],'plaster',(cx,3.08,cz),(width,3.5,.14),turn,b=.21),
    B('mould',Z,'limestone',(cx,1.34,cz),(width+.10,.10,.20),turn,b=.25),
    B('mould',Z,'limestone',(cx,4.95,cz),(width+.37,.34,.43),turn,b=.24)])
 return out
def arcade():
 out=[]
 for z in [-7,0,7]:
  out.extend([B('arcade',[(0,1)],'dark-stone',(0,4,z),(2.14,8.0,2.36),b=.14),
    B('mould',WALL,'limestone',(0,.25,z),(2.23,.50,2.46),b=.21),
    B('mould',WALL,'concrete',(0,4.35,z),(2.27,.25,2.50),b=.23)])
 return out
def passage():
 out=[]
 for x in [-4.65,4.65]:out.append(B('foot',[(2,-1)],'limestone',(x,2.0,0),(4.3,4.0,5.6),b=.17))
 for x in [-2.55,2.55]:out.append(B('post',Z,'vermilion',(x,2.0,-2.85),(.43,4.0,.43),b=.20))
 out.append(B('plain',[],'concrete',(0,4.02,0),(5.0,.025,5.6),b=.18))
 out.extend([B('coffer',[(2,-1)],'vermilion',(0,4.24,-2.85),(13.6,.48,.18),b=.23),
             B('mould',Z,'brass',(0,4.53,-2.85),(13.6,.10,.22),b=.21)])
 return out
def write_glb(path,parts):
 data=bytearray();views=[];acc=[];meshes=[];nodes=[];alltri=0
 mats=[{'name':k,'pbrMetallicRoughness':{'baseColorFactor':[*P[k][0],1], 'roughnessFactor':P[k][1],'metallicFactor':P[k][2]}}for k in MAT]
 def accessor(a,typ,component,target,normalized=False):
  while len(data)%4:data.append(0)
  off=len(data);a=np.ascontiguousarray(a);data.extend(a.tobytes());views.append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes,'target':target})
  d={'bufferView':len(views)-1,'byteOffset':0,'componentType':component,'count':len(a.reshape(-1)) if typ=='SCALAR' else len(a),'type':typ}
  if normalized:d['normalized']=True
  if typ=='VEC3'and target==34962 and component==5126:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
  acc.append(d);return len(acc)-1
 for j,p in enumerate(parts):
  m=p['mesh'];pa=accessor(m['p'],'VEC3',5126,34962);na=accessor(m['n'],'VEC3',5126,34962);uv=accessor(m['uv'],'VEC2',5126,34962);col=accessor(m['col'],'VEC4',5121,34962,True);idx=accessor(m['idx'],'SCALAR',5123,34963)
  meshes.append({'primitives':[{'attributes':{'POSITION':pa,'NORMAL':na,'TEXCOORD_0':uv,'COLOR_0':col},'indices':idx,'material':MAT.index(p['mat']),'mode':4}]})
  nd={'mesh':j,'name':f'Architectural part {j+1:02d}','translation':list(p['pos']),'scale':list(p['scale'])}
  if p['turn']:a=math.radians(p['turn'])*.5;nd['rotation']=[0,math.sin(a),0,math.cos(a)]
  nodes.append(nd);alltri+=len(m['idx'])
 doc={'asset':{'version':'2.0','generator':'Standalone architectural profile studio'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':mats,'buffers':[{'byteLength':len(data)}],'bufferViews':views,'accessors':acc}
 raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*(4-len(raw)%4 if len(raw)%4 else 0);data.extend(b'\0'*(4-len(data)%4 if len(data)%4 else 0));g=struct.pack('<4sII',b'glTF',2,12+8+len(raw)+8+len(data))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(data),b'BIN\0')+data
 path.write_bytes(g);return dict(file=path.name,parts=len(parts),triangles=alltri,bytes=len(g),sha256=hashlib.sha256(g).hexdigest())
def main():
 OUT.mkdir(exist_ok=True)
 r=[write_glb(OUT/(name+'.glb'),fn())for name,fn in [('lacquered-public-gate-frame',gate),('colonnaded-ceremonial-hall-support',temple),('three-sided-ceramic-utility-house',valve),('three-pier-mineral-arcade',arcade),('carved-over-street-passage-frame',passage)]]
 assert sum(x['bytes']for x in r)<1500000
 (OUT/'model-inventory.json').write_text(json.dumps({'scope':'Standalone canonical generic public architecture assemblies: actual model geometry, not any source placement or gameplay. Independently authored local models, no original source inputs.', 'models':r,'canonicalDesigns':len(r),'standardGLBs':len(r),'triangles':sum(x['triangles']for x in r),'bytes':sum(x['bytes']for x in r)},indent=2))
 print(json.dumps(r,indent=2))
if __name__=='__main__':main()
