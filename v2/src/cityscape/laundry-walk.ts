// The stair from the Goods Yard turns back at the wash house. Its upper
// end carries the terrace above the line that drives the laundry rack.
import { Geo, S, V3, NZ } from '../look/geo';
import type { Look } from '../look';
import { rng } from '../look/rng';
import { glass, stairBank, WASH_BANKS } from './workrooms';
import { SQUARE_Y } from '../ground/atlas';

const INK=0x161d20, IRON=0x363e40, STEEL=0x727874, JADE=0x255850;
const OXIDE=0x9d3b25, BRASS=0xad844e, MORTAR=0x958374, BOTH=[-1,1];

// A folded steel cap follows the sawtooth upper edge of the
// wall. Let sun through on the last four bays overlooking the clothes.
function rafters(g:Geo,look:Look,z:number,d:number) {
  const pitch=Math.atan2(7*d,13), len=Math.hypot(13,7);
  // Rotate about the ridgeline. A ground-level pivot shifts a pitched
  // roof two metres along the street and leaves its end unsupported.
  g.at(-98.5,7+3.5*d+4.253/Math.cos(pitch),z,0,0,pitch).at(0,-4.253,0);
  for (const s of BOTH) {
    g.hex(JADE).surf(S.corrugated).box(len,.788,.197,0,3.972,2.047*s);
    g.hex(IRON).surf(S.paintedMetal).box(len+.08,.144,.391,0,4.341,2.04*s);
    g.hex(BRASS).box(len+.089,.057,.424,0,4.396,2.04*s);
    g.hex(OXIDE).surf(S.bareMetal).cyl(.073,.073,len-.923,6,-len/2+.471,3.472,s*1.774,'x',false);
    for(const k of BOTH) {
      const x=k*(len/2-.503);
      g.hex(OXIDE).cyl(.114,.114,.269,7,x,3.472,s>0?1.734:-2.003,'z');
      g.hex(BRASS).cyl(.142,.142,.044,8,x,3.472,s>0?1.926:-1.97,'z');
    }
  }
  for (let i=0;i<7;i++) {
    if(d<0 || i<3)g.hex(i%2 ? 0x445c60 : 0x644f45).surf(S.corrugated)
      .box(len/7-.052,.116,3.94,(i-3)*len/7,4.253,0);
    if(i%2===0 || i===3) {
      const x=(i-3)*len/7;
      g.hex(IRON).surf(S.paintedMetal).box(.119,.193,4.019,x,4.073,0);
      g.hex(STEEL).box(.218,.063,4.037,x,3.969,0);
      if(i===3||i===6)g.color(1.79,1.353,.793).surf(S.emissive)
        .box(.091,.05,2.164,x,3.916,0);
      for (const s of BOTH)g.hex(OXIDE).surf(S.paintedMetal)
        .tube([V3(x,3.127,s*1.958),V3(x,4.061,s*.942)],.059,4);
    }
  }
  g.pop().pop();
  for (const x of [-101.851,-95.34]){
    const h=7+(x+105)*7/13*d;
    look.lamp({x,y:SQUARE_Y+h+2.49,z,r:1,g:.799,b:.531,power:8,radius:5.53});
  }
}

function exhaust(g:Geo,phone:boolean) {
  g.hex(INK).surf(S.rubber).box(1.684,1.708,.046,0,0,.03,NZ);
  g.hex(STEEL).surf(S.bareMetal).cyl(.831,.812,.096,phone?10:16,0,0,.043,'z');
  g.hex(INK).cyl(.721,.718,.038,phone?10:16,0,0,.14,'z');
  for(let i=0;i<6;i++)g.at(0,0,.192,0,0,i*Math.PI/3+.224)
    .hex(STEEL).box(.211,.518,.023,.091,.382,0,NZ).pop();
  g.hex(BRASS).cyl(.192,.146,.064,8,0,0,.201,'z');
  for(let i=-3;i<=3;i++)g.hex(IRON).box(1.493,.042,.041,0,i*.218,.284,NZ);
  for(const d of BOTH)g.hex(JADE).box(.092,1.681,.248,d*.77,0,.205,NZ);
}

// The ladder lies on the outer face of the old street wall. The central
// strip has only flush panels, with the motors to either side.
function washHouse(g:Geo,phone:boolean) {
  const r=rng(714);
  g.at(-83,0,-37.823,Math.PI);
  g.hex(0x877365).surf(S.plaster).box(5.984,9.558,1.091,0,8.821,-.544);
  g.hex(IRON).surf(S.corrugated).box(1.291,9.526,.067,0,8.856,.039,NZ);
  for(const d of BOTH) {
    g.hex(0xa59985).surf(S.plaster).box(5.992,7.635,.822,d*5.997,9.774,-.401);
    g.hex(OXIDE).surf(S.paintedMetal).box(.084,9.506,.138,d*.691,8.862,.083,NZ);
    g.hex(IRON).post(.193,9.561,.26,d*2.996,4.011,.085);
    for(const y of [4.614,6.849,9.021,11.198]) {
      g.at(d*1.839,y+.751,.024);
      if(y===6.849 || (d<0 && y===11.198))exhaust(g,phone);
      else {
        g.hex(0x395752).surf(S.paintedMetal).box(1.729,1.682,.113,0,0,.052,NZ);
        g.hex(INK).surf(S.rubber).box(1.443,1.377,.073,0,0,.096,NZ);
        for(let j=-3;j<=3;j++)g.hex(j===3?BRASS:STEEL).surf(S.bareMetal)
          .box(1.468,.076,.094,0,.187*j,.171,NZ);
      }
      g.pop();
    }
    for(const y of [6.116,9.768,13.416]) {
      g.hex(STEEL).surf(S.bareMetal).box(6.034,.214,.418,d*6,y,.111,NZ);
      g.hex(JADE).box(6.081,.114,.46,d*6,y-.1,.117,NZ);
      if(y<12) {
        for(const u of [4.578,7.391]) {
          g.at(u*d,y+1.157,.035);glass(g,r,2.384,1.903,phone,r.chance(.59));g.pop();
          if(!phone) for(const k of BOTH)g.hex(IRON).box(.044,1.906,.037,u*d+k*.376,y+2.081,.216,NZ);
        }
      }
    }
    g.hex(OXIDE).surf(S.paintedMetal).cyl(.082,.082,7.396,6,d*5.981,6.121,.277,'y',false);
    for(const y of [6.861,9.726,12.426])g.hex(BRASS).box(.221,.127,.378,d*5.981,y,.203,NZ);
  }
  g.hex(JADE).surf(S.paintedMetal).box(6.27,.284,.691,0,4.173,-.094);
  for(const d of BOTH)g.color(1.811,1.327,.78).surf(S.emissive).box(1.416,.064,.158,d*1.849,4.139,.262);
  g.pop();
}

// Cantilever carrying the upper landing over the board and winding
// wheel. The return belt below it must cross all the way to the street.
function carrier(g: Geo) {
  for (const x of [-91.769,-86.493]) {
    g.hex(JADE).surf(S.paintedMetal).box(.222,.396,8.106,x,13.467,-41.961);
    g.hex(IRON).box(.331,.087,8.132,x,13.251,-41.951);
    for (const y of [9.76,12.97])g.hex(IRON).box(.42,.564,.248,x,y,-38.042);
    g.hex(OXIDE).box(.223,3.549,.19,x,11.451,-38.049);
    g.hex(STEEL).tube([V3(x,9.721,-38.08),V3(x,13.234,-43.597)],.213,4);
    if(x < -90) {
      g.hex(JADE).post(.236,7.51,.38,x,5.912,-45.63);
      for (const y of [6.071,12.927])g.hex(BRASS).box(.333,.187,.492,x,y,-45.63);
      g.hex(IRON).tube([V3(x,10.473,-45.673),V3(x+2.552,13.281,-45.673)],.183,4);
    }
  }
  for(const z of [-45.756,-43.353,-40.86,-38.294]) {
    g.hex(IRON).box(5.031,.185,.137,-89.15,13.488,z);
    g.hex(BRASS).box(5.043,.045,.178,-89.15,13.381,z);
  }
  g.hex(JADE).box(5.796,.639,.269,-89.047,13.527,-45.938);
  g.hex(OXIDE).box(5.863,.109,.372,-89.047,13.231,-45.986);
  g.color(1.816,1.417,.852).surf(S.emissive).box(2.034,.081,.129,-89.047,13.141,-45.956);
}

export function laundryWalk(g:Geo, look:Look) {
  const phone=look.tier.name==='phone';
  for(const b of WASH_BANKS) stairBank(g,b,phone);
  g.at(0,SQUARE_Y,0);
  rafters(g,look,-51,-1);
  rafters(g,look,-44,1);
  washHouse(g,phone);
  carrier(g);
  g.hex(JADE).surf(S.paintedMetal).box(4.381,.298,11.33,-107,11.337,-47.5);
  for(const z of [-52.79,-49.042,-45.86,-42.143]){
    g.hex(IRON).box(4.118,.27,.231,-107,11.102,z);
    g.color(1.776,1.287,.584).surf(S.emissive).box(2.418,.074,.118,-107,10.943,z);
  }
  look.lamp({x:-107,y:SQUARE_Y+10.26,z:-47.5,r:1,g:.837,b:.588,power:16,radius:6.461});
  g.pop();
}
