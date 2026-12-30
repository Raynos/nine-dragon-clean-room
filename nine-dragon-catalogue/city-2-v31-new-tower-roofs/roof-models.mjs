// Mid-distance roof art, in native city metres and +Y up. Five distinct silhouettes.
// The caller must remove the *render-only* coarse parts of the matching row before
// drawing these at its exact transform. Never replace collision or close roof art.
// The same source feeds the native Shape and reference GLB pipeline.
export function makeRoofModels({Shape, turned, KINDS, BARREL, TIN, WALL, CLOTH, TILE, of}) {
  const rgb = (h) => [h>>16&255,h>>8&255,h&255].map(v=>(v/255)**2);
  const mat=(h,wet=.1,metal=0)=>({scan:'plain',tint:rgb(h),wet,metal,grime:.3});
  const scale=(p,k)=>({...p,tint:p.tint.map(v=>v*k)});
  const iron=mat(0x58636a,.4,.45), rust=mat(0x7c4938,.25,.1), bronze=mat(0x957047,.4,.35);
  const stone=mat(0xa39c90), worn=mat(0x716d62), shadow=mat(0x283238), plaster=mat(0xafa38d);
  const oak=mat(0x6f4430), zinc=mat(0x97a9a7,.55,.22), glass=mat(0x465a61,.5,.05), red=mat(0x9b4335);
  const tube=(s,path,r,p,sides=6)=>s.tube(path,r,p,sides,true);
  const bx=(s,x0,y0,z0,x1,y1,z1,p,bevel=0)=>s.box([x0,y0,z0],[x1,y1,z1],p,{bevel});
  const ring=(s,y,r,p,h=.045,n=12)=>turned(s,[0,0,0],[[r-.007,y],[r,y+.012],[r,y+h-.012],[r-.007,y+h]],p,n);
  const foot=(s,hx,hz,high=.14)=>{bx(s,-hx,0,-hz,hx,high,hz,worn,.025);bx(s,-hx+.03,high,-hz+.03,hx-.03,high+.04,hz-.03,stone);};
  function cyl(s, n, R, height, bottom, nozzle=true){
    const c=mat(of(BARREL,n),.35,.16), rim=scale(c,.72), top=scale(c,1.13);
    // Chamfered floor and shoulder, saddle seams, 12 radial surfaces; repeated hoop silhouettes.
    turned(s,[0,bottom,0],[[R-.13,0],[R-.025,.045],[R,.1],[R,height-.22],[R+.015,height-.17],[R-.08,height-.12],[R*.42,height-.015],[.03,height]],c,12,{paints:[rim,c,c,rim,rim,top,top]});
    for(const y of [.18,.53,.86])ring(s,bottom+y*(height-.13),R+.018,rim,.052);
    turned(s,[0,bottom+height-.015,0],[[.235,0],[.235,.065],[.205,.08],[0,.08]],iron,12);
    if(nozzle) {
      tube(s,[[0,bottom+.18,R*.92],[0,bottom+.18,R+.04],[0,bottom-.17,R+.04],[.19,bottom-.17,R+.04]],.048,zinc,6);
      bx(s,-.09,bottom+.08,R-.03,.09,bottom+.22,R+.07,bronze,.01);
    }
  }
  function single(s,n) {
    foot(s,.36,.36,.2);
    bx(s,-.34,.24,-.34,.34,.9,.34,stone,.015);
    for(const x of [-.79,.79])for(const z of [-.79,.79]) {
      bx(s,x-.047,0,z-.047,x+.047,.9,z+.047,iron);
      bx(s,x-.085,0,z-.085,x+.085,.06,z+.085,rust);
    }
    for(const z of [-.79,.79]) {
      tube(s,[[-.79,.12,z],[.79,.84,z]],.027,rust,5);
      tube(s,[[.79,.12,z],[-.79,.84,z]],.027,rust,5);
    }
    bx(s,-1,.9,-1,1,1.01,1,iron);
    cyl(s,n,1.08,1.83,1.01);
    // Ladder silhouette on the native front; a real ladder does not change the solid.
    for(const x of [-.17,.17])tube(s,[[x,.05,1.22],[x,2.72,1.16],[x,2.9,.98]],.027,rust,5);
    for(let y=.28;y<2.77;y+=.32)tube(s,[[-.17,y,1.22-y*.02],[.17,y,1.22-y*.02]],.019,iron,5);
  }
  function twin(s,n) {
    foot(s,2.08,.9,.32);bx(s,-2.1,.36,-.91,2.1,.42,.91,iron);
    for(const [x,k] of [[-1.05,n],[1.05,n/4]]){
      s.at([x,0,0],0,()=>cyl(s,k,.98,1.53,.42,false));
      tube(s,[[x,.68,.91],[x,.68,1.04],[x,.32,1.04]],.045,zinc,6);
      bx(s,x-.09,.47,.96,x+.09,.61,1.09,bronze);
    }
    tube(s,[[-1.95,1.98,0],[1.95,1.98,0]],.1,zinc,8);
    tube(s,[[-1.95,.34,1.04],[1.95,.34,1.04],[2.04,.29,.9],[2.04,.06,.9]],.043,rust,6);
  }

  // Continuous seam-fold panels on a gently sloping shed roof. No gratuitous
  // corrugation tessellation: seam silhouettes are visible at 1–3 px.
  function tinRoof(s,hx,hz,y,tilt,p,n){
    const hi=z=>y-Math.tan(tilt*Math.PI/180)*z; // native positive lean lowers +z
    const count=Math.max(4,Math.round(hx*2/.54));
    for(let i=0;i<count;i++){
      const x=-hx+i*2*hx/count, X=-hx+(i+1)*2*hx/count, c=scale(p,[.9,1.04,.98,1.11,.95][(i+n)%5]);
      s.quad([x,hi(hz),hz],[X,hi(hz),hz],[X,hi(-hz),-hz],[x,hi(-hz),-hz],c);
      // seam ridges preserve roof width, rise and edges
      s.quad([x,hi(hz),hz],[x+.045,hi(hz)+.065,hz],[x+.045,hi(-hz)+.065,-hz],[x,hi(-hz),-hz],scale(p,.78));
      s.quad([x+.045,hi(hz)+.065,hz],[x+.09,hi(hz),hz],[x+.09,hi(-hz),-hz],[x+.045,hi(-hz)+.065,-hz],scale(p,1.07));
    }
    for(const z of [-hz,hz])bx(s,-hx,hi(z)-.11,z-.025,hx,hi(z)+.006,z+.025,scale(p,.72));
    for(const x of [-hx,hx])tube(s,[[x,hi(-hz)-.06,-hz],[x,hi(hz)-.06,hz]],.035,scale(p,.68),4);
  }
  // Building unit. Body remains inside original solid dimensions; recesses are
  // readable surface design, not passable new doors. All footprints unchanged.
  function hut(s,n,hx,hz,high,roofHX,roofHZ,roofY,tilt,withAwning,palette={}){
    const c=mat(of(WALL,palette.wall??n)), t=mat(of(TIN,palette.roof??n/7),.42,.13), door=scale(t,.56);
    bx(s,-hx,0,-hz,hx,high,hz,scale(c,.87),.018);
    bx(s,-hx,.12,-hz,hx,.26,hz,worn);
    bx(s,-hx,high-.12,-hz,hx,high,hz,scale(c,.64));
    // Door and shutters panel rhythm on source +z frontage.
    const dx=(n%2?.45:-.45)*hx, wh=.43;
    bx(s,dx-wh-.065,.11,hz,dx+wh+.065,Math.min(2.2,high-.12),hz+.045,oak);
    bx(s,dx-wh,.15,hz+.045,dx+wh,Math.min(2.04,high-.25),hz+.075,door);
    for(const ky of [.38,1.18,1.83])bx(s,dx-wh+.04,ky,hz+.075,dx+wh-.04,ky+.05,hz+.105,scale(t,.8));
    const wx=-dx, ww=Math.min(.46,hx*.26);
    bx(s,wx-ww-.08,.95,hz,wx+ww+.08,1.88,hz+.05,worn);
    bx(s,wx-ww,1.03,hz+.05,wx+ww,1.79,hz+.065,glass);
    for(let i=-1;i<=1;i++)bx(s,wx+i*ww*.62-.025,1.03,hz+.065,wx+i*ww*.62+.025,1.79,hz+.09,iron);
    bx(s,wx-ww-.12,.93,hz+.01,wx+ww+.12,1.02,hz+.13,stone);
    // Shadowed posts and side utility geometry; rear is kept mostly closed.
    for(const x of [-hx,hx])for(const z of [-hz,hz])bx(s,x+(x<0?0:-.09),.24,z+(z<0?0:-.09),x+(x<0?.09:0),high,z+(z<0?.09:0),scale(c,.58));
    const side=(n%2?1:-1)*hx;
    bx(s,side-.045,1.02,-.45,side+.045,1.74,.45,worn);
    bx(s,side+(side>0?.045:-.07),1.09,-.375,side+(side>0?.07:-.045),1.67,.375,glass);
    tinRoof(s,roofHX,roofHZ,roofY,tilt,t,n);
    tube(s,[[hx+.025,high-.07,hz+.005],[hx+.025,.18,hz+.005],[hx+.025,.06,hz+.10]],.037,zinc,6);
    if(withAwning) {
      const a=mat(of(CLOTH,n/3));
      s.quad([-1.5,2.045,hz],[-1.5,1.97,hz+.74],[1.5,1.97,hz+.74],[1.5,2.045,hz],a);
      // Make the roof visible from below, too.
      s.quad([1.5,2.045,hz],[1.5,1.97,hz+.74],[-1.5,1.97,hz+.74],[-1.5,2.045,hz],scale(a,.75));
      bx(s,-1.5,1.865,hz+.72,1.5,1.97,hz+.75,a);
      for(const x of [-1.44,1.44])tube(s,[[x,1.57,hz],[x,1.96,hz+.73]],.023,iron,5);
    }
  }
  function oneHut(s,n) {
    hut(s,n,2,1.5,2.5,2.3,1.9,2.72,4,true);
    bx(s,-1.55,2.79,.09,-.85,3.23,.71,scale(zinc,.75),.015);
    tube(s,[[-1.2,3.21,.4],[-1.2,3.49,.4]],.085,rust,7);
    turned(s,[-1.2,3.48,.4],[[.14,0],[.13,.035],[.02,.07]],iron,8);
  }
  function stacked(s,n) {
    s.at([-.5,0,0],0,()=>hut(s,n,2.4,2,2.58,2.7,2.3,2.68,0,false,{roof:n/9}));
    s.at([-1,2.75,-.3],0,()=>hut(s,n+1,1.6,1.4,2.35,1.9,1.7,2.47,-5,false,{wall:n/5,roof:n/7}));
    const t=mat(of(TIN,n/11),.35,.2);
    bx(s,1.8,0,-.4,3.0,1.99,1.6,scale(t,.8));
    // Correctly placed roof over side utility lean-to, not the origin.
    s.at([2.4,0,.6],0,()=>tinRoof(s,.6,1.0,2.07,3,t,n));
    for(let i=0;i<4;i++)bx(s,2.96,.15,-.28+i*.47,3.045,1.92,-.24+i*.47,scale(t,1.16));
    for(const z of [1.6,1.96])tube(s,[[1.95,.015,z],[1.95,3.32,z]],.026,oak,5);
    for(let y=.3;y<3.2;y+=.35)tube(s,[[1.95,y,1.6],[1.95,y,1.96]],.02,oak,5);
  }
  // Pagoda pavilion: hipped roof built from curved eaves, coherent beam system,
  // repeated roof tiles encoded as wider rib accents, ornate central finial.
  function tier(s,r0,r1,base,cap,p,n){
    const edge=(u,r,y,up=0)=>[(2*u-1)*r,y+Math.abs(2*u-1)**6*up,r];
    for(const turn of [0,90,180,270])s.at([0,0,0],turn,()=>{
      const N=10;
      for(let i=0;i<N;i++){
        const u=i/N,v=(i+1)/N,c=scale(p,[.94,1.05,.90,1.1,.99][(i+n)%5]);
        const a=edge(u,r0,base,.17),b=edge(v,r0,base,.17),d=edge(u,r1,cap,.035),e=edge(v,r1,cap,.035);
        const m=[(a[0]+d[0])*.5, (base+cap)*.5-.035, (r0+r1)*.5],k=[(b[0]+e[0])*.5,(base+cap)*.5-.035,(r0+r1)*.5];
        s.quad(a,b,k,m,c);s.quad(m,k,e,d,c);
        if(i%2===0)tube(s,[[a[0],a[1]+.038,a[2]-.025],[m[0],m[1]+.032,m[2]],[d[0],d[1]+.03,d[2]]],.043,scale(c,.79),4);
      }
      tube(s,Array.from({length:7},(_,i)=>edge(i/6,r0,base-.05,.17)),.058,red,5);
    });
    for(const x of [-1,1])for(const z of [-1,1])tube(s,[[x*r1,cap+.06,z*r1],[x*(r0+r1)*.5,(base+cap)*.5+.02,z*(r0+r1)*.5],[x*r0,base+.18,z*r0]],.072,scale(p,.65),5);
    bx(s,-r1,cap-.05,-r1,r1,cap+.03,r1,p);
  }
  function pavilion(s,n) {
    const tile=mat(of(TILE,n),.4,.08);
    bx(s,-2.45,0,-2.45,2.45,.11,2.45,worn,.03);
    bx(s,-2.5,.11,-2.5,2.5,.30,2.5,stone,.045);
    for(const x of [-1.7,1.7])for(const z of [-1.7,1.7]){
      s.at([x,0,z],0,()=>{
        turned(s,[0,0,0],[[.17,.30],[.17,.48],[.115,.52],[.104,2.77],[.14,2.82],[.17,2.91]],red,8);
        turned(s,[0,0,0],[[.155,.30],[.155,.39],[.17,.42]],bronze,8);
      });
      for(const sg of [-1,1]) {
        bx(s,x-.13,2.68,z-.13,x+.13,2.9,z+.13,oak);
        // Paired corner consoles, within roof footprint.
        bx(s,x-(sg<0?.32:.08),2.77,z-.10,x+(sg>0?.32:.08),2.98,z+.10,scale(red,.78));
      }
    }
    for(const v of [-1.7,1.7]){
      bx(s,-1.96,2.84,v-.10,1.96,3.03,v+.10,red);
      bx(s,v-.10,2.84,-1.96,v+.10,3.03,1.96,red);
    }
    tier(s,2.6,1.68,3.05,3.61,tile,n);
    tier(s,1.7,.25,3.61,4.55,tile,n+3);
    turned(s,[0,4.51,0],[[.15,0],[.15,.055],[.095,.075],[.1,.15],[.044,.23],[.025,.38],[0,.42]],bronze,10);
    // Warm suspended ornament. No real light emitter/physics changes.
    turned(s,[0,2.12,0],[[.17,0],[.20,.045],[.20,.39],[.17,.43],[.07,.45]],mat(0xe99643,.18),10);
    tube(s,[[0,2.57,0],[0,2.9,0]],.025,oak,5);
  }
  const recipes={tank:single,tanks:twin,hut:oneHut,'two huts':stacked,pavilion};
  const families=Object.keys(recipes);
  function local(kind,no) {const s=new Shape(); const fn=recipes[typeof kind==='number'?KINDS[kind].name:kind]; if(!fn)return null;fn(s,no);return s.build();}
  function draw(s,row) {
    const [kind,x,y,z,yaw,no]=row,fn=recipes[KINDS[kind].name]; if(!fn)return false;
    s.at([x,y,z],yaw,()=>fn(s,no));return true;
  }
  return {families,local,draw};
}
