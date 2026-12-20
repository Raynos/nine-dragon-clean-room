// Three different loads over Train Street. Step the concrete piers down as
// the apartments give way to the red crossing, then follow the stair all
// the way down to its bearing on the concourse.
import { Geo, S, V3, PY } from '../look/geo';
import type { Look } from '../look';
import { SQUARE_Y as Y } from '../ground/atlas';
import { TRESTLE } from '../places/stack/trestle';

const IRON=0x353b39, SILT=0x84786b, OXIDE=0x9e3928, STEEL=0x79918e;
const JADE=0x285550, BRASS=0xad8552, INK=0x202529, ORANGE=0xb76021;
const BOTH=[-1,1];
const {x:PX0,foot,half,homes,bridge,foundation:[U,V]}=TRESTLE;

// Start the long diagonal on the existing masonry under the train street.
// The upper block is the knee of the pier, with the pipe on its sunny face.
function pier(g:Geo,look:Look,z:number,top:number,phone:boolean) {
  const cap=top-1.38, old=z<bridge[0], rail=old?0x554131:JADE;
  const length=Math.hypot(PX0-U,foot-V);
  g.at(U,V,z,0,0,Math.atan2(foot-V,PX0-U));
  g.hex(SILT).surf(S.concrete).box(length,1.443,1.477,length*.5);
  g.pop();
  const landing=Math.min(5,(z-19)*5/11);
  g.hex(SILT).surf(S.concrete).post(1.22,landing-V-.507,1.211,U,V,z);
  g.at(U,landing-.43,z,0,z<30?Math.atan2(-5,11):0);
  g.hex(IRON).surf(S.paintedMetal).box(2.6,.463,1.274,0,-.184,0);
  g.hex(STEEL).box(2.643,.179,1.328);
  g.pop();
  g.at(PX0,0,z);
  g.hex(old?0x786960:SILT).surf(S.concrete).post(half*2,cap-foot+.183,half*2,0,foot,0);
  g.hex(IRON).surf(S.paintedMetal).box(1.465,1.343,1.441,0,foot,0);
  g.hex(STEEL).box(1.663,.33,1.652,0,cap-.09,0);
  g.hex(BRASS).box(1.684,.115,1.664,0,cap-.283,0);
  g.hex(INK).box(1.341,.318,1.358,0,cap+.143,0);
  for (const d of BOTH) {
    g.hex(rail).box(.143,cap-.582,.147,.538,cap*.5,d*.539);
    g.hex(d===1?OXIDE:STEEL).cyl(.103,.103,cap+.68,6,-.72,-.671,d*.461,'y',false);
    for(let i=0;i<4;i++)g.hex(IRON).box(.457,.099,.318,-.654,(i+.34)*cap*.25,d*.461);
  }
  for (const y of [0,cap*.504,cap-1.43]) {
    g.hex(rail).box(1.285,.465,1.285,0,y,0);
    g.hex(old?STEEL:ORANGE).box(1.344,.118,1.344,0,y+.202,0);
    if(!phone)for (const d of BOTH)for(const t of BOTH)
      g.hex(BRASS).box(.183,.117,.118,d*.581,y-.048,t*.649);
  }
  // In the older section the capped drain turns under the eaves.
  // The adjacent replacement column has its own exposed conduit.
  if (z===homes[0]||z===bridge[1]) {
    const side=old?1:-1;
    g.hex(old?STEEL:OXIDE).tube([V3(.294,-.671,side*.773),V3(.294,cap-1.106,side*.773),
      V3(.294,cap-.824,side*.476)],.089,6);
    for(let k=0;k<4;k++)g.hex(IRON).box(.257,.104,.371,.294,1.237+k*2.519,side*.711);
  }
  // Encased inspection lamp, seen at head height during the climb.
  const y=landing+1.792;
  g.hex(INK).box(.25,1.472,.543,.639,y,0);
  g.hex(STEEL).box(.381,.105,.594,.685,y+.734,0);
  if(old)g.color(1.046,1.38,1.225);
  else g.color(2.172,1.265,.522);
  g.surf(S.emissive).box(.097,1.244,.374,.777,y,0);
  for(const v of BOTH)g.hex(IRON).surf(S.paintedMetal).box(.162,.055,.47,.774,y+v*.393,0);
  g.pop();
  if(z===homes[0]||z===bridge[0])
    look.lamp({x:PX0+1.165,y:Y+y,z,r:old?.713:1,g:old?1:.673,b:old?.892:.397,power:11,radius:6.5});
}

// A steel Warren truss. Local origin is the left end of its upper flange.
// The caller can pitch the whole assembly to follow the tread bottoms.
function span(g:Geo,length:number,h:number,bays:number,paint:number,phone:boolean) {
  const pitch=length/bays, c=h>.8?.162:.106;
  g.hex(paint).surf(S.paintedMetal).box(length,c,.459,length*.5,-c*.5,0);
  g.hex(IRON).box(length,c,.517,length*.5,-h+c*.5,0);
  g.hex(BRASS).box(length,.048,.531,length*.5,-h+.013,0);
  for(let i=0;i<bays;i++) {
    const x=i*pitch, x1=x+pitch, a=-c*.5, b=-h+c*.5;
    g.hex(i%2?paint:OXIDE).tube([V3(x,i%2?a:b,0),V3(x1,i%2?b:a,0)],h>.8?.127:.081,4);
    if(i===0||i%2===1||i===bays-1)g.hex(STEEL).box(.112,h-.012,.263,x,-.5*h,0);
    if(!phone) {
      g.hex(IRON).box(.252,.194,.384,x+.046,i%2?a:b,0);
      for(const d of BOTH)g.hex(BRASS).box(.078,.076,.06,x+.056,i%2?a:b,d*.196);
    }
  }
  g.hex(IRON).box(.124,h,.281,length-.064,-h*.5,0);
}

function apartments(g:Geo,phone:boolean) {
  for(const z of homes) {
    g.at(-10.61,15.062,z);
    span(g,17.582,1.353,10,JADE,phone);
    g.hex(STEEL).surf(S.paintedMetal).box(17.58,.207,1.447,8.79,-.067,0);
    g.hex(IRON).box(1.973,.26,1.52,16.339,-1.305,0);
    g.pop();
  }
  // Outriggers under the second row of homes, looking straight out onto
  // the bend in the train. Leave the open drop between the two piers.
  for(const x of [-8.84,-4.85,-.86,3.13]) {
    g.hex(IRON).surf(S.paintedMetal).box(.525,.314,4.857,x,14.813,22.445);
    g.hex(JADE).box(.651,.379,4.848,x,19.884,17.501);
    for(const d of BOTH) {
      g.hex(OXIDE).tube([V3(x+d*.217,14.421,20.884),V3(x+d*.217,19.815,15.827)],.18,4);
      g.hex(STEEL).tube([V3(x+d*.217,17.389,18.119),V3(x+d*.217,19.806,19.592)],.134,4);
    }
    g.hex(IRON).box(.772,.26,.864,x,19.618,15.912);
  }
  for(const z of [15.877,19.513]) {
    g.hex(STEEL).surf(S.paintedMetal).box(15.457,.225,.324,-2.739,19.599,z);
    g.hex(BRASS).box(15.431,.064,.341,-2.739,19.472,z);
  }
  for(const z of [21.674,22.66,23.47]) {
    g.hex(z===22.66?OXIDE:IRON).surf(S.paintedMetal).cyl(.157,.157,15.241,6,-10.212,14.455,z,'x',false);
  }
  for(const x of [-6.774,-2.73,1.355]) {
    g.hex(IRON).surf(S.paintedMetal).box(.137,.261,3.207,x,14.293,22.503);
    g.color(1.7,1.412,.892).surf(S.emissive).box(.144,.067,1.329,x,14.141,22.502);
  }
}

function roofBridge(g:Geo,phone:boolean) {
  // Lower chords over the Food Deck. Reduce the depth over the landing
  // so Train Street has its full eight metres clear beneath the bridge.
  for(const z of bridge) {
    for(const x of [-35.159,-26.954]) {
      g.hex(SILT).surf(S.concrete).post(1.32,2.39,1.15,x,9.87,z);
      g.hex(STEEL).surf(S.paintedMetal).box(1.774,.224,1.46,x,12.057,z);
      g.hex(INK).box(1.388,.188,1.067,x,12.174,z);
    }
    g.at(-37.932,13.667,z);
    span(g,45.617,1.393,28,OXIDE,phone);g.pop();
    g.at(7.68,13.659,z);
    span(g,10.336,.539,12,JADE,phone);g.pop();
    g.hex(IRON).box(2.223,.133,.703,PX0+.13,12.218,z);
    g.hex(JADE).tube([V3(PX0,11.082,z),V3(PX0-3.501,12.397,z)],.243,4);
    g.hex(IRON).box(.419,1.373,.478,7.46,12.951,z);
    g.hex(OXIDE).box(.286,.691,.445,17.787,13.412,z);
  }
  for(const d of BOTH) {
    g.hex(d===1?OXIDE:IRON).surf(S.paintedMetal).cyl(.111,.111,55.932,7,-37.951,13.416,31+d*.664,'x',false);
  }
  for(let j=0;j<16;j++) {
    const x=-36.261+3.5*j;
    g.hex(STEEL).surf(S.paintedMetal).box(.207,.143,3.39,x,13.285,31);
    if(j%2===0||j===15)
      g.color(1.82,1.195,.448).surf(S.emissive).box(.203,.094,1.315,x,13.173,31);
  }
}

function stairs(g:Geo,look:Look,phone:boolean) {
  // The floor consists of thirty-six 25 cm risers. A beam along the
  // theoretical pitch line meets every tread without piercing a nosing.
  const length=Math.hypot(16,9), angle=Math.atan2(-9,16);
  g.at(18,13.762,31,0,0,angle);
  for(const d of BOTH) {
    g.at(.765,0,d*1.497);span(g,length-.765,1.03,16,OXIDE,phone);g.pop();
    g.hex(IRON).box(.806,.306,.472,.408,-.244,d*1.497);
    g.hex(JADE).surf(S.paintedMetal).cyl(.091,.091,length,6,0,-.362,d*.902,'x',false);
    g.hex(STEEL).cyl(.046,.046,length,6,0,-.316,d*.629,'x',false);
  }
  for(let k=0;k<12;k++) {
    const x=(k+.522)*length/12;
    g.hex(IRON).surf(S.paintedMetal).box(.147,.219,3.228,x,-.531,0);
    if(k%2===0) {
      g.hex(STEEL).box(.291,.138,1.737,x,-.669,0);
      g.color(2.153,1.78,1.25).surf(S.emissive).box(.18,.11,1.493,x,-.781,0);
    }
  }
  g.pop();
  look.lamp({x:20.66,y:Y+10.383,z:31,r:1,g:.823,b:.55,power:24,radius:7.21});
  for(const z of bridge) {
    // Additional pier under the low end, clear of the ticket booth.
    g.hex(SILT).surf(S.concrete).post(1.331,5.08,1.237,30.715,-.175,z);
    g.hex(JADE).surf(S.paintedMetal).box(1.493,.423,1.508,30.715,5.064,z);
    g.hex(IRON).box(1.259,.558,1.133,30.715,5.439,z);
  }
}

// The station platform projects beyond the face of the block that
// carries it. Match the red viaduct lip at z=7 and keep the shed stair
// beneath the platform open right through to the chain-link gate.
function platform(g:Geo,phone:boolean) {
  for(const x of [26.438,33.614]) {
    for(const z of [11.46,15.589]) {
      g.hex(SILT).surf(S.concrete).post(1.373,4.454,1.28,x,4.85,z);
      g.hex(JADE).surf(S.paintedMetal).box(1.612,.66,1.613,x,8.821,z);
      g.hex(BRASS).box(1.629,.156,1.629,x,8.963,z);
    }
    g.hex(IRON).box(1.353,.553,9.121,x,9.309,11.848);
  }
  for(const z of [7.53,11.46,15.589]) {
    g.at(18.114,10.667,z);
    span(g,17.124,1.156,12,JADE,phone);g.pop();
    g.hex(OXIDE).box(17.116,.146,.677,26.664,10.559,z,PY);
  }
  for(let j=0;j<6;j++) {
    const x=18.416+j*3.213;
    g.hex(IRON).surf(S.paintedMetal).box(.27,.205,9.39,x,10.531,11.855,PY);
    for(const z of [9.49,13.512]) {
      g.hex(STEEL).box(.176,.337,2.485,x,10.391,z);
      g.color(1.641,1.598,1.351).surf(S.emissive).box(.111,.086,2.269,x,10.203,z);
    }
  }
  // The two intervening tower feet land on the podium to the east of
  // the stairs. Neither touches the platform roof or the bridge ramp.
  for(const x of [21.581,28.32]) {
    g.hex(SILT).surf(S.concrete).post(1.515,19.719,1.67,x,-.062,23.47);
    g.hex(IRON).surf(S.paintedMetal).box(2.442,.638,5.018,x,19.728,22.519);
    g.hex(JADE).box(1.976,.457,4.553,x,19.241,22.625);
    for(const h of [1.415,6.54,11.665,16.79]) {
      g.hex(IRON).box(1.667,.317,1.871,x,h,23.47);
      g.hex(ORANGE).box(1.68,.101,1.891,x,h+.139,23.47);
    }
    for(const d of BOTH)g.hex(d===1?OXIDE:JADE)
      .cyl(.139,.139,19.183,6,x+d*.61,0,22.467,'y',false);
  }
}

export function towerCrossing(g:Geo,look:Look) {
  const phone=look.tier.name==='phone';
  g.at(0,Y,0);
  for(const z of homes)pier(g,look,z,15,phone);
  for(const z of bridge)pier(g,look,z,13.6,phone);
  apartments(g,phone);
  roofBridge(g,phone);
  stairs(g,look,phone);
  platform(g,phone);
  g.pop();
}
