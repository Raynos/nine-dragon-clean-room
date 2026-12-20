// The rear of the inhabited gallery adjoins the high walk from the
// laundry to Kite Ledge. Read the backs and storeys off the actual homes.
import { Geo, S, V3, NX, PX, NY, PY, NZ } from '../look/geo';
import type { Look } from '../look';
import type { PlaceInput, HomeWall } from '../look/place';
import { rng, type Rng } from '../look/rng';
import { glass } from './workrooms';
import { SQUARE_Y } from '../ground/atlas';
import { PIGEON_ARCADE, STREET } from '../look/street-plan';

const DARK=0x202526, STEEL=0x738179, RUST=0x8c3625, JADE=0x275d51, CLAY=0x965536;
const ALLOY=0xb8a37d, IRON=0x444343, BLUE=0x315065, SILK=0xd7ba8c;
const BOTH=[-1,1], WRAP=NX|PX|NZ, UPRIGHT=NY|PY|NZ;

// Pipe access bolted to the blind end of the older block. The exhausts
// vent above the eaves of the kitchen, away from the windows next door.
function plant(g:Geo, h:number, phone:boolean) {
  g.hex(IRON).surf(S.corrugated).box(5.86,h,.154,0,h/2,.063,NZ);
  for(const d of BOTH) {
    g.hex(DARK).surf(S.paintedMetal).box(.661,h,.693,d*2.695,h/2,.327,NZ);
    g.hex(d===1?JADE:RUST).cyl(.164,.164,h,7,d*2.634,0,.764,'y',false);
    g.hex(STEEL).cyl(.062,.062,h,5,d*2.221,0,.489,'y',false);
    for(let i=0;i<7;i++)g.hex(ALLOY).box(.554,.154,.495,d*2.673,(i+.226)*h/7,.735,NZ);
  }
  for(let i=0;i<5;i++) {
    const y=(i+.88)*h/5.49;
    g.hex(DARK).surf(S.rubber).box(4.423,3.306,.192,0,y,.211,NZ);
    g.hex(STEEL).surf(S.bareMetal).box(4.366,.185,.677,0,y-1.603,.336,NZ);
    if(i%2===1) {
      g.hex(JADE).surf(S.paintedMetal).box(4.24,3.031,.112,0,y,.317,NZ);
      for(let j=-5;j<=5;j++)g.hex(j%2?IRON:DARK).box(3.9,.172,.191,0,y+j*.232,.411,WRAP);
      for(const d of BOTH)g.hex(ALLOY).box(.072,2.947,.079,d*1.329,y,.534,NZ);
    } else {
      const n=phone?12:20;
      g.hex(RUST).surf(S.paintedMetal).cyl(1.432,1.38,.326,n,0,y,.267,'z');
      g.hex(DARK).cyl(1.211,1.217,.062,n,0,y,.595,'z');
      for(let j=0;j<6;j++)g.at(0,y,.69,0,0,j*Math.PI/3+.416*i)
        .hex(STEEL).box(.338,.956,.054,.098,.631,0,NZ).pop();
      g.hex(RUST).cyl(.324,.284,.122,8,0,y,.713,'z');
      for(let j=-3;j<=3;j++)g.hex(IRON).box(2.411,.063,.059,0,y+j*.349,.885,WRAP);
      for(const d of BOTH)g.hex(IRON).box(.084,2.526,.44,d*1.233,y,.719,NZ);
      g.color(2.313,1.267,.539).surf(S.emissive).box(.094,1.073,.067,1.876,y,.319,NZ);
    }
  }
}

function grille(g:Geo,r:Rng,w:number,phone:boolean) {
  const n=phone?5:8, paint=r.pick([JADE,STEEL,IRON]);
  for(const y of [1.034,2.764]) {
    g.hex(paint).surf(S.paintedMetal).box(w,.078,.582,0,y,.279,NZ);
    g.hex(ALLOY).box(w,.046,.074,0,y+.03,.58,NZ);
  }
  for(let j=0;j<=n;j++)g.hex(paint).box(.042,1.711,.042,(j/n-.5)*(w-.081),1.908,.545,UPRIGHT);
  g.hex(IRON).box(w,.069,.081,0,1.59,.547,NZ);
  if(!phone || r.chance(.44))for(const d of BOTH) {
    g.hex(CLAY).surf(S.stone).box(.361,.274,.265,d*.619,1.214,.332,NZ);
    g.hex(r.pick([0x66763d,0x416c44,0x597948])).surf(S.foliage)
      .leaves(.232,d*.619,1.475,.334,phone?4:9,.184,1.19,r(),2);
  }
}

function shade(g:Geo,r:Rng,w:number) {
  const tint=r.pick([JADE,RUST,BLUE,CLAY]);
  g.hex(tint).surf(S.corrugated).at(0,2.874,.524,0,.214)
    .box(w,.094,1.114).pop();
  g.hex(SILK).surf(S.timber).box(w+.025,.123,.063,0,2.736,1.049,NZ);
  for(const d of BOTH)g.hex(IRON).surf(S.paintedMetal)
    .tube([V3(d*w*.393,2.183,.047),V3(d*w*.393,2.787,.927)],.035,4);
}

function balconies(g:Geo,w:HomeWall,phone:boolean) {
  const [x0,x1]=w.u, z=w.face.at-(w.back??2.8), h=(w.h??3.5)*w.rows.length;
  const west=w.seed===310, high=w.seed===312, r=rng(7*(w.seed??0));
  const count=west?5:high?13:7;
  const pitch=west?3.17:high?(x1-x0-.54)/count:3.2;
  const first=x1-(high?.27:west?.314:.8)-pitch/2;
  if(west) {
    g.at(x0+3.387,w.y0,z-.013,Math.PI);
    plant(g,h,phone);g.pop();
  }
  for(let k=high?0:1;k<w.rows.length;k++) {
    // Match the courses already painted onto the lower plaster by surface.ts.
    const y=w.y0+(high?w.h??3.5:3.5)*k;
    const rail=k%3===2;
    if(!high && rail) {
      const span=west?16.056:23.94, x=x1-span*.5-.043;
      g.hex(STEEL).surf(S.paintedMetal).box(span,.219,1.24,x,y+.137,z-.578);
      g.hex(DARK).box(span,.138,.16,x,y+.336,z-1.158);
      for(let j=0;j<=count*2;j++)g.hex(IRON).box(.063,1.131,.071,x+(j/(count*2)-.5)*(span-.094),y+.796,z-1.141,NY|PY);
      g.hex(JADE).box(span,1.004,.05,x,y+.778,z-1.096);
      g.hex(ALLOY).box(span,.066,.102,x,y+1.329,z-1.143);
    }
    for(let j=0;j<count;j++) {
      const x=first-j*pitch;
      // 5 YEARS RENT and the later broadcasts occupy the first level.
      if(!west && !high && k===1 && x>=-23 && x<=-15)continue;
      g.at(x,y,z-.014,Math.PI);
      const warm=r.chance(.358), tint=r.pick([JADE,IRON,BLUE,STEEL]);
      if(high) {
        g.hex(DARK).surf(S.paintedMetal).rectZ(-1.268,.715,1.268,2.683,.068);
        if(warm)g.color(1.163,.712,.319).surf(S.emissive);
        else g.hex(tint);
        g.rectZ(-1.076,.862,1.076,2.524,.093);
        g.hex(IRON).surf(S.paintedMetal).rectZ(-.048,.826,.048,2.602,.16);
        g.box(2.764,.141,.439,0,.797,.193,WRAP);
      } else {
        glass(g.at(0,.953,0),r,2.087,1.788,phone||k>3,warm,phone||k>3);g.pop();
        if(!rail && (j+2*k)%3===1)grille(g,r,2.315,phone);
        if((j+3*k)%5===0)shade(g,r,2.762);
        if(rail && r.chance(.617)) {
          const tint=r.pick([0xc4aa7b,0x983728,0x448074,0x894235,0x9eadad]);
          g.hex(tint).surf(S.cloth).box(.936,.823,.066,-.268,.973,1.242,NZ);
          g.hex(SILK).box(.939,.062,.092,-.268,.683,1.249,NZ);
        }
      }
      g.pop();
    }
  }
  for (const x of [x0+.226,x1-.218]) {
    g.hex(IRON).surf(S.paintedMetal).post(.203,h,.349,x,w.y0,z-.144);
    for (const y of [w.y0+.611,w.y0+h*.5,w.y0+h-.367])g.hex(STEEL).box(.341,.183,.556,x,y,z-.214);
  }
}

// On the other side of Covered Road these bays are the street-front
// towers, each backed by 2.6 m of wall centred 2.75 m from the kerb.
// Stop the first two storeys at the truss over Pigeon Walk. The near end
// sash and the third lit window look west, around the corner from here.
function towerBack(g:Geo,phone:boolean,east:boolean) {
  const a=PIGEON_ARCADE, x0=east?a.start:STREET.start, r=rng(east?3409:677);
  const floors=east?23:18, width=a.width*6;
  g.at(x0+width,SQUARE_Y+STREET.top,STREET.left-4.064,Math.PI);
  for(let i=0;i<6;i++) {
    const start=east&&i>=6-a.left?a.floors:0;
    const x=(i+.5)*a.width, paint=r.pick([IRON,STEEL,BLUE,JADE]);
    for(let k=start;k<floors;k++) {
      // The near corner abuts the existing return above the bounty wall.
      if(east && i===0 && k<=8) continue;
      const y=k*a.height, lamp=r();
      g.at(x,y,0);
      if(k<(phone?4:6)) {
        glass(g.at(0,.867,0),r,2.008,1.802,phone,lamp>.433,phone||k>=4);g.pop();
        if((k+i)%4===1)shade(g,r,2.478);
        if((i+k*2)%5===1)grille(g,r,2.246,phone);
      } else {
        // High up, two panes and a dark frame cost six triangles per bay.
        g.hex(DARK).surf(S.paintedMetal).rectZ(-1.121,.892,1.121,2.675,.073);
        for(const d of BOTH) {
          if(lamp>.631)g.color(1.285,.814,.343).surf(S.emissive);
          else if(lamp>.435)g.color(.292,.468,.524).surf(S.emissive);
          else g.hex(paint).surf(S.paintedMetal);
          const shift=d>0?.549:-.549;
          g.rectZ(shift-.486,.974,shift+.486,2.565,.103);
        }
        if(k%4===0)g.hex(STEEL).surf(S.paintedMetal).box(2.511,.125,.426,0,.833,.196,WRAP);
      }
      g.pop();
    }
  }
  for(let k=0;k<=floors;k++) {
    const l=east&&k<9?a.width:0, u=east&&k<a.floors?2*a.width:width;
    g.hex(k%3?STEEL:JADE).surf(S.paintedMetal)
      .box(u-l-.183,k%3?.128:.226,.381,(u+l)/2,k*a.height+.077,.146,NZ);
  }
  for(const i of [1,2,5]) {
    const base=(east&&i>=2?a.floors:0)*a.height, top=floors*a.height;
    const x=i*a.width+(i===1?.237:-.071);
    g.hex(i===1?RUST:IRON).surf(S.paintedMetal).cyl(.119,.119,top-base,6,x,base,.435,'y',false);
    for(let y=base+.51;y<top;y+=a.height*2)g.hex(ALLOY).box(.31,.151,.573,x,y,.278,NZ);
  }
  g.pop();
}

// Where two blocks meet behind the bounty wall, the laundry stairs face
// the end of each gallery. Pair the rainwater downpipes on the seam.
function returns(g:Geo,w:HomeWall,phone:boolean) {
  const x=w.face.at-(w.back??2.8)-.023;
  const high=w.seed===110, span=4.742, rise=w.h??3.5, r=rng(high?891:1181);
  g.at(x,w.y0,w.u[0]+span/2,-Math.PI/2);
  for(let j=0;j<w.rows.length;j++) {
    const y=rise*j;
    g.hex(STEEL).surf(S.paintedMetal).box(span,.164,.437,0,y+.103,.171,NZ);
    g.hex(JADE).box(span,.11,.41,0,y-.023,.164,NZ);
    glass(g.at(.346,y+.873,0),r,2.66,1.939,phone,r.chance(.42),phone||high);g.pop();
    if(j%3===2) { shade(g.at(.346,y,0),r,3.125);g.pop(); }
  }
  for(const d of BOTH) {
    const u=-1.648+d*.21;
    g.hex(d<0?RUST:IRON).surf(S.paintedMetal).cyl(.142,.142,w.rows.length*rise,7,u,0,.478,'y',false);
    for(let j=0;j<w.rows.length;j++)g.hex(ALLOY).box(.391,.102,.694,u,j*rise+.567,.311,NZ);
  }
  g.pop();
}

export function roofRun(g:Geo,look:Look,input:PlaceInput) {
  const phone=look.tier.name==='phone';
  towerBack(g,phone,false);
  towerBack(g,phone,true);
  for (const w of input.walls??[]) {
    if((w.seed??0)>=310 && (w.seed??0)<=312 && w.face.along==='x')balconies(g,w,phone);
    if((w.seed===108 || w.seed===110) && w.face.along==='z')returns(g,w,phone);
  }
  for(const x of [-48.31,-34.09,-9.12]) {
    const z=x< -27?-47.54:-45.826;
    g.hex(IRON).surf(S.paintedMetal).box(.114,1.326,.316,x,SQUARE_Y+13.77,z-.162);
    g.hex(STEEL).box(.149,.098,1.422,x,SQUARE_Y+14.363,z-.695);
    g.hex(JADE).cyl(.361,.106,.288,8,x,SQUARE_Y+13.994,z-1.289);
    g.color(2.1,1.382,.719).surf(S.emissive).cyl(.308,.311,.056,8,x,SQUARE_Y+13.957,z-1.289);
    look.lamp({x,y:SQUARE_Y+13.69,z:z-1.294,r:1,g:.754,b:.493,power:13,radius:6.841});
  }
}
