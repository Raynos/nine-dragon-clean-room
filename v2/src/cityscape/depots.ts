// The railway away from the platforms. Brass queue lamps on the inbound
// road, cool carriage jacks, the orange hoist, the lamp shop and the warm
// balcony where porters sleep. Keep the fighting floor clear in each.
import { Geo, S, V3, PY } from '../look/geo';
import type { Look } from '../look';
import { SHED, LAMP_STANDS } from '../places/stack/trestle';

const BLACK = 0x1e2323, STEEL = 0x5f6966, JADE = 0x1b625b, RED = 0x913629;
const ORANGE = 0xc56223, BRASS = 0xb58344, CREAM = 0xedd8ae, GOLD = 0xdb9b31;
const BOTH = [-1, 1];
const { deck } = SHED;
const SOFT = [1, .612, .29], WHITE = [.651, .867, 1], HOT = [1, .357, .116];

function lamp(look: Look, x: number, y: number, z: number, c: number[], power: number, radius = 8.2) {
  look.lamp({x, y, z, r:c[0], g:c[1], b:c[2], power, radius});
}

function stands(g: Geo, look: Look, phone: boolean) {
  const base = deck - 5;
  for (const z of LAMP_STANDS) {
    g.at(7.884,base,z);
    g.hex(BLACK).surf(S.bareMetal).box(.557,1.307,.453,-.051,.207,0);
    g.hex(STEEL).post(.307,4.186,.261,0,.451,0);
    g.hex(JADE).surf(S.paintedMetal).post(.332,3.287,.303,0,.712,0);
    for (const d of BOTH) {
      g.hex(RED).box(.147,2.996,.049,0,2.206,.15*d);
      if (!phone) for (let i=0; i<6; i++)
        g.hex(BRASS).box(.063,.063,.022,0,1.251+i*.382,.172*d);
    }
    g.hex(BRASS).box(.433,.119,.369,0,.957,0);
    g.hex(BLACK).tube([V3(.077,3.227,0),V3(1.531,4.249,0)],.113,4);
    g.hex(JADE).box(2.976,.309,.371,.964,4.318,0);
    g.hex(BRASS).surf(S.bareMetal).box(3.027,.059,.391,.964,4.163,0);
    for (const y of [3.41,3.709]) g.hex(RED).box(.434,.125,.482,0,y,0);
    // A square red shade encloses the slow amber ballast at each mast.
    g.hex(BLACK).box(.316,.157,.293,1.981,4.097,0);
    g.hex(RED).surf(S.paintedMetal).cyl(.462,.184,.359,phone?8:12,1.981,3.714,0);
    g.hex(BRASS).cyl(.473,.469,.067,9,1.981,3.673,0);
    g.color(2.78,1.703,.572).surf(S.emissive).cyl(.192,.322,.331,9,1.981,3.358,0);
    g.hex(BLACK).surf(S.bareMetal).box(.417,.061,.436,1.981,3.339,0);
    g.pop();
    lamp(look,9.865,base+3.316,z,SOFT,26);
  }
  for (let i=1; i<LAMP_STANDS.length; i++) {
    const a=LAMP_STANDS[i-1], b=LAMP_STANDS[i];
    for(const d of BOTH) {
      const h=base+4.408,x=7.851+d*.209;
      g.hex(BLACK).surf(S.rubber).tube([V3(x,h,a),V3(x,h-.344,a+.24*(b-a)),
        V3(x,h-.455,(a+b)*.5),V3(x,h-.344,b-.24*(b-a)),V3(x,h,b)],.035,4);
    }
  }
}

function strip(g: Geo, x: number, h: number, z: number, w: number, warm: boolean) {
  g.hex(BLACK).surf(S.bareMetal).box(w+.281,.227,.553,x,h+.041,z);
  g.hex(warm ? ORANGE : JADE).surf(S.paintedMetal).box(w+.196,.124,.574,x,h+.109,z);
  for (const d of BOTH) {
    g.hex(BRASS).box(.131,.273,.588,x+d*w*.511,h,z);
    if (warm) g.color(3.274,1.728,.653);
    else g.color(1.743,2.223,2.456);
    g.surf(S.emissive).box(w,.103,.138,x,h-.11,z+d*.109,PY);
  }
}

function freight(g: Geo, look: Look, phone: boolean) {
  g.at(71,deck,69);
  for (const d of BOTH) {
    g.hex(BLACK).surf(S.bareMetal).box(18.11,.518,.387,0,5.622,d*3.163);
    g.hex(RED).surf(S.paintedMetal).box(18.11,.113,.617,0,5.418,d*3.163);
    g.hex(STEEL).box(18.11,.063,.511,0,5.942,d*3.163);
    for (const k of BOTH) {
      g.hex(RED).tube([V3(k*8.971,3.715,d*3.162),V3(k*7.48,5.384,d*3.162)],.21,4);
      g.hex(JADE).box(.306,2.243,.62,k*8.815,4.673,d*3.162);
      g.hex(GOLD).box(.652,.224,.739,k*8.756,5.314,d*3.162);
    }
    strip(g,d*3.12,5.209,d*3.163,3.302,true);
    lamp(look,71+d*3.12,deck+4.833,69+d*3.163,SOFT,56,9);
  }
  // Park the bridge crane beside the west loading bay, above the front of
  // the freight counter. Chipped yellow paint and a riveted web on both faces.
  g.at(-5.7,0,0);
  landing(g,3.755,4.049,GOLD);
  for (const d of BOTH) {
    g.hex(ORANGE).surf(S.paintedMetal).box(.352,.966,7.096,d*1.027,6.251,0);
    g.hex(BLACK).box(.472,.213,7.22,d*1.027,6.765,0);
    g.hex(RED).box(.502,.157,7.19,d*1.027,5.951,0);
    for (let i=-4; i<=4; i++) {
      g.at(d*1.211,6.364,i*.74,0,.456);
      g.hex(i % 3 ? BLACK : GOLD).box(.037,.64,.416);
      if (!phone) g.hex(STEEL).box(.046,.063,.063,d*.024,.223,0);
      g.pop();
    }
    g.hex(STEEL).box(2.869,.269,.313,0,6.71,d*2.77);
  }
  g.hex(BLACK).box(2.21,.516,2.063,0,6.38,0);
  g.hex(ORANGE).cyl(.389,.389,1.999,10,-1,5.956,0,'x');
  for (const d of BOTH) {
    g.hex(STEEL).cyl(.572,.572,.129,10,d*.571-.064,5.956,0,'x');
    for (const k of BOTH)
      g.hex(BLACK).tube([V3(d*.61,5.896,k*.351),V3(d*.778,3.744,k*.735)],.044,4);
  }
  g.hex(0x94603a).surf(S.timber).box(1.483,.944,1.406,0,4.169,0);
  g.hex(BLACK).surf(S.bareMetal).box(1.6,.205,1.509,0,3.626,0);
  for(const d of BOTH) {
    g.hex(0x573325).box(1.543,.125,1.454,0,4.169+d*.447,0);
    g.hex(BLACK).surf(S.bareMetal).box(.086,1.029,1.459,d*.484,4.169,0);
    g.hex(CREAM).surf(S.paper).box(.51,.37,.018,0,4.09,d*.709);
    g.hex(RED).box(.253,.12,.02,0,4.149,d*.716);
  }
  g.pop();
  g.pop();
}

function signals(g: Geo, look: Look, phone: boolean) {
  g.at(106,deck,39);
  // A strip of replacement railway lenses burning in before installation.
  // Green and amber faces turn into the room, the red ones face the yard.
  for (const d of BOTH) {
    g.hex(BLACK).surf(S.bareMetal).box(.372,.49,18.081,d*6.38,5.541,0);
    g.hex(RED).surf(S.paintedMetal).box(.469,.173,18.085,d*6.38,5.273,0);
    for (const k of BOTH) {
      g.hex(BLACK).box(1.76,.29,.337,d*7.19,5.213,k*4.6);
      g.hex(STEEL).tube([V3(d*7.91,3.99,k*4.6),V3(d*6.61,5.28,k*4.6)],.143,4);
      strip(g,d*6.955,5.104,k*4.58,1.461,false);
      lamp(look,106+d*6.42,deck+4.87,39+k*4.58,WHITE,29.2);
    }
    for (let i=-1; i<=1; i++) {
      const z=i*2.612;
      g.at(d*6.38,4.076,z,d<0 ? Math.PI/2 : -Math.PI/2);
      g.hex(RED).surf(S.paintedMetal).post(.147,2.068,.131,0,-.711,0);
      g.hex(BLACK).box(.909,2.059,.451);
      for(const k of BOTH) {
        g.hex(BRASS).box(.072,2.073,.52,.42*k,0,0);
        g.hex(STEEL).box(.897,.057,.51,0,k*.986,0);
      }
      const test = i<0 ? 1 : i>0 ? 0 : 2;
      for(let j=0; j<3; j++) {
        const y=.614-.614*j;
        const c = j===2 ? [.132,2.178,.929] : j===1 ? [3.776,1.462,.132] : [3.198,.207,.036];
        g.hex(STEEL).surf(S.bareMetal).cyl(.271,.246,.172,phone?6:10,0,y,.225,'z');
        if (j===test) g.color(c[0],c[1],c[2]).surf(S.emissive);
        else g.hex(j===2 ? 0x15392e : j===1 ? 0x402707 : 0x531808);
        g.cyl(.202,.185,.075,phone?6:12,0,y,.386,'z');
        g.hex(BLACK).surf(S.bareMetal).box(.677,.064,.51,0,y+.243,.458);
        if (!phone) for(const k of BOTH)
          g.hex(BRASS).box(.041,.114,.461,.312*k,y+.184,.441);
      }
      g.pop();
      lamp(look,106+d*5.49,deck+4.69-test*.614,39+z,
        test===2 ? [.097,1,.407] : test===1 ? SOFT : HOT,15.3,5.76);
    }
    g.hex(BLACK).tube([V3(d*6.38,5.404,-7),V3(d*6.38,6.237,-4),V3(d*6.38,6.237,4),
      V3(d*6.38,5.404,7)],.108,5);
  }
  g.hex(JADE).box(12.733,.279,.32,0,5.565,-.029);
  for (const d of BOTH) {
    strip(g,d*2.216,5.303,0,3.179,false);
    lamp(look,106+d*2.216,deck+4.988,39,WHITE,43.8);
  }
  g.pop();
}

function balconies(g: Geo, look: Look, phone: boolean) {
  // Copper and jade tea carriers hung beneath the dormitory eaves. An
  // open slot down the centre lets the lit room fronts show through.
  g.at(73,deck+11,10);
  uniforms(g,phone);
  for(let i=-2;i<=2;i++) {
    const x = i*3.357;
    g.hex(BLACK).surf(S.timber).box(.235,.252,3.749,x,4.917,1.864);
    if (i) g.hex(RED).tube([V3(x,3.264,.081),V3(x,4.902,2.511)],.143,4);
    g.hex(BRASS).box(.337,.341,.298,x,4.893,3.55);
    for (const d of BOTH) {
      g.at(x+d*.834,5.211,1.914, 0, .184);
      g.hex((i+d)%2 ? RED : 0x794331).surf(S.roofTile).box(1.621,.128,4.124);
      g.pop();
    }
    g.hex(RED).surf(S.paintedMetal).box(3.311,.293,.427,x,4.719,3.931);
    if (i===0) continue;
    const h = i%2 ? 3.167 : 3.613;
    g.hex(BLACK).post(.071,4.968-h,.061,x,h,3.33);
    g.hex(JADE).cyl(.427,.419,.662,phone?6:10,x,h,3.33);
    g.hex(BRASS).cyl(.487,.388,.152,8,x,h+.603,3.33);
    g.color(2.84,1.506,.522).surf(S.emissive).cyl(.444,.451,.521,phone?6:10,x,h+.039,3.33);
    for (const d of BOTH)
      g.hex(RED).surf(S.paintedMetal).box(.099,.684,.951,x+.23*d,h+.335,3.33);
    g.hex(BLACK).cyl(.401,.461,.159,8,x,h-.069,3.33);
    lamp(look,73+x,deck+11+h+.134,13.411,SOFT,25);
  }
  for (const d of BOTH) {
    const x = 8.82*d;
    g.hex(JADE).surf(S.paintedMetal).box(.361,.463,10.026,x,4.81,9.665);
    for(let i=0;i<2;i++) {
      const z=7.02+i*5.053;
      g.hex(BLACK).box(3.11,.275,.33,7.494*d,4.567,z);
      g.hex(BRASS).tube([V3(x,3.273,z),V3(6.661*d,4.596,z)],.129,4);
      strip(g,7.447*d,4.34,z,2.429,true);
      lamp(look,73+d*7.447,deck+15.064,z+10,SOFT,34.76);
    }
  }
  g.hex(BLACK).tube([V3(-8.957,5.661,9.7),V3(-4,5.026,9.36),V3(0,4.913,9.167),
    V3(4,5.014,9.323),V3(8.98,5.691,9.7)],.041,5);
  g.hex(RED).box(.712,.422,.447,0,4.84,9.167);
  g.color(2.97,1.677,.839).surf(S.emissive).box(.612,.231,.387,0,4.536,9.167);
  lamp(look,73,deck+15.27,19.167,SOFT,48);
  g.pop();
}

function carShed(g: Geo, look: Look, phone:boolean) {
  // The bogie shop. Two wheelsets stored on crossbeams above the bay.
  g.at(31,deck-12,1);
  for(const d of BOTH) {
    const x = 5.935*d;
    g.hex(BLACK).surf(S.paintedMetal).box(.317,.562,18.12,x,5.241,0);
    g.hex(JADE).box(.533,.096,18.09,x,4.989,0);
    for (const k of BOTH) {
      const z = k*4.283;
      g.hex(BLACK).box(1.686,.4,.281,x,4.817,z);
      strip(g,x,4.562,z,1.779,false);
      lamp(look,31+x,deck-7.79,z+1,WHITE,34);
    }
  }
  for (const d of BOTH) {
    const z = d*5.661;
    g.at(0,0,z); landing(g,5.576,3.792,ORANGE); g.pop();
    g.hex(BLACK).box(18.028,.382,.311,0,4.988,z);
    g.hex(RED).box(18.028,.077,.532,0,4.812,z);
    for(const k of BOTH) {
      g.hex(ORANGE).box(.551,.764,.317,k*1.813,4.565,z);
      g.hex(BLACK).box(.138,.717,.418,k*1.813,4.409,z);
      const axle = k*1.083-.119;
      const n=phone?8:16;
      g.hex(BLACK).surf(S.bareMetal).cyl(.847,.847,.248,n,axle,4.033,z,'x');
      g.hex(STEEL).cyl(.859,.859,.159,n,axle+.044,4.033,z,'x');
      g.hex(RED).cyl(.677,.677,.292,n,axle-.018,4.033,z,'x');
      g.hex(BLACK).cyl(.551,.551,.321,n,axle-.03,4.033,z,'x');
      g.hex(ORANGE).cyl(.272,.272,.408,n,axle-.078,4.033,z,'x');
    }
    g.hex(STEEL).cyl(.189,.189,4.127,9,-2.063,4.033,z,'x');
  }
  g.hex(BLACK).box(12.061,.421,.372,0,5.226,0);
  strip(g,0,4.863,0,5.384,false);
  lamp(look,31,deck-7.413,1,WHITE,56);
  g.pop();
}

export function depots(g: Geo, look: Look, phone: boolean) {
  stands(g,look,phone);
  freight(g,look,phone);
  signals(g,look,phone);
  balconies(g,look,phone);
  carShed(g,look,phone);
}

// Two crews share these rooms. Their jackets and caps are still out
// under the warm air duct. Leave the middle clear for the tea sign.
function uniforms(g: Geo, phone: boolean) {
  for (const d of BOTH) {
    g.at(d*5.283,4.513,2.18);
    const left = d===1 ? -1.927 : -1.43;
    g.hex(STEEL).surf(S.bareMetal).cyl(.035,.035,3.357,6,left,0,0,'x');
    for (const x of [left,left+3.357]) g.hex(BLACK).box(.113,.363,.117,x,.133,0);
    for (let i=0; i<3; i++) {
      g.at(-1.046+i*.932,0,0,d*(i===1?.22:-.091));
      g.hex(BRASS).tube([V3(.051,.066,0),V3(0,.011,0),V3(0,-.158,0)],.026,4);
      if (i===2) {
        g.hex(JADE).surf(S.cloth).cyl(.161,.202,.136,8,0,-.275,0);
        g.hex(BLACK).box(.311,.041,.286,0,-.277,.114);
        g.hex(BRASS).box(.159,.039,.052,0,-.227,.159);
      } else {
        g.hex(0x653c26).surf(S.timber).tube([V3(-.242,-.272,0),V3(0,-.147,0),V3(.242,-.272,0)],.034,4);
        const c = (i===0)===(d<0) ? 0x2d5063 : 0x8e462d;
        g.hex(c).surf(S.cloth).box(.456,.771,.093,0,-.654,0);
        for(const k of BOTH) {
          g.at(k*.201,-.269,0,0,0,k*.294);
          g.hex(c).surf(S.cloth).box(.13,.592,.117,0,-.285,0);
          g.hex(CREAM).box(.136,.061,.119,0,-.547,0);
          g.pop();
          if (!phone) {
            g.at(k*.093,-.277,.063,0,0,-k*.45);
            g.hex(CREAM).box(.081,.197,.052);
            g.pop();
            g.hex(BLACK).box(.123,.026,.015,k*.132,-.593,.049);
          }
        }
        g.hex(CREAM).box(.027,.753,.098,0,-.654,0);
        g.hex(BRASS).box(.117,.062,.025,-.113,-.424,.049);
      }
      g.pop();
    }
    g.pop();
  }
}

// Painted kerbs on either side of the active floor locate the landing
// points of the bridge hoist and wheels. Nothing rises above ankle level.
function landing(g: Geo, width:number, depth:number, paint:number) {
  for (const d of BOTH) {
    g.hex(BLACK).surf(S.bareMetal).box(width+.27,.022,.393,0,0,depth*d*.5);
    g.hex(paint).box(width,.019,.237,0,.005,depth*d*.5);
    for(let i=-4;i<=4;i++) {
      if (i%4===0)continue;
      g.at(i*width/9,.016,depth*d*.5,d*.563);
      g.hex(BLACK).box(.153,.014,.327);
      g.pop();
    }
    g.hex(STEEL).box(.276,.025,depth+.342,d*width*.5,0,0);
    g.hex(BLACK).box(.109,.032,depth+.333,d*width*.5,0,0);
  }
}
