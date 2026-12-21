// Covered Road at walking height. The stair recesses and door jambs are
// the actual edges of the street plan. Keep these display cases, meter
// cupboards and closed shops entirely on their solid spans.
import { Geo, NZ, NY, NX, PX, PY, S, V3, xform } from './geo';
import type { Look } from './index';
import type { KitChunk } from './kit';
import { STREET } from './street-plan';
import { NOTICES } from './street-notices';
import { rng } from './rng';

type Kind = 'meters' | 'mail' | 'hardware' | 'cakes' | 'cobbler' | 'rice' | 'incense';
interface Bay {
  kind: Kind;
  out: 1 | -1;
  lo: number;
  hi: number;
  paint: number;
}
const jade = 0x296458, navy = 0x2d464e, oxblood = 0x772c21;
const brass = 0xb79155, seal = 0xad3822, iron = 0x443d37, shadow = 0x141918, bone = 0xe7d4a7;
const strips = NZ | NY | NX | PX, flat = strips | PY;
export const BAYS: readonly Bay[] = [
  { kind:'mail',     out:  1, lo:-111.78, hi:-109.38, paint:jade },
  { kind:'meters',   out:  1, lo:-69.99,  hi:-67.85,  paint:navy },
  { kind:'hardware', out:  1, lo:-67.76,  hi:-62.39,  paint:jade },
  { kind:'cakes',    out:  1, lo:-61.41,  hi:-56.34,  paint:oxblood },
  { kind:'mail',     out:  1, lo:-55.47,  hi:-52.25,  paint:navy },
  { kind:'cobbler',  out: -1, lo:-96.27,  hi:-92.27,  paint:oxblood },
  { kind:'meters',   out: -1, lo:-92.16,  hi:-89.05,  paint:jade },
  { kind:'rice',     out: -1, lo:-87.81,  hi:-84.78,  paint:jade },
  { kind:'mail',     out: -1, lo:-83.91,  hi:-79.22,  paint:oxblood },
  { kind:'meters',   out: -1, lo:-72.68,  hi:-70.39,  paint:navy },
  { kind:'incense',  out: -1, lo:-54.86,  hi:-52.29,  paint:oxblood },
];

// Printed slips overlap and tilt on their tacks. Light paper and red seals
// break up the dark rectangles without glowing like an interaction marker.
function bill(g:Geo, x:number, y:number, z:number, turn:number, phone:boolean) {
  g.at(x,y,z,0,0,turn);
  g.surf(S.paper).hex(bone).rectZ(-.113,-.15,.113,.15,0)
    .hex(seal).rectZ(-.081,.065,.081,.119,.002);
  if (!phone) {
    g.hex(iron);
    for(let i=0;i<4;i++)g.rectZ(.058-i*.044,-.071+(i%3)*.018,.071-i*.044,.037,.002);
    g.hex(seal).rectZ(-.084,-.126,-.041,-.088,.003);
  }
  g.pop();
}

function meters(g:Geo, w:number, paint:number, phone:boolean) {
  const n=w>2.6?4:3, a=(w-.32)/n;
  g.surf(S.concrete).hex(0x514b3b).box(w,1.26,.031,0,1.58,.021,NZ);
  g.surf(S.paintedMetal).hex(paint).box(w-.076,1.22,.024,0,1.58,.044,NZ);
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*a;
    g.surf(S.bareMetal).hex(iron).box(a-.054,.72,.054,x,1.655,.08,NZ)
      .hex(0x837666).box(a-.104,.68,.012,x,1.655,.109,flat);
    g.hex(0x26201b).rectZ(x-.134,1.568,x+.134,1.814,.117);
    g.hex(bone).rectZ(x-.11,1.674,x+.11,1.784,.118);
    g.surf(S.emissive).color(.14,.86,.42).rectZ(x-.11,1.593,x-.054,1.616,.118);
    g.surf(S.rubber).hex(0x211c17).cyl(.024,.024,1.3,5,x,0,.085,'y',false);
    if (!phone) {
      g.surf(S.paintedMetal).hex(i===1?seal:0x726957)
        .cyl(.018,.018,1.3,5,x+.071,0,.085,'y',false)
        .cyl(.025,.025,1.17,5,x,2,.085,'y',false);
      g.surf(S.rubber).hex(0x28231d).at(x,1.72,.12,0,0,.25-i*.16).box(.013,.079,.004,0,0,0,flat).pop();
      g.hex(brass).surf(S.bareMetal).box(.16,.037,.098,x,.47,.065,NZ);
    }
  }
  g.hex(0x74685b).surf(S.bareMetal).box(w+.08,.063,.149,0,2.245,.075,NZ);
  bill(g,w*.28,1.346,.121,.096,phone);
}

function mail(g:Geo,w:number,paint:number,phone:boolean) {
  const n=Math.floor((w-.24)/.435), step=(w-.24)/n;
  const r=rng(n*945);
  g.surf(S.tile).hex(0x877865).box(w,.71,.043,0,.36,.027,NZ);
  g.surf(S.bareMetal).hex(shadow).box(w-.14,1.37,.066,0,1.453,.041,NZ);
  for(let j=0;j<4;j++)for(let i=0;i<n;i++) {
    const u=step*(i-(n-1)/2), v=1.455+.329*(j-1.5);
    g.surf(S.paintedMetal).hex(r.chance(.1)?0x9a7752:paint)
      .box(step-.016,.311,.02,u,v,.084,phone?flat:NZ);
    g.hex(0x211c19).rectZ(u-.127,v+.051,u+.127,v+.077,.095);
    const letter=r.chance(.14);
    g.surf(S.paper).hex(letter?bone:0xd3b976);
    if (letter)g.at(u,v+.056,.099,0,-.21,r.range(-.14,.14)).rectZ(-.1,0,.1,.077,0).pop();
    else g.rectZ(u-.078,v-.062,u+.032,v-.017,.095);
    if(!phone) g.surf(S.bareMetal).hex(brass).cyl(.019,.019,.021,7,u+.125,v-.045,.095,'z');
  }
  g.hex(iron).surf(S.bareMetal).box(w,.067,.156,0,2.19,.078,NZ);
  if (w<4) for(let j=0;j<(w>3?3:1);j++) bill(g,w*-.345+j*.258,1.71+(j%2)*.067,.106,j*.052-.071,phone);
}

// A street-facing display, with the turnover shutter locked beside it.
// The little brass padlock and the steel shoe on the ground are deliberate.
function closed(g:Geo,w:number,paint:number,phone:boolean,posted:boolean) {
  g.surf(S.corrugated).hex(paint).box(w,2.63,.032,0,1.32,.029,NZ);
  const n=phone?13:23;
  g.surf(S.bareMetal).hex(0x42372b);
  for(let j=1;j<n;j++)g.box(w-.07,.025,.027,0,j*2.62/n,.059,strips);
  g.hex(iron).box(w,.151,.102,0,.095,.058,NZ);
  for(const k of [-1,1])g.surf(S.paintedMetal).hex(iron).box(.063,2.65,.112,k*(w/2-.032),1.325,.056,NZ);
  g.hex(0x736959).box(.098,.306,.04,0,.173,.116,NZ);
  g.hex(brass).surf(S.bareMetal).box(.126,.091,.044,0,.209,.143,NZ);
  if(!phone)g.hex(0x7e7560).tube([V3(-.039,.225,.143),V3(-.037,.301,.143),V3(.037,.301,.143),V3(.039,.225,.143)],.011,6);
  if (posted) return;
  bill(g,-.15,.924,.081,-.083,phone);
  if(w>1.55)bill(g,.035,1.04,.086,.115,phone);
}

// Brass fittings and a row of spanners on the pegboard.
// The next case has buns on wooden trays with red stamps.
function display(g:Geo,w:number,bakery:boolean,phone:boolean) {
  const timber=bakery?0x682f18:0x24504b;
  g.surf(S.tile).hex(bakery?0x9e7a53:0x566858).box(w,.75,.054,0,.377,.032,NZ);
  g.surf(S.timber).hex(bakery?0x4e2717:0x252c27).box(w,1.91,.022,0,1.69,.019,NZ);
  const n=bakery?6:7, dx=(w-.22)/n;
  for(let j=0;j<3;j++){
    const h=.804+j*.455;
    g.surf(S.timber).hex(timber).box(w,.05,.15,0,h,.08,NZ);
    g.surf(S.bareMetal).hex(brass).rectZ(-w/2,h,w/2,h+.017,.157);
    for(let i=0;i<n;i++){
      const u=dx*(i-(n-1)/2), variant=(i+2*j)%5;
      if(!bakery && j===2) {
        const top=h+.371;
        g.surf(S.bareMetal).hex(i%3===0?brass:0x989590);
        const a=.039+i*.005;
        g.cyl(a,a,.042,phone?6:10,u,top,.04,'z');
        g.hex(shadow).cyl(a*.52,a*.52,.012,6,u,top,.078,'z');
        g.hex(i%3===0?brass:0x989590).box(a*.87,.17+a,.024,u,h+.252,.055,NZ);
        g.hex(i%2===0?0x973628:0x655843).box(a*1.5,.124,.034,u,h+.102,.061,NZ);
      } else if (bakery && (j===0 || variant===2)) {
        g.surf(S.timber).hex(0xb26a33).box(dx-.028,.092,.12,u,h+.067,.076,NZ);
        for(const k of [-1,1]) {
          const x=u+k*dx*.206;
          g.surf(S.plaster).hex(variant===2?0xe7c397:0xe0a15d)
            .sphere(.095,x,h+.149,.084,phone?5:7,phone?3:5,.88,1,.63);
          if(!phone)g.hex(0x973221).surf(S.lacquer).sphere(.022,x,h+.221,.104,5,3,.61,1,.65);
        }
      } else {
        const high=.203+.036*variant;
        const pigment=bakery?[0x8f4330,0xb49552,0x905226,0x4c5b40,0x6c3525]:[0x76745b,0x326963,0x93835e,0x872d21,0x455354];
        g.at(u,h+.025,.02).surf(bakery?S.lacquer:S.paintedMetal).hex(pigment[variant])
          .box(dx*.68,high,.098,0,high*.5,.052,NZ)
          .hex(brass).box(dx*.72,.036,.106,0,high,.055,NZ);
        g.hex(bone).surf(S.paper).rectZ(-.054,high*.28,.054,high*.7,.104);
        if(!phone)g.hex(seal).rectZ(-.031,high*.46,.031,high*.58,.106);
        g.pop();
      }
    }
  }
  for(const k of [-.5,-.166,.166,.5]) {
    g.surf(S.timber).hex(timber).box(.065,1.91,.12,k*(w-.065),1.68,.103,NZ);
    g.surf(S.bareMetal).hex(brass).box(.053,.105,.006,k*(w-.065),1.282,.166,flat);
  }
  g.surf(S.paintedMetal).hex(iron).box(w,.16,.144,0,2.565,.077,NZ);
  g.surf(S.emissive).color(bakery?3.3:1.17,bakery?1.71:2.22,bakery ? .69 : 2.12)
    .box(w-.19,.046,.091,0,2.444,.105,NZ);
  g.surf(S.cloth);
  for(let i=0;i<9;i++) {
    const s=w/9,x=(i-4)*s;
    g.hex(i%2?timber:bakery?0xe0bc85:0xabb299).box(s-.004,.216,.038,x,2.298,.121,NZ);
  }
}

/** Keep ground-floor detail in the existing kit batches. These bays have
 * no new collision or simulated light source of their own. */
export function streetCases(look:Pick<Look,'sign'|'tier'>,chunk:KitChunk,g:Geo,Y:number){
  const phone=look.tier.name==='phone';
  for(const {kind,out,lo,hi,paint} of BAYS){
    const z=out>0?STREET.left:STREET.right,x=(lo+hi)/2,w=hi-lo,r=w/2,yaw=out===1?0:Math.PI;
    const sign=(id:string,a:number,y:number,h:number,depth=.145)=>{
      look.sign(chunk,id,xform(x+out*a,Y+y,z+out*depth,yaw),h,{depth:.021});
    };
    g.at(x,0,z,yaw);
    // Small silhouettes keep the same colour and placement from the
    // far stairs and under a slow connection. The print sits over them.
    if (out<0) for(const [,px,py,,size,ink] of NOTICES) {
      if(px<lo || px>hi) continue;
      g.at(x-px,py,kind==='mail' ? .116 : .081);
      g.surf(S.paper).hex(0x774937).rectZ(-.122*size,.016,.122*size,.408*size,-.004);
      g.hex(bone).rectZ(-.116*size,.028,.116*size,.395*size,-.003);
      g.hex(ink).rectZ(-.106*size,.307*size,.106*size,.392*size,-.002);
      for(const k of [-1,0,1])g.hex(ink).rectZ(-.078*size,.152*size+k*.037,.065*size,.165*size+k*.037,-.002);
      g.pop();
    }
    // Keep the fascia under the stair landing, not in the flight above it.
    const top=kind==='cobbler'?3.137:3.42;
    g.surf(S.plaster).hex(0x736859).box(w,top-.125,.024,0,top/2,.014,NZ);
    if(kind==='mail'||kind==='meters') {
      if(kind==='mail')mail(g,w-.1,paint,phone);
      else meters(g,w-.116,paint,phone);
      for(const k of [-1,1]){
        g.surf(S.bareMetal).hex(0x63503d).box(w-.07,.056,.072,0,2.91+k*.099,.062,strips);
        if(!phone)g.hex(iron).box(.076,.4,.101,k*(r-.24),2.91,.079,NZ);
      }
      if(kind==='meters')sign('gas',-r+.236,1.557,.66);
      else sign('poster-missing',r-.492,1.558,.46);
    } else {
      const shop=kind==='hardware'||kind==='cakes';
      const width=shop?w-1.38:0;
      if(shop){
        g.at(.69,0,0);display(g,width,kind==='cakes',phone);g.pop();
      }
      g.at(-width/2,0,0);closed(g,w-width,paint,phone,kind==='cobbler'||kind==='rice');g.pop();
      g.hex(iron).surf(S.bareMetal).box(w,top-2.63,.082,0,(top+2.63)/2,.055,NZ);
      g.hex(paint).surf(S.paintedMetal).box(w-.13,top-2.749,.025,0,(top+2.63)/2,.105,NZ);
      for(const k of [-1,1])g.surf(S.bareMetal).hex(brass).box(w-.12,.021,.024,0,k*((top-2.63)/2-.064)+(top+2.63)/2,.126,flat);
      if(kind==='incense'||kind==='cobbler'){
        sign(kind,-r+.374,1.77,1.07,.113);
        sign(kind==='cobbler'?'tolet':'poster-missing',.21,1.652,.47,.1);
      }else sign(kind,shop ? .39 : 0,(top+2.63)/2,.514);
    }
    for(const k of [-1,1])g.hex(iron).surf(S.bareMetal).box(.07,top,.106,k*(r-.035),top/2,.061,NZ);
    g.pop();
  }
}
