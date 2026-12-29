// A spare set, beside the live tuning set. The two short dents and the returned
// end of the paper can also be read in the brass scale with the sound off.
import type { Shape, V3 } from '../../../look/parts/shape';
import { BLACK, BRASS, ENAMEL, WOOD, painted, plain, wire } from '../../../look/things/make';
import { TURN } from '../../../districts/hum-street/where';
import type { Scenery } from '../scenery';
import { at } from './stops';
import { FAN } from './voice';

export const district = 'hum-street', face = TURN;
export const copper = plain([.812, .303, .062], { metal: .81, wet: .73 });
export const lacquer = painted([.037, .194, .173], { wet: .85 });
export const red = plain([.801, .047, .013], { wet: .8 }), paper = plain([.97, .79, .44]);
export const ink = plain([.014, .025, .069]), pin = plain([.88, .74, .423], { wet:.8, metal:.72 });

/** Seconds of the city clock. A visit midway into a reply sees the same bend.
 * Return to the first mark on spring tension, with a long rest between replies. */
export function bend(t: number): number {
  const n = t % 8;
  if (n < .32) return .49 * Math.sin(Math.PI*n/.32);
  if (n < .5) return 0;
  if (n < .85) return .52 * Math.sin(Math.PI*(n-.5)/.35);
  if (n < 1.08 || n > 2.9) return 0;
  return Math.min(1, (n-1.08)*3, (2.9-n)*2.5);
}

function marks(s: Shape, z: number): void {
  for (const x of [-.10, -.04]) s.tube([[x,.075,z],[x,.075,z+.009]],.017,ink,7,true);
  s.tube([[.026,.065,z],[.095,.065,z],[.116,.081,z],[.116,.104,z],[.092,.109,z]], .011,red,5);
}

function gauge(s: Shape): void {
  // The bottom jaws clamp the left end of the existing .95 m counter.
  s.box([-.052,-.455,-.178],[.265,-.417,.009],BRASS);
  s.box([-.039,-.42,-.096],[.043,-.123,-.031],lacquer);
  s.tube([[0,0,-.105],[0,0,-.015]],.21,lacquer,22,true);
  s.tube([[0,0,-.017],[0,0,.007]],.195,pin,22,true);
  s.tube([[0,0,.006],[0,0,.013]],.176,ENAMEL,22,true);
  for (let i=-5;i<=5;i++) {
    const a = i*.19, mark = (r:number):V3 => [r*Math.sin(a),r*Math.cos(a)-.072,.017];
    s.tube([mark(i % 5 === 0 ? .171 : .194),mark(.213)],.006, i===5?red:ink,4);
  }
  s.at([0,-.073,0],0,()=>marks(s,.019));
  s.tube([[0,-.072,.02],[0,-.072,.069]],.032,BRASS,10,true);
  for (const x of [-.12,.12]) s.tube([[x,-.125,.009],[x,-.125,.028]],.013,ink,6,true);
}

function paperLeaf(s: Shape): void {
  // The crossbar is the pivot. A repaired edge, the two dots and one curled tail.
  s.tube([[-.079,0,0],[.079,0,0]],.019,BRASS,8,true);
  s.box([-.064,-.336,-.005],[.069,.004,.005],paper);
  s.box([.045,-.297,.005],[.058,-.008,.013],red);
  for (const y of [-.076,-.157]) s.tube([[0,y,.004],[0,y,.012]],.023,ink,8,true);
  s.box([-.064,-.372,.002],[.069,-.33,.045],paper);
  s.box([-.064,-.368,.041],[.069,-.305,.054],red);
}

export function testSet(street: Scenery, fixed: (s: Shape) => void): void {
  const phase = (now: number) => {
    const hand = street.hand(FAN);
    return hand?.tool.kind === 'bell' ? hand.fraction : bend(now);
  };
  // Work in deck coordinates. Nothing on the test set touches the playable
  // radio at 4.66 m, or the repair stool at 3.6 m.
  street.add(district, at(0,0), s => {
    fixed(s);
    s.box([2.362,.54,.014],[2.739,.859,.094],lacquer,{bevel:.015});
    s.box([2.409,.581,.092],[2.692,.796,.109],BLACK);
    for (const x of [2.433,2.67]) for (const y of [.61,.763]) s.tube([[x,y,.106],[x,y,.131]],.013,pin,6,true);
    wire(s,[2.54,1.063,-.211],[2.841,.995,.118],.041,.012,BLACK);
    s.tube([[2.841,.995,.118],[2.855,.742,.134],[2.822,.684,.195]],.013,BLACK,6);
    s.tube([[2.822,.684,.153],[2.822,.684,.208]],.031,BRASS,8,true);
    // From the ceiling mount across the top of the idling bent blade.
    s.tube([[7.9,3.118,-.74],[7.9,3.045,-.183],[7.519,3.045,-.114],[7.519,2.494,-.114],
      [7.803,2.494,.036],[7.825,2.396,.076]],.017,BRASS,6);
    s.tube([[7.725,2.397,.078],[7.958,2.397,.078]],.021,lacquer,8,true);
    s.at([7.36,1.407,.018],0,()=>gauge(s));
    wire(s,[7.36,1.582,-.06],[7.519,2.596,-.129],.079,.012,copper);
    // Three real ties over head height. Only the wire end by the pickup swings.
    for (const dx of [0,.047]) {
      wire(s,[7.52+dx,2.958,-.085],[10.4+dx,2.888,.2],.16,.012,dx?ink:copper);
      wire(s,[10.4+dx,2.888,.2],[10.4+dx,2.787,3.559],.193,.012,dx?ink:copper);
      s.tube([[10.4+dx,2.787,3.559],[10.4+dx,1.79,3.559],[11.317+dx,1.608,3.558]],.013,dx?ink:copper,5);
    }
    for(const x of [10.4,11.33]) {
      s.box([x-.036,.38,3.531],[x+.036,1.847,3.583],lacquer);
      for (const y of [.56,1.05,1.776]) s.box([x-.06,y,3.52],[x+.058,y+.034,3.608],BRASS);
    }
  },{face,range:38}).name='apprentice circuit';

  street.add(district,at(2.822,.197,.684),s=>{
    s.tube([[0,0,0],[-.142,0,0]],.017,ink,6);
    s.box([-.323,-.06,-.051],[-.131,.062,.008],red,{bevel:.015});
    s.box([-.306,-.041,.007],[-.163,.045,.017],ENAMEL);
    for(const x of [-.263,-.206]) s.box([x-.009,-.012,-.103],[x+.011,.012,-.047],BRASS);
  },{face,range:17,change(g,t){
    const state=street.life.read(FAN);
    const released=state && state.step!=='plug';
    const down=released ? (state.step==='vane'? Math.min(1,(t-state.updated)*4):1):0;
    // Turn out from the socket before letting the cable hang.
    g.rotation.y=face*Math.PI/180+.58*down;
    g.rotation.z=down*1.38;
  }}).name='spare plug';
  street.add(district,at(7.825,.078,2.396),paperLeaf,{face,range:26,change(g,t){
    g.rotation.x=-.08-phase(t)*1.25-.037*Math.sin(t*27);
  }}).name='fan paper';
  street.add(district,at(7.36,.059,1.335),s=>{
    s.tube([[0,-.054,0],[0,.193,0]],.012,red,5,true);
    s.box([-.023,-.067,-.008],[.024,-.022,.01],ink);
  },{face,range:17,change(g,t){g.rotation.z=.92-1.84*phase(t);}}).name='fan pointer';
}

export function pickup(street: Scenery): void {
  const railZ=at(11.65,0).z;
  street.add(district,at(11.65,3.557,1.34),s=>{
    s.box([-.368,-.232,-.022],[.367,.263,.043],WOOD,{bevel:.024});
    s.box([-.335,-.197,-.034],[.328,.219,-.021],lacquer,{bevel:.011});
    s.tube([[-.295,-.068,-.095],[.295,-.068,-.095]],.021,BRASS,8,true);
    for(const x of [-.124,0,.124]){
      s.tube([[x,.057,-.03],[x,.057,-.067]],.033,x?ENAMEL:red,10,true);
      s.tube([[x,.124,-.03],[x,.124,-.067]],.019,BRASS,7,true);
    }
    for(const x of [-.306,.306])s.box([x-.029,-.524,-.035],[x+.031,.207,.049],BRASS);
    for(const side of [-1,1]) s.tube([[side*.294,-.068,-.095],[side*.294,-.068,-.03]],.032,BRASS,8,true);
  },{face}).name='rail gauge';
  street.add(district,at(11.65,3.462,1.272),s=>{
    s.box([-.041,-.062,-.039],[.042,.058,.041],red,{bevel:.012});
    s.tube([[0,0,-.113],[0,0,-.039]],.029,ENAMEL,8,true);
    s.tube([[0,.028,0],[0,.107,0]],.018,ink,4);
  },{face,range:24,change(g){
    const q=street.life.read(FAN), hand=street.hand(FAN);
    const slot=hand?.tool.kind==='dial' ? hand.value : q?.step==='rib'||q?.step==='pair'?1:0;
    g.position.z=railZ+(slot-1)*.124;
  }}).name='sliding pickup';
  street.add(district,at(11.335,3.555,1.608),s=>{
    s.tube([[0,0,0],[.085,.027,-.04],[.196,-.067,-.06],[.217,-.131,-.096],[.139,-.156,-.105],[.117,-.098,-.096]],.012,copper,7);
    s.tube([[.185,-.144,-.105],[.123,-.156,-.105]],.021,red,7,true);
  },{face,range:22,change(g,t){
    const q=street.life.read(FAN);
    g.rotation.z=q?.step==='rib'||q?.step==='pair'?0:-.29*phaseAt(t);
  }}).name='swinging lead';
}

function phaseAt(t:number): number { return bend(t)+.14*Math.sin(t*10); }
