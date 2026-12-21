// The ceiling beneath the pigeon loft opens to a single extraction
// wheel west of the cable. All girders stop outside the two tunnel mouths.
import type * as T from 'three/webgpu';
import { Geo, S, PY, V3 } from './geo';
import type { Look } from './index';

const COAL=0x262b2a, SILT=0x786751, RED=0x893c2c, JADE=0x3d6463, RUST=0x76462b;
const BOTH=[-1,1], X=-86.896, Z=-28.5, TOP=13.2, TAU=2*Math.PI;

function cross(g:Geo, x:number, slim:boolean) {
  // I-section with bearing plates and short diagonal knees to the walls.
  g.hex(RED).surf(S.paintedMetal).box(.12,.506,9,x,TOP-.253,Z,PY);
  for(const h of [.08,.49]) g.hex(h>.3?RED:SILT).box(.308,.067,9,x,TOP-h,Z,PY);
  for(const d of BOTH) {
    const z=Z+4.38*d;
    g.hex(COAL).surf(S.bareMetal).box(.518,.673,.244,x,TOP-.354,z,PY);
    g.hex(RUST).box(.355,.535,.395,x,TOP-.368,z-d*.076);
    g.tube([V3(x,TOP-1.056,z),V3(x,TOP-.469,z-d*.829)],.097,5);
    for(const w of BOTH) {
      g.hex(SILT).box(.069,.395,.062,x+.087*w,TOP-.286,z-d*.325);
      if(!slim)g.hex(0xbf9651).surf(S.gold).cyl(.043,.047,.032,6,x+.164*w,TOP-.703,z);
    }
  }
  for(let k=0;k<5;k++) {
    const z=Z+(k-2)*1.574;
    g.hex(SILT).surf(S.bareMetal).box(.269,.441,.048,x,TOP-.286,z);
    if(!slim)g.hex(0x524037).box(.344,.052,.274,x,TOP-.52,z);
  }
}

function planks(g:Geo, a:number,b:number,slim:boolean) {
  const dyes=[0x604537,0x725844,0x86705c,0x695746,0x765343], n=slim?12:18;
  const w=(b-a)/n;
  for(let j=0;j<n;j++){
    const x=a+w*(j+.5);
    g.hex(dyes[(j*3)%dyes.length]).surf(S.timber)
      .box(w-.018,.116,9,x,TOP-.058-.003*(j%3),Z,PY);
  }
  for (const d of BOTH) for(const k of [2.138,4.176]) {
    const z=Z+d*k;
    g.hex(COAL).surf(S.bareMetal).box(b-a,.143,.218,(a+b)/2,TOP-.186,z,PY);
    g.hex(k>3?SILT:JADE).surf(S.paintedMetal).box(b-a,.059,.285,(a+b)/2,TOP-.277,z,PY);
    if(!slim)for(let j=0;j<n;j+=2) {
      const u=a+w*(j+.51);
      g.hex(0x9c814c).surf(S.gold).box(.072,.054,.105,u,TOP-.316,z,PY);
    }
  }
}

function wheel(g:Geo, slim:boolean) {
  const n=slim?24:40;
  g.at(X,TOP,Z);
  // The warm light behind the blades is from the louvred maintenance
  // opening. A steel ring and spar cage surround the fan.
  g.hex(COAL).surf(S.rubber).cyl(1.989,1.982,.107,n,0,-.222);
  g.color(.79,.429,.15).surf(S.emissive).cyl(1.753,1.754,.036,n,0,-.253);
  g.hex(0x54392b).surf(S.paintedMetal);
  for(let j=-6;j<=6;j++) {
    const x=j*.26;
    g.box(2*Math.sqrt(1.77**2-x*x),.034,.122,0,-.258,x,PY);
  }
  for(const a of BOTH)for(const b of BOTH){
    g.hex(RED).surf(S.paintedMetal).tube([V3(a*1.215,-.293,b*1.23),V3(a*1.978,-.197,b*2.166)],.125,5);
    g.hex(SILT).surf(S.bareMetal).box(.31,.224,.205,a*1.835,-.271,b*1.856,PY);
  }
  g.hex(JADE).surf(S.paintedMetal).cyl(1.897,1.963,.414,n,0,-.6,0,'y',false);
  const hoop=(r:number,y:number,t:number,c:number)=>{
    const points=Array.from({length:n+1},(_,i)=>V3(Math.cos(TAU*i/n)*r,y,Math.sin(TAU*i/n)*r));
    g.hex(c).surf(S.bareMetal).tube(points,t,5);
  };
  hoop(1.891,-.603,.069,0xb47542);
  hoop(1.679,-.624,.033,COAL);
  if(!slim)hoop(1.118,-.643,.019,0x766952);
  for(let i=0;i<8;i++) {
    g.at(0,0,0,i*TAU/8);
    g.hex(COAL).surf(S.bareMetal).tube([V3(0,-.726,.085),V3(0,-.643,1.855)],i%2===0?.036:.02,5);
    g.hex(0xa1804b).box(.143,.156,.137,0,-.606,1.862);
    if(!slim)g.hex(COAL).cyl(.045,.049,.044,6,0,-.714,1.862);
    g.pop();
  }
  g.hex(COAL).surf(S.paintedMetal).cyl(.397,.437,.181,12,0,-.821);
  g.hex(RUST).surf(S.bareMetal).cyl(.288,.384,.093,12,0,-.91);
  g.color(3.2,1.32,.31).surf(S.emissive).cyl(.213,.245,.025,12,0,-.926);
  g.pop();
}

function rotor(g:Geo, slim:boolean) {
  g.hex(JADE).surf(S.paintedMetal).cyl(.321,.318,.273,12,0,-.137);
  for(let i=0;i<5;i++) {
    g.at(0,0,0,i*TAU/5);
    // Swept pressing with a pitched leading edge, white identification
    // band and short oxide-coloured tips.
    for(const [a,b,colour] of [[0,.812,0x334f49],[.812,.91,0xdbc092],[.91,1,RED]]) {
      g.hex(colour).grid(slim?2:3,a===0?4:1,(u,v,p)=>{
        const r=a+(b-a)*v;
        p.set((u-.5)*(.201+.469*r)+.271*r*r,.159*(u-.5)*(1-r*.352)+.031*Math.sin(u*Math.PI),.196+1.455*r);
      },1,1,true);
    }
    g.pop();
  }
}

function conduit(g:Geo, x:number) {
  for(const d of BOTH) {
    const z=Z+d*3.152;
    for(let k=0;k<3;k++){
      const w=z+d*(k-1)*.233;
      g.hex([RED,SILT,JADE][k]).surf(k===1?S.bareMetal:S.paintedMetal)
        .tube([V3(x-1.33,TOP-.114,w),V3(x-1.237,TOP-.463,w),
          V3(x-1.118,TOP-.52,w),V3(x+1.084,TOP-.52,w),
          V3(x+1.193,TOP-.437,w),V3(x+1.296,TOP-.08,w)],k===1?.094:.057,7);
    }
    for(const side of BOTH){
      g.hex(COAL).surf(S.bareMetal).box(.061,.071,.869,x+side*.882,TOP-.628,z);
      for(const u of BOTH)g.box(.048,.552,.044,x+side*.882,TOP-.367,z+u*.418);
    }
    g.hex(JADE).surf(S.paintedMetal).box(1.994,.134,.33,x,TOP-.7,z);
    g.color(1.36,2.315,2.563).surf(S.emissive).box(1.76,.056,.219,x,TOP-.784,z);
    for(const t of [-.761,0,.761])g.hex(COAL).surf(S.bareMetal).box(.032,.114,.264,x+t,TOP-.775,z);
  }
}

// Hinged inspection covers in the brace bays above the east end.
function inspection(g:Geo, x:number) {
  g.at(x,TOP,Z);
  g.hex(COAL).surf(S.bareMetal).box(2.347,.091,2.726,0,-.166,0,PY);
  g.hex(0x4b6560).surf(S.corrugated).box(2.193,.054,2.608,0,-.23,0,PY);
  for(const d of BOTH) {
    g.hex(SILT).surf(S.bareMetal).box(.083,.095,2.596,d*1.071,-.275,0,PY);
    for(const t of BOTH) {
      g.hex(d===1?RUST:RED).box(.224,.126,.258,d*1.083,-.267,t*.837,PY);
      g.hex(SILT).tube([V3(d*.074,-.262,t*.073),V3(d, -.293,t*1.255)],.052,5);
    }
  }
  g.hex(COAL).surf(S.bareMetal).box(.181,.093,2.685,0,-.288,0,PY);
  for(const z of [-.882,.862]) {
    g.hex(0xc29359).surf(S.gold).tube([V3(0,-.32,z-.163),V3(0,-.467,z-.157),
      V3(0,-.467,z+.157),V3(0,-.32,z+.163)],.031,6);
  }
  g.pop();
}

export function loftBeams(g:Geo,small:Geo,slim:boolean) {
  planks(small,-90,-84.28,slim);
  planks(small,-79.72,-72,slim);
  for(const x of [-89.712,-84.519,-79.481,-75.771,-72.288])cross(g,x,slim);
  wheel(small,slim);
  for(const x of [X,-77.633,-73.955])conduit(small,x);
  for(const x of [-77.633,-73.955])inspection(small,x);
}

export function streetSoffit(look:Look,g:Geo,small:Geo,Y:number,root:T.Group) {
  const slim=look.tier.name==='phone';
  loftBeams(g,small,slim);
  look.lamp({x:X,y:Y+TOP-1.116,z:Z,r:1,g:.544,b:.247,power:11,radius:5.96});
  const blades=new Geo(), kit=look.kit.chunk();
  rotor(blades,slim);
  kit.addGeo(blades);
  const fan=kit.build();
  fan.name='covered-road-extractor';
  fan.position.set(X,TOP-.45,Z);
  fan.traverse(o=>{o.castShadow=false;o.userData.moving=true;});
  root.add(fan);
  return (time:number)=>{fan.rotation.y=time*1.191;};
}
