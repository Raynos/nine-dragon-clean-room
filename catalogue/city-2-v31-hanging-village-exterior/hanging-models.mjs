// Native Shape visual-only low/mid LOD modules, +Y vertical, +Z outward.
// Parametric sizing is determined by the measured actual hanging-village address.
// Original current close district shapes, path, rails, veil, collision and hooks are untouched.
export function makeHangingModels({Shape,luck}) {
 const RGB=h=>[h>>16&255,h>>8&255,h&255].map(v=>(v/255)**2);
 const mat=(hex,wet=.1,metal=0)=>({scan:'plain',tint:RGB(hex),wet,metal,grime:.45});
 const tint=(p,k)=>({...p,tint:p.tint.map(v=>v*k)});
 const skins=[0x9b7655,0xbd9869,0x9a9a91,0x658f85,0xab6850,0xc2a16a], tins=[0x9e6149,0x6a8d91,0x92938e,0x748b74];
 const iron=mat(0x66594b,.4,.3), wood=mat(0x73523b), frame=mat(0x5c4532), stone=mat(0x837e70), coal=mat(0x303e40,.1), panel=mat(0x574936), rope=mat(0xa28a59);
 const F=1.21,B=-2.75;
 const bx=(s,a,b,p,bevel=0)=>s.box(a,b,p,{bevel});
 const tube=(s,a,b,r,p,n=4)=>s.tube([a,b],r,p,n,true);
 const tri=(s,a,b,c,p)=>{
   const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]),N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...N);
   if(l<1e-8)throw Error('Degenerate gable');const n=N.map(x=>x/l);
   s.tri(s.point(a,n,0,0,p),s.point(b,n,1,0,p),s.point(c,n,.5,1,p));
 };
 const params=h=>{const W=h.wide/2-.15,w=h.wide/2,H=h.tall?5.75:2.95,E=h.edge??2.75,L=n=>luck(h.id,n);
   return {h,W,w,H,E,L,skin:mat(skins[Math.floor(L(1)*skins.length)]),tin:mat(tins[Math.floor(L(3)*tins.length)],.4,.18),frame:tint(frame,.9+L(2)*.3)};
 };
 function holes(p){
   const {W,H,L,h}=p,doorAt=(L(4)<.5?-1:1)*(W-.85),D=.47;
   const list=[[doorAt-D,.06,doorAt+D,2.08,'door']];
   const spare=doorAt<0?[doorAt+D+.55,W-.4]:[-W+.4,doorAt-D-.55],wide=spare[1]-spare[0],n=wide>3?2:1;
   for(let i=0;i<n;i++){const c=spare[0]+wide*(i+.5)/n,k=Math.min(.62,wide/n/2-.3);list.push([c-k,.92,c+k,1.98,'window']);}
   if(h.tall)for(let i=0;i<3;i++){const c=-W+W*2*(i+.5)/3;list.push([c-.5,3.6,c+.5,4.75,'window']);}
   return list;
 }
 // Coarse real aperture-edged wall with interval cuts. Deep shadow behind closed
 // panes, not invented interiors and no additional passages. No true pane/lamp.
 function wall(s,x0,x1,H,hs,p,by){
   const {skin,frame,L}=p;
   const ys=[...new Set([0,H,...hs.flatMap(q=>[q[1],q[3]])])].sort((a,b)=>a-b);
   for(let k=0;k<ys.length-1;k++){
      const y0=ys[k],y1=ys[k+1],yy=(y0+y1)/2;
      const open=hs.filter(q=>q[1]<yy&&q[3]>yy).sort((a,b)=>a[0]-b[0]);
      let left=x0;
      for(const q of [...open,[x1,0,x1,0]]){
        if(q[0]>left+.002){
           const cols=Math.max(1,Math.ceil((q[0]-left)/.49));
           for(let j=0;j<cols;j++){const a=left+(q[0]-left)*j/cols,b=left+(q[0]-left)*(j+1)/cols;
             bx(s,[a,y0,-.12],[b-.005,y1,-.008],tint(skin,[.9,1,.87,1.08,.94][(j+k+Math.floor(L(1)*5))%5]));}
        } left=q[2];
      }
   }
   for(const [i,[a,b,c,d,k]] of hs.entries()){
      const doo=k==='door',shade=doo?panel:(L(19+i)<.65?mat(0x746b4a,.1):coal);
      // Frames and closed opaque recess; shutters preserve the existing frame.
      bx(s,[a,b,-.125],[c,d,-.10],coal);
      bx(s,[a+.035,b+.02,-.09],[c-.035,d-.02,-.07],doo?wood:shade);
      for(const x of [a,c-.058])bx(s,[x,b,-.10],[x+.058,d,.035],frame);
      for(const y of [b,d-.058])bx(s,[a,y,-.08],[c,y+.058,.035],frame);
      if(doo){for(const y of [.46,1.08,1.7])bx(s,[a+.07,y,-.06],[c-.07,y+.05,-.035],frame);}
      else {
        bx(s,[(a+c)/2-.032,b+.03,-.075],[(a+c)/2+.032,d-.03,-.003],frame);
        bx(s,[a-.065,b-.07,-.08],[c+.065,b,.11],frame); 
        bx(s,[a-.06,d,-.08],[c+.06,d+.055,.035],frame);
        // Fixed shutter panels outward of aperture, no live actor visibility.
        for(const e of [-1,1]){
          const x=e<0?a-.23:c+.025,X=e<0?a-.025:c+.23;
          if(x>x0+.01&&X<x1-.01)bx(s,[x,b+.04,.012],[X,d-.04,.046],tint(skin,.68));
        }
      }
   }
   for(const x of [x0,x1-.13])bx(s,[x,0,-.08],[x+.13,H,.055],frame);
   bx(s,[x0,H-.16,-.08],[x1,H,.055],frame);
   if(H>3)bx(s,[x0,2.86,-.08],[x1,3.02,.08],frame);
 }
 function facade(s,h){
   const p=params(h),{W,H,L,skin}=p;
   s.at([0,0,F],0,()=>wall(s,-W,W,H,holes(p),p));
   for(const e of [-1,1])s.at([e*W,0,(F+B)/2],e*90,()=>{
     const q=(F-B)/2,hs=L(70+e)<.6?[[-.45+e*.2,1,.45+e*.2,1.9,'window']]:[];
     wall(s,-q,q,H,hs,p);
   });
   // Closed rear face: against rock; do not expose private room or false openings.
   bx(s,[-W,0,B],[W,H,B+.10],tint(skin,.68));
   bx(s,[-W,H-.08,B],[W,H,F],tint(skin,.78));
 }
 function roof(s,h){
   const {w,W,H,E,L,tin,frame,skin}=params(h);
   const r=H+1.05+L(8)*.35,rz=-.55,fy=h.tall?H+.05:H-.28,fz=h.tall?F+.75:E+.22,by=H+.12,bz=B-.15,R=w+.32;
   const n=Math.max(4,Math.round(2*R/.82)); 
   for(let i=0;i<n;i++){
     const x=-R+2*R*i/n,X=-R+2*R*(i+1)/n,up=i%2*.012,lip=(L(120+i)-.5)*.10,p=tint(tin,[.91,1.06,.82,1.08,.99][i%5]);
     const yz=(a,b)=>[a,b+up];
     s.quad([x,fy+up,fz+lip],[X,fy+up,fz+lip],[X,r+up,rz],[x,r+up,rz],p);
     s.quad([X,fy+up-.03,fz+lip],[x,fy+up-.03,fz+lip],[x,r+up-.03,rz],[X,r+up-.03,rz],tint(p,.72));
     s.quad([X,by+up,bz],[x,by+up,bz],[x,r+up,rz],[X,r+up,rz],p);
     if(i%2===0){const k=tint(p,.72);
       s.quad([x,fy+up-.005,fz+lip],[x+.046,fy+up+.041,fz+lip],[x+.046,r+up+.026,rz],[x,r+up,rz],k);
       s.quad([x+.046,fy+up+.041,fz+lip],[x+.09,fy+up,fz+lip],[x+.09,r+up,rz],[x+.046,r+up+.026,rz],tint(p,1.1));
     }
     // Folded, panelized eave edge and shadow line, no new silhouette dimensions.
     s.quad([x,fy+up-.075,fz+lip-.02],[X,fy+up-.075,fz+lip-.02],[X,fy+up,fz+lip],[x,fy+up,fz+lip],tint(p,.73));
   }
   bx(s,[-R,r-.03,rz-.12],[R,r+.045,rz+.12],tin);
   for(const e of [-1,1]){
     const x=e*W,a=[x,H-.045,F],b=[x,H-.045,B],c=[x,r-.06,rz];
     if(e>0)tri(s,a,b,c,skin);else tri(s,b,a,c,skin);
   }
   bx(s,[-R+.08,fy-.18,fz-.3],[R-.08,fy-.085,fz-.2],frame);
 }
 function gallery(s,h){
   const {w,E,L,frame}=params(h);
   const n=Math.max(7,Math.round(h.wide/.4));
   for(let i=0;i<n;i++){const a=-w+h.wide*i/n,b=-w+h.wide*(i+1)/n,p=tint(wood,.85+L(200+i)*.5);
     bx(s,[a+.006,-.05,B],[b-.006,.027,E+Math.max(0,L(260+i)-.35)*.035],p);
   }
   for(const z of [E-.2,F,-.7])bx(s,[-w-.12,-.29,z-.09],[w+.12,-.05,z+.09],frame);
   const j=Math.max(3,Math.round(h.wide/1.25));for(let i=0;i<=j;i++){const x=-w+.15+(h.wide-.3)*i/j;
     bx(s,[x-.05,-.44,B+.4],[x+.05,-.29,E+.18],frame);
   }
   bx(s,[-w,-1.25,B-.3],[w,-.05,.02],stone);
   // Readable gallery railing silhouette only; native floor rail collision unaffected.
   if(!h.tall)for(const x of [-w+.12,w-.12])tube(s,[x,-.25,E-.12],[x,2.57,E-.12],.061,frame,4);
   tube(s,[-w+.02,1,E-.12],[w-.02,.97,E-.12],.042,tint(wood,1.4),4);
   tube(s,[-w+.02,.13,E-.12],[w-.02,.13,E-.12],.03,frame,4);
   const m=Math.max(3,Math.round(h.wide/.60)); for(let i=1;i<m;i++){
     const x=-w+h.wide*i/m; bx(s,[x-.04,.13,E-.136],[x+.04,.98,E-.105],tint(wood,1.14));
   }
 }
 function brace(s,h,long){
   const {w,frame}=params(h), f=h.foot;
   for(const e of [-1,1]){
      const x=e*(w-.7),z=long?.34:.16;
      bx(s,[x-.32,-f-.5,-.6],[x+.32,-f+.08,.62],stone);
      tube(s,[x,-f,z],[x,-.36,2.38],.149,wood,6);
      // Wider flat splice bands unify the load path; the ring is not a new physical anchor.
      for(const y of [-.72,...(long?[-2.75]:[])]){
         const t=(y+f)/(f-.36),zc=z+(2.38-z)*t;
         bx(s,[x-.169,y-.065,zc-.12],[x+.169,y+.035,zc+.12],rope);
      }
      if(long)tube(s,[x,-2.8,1.45],[x,-1.15,-.1],.075,frame,5);
   }
   if(long){
     const a=w-.7; tube(s,[-a,-1.1,2.1],[a,-3.6,1.12],.06,wood,5);
     tube(s,[a,-1.1,2.12],[-a,-3.6,1.14],.06,wood,5);
     tube(s,[-a-.3,-2.72,1.5],[a+.3,-2.72,1.5],.07,frame,5);
   }
 }
 // Far geometry: sparse actual-shape silhouettes and opaque reveals; no high-frequency rails, thick ropes or joist repeats.
 // In contrast to the middle set, these faces use low-cost planar segments whose seams follow the source apertures.
 function farWall(s,x0,x1,H,hs,p){
   const {skin,frame,L}=p;
   const ys=[...new Set([0,H,...hs.flatMap(q=>[q[1],q[3]])])].sort((a,b)=>a-b);
   const quad=(a,b,c,d,m,z=0)=>s.quad([a,b,z],[c,b,z],[c,d,z],[a,d,z],m);
   for(let k=0;k<ys.length-1;k++){
     const y=ys[k],Y=ys[k+1],mid=(y+Y)*.5,list=hs.filter(q=>q[1]<mid&&q[3]>mid).sort((a,b)=>a[0]-b[0]);
     let x=x0;
     for(const q of [...list,[x1,0,x1,0]]){if(q[0]>x+.001)quad(x,y,q[0],Y,tint(skin,[.92,1,.89,1.04][k%4]));x=q[2];}
   }
   for(const [i,[a,b,c,d,k]] of hs.entries()){
     const p=k==='door'?panel:(L(19+i)<.65?mat(0x746b4a,.1):coal);
     quad(a,b,c,d,p,-.10);
     s.quad([a,b,0],[a,b,-.10],[a,d,-.10],[a,d,0],frame);
     s.quad([c,b,-.10],[c,b,0],[c,d,0],[c,d,-.10],frame);
     s.quad([a,b,-.10],[a,b,0],[c,b,0],[c,b,-.10],frame);
     s.quad([a,d,0],[a,d,-.10],[c,d,-.10],[c,d,0],frame);
     if(k!=='door'){quad((a+c)/2-.035,b,(a+c)/2+.035,d,frame,-.07);quad(a-.025,b-.055,c+.025,b,frame,.006);}
   }
   for(const x of [x0,x1-.13])quad(x,0,x+.13,H,frame,.014);
   quad(x0,H-.155,x1,H,frame,.014);
   if(H>3)quad(x0,2.86,x1,3.02,frame,.018);
 }
 function farFacade(s,h){
   const p=params(h),{W,H,L,skin}=p;
   s.at([0,0,F],0,()=>farWall(s,-W,W,H,holes(p),p));
   for(const e of [-1,1])s.at([e*W,0,(F+B)/2],e*90,()=>{
     const q=(F-B)/2,hs=L(70+e)<.6?[[-.45+e*.2,1,.45+e*.2,1.9,'window']]:[];
     farWall(s,-q,q,H,hs,p);
   });
   // Closed back and roof ceiling, not a new or transparent interior.
   s.quad([-W,0,B],[-W,H,B],[W,H,B],[W,0,B],tint(skin,.7));
   s.quad([-W,H,F],[W,H,F],[W,H,B],[-W,H,B],tint(skin,.75));
 }
 function farRoof(s,h){
   const {w,W,H,E,L,tin,skin}=params(h),r=H+1.05+L(8)*.35,rz=-.55,fy=h.tall?H+.05:H-.28,fz=h.tall?F+.75:E+.22,by=H+.12,bz=B-.15,R=w+.32,n=4;
   for(let i=0;i<n;i++){
     const x=-R+2*R*i/n,X=-R+2*R*(i+1)/n,p=tint(tin,[.89,1.08,.93,1.03][i]);
     s.quad([x,fy,fz],[X,fy,fz],[X,r,rz],[x,r,rz],p);
     s.quad([X,fy-.035,fz],[x,fy-.035,fz],[x,r-.035,rz],[X,r-.035,rz],tint(p,.7));
     s.quad([X,by,bz],[x,by,bz],[x,r,rz],[X,r,rz],p);
     s.quad([x,fy-.075,fz-.02],[X,fy-.075,fz-.02],[X,fy,fz],[x,fy,fz],tint(p,.72));
   }
   bx(s,[-R,r-.03,rz-.12],[R,r+.045,rz+.12],tin);
   for(const e of [-1,1]){const x=e*W,a=[x,H-.045,F],b=[x,H-.045,B],c=[x,r-.06,rz];if(e>0)tri(s,a,b,c,skin);else tri(s,b,a,c,skin);}
 }
 function farGallery(s,h){
   const {w,E,frame}=params(h);
   bx(s,[-w,-.08,B],[w,.027,E],wood);
   for(const z of [E-.20,F,-.7])bx(s,[-w-.12,-.29,z-.09],[w+.12,-.05,z+.09],frame);
   for(const x of [-w+.15,0,w-.15])bx(s,[x-.05,-.44,B+.4],[x+.05,-.29,E+.18],frame);
   bx(s,[-w,-1.25,B-.3],[w,-.05,.02],stone);
   if(!h.tall)for(const x of [-w+.12,w-.12])bx(s,[x-.052,-.25,E-.172],[x+.052,2.57,E-.068],frame);
   bx(s,[-w+.02,.928,E-.162],[w-.02,1.02,E-.078],tint(wood,1.25));
   for(const x of [-w+.15,0,w-.15])bx(s,[x-.04,.13,E-.136],[x+.04,.98,E-.105],tint(wood,1.1));
 }
 function farBrace(s,h,long){
   const {w,frame}=params(h),f=h.foot;
   for(const e of [-1,1]){
     const x=e*(w-.7),z=long?.34:.16;
     bx(s,[x-.32,-f-.5,-.6],[x+.32,-f+.08,.62],stone);
     tube(s,[x,-f,z],[x,-.36,2.38],.149,wood,4);
     if(long)tube(s,[x,-2.8,1.45],[x,-1.15,-.1],.075,frame,4);
   }
   if(long){
     const a=w-.7; tube(s,[-a,-1.1,2.1],[a,-3.6,1.12],.06,wood,4);
     tube(s,[a,-1.1,2.12],[-a,-3.6,1.14],.06,wood,4);
   }
 }
 const groups={
   'timber-aperture-shell':facade,
   'split-tin-roof-crown':roof,
   'gallery-edge-joists':gallery,
   'long-suspension-cradle':(s,h)=>{if(h.foot>3)brace(s,h,true)},
   'short-suspension-bracket':(s,h)=>{if(h.foot<=3)brace(s,h,false)}
 };
 const farGroups={
   'timber-aperture-shell':farFacade,
   'split-tin-roof-crown':farRoof,
   'gallery-edge-joists':farGallery,
   'long-suspension-cradle':(s,h)=>{if(h.foot>3)farBrace(s,h,true)},
   'short-suspension-bracket':(s,h)=>{if(h.foot<=3)farBrace(s,h,false)}
 };
 function draw(s,h,far=false){s.at([h.x,h.y,h.z],h.turn,()=>Object.values(far?farGroups:groups).forEach(fn=>fn(s,h)));}
 return {groups,farGroups,draw,holes:h=>holes(params(h)),local:(h,group,far=false)=>{const s=new Shape();(far?farGroups:groups)[group](s,h);return s.build();}};
}
