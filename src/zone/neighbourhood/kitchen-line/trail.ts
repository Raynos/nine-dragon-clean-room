// The corner torn from the timetable fits over the same three bars on
// either roof. Even without steam the long bar always comes last.
import { TOPS } from '../../../districts/kitchen-line/plan';
import { ROOFS } from '../../../districts/kitchen-line/where';
import type { Shape } from '../../../look/parts/shape';
import { BARE, BRASS, DARK, INOX, STEEL, WOOD, can, cloth, worn } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { vapour } from './pier';
import { foot, site } from './places';
import { BLANK } from './timetable';
import { cord, jade, red, slip, soot, white } from './ware';

const pipe = { x: -172.56, y: TOPS.ceiling - 2.48, z: -5.46 };
const collar = { x: pipe.x, y: TOPS.low + .59, z: -6.24 };
const wall = foot(-175.96, -36.02), face = 71.565;

export function breath(t: number) {
  const a = t % 4.8;
  const puff = (start:number, duration:number) => Math.max(0, Math.min(1,
    (a-start)*9, (start+duration-a)*5));
  return puff(0,.49) + puff(.86,.49) + puff(1.72,1.57);
}

function bars(s:Shape) {
  s.box([-.153,-.086,-.011],[.153,.086,.011],slip);
  for (const [i,x] of [-.099,-.033,.038].entries()) {
    const to = x + (i === 2 ? .085 : .032);
    s.box([x,-.043,-.014],[to,.044,.014],red);
  }
  s.tube([[-.137,.065,0],[-.047,.065,0]],.014,white,4);
}

function riser(s:Shape) {
  const high = 272 - pipe.y;
  // The anchor points are the rib, wall and the iron underside of the
  // railway. Both elbows sit beyond the path of the south hook.
  s.tube([[-.7,2.68,-.92],[-.7,.82,-.92],[-.7,.53,-.69],[-.7,.53,-.18],[-.53,.53,0],[0,.53,0],
    [0,high-1.13,0],[0,high-.91,.156],[0,high-.91,.95],[0,high-.7,1.13],[0,high+.04,1.13]],.074,STEEL,9);
  for(const y of [.49,2.87,5.36,8.98,12.78,15.73,high-1.23]) {
    can(s,[0,y,0],.107,.072,DARK,8,BRASS);
    can(s,[0,y+.078,0],.089,.019,INOX,8);
    if(y>1 && y<16) s.box([-.042,y,-.62],[.042,y+.061,-.056],STEEL);
    for(const x of [-.118,.118]) s.tube([[x*.65,y+.04,0],[x,y+.04,.04]],.027,BRASS,5,true);
  }
  can(s,[0,high-.128,1.13],.185,.16,DARK,10,STEEL);
  for(const dx of [-.13,.13]) can(s,[dx,high-.151,1.13],.035,.03,BRASS,6);
  s.tube([[0,.36,0],[0,.56,0],[0,.56,.3],[0,.689,.358]],.066,BRASS,9,true);
  s.at([0,.36,.095],0,()=>bars(s));
  // A torn ticket is still caught on the hook on the fitting.
  s.tube([[-.12,.52,.015],[-.21,.52,.046],[-.22,.57,.05]],.019,BRASS,6);
  s.at([-.32,.39,.044],-12,()=> {
    s.box([-.13,-.128,-.011],[.13,.128,.011],slip);
    s.box([-.114,.014,-.015],[.07,.04,.015],soot);
    s.box([-.114,-.041,-.015],[.02,-.027,.015],red);
  });
}

function remains(s:Shape) {
  worn(s,[-.07,-.32,-.085],[.58,.223,-.011],WOOD,BARE,.014);
  for (const dx of [0,.5]) s.tube([[dx,.168,-.17],[dx,.168,.038]],.022,BRASS,6,true);
  s.box([-.04,-.253,-.011],[.544,.121,.003],slip);
  for(const dx of [.044,.159,.278,.41]) s.box([dx,-.25,.003],[dx+.005,.12,.005],BARE);
  for(const y of [.077,.031,-.051,-.156,-.198]) {
    for (const x of [.012,.184,.313,.446]) s.box([x,y,.003],[x+.048,y+.014,.008],soot);
  }
  s.at([.19,-.044,.023],0,()=>bars(s));
  s.tube([[-.02,.126,.016],[.541,.126,.016]],.011,jade,6);
}

export function trail(street:Scenery) {
  street.add(site,pipe,riser,{range:40}).name='kitchen/hissing joint';
  const flag={x:pipe.x-.14,y:pipe.y+.527,z:pipe.z+.046};
  street.add(site,flag,s=>{
    cloth(s,(u,v)=>[.091*u-.05+.018*Math.sin(5*v),-.312*v,.11*v+.04*Math.sin(v*4+u)],3,6,red,{stripes:cord});
  },{range:19,change(g,t){ g.rotation.x=-.12-.86*breath(t); }}).name='kitchen/tell-tale';
  vapour(street,[pipe.x,pipe.y+.661,pipe.z+.364],.27,1.6,[0],breath,23);
  vapour(street,[pipe.x,271.06,-4.58],.36,1.09,[0],t=>breath(t-.26),21);
  street.add(site,collar,s=>{
    s.box([-.159,-.085,-.022],[.159,.136,.15],DARK);
    s.tube([[0,.054,.067],[0,.243,.067],[0,.243,.764]],.028,BRASS,7,true);
    s.box([-.062,.182,-.036],[.062,.26,.038],BRASS);
  },{range:21}).name='kitchen/roof clamp';
  street.add(site,{...collar,y:collar.y+.197,z:collar.z-.051},s=>{
    s.at([0,-.073,0],180,()=>bars(s));
  },{range:17,change(g,t){
    const q=street.life.read(BLANK), turned=q && q.step !== 'high';
    g.rotation.x=turned ? .82 : .17+.23*breath(t-.26);
  }}).name='kitchen/torn corner';
  const [x,z]=ROOFS[2];
  street.add(site,{x:x-1.43,y:TOPS.low+.67,z:z-1.036},s=>{
    s.tube([[0,0,.122],[-.114,0,0],[-.081,.13,.039],[.157,.13,.094]],.014,cord,6);
    s.at([-.055,0,-.021],204,()=>bars(s));
  },{range:18}).name='kitchen/other half';
  const pin={...wall,y:wall.y+1.39};
  street.add(site,pin,remains,{face,range:19}).name='kitchen/timetable';
  street.add(site,pin,s=>{
    s.box([-.462,-.26,-.016],[0,.124,.003],slip);
    s.at([-.211,-.027,-.01],0,()=>bars(s));
    s.box([-.431,.082,-.024],[-.074,.097,.011],jade);
    s.box([-.431,-.181,-.024],[-.136,-.163,.011],red);
  },{face,range:17,change(g,t){
    const q=street.life.read(BLANK);
    const opened=q?.result==='won' ? Math.min(1,Math.max(0,t-q.updated)*1.57) : 0;
    g.rotation.y=face*Math.PI/180+2.95*(1-opened)+.08;
  }}).name='kitchen/invitation';
}
