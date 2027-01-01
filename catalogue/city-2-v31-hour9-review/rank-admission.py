import numpy as np,json,gzip,sys,collections
from pathlib import Path
from PIL import Image,ImageDraw
S,O=map(Path,sys.argv[1:3]);d=json.load(open(S/'lens-manifest.json'))
for s in d['result']:
 name=s['id'];file=name.replace('/','-');data=np.fromfile(S/(file+'.bin'),dtype=np.float32).reshape(s['H'],s['W'],13);own=json.load(gzip.open(S/(file+'-owners.json.gz')))
 ids=data[:,:,11].round().astype(int);kind=data[:,:,6].round().astype(int);distance=np.linalg.norm(data[:,:,:3]-np.asarray(s['eye']),axis=2)
 assert np.min(ids)>=0 and np.max(ids)<len(own)
 # Broad first-hit including horizontal decks, arch slabs, towers, no fake backdrop.
 valid=(kind>=0)&(ids>0)&(distance>=90); nonhorizontal=np.abs(data[:,:,4])<.2
 eligible=np.zeros(len(own),bool);risk=np.zeros(len(own),bool);sky=np.zeros(len(own),bool);near=np.zeros(len(own),bool);mapping=np.zeros(len(own),int); keys=['none'];keymap={}
 for i,row in enumerate(own):
  if i==0:continue
  cell,source,piece,group,t,owner,pas,tint,x,y,z,hx,hy,hz,inside,hull,ne,c130,c90,sk=row
  if inside or max(4*hy*max(hx,hz),4*hx*hz)<30 or max(hx,hy,hz)<1.5:continue
  key=f'group:{group}' if group and group!='0' else f'piece:{piece}' if piece is not None else f'cell:{cell}/row:{source}/owner:{owner}'
  eligible[i]=True;risk[i]=bool(c130);sky[i]=sk;near[i]=ne
  if key not in keymap:keymap[key]=len(keys);keys.append(key)
  mapping[i]=keymap[key]
 valid&=eligible[ids]
 out=collections.defaultdict(lambda:dict(total=0,wall=0,clear=0,coverRisk=0,skyline=0,nearCell=0,rows=[]))
 ids1,counts=np.unique(ids[valid],return_counts=True)
 wallcnt=dict(zip(*np.unique(ids[valid&nonhorizontal],return_counts=True)))
 for i,count in zip(ids1,counts):
  r=own[i];k=keys[mapping[i]];q=out[k];c=int(count);q['total']+=c;q['wall']+=int(wallcnt.get(i,0))
  q['nearCell']+=c if near[i] else 0;q['coverRisk']+=c if risk[i] else 0;q['skyline']+=c if sky[i] else 0;q['clear']+=c if not (risk[i] or sky[i]) else 0
  q['rows'].append(dict(cell=r[0],row=r[1],piece=r[2],group=r[3],kind=r[4],paint=r[6],center=r[8:11],half=r[11:14],nearCell=r[16],possibleCards130=r[17],possibleCards90=r[18],skyline=r[19],pixels=c,wallPixels=int(wallcnt.get(i,0))))
 rank=sorted(out,key=lambda k:(-out[k]['clear'],-out[k]['total'],k))
 terrain=kind==4;rock=terrain&(np.abs(data[:,:,4])<=.45)&(distance>=90);rockCnt=dict(allTerrain=int(terrain.sum()),steepFarRock=int(rock.sum()),actualNoBoxOwner=int((rock&(ids==0)).sum()),nearCellRock=int((rock&(data[:,:,10]>0)).sum()))
 result=dict(terrain=rockCnt,pin=d['nativeInfo']['source'],source=s,scope='Current stock first-hit native geometry, >=90m, broad >=30m2, including horizontal structural fields. Possible current open district covers within 130m and static skyline flagged, not actual live admission. Clear = no potential cover in this conservative test. No rerender/occlusion retrace.',nativeInfo=d['nativeInfo'],ranked=[dict(key=k,**out[k]) for k in rank])
 (O/(file+'.json')).write_text(json.dumps(result,separators=(',',':')))
 b=(80+70*np.maximum(0,data[:,:,3:6]@np.asarray([.6,.65,.35]))).astype(np.uint8);rgb=np.repeat(b[:,:,None],3,axis=2);rgb[kind<0]=[54,80,111]
 rgb[valid&(risk[ids]|sky[ids])]=[114,73,75]
 cl=np.array([[255,169,50],[255,74,88],[62,185,224],[152,212,88],[197,133,245],[242,210,120]],np.uint8)
 mp=mapping[ids]
 im=Image.fromarray(rgb); 
 for j,k in enumerate(rank[:len(cl)]):
  sel=valid&~risk[ids]&~sky[ids]&(mp==keymap[k])
  if sel.any():rgb[sel]=cl[j]
 im=Image.fromarray(rgb);dr=ImageDraw.Draw(im)
 dr.rectangle((0,0,im.width,50),fill=(19,26,35));dr.text((10,5),name+' | native source rank; red=possible cover, not actual gameplay',fill='white')
 for j,k in enumerate(rank[:len(cl)]):dr.text((10+j*158,27),k+' '+str(out[k]['clear']),fill=tuple(cl[j]))
 im.save(O/(file+'.jpg'),quality=88)
 print(name,'top',[(k,out[k]['clear'],out[k]['total'],out[k]['coverRisk'],out[k]['skyline']) for k in rank[:10]],flush=True)
