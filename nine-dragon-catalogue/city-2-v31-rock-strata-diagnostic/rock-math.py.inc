# Current source rock substrate. Exact baked noise bytes; isotropic mip + derivative approximation.
def rock_stock(p,n,kind,distance,md,look):
 isrock=(kind==4);x,y,z=p[isrock].T;nx,ny,nz=n[isrock].T;di=distance[isrock];pixel=md[isrock]
 along=np.where(abs(nx)>abs(nz),z,x);flat=abs(ny)>.6
 u=np.where(flat,x,along);v=np.where(flat,z,y);a=u*.81-v*.59;b=u*.59+v*.81
 tex0=np.fromfile(W/'noise.bin',dtype=np.uint8).reshape(d['noise']['height'],d['noise']['width'],4)/255.
 mips=[tex0]
 while mips[-1].shape[0]>1:
  t=mips[-1];mips.append((t[::2,::2]+t[1::2,::2]+t[::2,1::2]+t[1::2,1::2])*.25)
 def tex(u,v,scale):
  # approximate anisotropic GPU mip footprint by projected metres per sample, same for both arms
  lv=np.clip(np.log2(np.maximum(1,pixel*scale*tex0.shape[0])),0,len(mips)-1);lo=np.floor(lv).astype(int);f=lv-lo
  out=np.zeros((len(u),4))
  for lev,im in enumerate(mips):
   s=(lo==lev)|(np.minimum(lo+1,len(mips)-1)==lev)
   if not s.any():continue
   k=im.shape[0];xx=fract(u[s])*k-.5;yy=fract(v[s])*k-.5;X=np.floor(xx).astype(int);Y=np.floor(yy).astype(int);dx=xx-X;dy=yy-Y
   q=m3(m3(im[Y%k,X%k],im[Y%k,(X+1)%k],dx),m3(im[(Y+1)%k,X%k],im[(Y+1)%k,(X+1)%k],dx),dy)
   weight=(lo[s]==lev)*(1-f[s])+(np.minimum(lo[s]+1,len(mips)-1)==lev)*f[s]
   out[s]+=q*weight[:,None]
  return out.T
 B=tex(a*.021,b*.021,.021);M=tex(a*.13+.31,b*.13+.17,.13);G=tex(a*.37+.53,b*.37+.29,.37);F=tex(a*1.9+.17,b*1.9+.71,1.9)
 close=smooth(45,6,di);by=smooth(18,4,di);pores=mix(1,G[3]*.34+.8,close)*mix(1,F[3]*.3+F[0]*.36+.68,by)
 stain=smooth(.4,.68,B[0]*.6+M[0]*.4+((G[1]-.5)*close+(F[0]-.5)*by)*.2)
 runs=smooth(.5,.85,tex(along*.053+M[1]*.012,y*.011,.053)[2])*smooth(.42,.62,mix(B[1],M[0],.45))*(~flat)
 layer=B[0]*3+y*.55+M[0]*.9;stone=m3([.115,.11,.1],[.235,.215,.18],abs(fract(layer)-.5)*2)*((M[3]*.5+.7)*(1-runs*.25)*(1-stain*.35))[:,None]
 scrub=m3([.062,.066,.03],[.125,.115,.055],M[0]);earth=m3([.115,.088,.06],[.21,.175,.125],M[1])*(mix(M[3],G[1],close)*.7+.62)[:,None];moss=smooth(.45,.78,ny+(M[0]-.5)*.7)
 pebble=smooth(.6,.72,G[1])*close;tuft=(G[0]-.5)*close*.5;rough=m3(earth,scrub,smooth(.47,.6,B[0]*.45+M[0]*.55+tuft*.5))*((1+tuft*1.5)*(1+pebble*.55))[:,None]
 broad=fract(B[0]*1.9+y*.083+M[1]*.25);shelf=smooth(.8,.94,broad)*(1-smooth(.94,1,broad));cleft=smooth(.46,.66,tex(along*.019+B[1]*.06,y*.0045,.019)[2])
 face=m3(stone*((1-shelf*.55)*(1-cleft*.5)*(B[1]*.6+.72))[:,None],scrub,smooth(0,.12,broad)*(1-smooth(.12,.26,broad))*smooth(.42,.56,M[0])*.8)
 steep=(abs(ny)<=.45);rx=along/2.7;ry=y/3.1;cx=np.floor(rx);cy=np.floor(ry);dug=pcg(cx+8000+cy*71);tier=np.floor(cy/3);above=tier*9.3
 among=st(smooth(348,358,above)*(-.32)+smooth(424,434,above)*.28+.76,pcg(np.floor(cx/5)+900+tier*47))
 ax=fract(rx);ay=fract(ry);blurX=np.maximum(pixel/2.7,.004)*2.7;blurY=np.maximum(pixel/3.1,.004)*3.1
 lot=pcg(np.floor(cx/5)+1300+tier*53);plotX=fract(rx/5)*5;col=np.floor(plotX);row=np.floor(fract(ry/3)*3)
 many=st(.55,fract(lot*61))+3;first=np.floor(fract(lot*13)*(6-many));base=np.floor(fract(lot*29)*2);over=np.floor(fract(lot*7)*3);centre=first+many*.5;slope=(fract(lot*41)-.5)*.7
 inRow=st(first,col)*st(col,first+many-.5)*st(abs(row-base),.5);onTop=st(first+.5,col)*st(col,first+over+.5)*st(abs(row-base-1),.5)
 holes=(inRow+onTop)*st(.08,dug)*among*steep;kind0=fract(dug*67);door=st(kind0,.1)
 hx=np.select([kind0<.1,kind0<.4,kind0<.8],[.4,.33,.46],.6);hy=np.select([kind0<.1,kind0<.4,kind0<.8],[.925,.43,.59],.5)
 aside=col+.5-centre;sills=slope*aside+1.5;mx=1.35-aside*.25+(fract(dug*211)-.5)*.2;my=mix(sills+(fract(dug*157)-.5)*.3-.59+hy,np.minimum(sills+.125,2),door);ox=ax*2.7-mx;oy=ay*3.1-my
 mouth=(1-smooth(hx-blurX,hx+blurX,abs(ox)))*(1-smooth(hy-blurY,hy+blurY,abs(oy)))*holes
 run=plotX-centre;under0=fract(ry/3)*9.3-base*3.1-(slope*run+.68)-(M[0]-.5)*.5
 along0=smooth(many*.5+.35,many*.5-.2,abs(run))*among*steep;brow=smooth(-.02,.02,under0)*smooth(.1,.05,under0)*along0;gloom=smooth(-.7,-.02,under0)*st(under0,-.01)*along0*.6
 # source far glass/door panes; near ray interior projection approximated (held between pairs).
 ix=ox/hx;iy=oy/hy;barX=np.maximum(.035,blurX);barY=np.maximum(.035,blurY)
 bars=np.maximum(1-smooth(barY,barY*1.6,abs((iy-.38)*hy)),(1-smooth(barX,barX*1.6,abs(ix*hx)))*st(.8,kind0))*.035/np.maximum(barX,barY)*(1-door)
 left=ix*np.where(abs(nx)>abs(nz),-np.sign(nx),np.sign(nz))*.5+.5;pull=fract(dug*91);veil=st(.55,pull)*st(left,np.floor(pull*7+.5)*(.8/7))
 cloth=m3([.55,.36,.18],m3([.45,.14,.09],[.25,.36,.32],st(.5,fract(dug*17))),st(.4,fract(dug*31)))
 behind=m3(m3([1,.6,.31],[1,.83,.62],st(.5,fract(dug*37))),m3([.62,.86,1],[1,.24,.12],st(.6,fract(dug*83))),st(.88,fract(dug*113)))*m3([1,.84,.65],cloth*.72,veil*(1-door))
 peep=st(abs(ix),.5)*st(.3,iy)*st(iy,.78);leaf=np.asarray([[.075,.125,.09],[.17,.07,.045],[.08,.11,.135]])[np.minimum(2,np.floor(fract(dug*53)*3).astype(int))];shows=mix(1-bars,peep,door)
 inHole=m3(m3([.03,.03,.035],[.12,.085,.05],bars),m3(leaf,[.03,.03,.035],peep),door)
 edge=np.maximum(abs(ox)-hx,abs(oy)-hy)
 masonry=st(edge,(G[0]-.5)*.1*close+.12)*holes*(1-mouth)
 cut=smooth(.42,.14,edge+(G[0]-.5)*.16*close)*holes*(1-mouth)
 drop=-(oy+hy);wept=st(0,drop)*smooth(.75,0,drop)*smooth(0,.1,ay)*smooth(hx*1.15,hx*.6,abs(ox))*(runs*.5+.5)*holes*close*.7
 lampX=ox-np.where(mx<1.35,.7,-.7);lampY=oy-.75;fromLamp=np.hypot(lampX,lampY);dot=np.maximum(np.maximum(blurX,blurY),.05);hang=door*st(fract(dug*23),.4999)*holes
 pool=smooth(1.1,0,fromLamp)**2*smooth(0,.12,ax)*smooth(1,.88,ax)*smooth(1,.88,ay)
 bulb=(np.asarray([1,.62,.3])*((smooth(dot*1.5,dot*.6,fromLamp)*np.clip(.16/dot,0,1)*2.4)[:,None])+face*np.array([1,.6,.3])*pool[:,None]*1.6)*hang[:,None]
 emitter=behind*((fract(dug*29)*.65+.35)*mouth*shows*st(.39,dug)*.72)[:,None]+bulb
 bed=fract(y*1.25+M[0]*2.2+G[0]*.5);lip=smooth(.8,.95,bed)*(1-smooth(.95,1,bed));under=smooth(.22,0,bed);crack=smooth(.035,0,abs(tex(along*.23+G[1]*.06,y*.11,.23)[1]-.5))
 hewn=face*((1+(lip*.5-under*.4-crack*.45)*close)*mix(1,F[3]*.6+.7,by))[:,None];stockBuilt=m3(hewn*((1-cut*.6)*(1-gloom)*(1+brow*.7))[:,None],np.array([.2,.185,.16])*(G[3]*.5+.75)[:,None],masonry)
 stock=m3(m3(stockBuilt*(1-wept)[:,None],inHole,mouth)*pores[:,None],rough,moss)
 # Source opt-in exact algebra; projected derivative conservatively approximated.
 course=y*.042+np.sin(along*.031)*.44+np.sin(along*.089+y*.011)*.16;f=fract(course)
 foot=pixel*(.042+abs(.031*.44*np.cos(along*.031))+.089*.16+.011*.16)
 resolve=1-smooth(.18,.45,foot);shelf0=smooth(.58,.73,f)*smooth(.82,.76,f);seam0=smooth(.75,.84,f)*smooth(1,.91,f)
 weight=smooth(90,180,di)*resolve*steep;relief=shelf0*.32-seam0*.38
 safe=(holes==0)&(along0==0)&(moss==0)&steep
 eligible=safe&(di>90)&(weight>0);factor=np.where(eligible,weight*relief,0.)
 full=np.zeros(kind.shape);full[isrock]=factor;elig=np.zeros(kind.shape,dtype=bool);elig[isrock]=eligible
 assert not (elig&(distance<=90)).any()
 assert (factor[~safe]==0).all()
 return isrock,stock,emitter,full,elig,dict(terrainPixels=int(isrock.sum()),candidatePixels=int(elig.sum()),closedHoleCellSamples=int((holes>0).sum()),ledgeGroupSamples=int((along0>0).sum()),mossSamples=int((moss>0).sum()))
