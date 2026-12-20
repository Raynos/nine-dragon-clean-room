// Below Valve Bridge, the Dry Channel falls six metres to Gauge Yard.
// The flood stripe stays level while the drain and the skirting follow the fall.
import { FLOORS } from '../ground/atlas';
import type { Look } from '../look';
import { Geo, NX, NY, NZ, PX, PY, PZ, S, V3 } from '../look/geo';
import { BOTH } from './hoist';
import type { legends } from './plates';

const INK=0x181e22, STEEL=0x4a554e, OXIDE=0x74291e, RED=0xa13524;
const BRASS=0xb87a34, ENAMEL=0x175451, LIME=0xcdb67a, SAND=0xb79154;
const TOP_ONLY=PX|NX|NY|PZ|NZ, FACE_ONLY=PX|NX|PY|NY|NZ;
const run=FLOORS.find(f=>f.id==='f2')!;
const bridge=FLOORS.find(f=>f.id==='d2')!;
const [left,right,top,bottom]=run.floor, [high,low]=run.y, mid=(left+right)/2;
const fall=(high-low)/(bottom-top), pitch=Math.atan(fall), length=Math.hypot(bottom-top,high-low);
const lintel=bridge.y[0]-.47;
const bays=[11.31,16.78,22.25,27.72,33.19,38.66];
export const tide=low+4.37;
export const bed=(z:number)=>high-(z-top)*fall;

// A head of water does not follow a ramp. At the high end the same stain
// disappears into the grate. Keep it off the grain of the bottom plates.
function silt(g:Geo,d:number) {
  const start=top+(high-tide+.18)/fall;
  const z=(start+bottom)/2, len=bottom-start;
  g.hex(OXIDE).surf(S.paintedMetal).box(.067,.264,len,d*.011,tide,z);
  g.hex(LIME).box(.045,.051,len,d*.043,tide+.015,z);
  for(let i=0;i<35;i++){
    const h=.057+.29*Math.sin(i*7.357+d)**4;
    const at=start+(i+.34)*len/36;
    g.hex(i%4?SAND:STEEL).surf(S.bareMetal)
      .box(.023,h,.023+(i*7%5)*.029,d*.04,tide-h*.5-.061,at,PY|NY|PZ|NZ|(d>0?NX:PX));
  }
}

// Vents, inspection doors, flood rulers and caged lamps. The outermost
// glass stays inside the radius of the camera sweep along the concrete.
function bulkhead(g:Geo,d:number,z:number,i:number,phone:boolean) {
  g.at(0,bed(z),z,d*Math.PI/2);
  const cold=(i+(d<0?1:0))%3===0;
  g.hex(STEEL).surf(S.paintedMetal).box(4.906,2.631,.047,0,2.837,.018);
  g.hex(INK).box(4.671,2.401,.047,0,2.843,.031);
  g.hex(i%2?ENAMEL:OXIDE).box(2.833,2.261,.031,-.788,2.849,.055);
  // Two bolted rails and a recessed fan grille.
  for(const sign of BOTH) {
    g.hex(BRASS).surf(S.bareMetal).box(.088,2.296,.048,-.825+sign*1.297,2.846,.057);
    g.hex(INK).box(.156,.376,.06,-1.943,2.877+sign*.671,.075);
    g.hex(SAND).box(.093,.278,.052,-1.917,2.887+sign*.679,.093);
  }
  g.hex(INK).surf(S.bareMetal).box(1.75,1.412,.032,-.808,2.806,.071);
  const slats=phone?6:10;
  for(let j=0;j<slats;j++) g.hex(j%3 ? STEEL : 0x665844)
    .box(1.573,.638/slats,.046,-.808,2.193+1.231*j/(slats-1),.081,phone?FACE_ONLY:NZ);
  g.hex(BRASS).box(.06,1.319,.045,-.532,2.783,.088);
  g.hex(ENAMEL).surf(S.paintedMetal).box(1.425,2.215,.062,1.512,2.844,.041);
  g.hex(LIME).box(.268,1.962,.034,1.956,2.782,.073);
  for(let k=0;k<=10;k++) {
    g.hex(k===8?RED:INK).box(k%2 ? .12 : .24,.039,.031,1.95-(k%2 ? .041 : 0),1.867+k*.184,.083,FACE_ONLY);
  }
  for(const h of [2.288,2.643,2.998]) {
    g.hex(INK).box(.591,.231,.03,1.252,h,.068);
    g.hex(h<2.3 ? OXIDE : BRASS).box(.444,.101,.024,1.252,h,.092,FACE_ONLY);
  }
  g.hex(INK).box(1.736,.385,.12,-.741,3.728,.058);
  if(cold)g.color(.37,1.823,1.608);else g.color(3.413,1.197,.27);
  g.surf(S.emissive).box(1.494,.194,.051,-.741,3.728,.098);
  for(let k=-2;k<=2;k++)g.hex(STEEL).surf(S.bareMetal).box(.036,.229,.037,-.741+k*.291,3.728,.119);
  g.pop();
}

function drain(g:Geo,d:number,phone:boolean) {
  const x=d>0?left:right;
  g.at(x,(high+low)/2,(top+bottom)/2,0,pitch);
  g.hex(ENAMEL).surf(S.paintedMetal).box(.078,1.126,length-.561,d*.018,.798,0);
  for(const y of [.294,1.316])g.hex(BRASS).surf(S.bareMetal).box(.065,.095,length-.552,d*.043,y,0);
  // Parallel iron grates at the edges. The unobstructed centre is the old
  // floor all the way to the yard. These top faces sit under 16 mm high.
  g.hex(INK).box(.827,.023,length-.276,d*.751,-.009,0,TOP_ONLY);
  for(const a of BOTH)g.hex(BRASS).box(.052,.023,length-.243,d*(.75+.414*a),-.003,0,TOP_ONLY);
  const n=phone ? 84 : 137;
  for(let j=0;j<n;j++){
    const z=(length-.42)*((j+.5)/n-.5);
    g.hex(j%8 ? STEEL : SAND).box(.752,.017,.096,d*.752,.005,z,TOP_ONLY);
    if(j%8===0)g.hex(INK).box(.098,1.048,.087,d*.047,.801,z);
  }
  // Black and gold diamonds cross each of the six service-bay thresholds.
  for(let i=0;i<6;i++) {
    const z=-13.857+i*5.543;
    for(const side of BOTH) g.at(d*1.653,.004,z+side*.192,side*d*.808)
      .hex(i%2 ? SAND : LIME).surf(S.paintedMetal).box(.669,.018,.153,0,0,0,TOP_ONLY).pop();
  }
  g.pop();
}

// The lowest truss is over seven metres above the ramp. Only the face of
// the concrete soffit is dressed. Leave the open air above the yard clear.
function feed(g:Geo,phone:boolean) {
  g.at(mid,lintel,0);
  const n=phone ? 8:13;
  for(const side of BOTH) {
    const x=side*6.152;
    for(const [k,r,y] of [[0,.354,-.662],[1,.192,-.493],[2,.126,-.417]]) {
      const u=x+side*k*.732;
      g.hex(k===1 ? ENAMEL : k===2 ? BRASS : RED).surf(S.paintedMetal).cyl(r,r,23.612,n,u,y,10.17,'z');
      for(const z of bays.slice(0,5)) {
        g.hex(STEEL).surf(S.bareMetal).cyl(r*1.28,r*1.28,.268,n,u,y,z-.134,'z');
        if(k===0 || !phone)g.hex(BRASS).cyl(r*1.305,r*1.305,.076,n,u,y,z-.038,'z',false);
      }
    }
    for(const z of bays.slice(0,5)){
      g.hex(INK).box(.217,1.544,.332,x+side*1.956,-.709,z);
      g.hex(STEEL).box(.166,1.334,.29,x-side*.733,-.608,z);
      g.hex(BRASS).box(3.039,.163,.381,x+side*.647,-1.245,z);
    }
  }
  for(const z of [11.31,22.25,33.19]){
    g.hex(STEEL).box(17.864,.36,.317,0,-1.579,z);
    g.hex(BRASS).box(17.878,.074,.481,0,-1.732,z);
    for(const side of BOTH) {
      g.hex(STEEL).box(.147,1.44,.183,side*2.53,-.73,z);
      g.hex(RED).at(side*3.271,-.716,z,0,0,-side*.759).box(.145,1.924,.155).pop();
      g.hex(INK).box(1.932,.296,.484,side*4.558,-1.861,z);
      g.color(3.411,1.835,.532).surf(S.emissive).box(1.659,.137,.456,side*4.558,-2.021,z+.071);
    }
  }
  // Two signs on opposite sides of a riveted box hung from the last beam.
  g.hex(INK).surf(S.paintedMetal).box(6.697,1.744,.338,0,-2.567,33.19);
  for(const d of BOTH) {
    g.hex(BRASS).box(.087,3.348,.083,3.113*d,-1.713,33.19);
    g.hex(STEEL).box(.147,.432,.555,3.221*d,-2.615,33.19);
    g.color(3.13,.91,.22).surf(S.emissive).box(.078,.266,.554,3.221*d,-2.615,33.19);
    const u=d*5.994;
    g.hex(INK).surf(S.bareMetal).tube([V3(3.134*d,-1.858,33.26),V3(4.112*d,-2.935,33.269),
      V3(u,-3.064,33.269),V3(7.312*d,-1.638,33.269)],.034,5);
  }
  g.pop();
}

export const channelSigns: Parameters<typeof legends>[1] = [
  ['排水渠','Dry Channel',mid,lintel-2.58,33.396,6.265,0,'jade'],
  ['壓力場','Gauge Yard',mid,lintel-2.58,32.991,6.265,Math.PI,'wine'],
];

export function dryChannel(g:Geo,phone:boolean) {
  for(const d of BOTH) {
    drain(g,d,phone);
    g.at(d>0?left:right,0,0);
    silt(g,d);
    bays.forEach((z,i)=>bulkhead(g,d,z,i,phone));
    g.pop();
  }
  feed(g,phone);
}

export function channelLamps(look: Pick<Look,'lamp'>) {
  for(const d of BOTH) {
    const x=(d>0?left:right)+d*.587;
    bays.forEach((z,i)=>{
      const cold=(i+(d<0?1:0))%3===0;
      look.lamp({x,y:bed(z)+3.711,z:z+d*.741,r:cold ? .22 : 1,g:cold ? .787 : .436,b:cold ? .76 : .163,power:7.13,radius:5.934});
    });
    for(const z of [11.31,22.25,33.19]) {
      look.lamp({x:mid+d*4.558,y:lintel-2.32,z,r:1,g:.633,b:.264,power:19,radius:9.198});
    }
  }
}
