// One load in a carrier's hands, in metres. Its origin is the base of the load. The same
// parts turn up on a desk, on the way back and in the hands of the final recipient.
import type { Shape } from '../../look/parts/shape';
import { ball, can, cloth, p, plain, turned } from '../../look/things/make';
import type { Goods } from './timetable';

export const TEAL = plain([.035,.34,.29], { wet: .45 }), BLUE = plain([.058,.27,.85], { wet: .32 });
export const RED = plain([.75,.075,.028], { wet: .23 }), OCHRE = plain([.94,.49,.095]);
export const CLAY = plain([.84,.82,.66], { wet: .54 }), SLIP = plain([.95,.75,.42]);
export const BLACK = plain([.046,.033,.026]), WOOD = p('wood-planks',[.8,.54,.34],{ grime:.24, wet:.4 });
export const IRON = p('metal-green',[.53,.68,.64],{ metal:.86, wet:.45, grime:.2 });
export const BRASS = plain([.82,.48,.12],{ metal:.78, wet:.56 });
const TWINE = plain([.54,.32,.165]), COPPER = plain([.83,.28,.09], { metal:.58, wet:.7 });
export function bowl(s: Shape, high = 0, marked = true): void {
  turned(s, [0,high,0], [[.045,0],[.045,.02],[.089,.047],[.119,.107],[.121,.122],[.108,.127],[.108,.114],[.064,.042],[0,.036]], CLAY, 12);
  for (const h of marked ? [.095, .109] : [.109]) can(s,[0,high+h,0],h === .095 ? .118 : .123,.008,BLUE,12);
  can(s,[0,high+.12,0],.103,.002,OCHRE,12);
  for (const d of [-1,1]) ball(s,[.034*d,high+.125,.022],.024,TEAL,6,.22);
}

/** Three pigeonholes on the solid pier, a brass runner, and the numbered
 * chits turned towards the porter. The three blue rims are separate movers. */
export function hatch(s: Shape): void {
  s.box([-.65, .79, 0], [.65, 1.83, .04], IRON, { bevel: .012 });
  s.box([-.605, .937, .04], [.605, 1.574, .048], BLACK);
  s.box([-.707, .944, .04], [.707, 1.006, .318], WOOD, { bevel: .008 });
  s.box([-.703, .947, .309], [.703, .961, .323], BRASS);
  for (const x of [-.601, -.201, .201, .601])
    s.box([x - .021, 1.006, .04], [x + .021, 1.686, .133], TEAL, { bevel: .006 });
  for (const x of [-.56, .56]) {
    s.tube([[x, .756, .021], [x, .95, .29]], .019, IRON, 6);
    s.tube([[x, 1.45, .033], [x, 1.67, .246]], .016, BRASS, 6);
  }
  s.box([-.71, 1.673, .034], [.71, 1.721, .277], WOOD, { bevel: .007 });
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * .401;
    s.box([x - .181, 1.512 - k * .044, .113], [x + .181, 1.679, .118], k === 1 ? RED : TEAL);
    s.box([x - .063, 1.572, .118], [x + .063, 1.683, .123], SLIP);
    for (let i = 0; i <= k; i++) {
      const h = 1.62 + (i - k * .5) * .023;
      s.box([x - .034, h, .123], [x + .034, h + .011, .129], RED);
    }
    s.tube([[x - .172, 1.527 - k * .044, .123], [x + .169, 1.527 - k * .044, .123]], .009, OCHRE, 4);
  }
}
function ticket(s: Shape): void {
  s.box([-.066,.113,.124],[.066,.298,.133],SLIP);
  for (const x of [-.04,0,.04]) s.tube([[x,.265,.129],[x,.265,.137]],.013,BLACK,6,true);
  for (let i=0;i<3;i++) s.box([-.041,.147+i*.031,.133],[i===1?.018:.04,.156+i*.031,.136],RED);
}

export function reel(s: Shape, full: boolean): void {
  s.tube([[-.138,.124,0],[.138,.124,0]],.04,WOOD,9,true);
  for (const x of [-.106,.106]) {
    s.tube([[x-.014,.124,0],[x+.014,.124,0]],.123,TEAL,12,true);
    s.tube([[x-.02,.124,0],[x+.02,.124,0]],.058,BRASS,9,true);
  }
  for (let k=0;k<11;k++) {
    const x = -.088 + k*.016;
    s.tube([[x,.124,0],[x+.015,.124,0]],full?.097:.057,full?COPPER:SLIP,11,true);
  }
}

export function bracket(s: Shape, cracked = false): void {
  s.box([-.14,0,-.113],[.14,.032,.12],IRON,{bevel:.006});
  s.box([-.14,0,-.113],[-.102,.235,.12],IRON);
  for (const z of [-.086,.09]) {
    s.tube([[-.11,.196,z],[.086,.03,z]],.024,IRON,5,true);
    s.tube([[-.153,.142,z],[-.101,.142,z]],.022,BRASS,7,true);
  }
  // The two halves of the die meet at an angle on the underside.
  s.box([-.063,-.003,-.048],[.064,.002,.048],BRASS);
  for (const x of [-.034,.034]) s.tube([[x,-.005,-.033],[0,-.005,.028]],.008,BLACK,4);
  if (cracked) s.tube([[-.14,.23,.02],[-.146,.18,.036],[-.142,.156,.012],[-.144,.093,.041]],.008,BLACK,4);
}

export function load(s: Shape, id: Goods, back: boolean): void {
  switch (id) {
    case 'breakfast':
      s.box([-.16,0,-.141],[.16,.038,.141],WOOD,{bevel:.009});
      for (const x of [-.15,.15]) {
        s.box([x-.011,0,-.035],[x+.011,.336,.035],TEAL);
        s.tube([[x,.292,-.052],[x,.292,.052]],.013,BRASS,7,true);
      }
      s.tube([[-.15,.33,0],[.15,.33,0]],.018,TWINE,6);
      if (!back) for (let i=0;i<3;i++) bowl(s,.039+i*.062);
      ticket(s);
      break;
    case 'bedding':
      for (const z of [-.102,.102]) s.tube([[-.25,.045,z],[.25,.045,z]],.028,WOOD,6,true);
      for (let k=0;k<5;k++) s.box([-.227+k*.1,.038,-.112],[-.184+k*.1,.074,.112],WOOD);
      if (!back) s.tube([[-.238,.192,0],[.238,.192,0]],.122,CLAY,12,true);
      for (const x of [-.172,.134]) {
        s.tube([[x,back?.048:.191,0],[x+.038,back?.048:.191,0]],back?.047:.131,BLUE,10);
        if (!back) ball(s,[x+.015,.29,.081],.034,BLUE,6,.8);
      }
      break;
    case 'light':
      reel(s,!back); ticket(s);
      break;
    case 'materials':
      s.box([-.175,0,-.148],[.175,.04,.148],WOOD);
      for (const z of [-.14,.126]) s.box([-.17,.03,z],[.17,.1,z+.016],RED);
      s.at([0,.045,0],back?180:0,()=>bracket(s,back));
      break;
    case 'wind':
      for (let i=0;i<4;i++) s.box([-.28,i*.043,-.139],[.28-i*.017,i*.043+.042,.14],i%2?OCHRE:RED,{bevel:.01});
      for (const x of [-.198,.17]) s.box([x,-.005,-.144],[x+.026,.18,.144],back?TWINE:TEAL);
      clipped(s);
  }
}

/** The clipped shape is visible from the wrong side of the bridge as well. */
function clipped(s: Shape): void {
  s.tube([[-.08,.176,-.092],[.109,.176,-.092],[.109,.176,.015],[.033,.176,.092],[-.08,.176,.092],[-.08,.176,-.092]],.009,CLAY,4);
}

export function trolley(s: Shape): void {
  s.box([-.224,.241,-.211],[.224,.294,.25],WOOD);
  for (const d of [-1,1]) {
    const x=.202*d;
    s.tube([[x,.27,-.142],[x,.84,-.395],[x,.86,-.53]],.025,IRON,7);
    s.tube([[x-.029,.126,.03],[x+.029,.126,.03]],.123,BLACK,12,true);
    s.tube([[x-.034,.126,.03],[x+.034,.126,.03]],.08,IRON,9,true);
    s.tube([[x-.038,.126,.03],[x+.038,.126,.03]],.023,BRASS,7,true);
    s.tube([[x,.25,-.159],[x,.015,-.178]],.019,IRON,5);
  }
  s.tube([[-.208,.868,-.515],[.208,.868,-.515]],.024,WOOD,7,true);
  s.box([-.223,.282,.22],[.223,.335,.25],TEAL);
}

export function patch(s: Shape, kite: boolean): void {
  if (kite) {
    cloth(s, (u,v)=>[(u-.5)*1.45*(1-.98*Math.abs(2*v-1)),.72-1.53*v,.143*Math.sin(v*Math.PI)],8,9,RED,{ stripes: OCHRE });
    for (const d of [-1,1]) s.tube([[0,.72,0],[.67*d,0,.139],[0,-.81,0]],.018,TWINE,5);
    s.tube([[0,.72,.004],[0,0,.149],[0,-.81,.004],[.13,-1.23,.21],[-.14,-1.56,.43]],.013,TEAL,4);
    s.at([.11,.04,.174],0,()=>s.tube([[-.23,.24,0],[.18,.24,0],[.18,-.025,0],[.06,-.141,0],[-.23,-.141,0],[-.23,.24,0]],.027,CLAY,5));
  } else {
    // One corner is clipped. The other three have their own blue binding.
    cloth(s,(u,v)=>[(u-.5)*(3.32-.65*Math.max(0,3*v-2)),.3-.32*v-.21*Math.sin(Math.PI*u),2.2*v],14,9,OCHRE,{ stripes: RED });
    for (const x of [-1.64,1.64]) {
      s.tube([[x,.3,0],[x*.802,-.02,2.2]],.031,TEAL,5);
      s.tube([[x,.3,0],[x,-2.75,0]],.048,WOOD,6);
      s.tube([[x,-.58,0],[x*.802,-.02,2.2]],.034,WOOD,6);
    }
    s.tube([[-1.31,-.02,2.2],[0,-.23,2.2],[1.31,-.02,2.2]],.031,TEAL,5);
  }
}
