// A single insulated return winds through Pipe Gate, over the stair to
// Warm Row, then branches to the kitchens before rejoining the condensers.
import * as T from 'three/webgpu';
import type { Look } from '../look';
import { Geo, S, V3 } from '../look/geo';
import { BOTH, CIRCLE } from './hoist';
import type { HeatState, SurgeState } from './pressure';
import { DIAL_SWEEP, GAUGE, ROW, SUPPLY, rise } from '../places/stack/heat-network';
import { bridgeLamps } from './main-bridge';
import { channelLamps } from './dry-channel';
import { floodLamps } from './flood-wall';

const BRASS = 0xb68544, BRONZE = 0x7d5034, RED = 0xb33221, DARK = 0x1c2421;
const PLUM = 0x602627, PIPE = 0x9a3623, IRON = 0x4c4f4c, JADE = 0x267766;
const BONE = 0xe7ce96, PITCH = Math.atan(SUPPLY.slope), PI = Math.PI;
const WARM = [1,.498,.157], BLUE = [.347,.841,.968], EMBER = [1,.251,.067];

// Clamps and lagging around a trunk in local +X. Use the same orientation
// for the exposed nut heads and the dark split through each flange.
function collar(g: Geo, r: number, phone: boolean, hot = false) {
  const n = phone ? 9 : 15;
  g.hex(IRON).surf(S.bareMetal).cyl(r*1.208,r*1.208,.287,n,-.143,0,0,'x',false);
  g.hex(BRONZE).cyl(r*1.158,r*1.057,.085,n,.143,0,0,'x');
  g.hex(BRONZE).cyl(r*1.057,r*1.158,.085,n,-.228,0,0,'x');
  g.hex(DARK).cyl(r*1.217,r*1.217,.071,n,-.035,0,0,'x',false);
  if (hot) {
    g.color(2.174,.472,.086).surf(S.lacquer)
      .cyl(r*1.048,r*1.048,.108,n,.226,0,0,'x',false);
  }
  if (!phone) for (let i=0; i<9; i++) {
    const a=CIRCLE*i/9;
    g.at(0,0,0,0,0,a);
    g.hex(BRASS).surf(S.bareMetal).box(.381,.069,.092,0,1.145*r,0);
    g.pop();
  }
}

function header(g: Geo, phone: boolean) {
  const s = SUPPLY, z = s.z, h = rise(s.a), n = phone ? 10 : 17;
  // The elbow at the top enters the wall before the bilingual gate.
  const hi = rise(s.b);
  g.hex(RED).surf(S.paintedMetal).tube([
    V3(-25.348,hi+.475,-19.161),V3(-25.357,hi+.475,-18.718),
    V3(-25.726,hi+.377,-18.027),V3(-26.343,hi+.144,z-.051),
    V3(s.b,hi,z),V3(s.b-1.446,rise(s.b-1.446),z),
    V3(s.a+1.485,rise(s.a+1.485),z),V3(s.a,h,z),
    V3(s.a-.662,h-.118,z),V3(-68.417,h-.118,z),
    V3(-69.141,h-.118,z+.138),V3(-69.755,h-.118,z+.582),
    V3(-70.037,h-.118,z+1.239),V3(-70.043,h-.118,-16.197),
    V3(GAUGE.x,h-.118,GAUGE.z)],s.radius,n);
  for (const x of [-64.72,-60.87,-55.81,-50.59,-45.38,-40.276,-35.269,-30.224,-27.127]) {
    const low = x < s.a, y = low ? h-.118 : rise(x);
    g.at(x,y,z,0,0,low ? 0 : PITCH);
    collar(g,s.radius,phone,true);
    // Short jackets of woven insulation around the repair joints.
    if (x===-55.81 || x===-35.269) {
      g.hex(0xa27755).surf(S.cloth).cyl(.759,.761,1.768,n,.51,0,0,'x',false);
      for (let i=0; i<5; i++)
        g.hex(i%2 ? BRONZE : BONE).cyl(.769,.769,.089,n,.566+i*.392,0,0,'x',false);
    }
    g.pop();
    if (low) continue;
    g.hex(DARK).surf(S.bareMetal).box(.456,.241,1.682,x,y-.89,z-.581);
    g.hex(BRASS).box(.158,.259,.823,x,y-.887,z-.071);
    g.hex(IRON).tube([V3(x,y-1.822,-18.942),V3(x,y-.931,z+.131)],.113,4);
  }
  for(const x of [-57.64,-48.66,-38.643,-28.629]) {
    const y = rise(x);
    g.hex(IRON).surf(S.bareMetal).box(.259,.291,8.309,x,y+1.397,-14.843);
    g.hex(PLUM).box(.354,.092,8.327,x,y+1.223,-14.843);
    for (const d of BOTH) {
      g.hex(BRONZE).box(.183,2.198,.135,x,y+.352,z+d*.776);
      g.hex(DARK).box(.261,2.149,.126,x,y+.271,-10.742+d*.51);
    }
    g.hex(DARK).box(.354,.156,1.803,x,y-.781,z);
    g.hex(BRASS).box(.717,.287,2.194,x,y+1.06,-15.178);
    g.color(2.377,1.157,.393).surf(S.emissive).box(.575,.154,1.978,x,y+.881,-15.178);
  }
}

// The relief mouth is on the lower rim, outside the red ticks and
// the swept needle. The wisp and the metal tube share the same lip.
export const BLEED = {x:GAUGE.x+1.048, y:GAUGE.y-1.346, z:GAUGE.z+1.299};

function dial(g:Geo, phone:boolean) {
  const {x,y,z,r} = GAUGE;
  const n = phone ? 22 : 43;
  g.at(x,y,z,PI/2);
  g.hex(PLUM).surf(S.paintedMetal).box(4.684,.433,.641,0,-.727,-.606);
  for(const d of BOTH) {
    g.hex(IRON).box(.457,3.762,.957,d*2.349,-.117,-.571);
    g.hex(BRASS).box(.523,.243,.987,d*2.349,-1.344,-.562);
    g.hex(DARK).box(1.596,.282,.227,d*1.772,.863,-.46);
    g.hex(RED).tube([V3(1.46*d,-.686,-.495),V3(1.98*d,.125,-.471),
      V3(1.98*d,1.904,-.471),V3(2.349*d,2.234,-.508),V3(2.349*d,2.253,-1.174)],.151,7);
  }
  g.hex(DARK).cyl(r,r,.883,n,0,0,-.641,'z');
  g.hex(BRONZE).cyl(r*1.028,r*1.02,.189,n,0,0,-.05,'z');
  g.hex(IRON).cyl(r*.971,r,.387,n,0,0,.15,'z');
  g.hex(BRASS).cyl(r*.953,r*.873,.147,n,0,0,.538,'z');
  g.hex(DARK).cyl(r*.837,r*.826,.056,n,0,0,.684,'z');
  g.color(.731,.539,.269).surf(S.emissive).cyl(r*.799,r*.791,.021,n,0,0,.741,'z');
  for(let i=0; i<=40; i+=phone ? 2 : 1) {
    const a = (20-i)*DIAL_SWEEP/40;
    g.at(0,0,.775,0,0,a);
    const major = i%4 === 0;
    g.hex(i>=32 ? 0xae311b : DARK).surf(S.bareMetal)
      .box(major ? .082 : .026,major ? .222 : .102,.019,0,major ? 1.084 : 1.147,0);
    if (i>31) g.hex(RED).box(.165,.065,.022,0,1.234,0);
    if (major && i>11 && i<27) g.hex(JADE).box(.187,.077,.022,0,.877,0);
    g.pop();
  }
  for (let i=0; i<12; i++) {
    g.at(0,0,0,0,0,CIRCLE*i/12);
    g.hex(DARK).cyl(.061,.058,.141,6,0,1.47,.557,'z');
    g.pop();
  }
  // Maker's lozenge and inspection rivets.
  g.at(0,-.711,.78);
  g.hex(BRONZE).box(1.039,.246,.032);
  for (let i=-2; i<=2; i++)
    g.hex(BONE).box(i===0?.247:.083,.146,.023,i*.194,0,.028);
  g.pop().pop();

  const lip = BLEED;
  g.hex(BRONZE).surf(S.bareMetal).tube([
    V3(x+.217,y-1.06,z+1.143), V3(x+.576,y-1.348,z+1.37),
    V3(x+.643,y-1.521,z+1.423),V3(lip.x-.129,lip.y-.235,lip.z),
    V3(lip.x,lip.y-.174,lip.z),V3(lip.x,lip.y-.027,lip.z)],.073,8);
  g.hex(PLUM).cyl(.121,.114,.089,8,lip.x,lip.y-.131,lip.z);
  g.hex(BRASS).cyl(.101,.103,.057,12,lip.x,lip.y-.057,lip.z);
  g.hex(DARK).cyl(.069,.069,.009,10,lip.x,lip.y-.006,lip.z);
}

// The three small supply lines keep their original colours through both
// corners. The vertical joint is tight to the gate bridge, outside the
// column of air rising from the practice vent.
function branches(g: Geo, phone: boolean) {
  for(let i=0; i<3; i++) {
    const c = [PIPE,0xcc8733,0x29598a][i];
    const z = -10.717-i*.822, x = -62.812-i*.647, y = ROW+4.78+i*.647;
    const edge = -62.481, line = ROW+4.792+i*.474;
    g.hex(c).surf(S.paintedMetal).tube([V3(-61.801,ROW+4.442+i*.611,z),
      V3(x+.361,y,z),V3(x,y,z-.089)],i?.232:.343,phone?6:10);
    g.tube([V3(x,y,-10.637),V3(x+.051,y,-10.192),
      V3((x+edge)*.5,y,-9.847),V3(edge,line,-9.311),
      V3(edge,line,-2.027),V3(-62.714,line,-1.636)],.208,phone?6:9);
    g.tube([V3(-62.014,ROW+5.381+i*.567,9.4+i*.712),
      V3(-62.714,line,9.4+i*.712)],i?.238:.436,phone?7:10);
    g.tube([V3(-62.714,line,19.633),V3(-62.714,line,20.058)],.217,6,true);
    // Bend around the end of Valve Floor into the east wall of the works.
    const v = ROW+5.381+i*.567, w = 9.4+i*.712, r = i?.24:.498;
    g.tube([V3(-10.304,v,w),V3(-9.829+i*.967,v,w),V3(-9.37+i*.967,v,w+.127),
      V3(-9.016+i*.967,v,w+.508),V3(-8.941+i*.967,v,w+1.573)],r,phone?7:10);
    g.hex(IRON).cyl(r*1.22,r*1.22,.195,phone?7:11,-8.941+i*.967,v,w+1.413,'z');
    g.hex(DARK).cyl(r*.74,r*.74,.042,9,-8.941+i*.967,v,w+1.613,'z');
    g.hex(BRASS).cyl(.243,.243,.131,7,edge,line,-6.935,'z');
  }
}

function kitchens(g: Geo, phone: boolean) {
  const n = phone ? 8 : 12, h = ROW+4.593;
  const main = -67.663;
  g.hex(RED).surf(S.paintedMetal).tube([V3(GAUGE.x,h,-15.131),V3(GAUGE.x,h,-12.917),
    V3(-69.754,h,-12.338),V3(-69.271,h,-12.13),V3(-68.593,h,-12.128),
    V3(-67.959,h,-11.915),V3(main,h,-11.124),V3(main,h,7.819),
    V3(-67.984,h,8.592),V3(-68.463,h,8.947),V3(-69.651,h,9.139),
    V3(-70.227,h,9.504),V3(-70.404,h,10.237),
    V3(-70.404,ROW+4.047,13.282),V3(-70.404,ROW+4.047,34.793),
    V3(-70.398,ROW+4.661,35.691),V3(-70.283,ROW+5.536,36.281),
    V3(-69.814,ROW+5.931,37.093),V3(-69.12,ROW+5.973,37.818),
    V3(-68.501,ROW+5.944,38.391),V3(-68.501,ROW+5.369,38.391)],.411,n);
  for (const z of [-9.137,-5.883,-1.869,2.913,6.874]) {
    g.at(main,h,z,-PI/2);
    collar(g,.411,phone,true);
    g.pop();
    g.hex(DARK).surf(S.bareMetal).box(2.943,.128,.319,-69.077,h-.438,z);
    g.hex(BRASS).box(.187,1.231,.141,-68.033,h-.316,z);
    g.hex(IRON).box(.237,.218,.343,-67.763,h-.484,z);
  }
  for(const z of [-7.682,-3.72,1.37,4.879]) {
    g.at(-67.236,ROW,z,-PI/2);
    // A house branch elbows under the sloping awning and down into
    // individual boilers. The fine pipes keep the steam baskets clear.
    g.hex(BRONZE).tube([V3(.382,4.584,.533),V3(.382,4.584,.087),
      V3(.382,4.349,-.183),V3(.382,3.223,-.183),V3(.372,2.975,-.093),
      V3(.372,2.871,.965)],.073,7);
    g.hex(BRASS).box(1.218,.564,.178,0,3.994,0);
    g.hex(DARK).box(1.175,.467,.142,0,4.017,-.047);
    for(let k=-3; k<=3; k++)
      g.hex(k%2?BRASS:BRONZE).box(.073,.49,.123,k*.137,4.014,-.111);
    g.color(1.432,.529,.112).surf(S.lacquer).box(1.022,.061,.207,0,3.755,-.073);
    g.pop();
  }
}

export function heatLamps(look: Look) {
  bridgeLamps(look);
  channelLamps(look);
  floodLamps(look);
  const lamp = (x:number,y:number,z:number,c:number[],power:number,radius=7) =>
    look.lamp({x,y,z,r:c[0],g:c[1],b:c[2],power,radius});
  for(const x of [-57.64,-48.66,-38.643,-28.629])
    lamp(x,rise(x)+.71,-15.178,WARM,27.41,8.1);
  lamp(-68.407,GAUGE.y+.91,GAUGE.z+1.781,WARM,9.6);
  for (const z of [-7.682,-3.72,1.37,4.879])
    lamp(-66.724,ROW+3.639,z,WARM,6.83,4.215);
  for(const z of [13.124,18.429,23.367,28.529,32.663])
    lamp(-69.412,ROW+3.674,z,EMBER,13.23,6.4);
  lamp(-65.763,ROW+2.331,26.918,[1,.836,.568],2.376,2.48);
  lamp(-9.723,ROW+4.871,10.271,BLUE,17.65);
}

export function heatNetwork(g: Geo, phone: boolean) {
  header(g,phone);
  dial(g,phone);
  branches(g,phone);
  kitchens(g,phone);
}

// Read from the same circuit as the valve puzzle. The city indicator
// keeps working after a branch is cut. The family spur has its own light.
export function dialAngle(seconds:number, heat:Pick<HeatState,'branch'>, surge:Pick<SurgeState,'phase'>) {
  const pressure = surge.phase==='active' ? .954 : surge.phase==='warning' ? .789 :
    heat.branch==='cut' ? .641 : heat.branch==='balanced' ? .486 : .549;
  const travel = pressure + .031*Math.sin(seconds*3.257) + .005*Math.sin(seconds*21.34);
  return (.5-travel)*DIAL_SWEEP;
}

export function indicator(material:T.Material) {
  const arm = new Geo();
  arm.hex(DARK).surf(S.bareMetal).box(.086,1.368,.036,0,.321,0);
  arm.hex(PLUM).box(.178,.447,.042,0,-.17,.031);
  arm.hex(BRASS).cyl(.153,.153,.052,13,0,0,.041,'z');
  arm.hex(DARK).cyl(.071,.071,.067,9,0,0,.067,'z');
  const needle = new T.Mesh(arm.build(),material);
  needle.name='Pipe Gate pressure indicator';
  needle.position.set(GAUGE.x+GAUGE.face+.069,GAUGE.y,GAUGE.z);
  needle.rotation.order='YXZ';
  needle.rotation.y=PI/2;
  return needle;
}
