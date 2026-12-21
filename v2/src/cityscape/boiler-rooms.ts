// The return drums share one circuit in each room. Every pair of top
// outlets feeds the same collector, including those under the Works ring.
import { Geo, S, V3 } from '../look/geo';
import { SQUARE_Y } from '../ground/atlas';
import { WORKS_DRUMS } from '../places/stack/vein';
import { ROW } from '../places/stack/heat-network';
import { KILN, FITTINGS } from './kiln';
import { BOTH } from './hoist';

const INK=0x241e1a, IRON=0x42413b, COPPER=0xb7743f, JADE=0x24574f;
const RED=0x8c2d1b, LEATHER=0x7d5142, CREAM=0xe2cd99, CLAY=0x703326;

const CIRCUITS = [
  { top:8.02, ids:[0,1,2] },
  { top:6.592, ids:[3,5,4] },
  { top:6.932, ids:[6,7] },
  { top:7.872, ids:[8,9,11,10] },
] as const;

// Local coordinates inside the rotated vessel frame. Tie the outlets back
// under the service header, above the ends of the raised bronze rings.
export function drumFittings(g:Geo, h:number, r:number, phone:boolean) {
  const n = phone ? 6 : 9;
  for (const d of BOTH) {
    g.hex(COPPER).tube([V3(.591*d,h-.266,0),V3(.591*d,h+.112,0),
      V3(.871*d,h+.548,-.264),V3(.871*d,h+.698,-.622),V3(.871*d,h+.698,-1.209),
      V3(.679*d,h+.779,-1.552),V3(.366*d,h+.802,-1.672),V3(0,h+.802,-1.675)],.146,n);
    g.hex(IRON).cyl(.191,.191,.113,n,.871*d,h+.698,-1.016,'z');
    // Soot-dark feet fastened to the base ring.
    for (const k of BOTH) {
      g.at(0,0,0,Math.atan2(d,k));
      g.hex(IRON).post(.618,.586,.284,0,.006,r-.036);
      g.hex(INK).box(.743,.113,.358,0,.087,r-.015);
      g.hex(COPPER).box(.177,.384,.156,0,.309,r+.073);
      g.pop();
    }
  }
  g.hex(RED).cyl(.209,.209,1.701,n,0,h+.802,-1.675,'z');
  const count=phone ? 5 : 8;
  // A mechanical level glass, divided into hot and cold sections.
  g.at(0,0,0,-.934);
  g.hex(IRON).box(.381,2.226,.181,0,1.794,r);
  g.hex(INK).box(.281,2.019,.148,0,1.789,r+.056);
  g.color(.283,.987,1.089).surf(S.emissive).box(.105,.853,.047,.048,1.311,r+.137);
  g.color(1.428,.397,.092).surf(S.lacquer).box(.105,.413,.05,.048,1.947,r+.137);
  for(let i=0; i<count; i++)
    g.hex(CREAM).surf(S.bareMetal).box(i%2?.061:.111,.044,.057,-.085,1.062+i*(1.56/count),r+.134);
  for (const d of BOTH) g.hex(COPPER).box(.426,.129,.209,0,1.794+.986*d,r+.035);
  g.pop();
}

function collectors(g:Geo, phone:boolean) {
  const n=phone?7:11;
  for(const {ids,top} of CIRCUITS) {
    const points = ids.map((id)=>{
      const [x,y,z,,h] = WORKS_DRUMS[id];
      const base = SQUARE_Y+y, Y = base+top, u=base+h;
      g.hex(RED).surf(S.paintedMetal).cyl(.263,.263,top-h+.18,n,x,u-.132,z);
      g.hex(IRON).cyl(.361,.361,.137,n,x,u+.193,z);
      g.hex(COPPER).cyl(.323,.323,.091,n,x,u+.337,z);
      return V3(x,Y,z);
    });
    g.hex(RED).tube(points,.311,n,true);
    for(let i=1; i<points.length; i++) {
      const p=points[i-1], q=points[i], len=p.distanceTo(q);
      g.at(p.x,p.y,p.z,Math.atan2(p.z-q.z,q.x-p.x));
      const count=Math.ceil(len/4.65);
      for(let k=0; k<count; k++) {
        const x=(k+.5)*len/count;
        g.hex(IRON).cyl(.396,.396,.239,n,x-.12,0,0,'x',false);
        g.hex(COPPER).cyl(.419,.419,.071,n,x-.035,0,0,'x',false);
      }
      g.pop();
    }
  }
}

const kilns = [22.84,KILN,31.062];
function hearth(g:Geo, phone:boolean) {
  // The furnace bricks stay sunk in the wall. The firebox has a second
  // face just behind the iron bars. Inspection slots leak the same light.
  g.hex(IRON).surf(S.corrugated).box(3.901,3.768,.081,0,1.891,.011);
  g.hex(CLAY).surf(S.stone).box(3.681,2.943,.103,0,1.567,.029);
  for(const d of BOTH) {
    g.hex(IRON).surf(S.bareMetal).box(.249,3.957,.188,1.886*d,1.969,.05);
    g.hex(COPPER).box(.171,3.829,.123,1.882*d,1.946,.108);
    g.hex(INK).box(.719,.344,.191,1.434*d,.41,.082);
    g.hex(INK).box(.772,.187,.168,1.378*d,2.339,.075);
    if (!phone) for(let i=0; i<6; i++)
      g.hex(i%2?LEATHER:0x883e26).surf(S.stone).box(.658,.189,.131,d*1.406,.781+i*.23,.048);
  }
  g.hex(INK).surf(S.bareMetal).box(2.124,1.873,.103,0,1.397,.086);
  g.hex(RED).box(1.972,1.559,.128,0,1.401,.098);
  g.hex(INK).box(1.836,1.376,.127,0,1.401,.111);
  g.color(1.025,.174,.027).surf(S.emissive).box(1.622,.979,.047,0,1.348,.172);
  g.color(3.08,.673,.059).surf(S.lacquer).box(1.592,.343,.048,0,1.171,.176);
  for(let i=-4; i<=4; i++)
    g.hex(INK).surf(S.bareMetal).box(.087,1.309,.076,i*.18,1.42,.204);
  for(const y of [.883,1.639,2.013]) g.hex(IRON).box(1.979,.113,.081,0,y,.219);
  g.hex(COPPER).box(.323,.273,.088,.566,1.824,.214);
  g.hex(LEATHER).box(.151,.151,.081,.566,1.824,.226);
  g.hex(IRON).box(3.879,.222,.352,0,2.837,.109);
  g.hex(RED).box(3.937,.133,.381,0,2.974,.122);
  g.color(2.092,.879,.211).surf(S.emissive).box(1.143,.069,.272,0,2.699,.077);
  g.hex(IRON).surf(S.paintedMetal).box(3.772,.584,.177,0,.298,.068);
}

function passage(g:Geo, phone:boolean) {
  const y=ROW;
  for(const z of kilns) {
    g.at(-70.992,y,z,Math.PI/2);
    hearth(g,phone);
    g.pop();
    g.at(-65.017,y,z,-Math.PI/2);
    g.hex(JADE).surf(S.paintedMetal).box(3.929,3.861,.105,0,1.916,z===KILN?-.405:.015);
    if(z===KILN){
      // The fan sits inside a recess, leaving the centre rail for the lamps.
      g.hex(IRON).box(.319,3.865,.374,0,1.918,-.026);
      g.hex(INK).box(3.924,.862,.425,0,3.427,-.175);
      g.hex(COPPER).box(.055,2.6,.137,.174,1.624,.026);
    }
    for(const d of BOTH) {
      const x=d*.979;
      if(z===KILN && d<0) {
        g.hex(INK).box(1.831,2.7,.123,x,1.631,-.334);
        g.hex(IRON).box(1.759,1.398,.141,x,1.034,.058);
        g.hex(RED).box(1.752,.178,.146,x,2.854,.063);
        for (const side of BOTH) {
          g.hex(RED).box(.376,1.044,.146,x+side*.69,2.255,.063);
          g.hex(COPPER).box(.044,1.024,.169,x+side*.52,2.255,.063);
        }
      } else {
        g.hex(INK).box(1.831,2.698,.113,x,1.631,.054);
        g.hex(IRON).box(1.759,2.586,.137,x,1.629,.058);
        g.hex(RED).box(1.681,1.138,.146,x,2.282,.063);
        for(let i=-3; i<=3; i++) g.hex(INK).box(1.467,.069,.087,x,2.261+i*.131,.134);
      }
      g.hex(COPPER).box(.392,.116,.094,x+d*.516,1.492,.107);
      g.hex(IRON).box(.217,3.97,.177,d*1.963,1.966,.039);
      g.hex(COPPER).box(.113,3.97,.191,d*1.967,1.966,.052);
    }
    g.hex(INK).box(3.906,.15,.263,0,3.071,.11);
    g.color(.693,.956,1.175).surf(S.emissive).box(2.68,.071,.087,0,2.94,.112);
    g.pop();
    g.hex(IRON).surf(S.bareMetal).box(6.014,.281,.273,-68,y+3.771,z-1.823);
    g.hex(COPPER).box(6.019,.074,.29,-68,y+3.644,z-1.823);
    for (const d of BOTH)
      g.hex(RED).tube([V3(-68+d*2.934,y+2.989,z-1.823),V3(-68+d*1.773,y+3.718,z-1.823)],.134,4);
    // Joint rings on the return pipe going into the condenser.
    g.hex(INK).cyl(.476,.476,.268,phone?8:12,-70.404,y+4.047,z,'z');
    g.hex(COPPER).cyl(.484,.484,.091,phone?8:12,-70.404,y+4.047,z+.087,'z');
  }
  // Both tails turn back into the wall above the clear passage. The
  // coupling is bolted down to a shelf with two diagonal braces.
  const [x,h,mid] = FITTINGS.pipe;
  g.hex(IRON).surf(S.paintedMetal).box(.493,.067,1.813,x,h-.034,mid);
  for(const side of BOTH) {
    const z=mid+side*.631;
    g.hex(IRON).box(1.307,.067,.12,x+.616,h-.049,z);
    g.hex(COPPER).tube([V3(x+.201,h-.041,z),V3(x+1.052,h+.544,z)],.054,5);
    g.hex(JADE).tube([V3(x,h+.358,mid+.828*side),V3(x,h+.358,mid+1.209*side),
      V3(x+.147,h+.358,mid+1.411*side),V3(x+.479,h+.358,mid+1.435*side)],.135,8);
  }
  for (const d of BOTH) {
    g.hex(IRON).cyl(.134,.134,14.064,7,-65.381,y+3.422+.141*d,19.992,'z',true);
    g.hex(COPPER).cyl(.069,.069,14.02,7,-65.631,y+3.421+.145*d,19.99,'z',true);
  }
}

export function boilerRooms(g:Geo,phone:boolean) {
  collectors(g,phone);
  passage(g,phone);
}
