// Cradles under the Red Main and the travelling walk above Gauge Yard.
// Bearing axes and the arc at the feet of the drums refer to the same
// trunk heights as the collision skin. Keep the two vent shafts open.
import { Geo, S, V3 } from '../look/geo';
import { BOTH } from './hoist';
import { GAUGE } from '../places/stack/defense';
import { DRUM_MAINS } from '../places/stack/vein';
import { EDGES, FLOORS } from '../ground/atlas';
import type { Look } from '../look';

const INK=0x242122, RED=0xa03421, RUST=0x7e432b, JADE=0x22554d;
const BRASS=0xc68943, STEEL=0x495355, BONE=0xddbe83;
const GROUND = GAUGE.pier.y, BENTS = [-9.289,5.632,21.835,44.817];

function endBearing(g:Geo) {
  // The return pump straddles the real six-metre opening over the last
  // flight of the repair stair. The lintel has its own bearing at each end.
  g.at(-10,0,51.368);
  g.hex(STEEL).surf(S.bareMetal).box(2.359,.631,11.432,.257,5.863,0);
  g.hex(INK).box(2.492,.164,11.638,.257,5.556,0);
  g.hex(BRASS).box(2.524,.119,11.558,.257,6.247,0);
  for(const d of BOTH) {
    g.hex(RUST).surf(S.paintedMetal).box(1.237,.986,1.257,-.394,5.631,5.019*d);
    g.hex(INK).tube([V3(-.926,4.21,d*5.296),V3(.577,5.716,d*5.053)],.271,5);
    g.hex(RED).box(.687,.684,1.362,.497,5.867,d*5.019);
    for (let j=0;j<4;j++)
      g.hex(STEEL).box(.185,.667,.174,1.451,5.877,d*(.57+j*1.223));
  }
  g.hex(RUST).box(.081,.439,7.514,1.451,5.846,0);
  g.color(1.787,.762,.251).surf(S.emissive).box(.339,.126,3.419,1.089,5.417,0);
  g.pop();
}

function bent(g:Geo,x:number,low:boolean,phone:boolean) {
  g.at(x,0,53);
  // A suspended girder under the continuous central walk. At the centre
  // of the yard the dropped stair shelf catches it five metres earlier.
  const ceiling=low ? 19.663 : 24.663;
  g.hex(INK).surf(S.bareMetal).box(.497,.499,20.684,0,14.179,0);
  g.hex(RED).surf(S.paintedMetal).box(.738,.127,20.714,0,13.937,0);
  g.hex(RUST).box(.581,.367,20.657,0,16.263,0);
  for(const d of BOTH) {
    for(let i=0; i<5; i++){
      const z=d*(1.014+i*2.031), t=i%2===0 ? 1 : -1;
      g.hex(i%3===0 ? RUST : STEEL).tube([V3(0,14.256,z-d*t),V3(0,16.209,z+d*t)],.174,4);
      if (!phone) g.hex(BRASS).cyl(.131,.136,.612,7,-.306,14.196,z-d*t,'x');
    }
    const edge=d*7.568;
    g.hex(INK).box(.849,ceiling-13.966,.481,0,(ceiling+13.966)*.5,edge);
    g.hex(JADE).box(.613,ceiling-14.123,.663,0,(ceiling+14.123)*.5,edge);
    for (const h of [15.406,ceiling-1.045]) {
      g.hex(BRASS).box(.886,.286,.799,0,h,edge);
      g.hex(INK).box(.917,.161,.883,0,h-.219,edge);
    }
    g.hex(RED).box(1.007,.521,2.719,0,ceiling-.211,edge);
    g.hex(STEEL).tube([V3(0,ceiling-1.118,edge),V3(0,16.161,edge-d*3.315)],.231,5);
    g.hex(BRASS).box(.781,.307,2.373,0,13.726,d*4.743);
    g.hex(INK).box(.813,.316,2.596,0,13.469,d*4.743);
    g.color(2.187,.802,.254).surf(S.emissive).box(.773,.148,2.337,0,13.247,d*4.743);
  }
  g.pop();
}

function cradle(g:Geo,x:number,phone:boolean) {
  g.at(x,21.034,53);
  const steel=[],brass=[], count=phone ? 7 : 13;
  for(let i=0;i<=count;i++){
    const a=-Math.PI*.5+i/count*Math.PI;
    steel.push(V3(0,-3.862*Math.cos(a),3.862*Math.sin(a)));
    brass.push(V3(0,-4.078*Math.cos(a),4.078*Math.sin(a)));
  }
  g.hex(STEEL).surf(S.bareMetal).tube(steel,.331,7);
  g.hex(BRASS).tube(brass,.137,5);
  g.hex(INK).box(.853,.817,2.823,0,-4.419,0);
  for(const d of BOTH) {
    g.hex(STEEL).box(.866,1.047,.852,0,-.263,d*3.89);
    g.hex(RED).tube([V3(0,-.442,d*3.871),V3(0,-4.742,d*4.112)],.287,5);
    g.hex(BRASS).box(.71,.294,.734,0,-2.257,d*4.014);
    g.color(1.591,.351,.074).surf(S.lacquer).box(.727,.076,.747,0,-2.255,d*4.014);
  }
  g.pop();
}

function hangingWalk(g:Geo,phone:boolean) {
  // Two narrow maintenance ways and the continuous tie back to each
  // cradle. Their corners follow the narrower return deck in the middle.
  for(const d of BOTH) {
    g.at(17.735,0,53+d*4.101);
    // The pair of relief columns must reach the open sky above. Return
    // the guard at the last stanchion on either side of the steam.
    for (const [a,b] of d<0 ? [[-27.09,27.09]] : [[-27.09,12.04],[24.08,27.09]]) {
      const w=b-a,m=(a+b)*.5;
      g.hex(INK).surf(S.bareMetal).box(w,.323,.354,m,16.228,0);
      g.hex(RED).box(w,.146,.561,m,16.043,0);
      g.hex(BRASS).box(w,.064,.571,m,16.297,0);
      g.hex(STEEL).box(w,.178,1.284,m,16.484,d*.674);
      for(const h of [16.841,17.41])g.hex(RUST).box(w,.081,.084,m,h,d*1.278);
    }
    for(let i=0;i<19;i++){
      const x=i*3.01-27.09;
      if(d>0 && x>12.05 && x<24.07)continue;
      if(d>0 && (i===13 || i===17))g.hex(RED).box(.133,.829,1.323,x,17.026,.624);
      g.hex(INK).box(.117,1.236,.142,x,16.865,d*1.278);
      g.hex(RED).tube([V3(x,16.053,0),V3(x,16.457,d*1.286)],.105,4);
      if(!phone && i%3===2){
        g.hex(BRASS).box(.283,.215,.312,x,17.443,d*1.278);
        g.color(1.937,.738,.232).surf(S.emissive).box(.126,.169,.162,x,17.614,d*1.278);
      }
    }
    g.pop();
  }
}

// The feed drums stop 34 and 37 cm short of the lower walk. Only the
// shallow inspection doors face the walk, with their hinges to the wall.
function inspection(g:Geo,phone:boolean) {
  const n=phone ? 12 : 19;
  for (const [x,h] of DRUM_MAINS) {
    const left=x<0;
    g.at(left ? x+h : x,21.034,53,(left?1:-1)*Math.PI/2);
    g.hex(INK).surf(S.bareMetal).cyl(3.392,3.39,.081,n,0,0,-.043,'z');
    g.hex(left ? JADE : RED).surf(S.paintedMetal).cyl(3.192,3.045,.11,n,0,0,-.012,'z');
    g.hex(STEEL).cyl(1.748,1.704,.106,n,0,0,.078,'z');
    g.hex(INK).cyl(1.551,1.55,.083,n,0,0,.129,'z');
    g.hex(RUST).cyl(1.433,1.398,.074,n,0,0,.151,'z');
    for (let i=0;i<8;i++) {
      g.at(0,0,0,0,0,Math.PI*(i+.5)/4);
      g.hex(BRASS).surf(S.bareMetal).cyl(.111,.114,.138,6,2.811,0,.081,'z');
      g.hex(INK).box(.63,.243,.092,1.603,0,.216);
      g.hex(STEEL).box(.511,.119,.087,1.622,0,.249);
      if(!phone)g.hex(BRASS).cyl(.088,.096,.119,6,1.772,0,.207,'z');
      g.pop();
    }
    for(const s of BOTH) {
      g.hex(BRASS).box(.731,.219,.158,-1.511,s*.627,.199);
      g.hex(STEEL).cyl(.114,.118,.413,6,-1.559,s*.627-.207,.189);
      g.hex(INK).box(.126,1.043,.138,.312*s,0,.214);
    }
    g.hex(INK).box(.626,.977,.051,0,0,.241);
    for (let i=0;i<5;i++)
      g.surf(S.emissive).color(1.752,.619,.158).box(.436,.099,.053,0,(i-2)*.174,.259);
    g.pop();
  }
  // Carry a pair of sampling lines along the service wall below the vents.
  g.at(8,20,44);
  for(const s of BOTH) {
    g.hex(s===1 ? BRASS : STEEL).surf(S.bareMetal).cyl(.044,.044,15.754,6,.106,1.187+s*.068,.069,'x');
  }
  for (let j=0;j<8;j++) {
    const x=.414+2.136*j;
    g.hex(INK).box(.156,.393,.126,x,1.191,.042);
    g.hex(STEEL).box(.076,.377,.073,x,1.191,.111);
    if(j!==2 && j!==5)continue;
    g.hex(JADE).surf(S.paintedMetal).box(.626,.499,.127,x,1.158,.096);
    g.hex(BRASS).cyl(.217,.208,.072,11,x,1.164,.146,'z');
    g.hex(BONE).cyl(.17,.168,.048,11,x,1.164,.179,'z');
    g.at(x,1.164,.227,0,0,j===2?-.699:.279).hex(RED).box(.025,.178,.029,0,.061,0).pop();
  }
  g.pop();
}

export function mainBridge(g:Geo,phone:boolean) {
  g.at(0,GROUND,0);
  endBearing(g);
  for(const x of BENTS)bent(g,x,x===BENTS[2],phone);
  for(const x of [-5.626,5.632,25.586,43.466])cradle(g,x,phone);
  hangingWalk(g,phone);
  inspection(g,phone);
  g.pop();
  jackets(g,phone);
  stringers(g);
}

export function bridgeLamps(look:Look) {
  look.lamp({x:-6.148,y:GROUND+9.752,z:48.683,r:1,g:.431,b:.118,power:29,radius:8});
  look.lamp({x:-8.824,y:GROUND+5.176,z:51.381,r:1,g:.661,b:.311,power:19,radius:8});
  for(const {start:[x,y,z],yaw,run,rise} of stairs) {
    const n=Math.ceil(run/7.5);
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      look.lamp({x:x+Math.cos(yaw)*run*u+Math.sin(yaw)*.466,
        y:y+rise*u+2.791,z:z-Math.sin(yaw)*run*u+Math.cos(yaw)*.466,
        r:1,g:.617,b:.233,power:10,radius:6.173});
    }
  }
}

// Measure each stair from the actual ends of the guard. Where the wall
// stops for a crossing, its handrail and the strip lights end there too.
const stairNames = new Set(['d21','v7','d5','d19','d16']);
const stairs = EDGES.flatMap(({floor,side,from,to,open})=>{
  if (open || !stairNames.has(floor) || from[1]===to[1])return [];
  const run=Math.hypot(to[2]-from[2],to[0]-from[0]);
  if(run<1.75)return [];
  const reverse=side==='west'||side==='south';
  const start=reverse?to:from, rise=reverse?from[1]-to[1]:to[1]-from[1];
  const yaw=side==='west'?Math.PI/2:side==='east'?-Math.PI/2:side==='south'?Math.PI:0;
  return [{floor,start,yaw,run,rise}];
});

function jackets(g:Geo,phone:boolean) {
  for (const {floor,start,yaw,run,rise} of stairs) {
    const climb=floor==='d21', k=Math.ceil(run/3.9), w=run/k;
    const incline=Math.atan2(rise,run);
    g.at(...start,yaw);
    for(const h of [.318,1.208,3.713]) {
      g.at(.013,h,.057,0,0,incline);
      const length=Math.hypot(run,rise)-.056;
      g.hex(h===1.208 ? BRASS : STEEL).surf(S.paintedMetal)
        .box(length,h===.318?.322:.117,.119,length/2,0,0);
      g.hex(h===1.208 ? RED : INK).box(length,.05,.141,length/2,.017,0);
      g.pop();
    }
    for(let i=0;i<k;i++){
      const u=(i+.5)/k;
      g.at(u*run,u*rise,0);
      const dw=Math.min(w*.746,2.421);
      const hue=climb && i%2 ? JADE : RED;
      g.hex(INK).surf(S.bareMetal).box(dw+.114,1.119,.082,0,2.496,.032);
      g.hex(hue).surf(S.paintedMetal).box(dw,1.018,.092,0,2.499,.048);
      for(const d of BOTH) {
        g.hex(BRASS).box(.077,1.063,.083,d*dw*.458,2.495,.069);
        g.hex(STEEL).box(dw+.239,.062,.141,0,2.489+d*.561,.057);
      }
      if(i%3!==1) {
        for (let j=-2; j<=2; j++)
          g.hex(INK).box(dw*.738,.078,.076,0,2.499+j*.147,.077);
      } else {
        for (let j=-2; j<=2; j++)
          g.at(j*.31,2.495,.107,0,0,-Math.sign(rise)*.388).hex(j%2?BRASS:INK)
            .box(.147,.764,.067).pop();
      }
      if(climb && i%2)g.color(.493,1.573,1.241);
      else g.color(1.937,.987,.381);
      g.surf(S.emissive).box(dw*.793,.083,.093,0,3.142,.074);
      if(!phone) {
        for(const d of BOTH)g.hex(STEEL).surf(S.bareMetal).box(.109,1.301,.142,d*dw*.486,2.52,.051);
        g.hex(BONE).box(.217,.076,.065,-dw*.237,2.027,.079);
      }
      g.pop();
    }
    g.pop();
  }
}

function stringers(g:Geo) {
  for(const f of FLOORS) {
    if(!['d9','d21','d16','d5','d19','v7'].includes(f.id))continue;
    const [a,b,c,d]=f.floor, [lo,hi]=f.y, along=f.axis==='x';
    const run=along?b-a:d-c, width=along?d-c:b-a, slope=Math.atan2(hi-lo,run);
    const length=Math.hypot(run,hi-lo);
    g.at(along?a:(a+b)/2,lo,along?(c+d)/2:c,along?0:-Math.PI/2);
    g.at(0,-.121,0,0,0,slope);
    for (const side of BOTH) {
      const z=side*(width*.5-.212);
      g.hex(INK).surf(S.bareMetal).box(length,.318,.229,length*.5,-.331,z);
      g.hex(RUST).surf(S.paintedMetal).box(length,.107,.401,length*.5,-.483,z);
      g.hex(BRASS).box(length,.053,.411,length*.5,-.501,z);
    }
    const n = Math.ceil(length/3.6);
    for(let j=0; j<n; j++){
      const x=length*(j+.5)/n;
      g.hex(STEEL).box(.349,.188,width-.144,x,-.49,0);
      g.hex(INK).box(.167,.079,width-.176,x,-.616,0);
    }
    g.pop().pop();
  }
}
