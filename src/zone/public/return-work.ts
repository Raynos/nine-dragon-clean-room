// On each bench the moving pieces are built about their own pivots. +z faces the customer.
import type { Group } from 'three/webgpu';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import type { Draw } from './props';
import type { Piece } from './shifts';

export type Make = (draw: Draw, at?: V3) => Group;
export type Move = (clock: number, hand: number, latched: number, turn: number) => void;
const cloth = (r: number, g: number, b: number): Paint => ({ scan: 'plain', tint: [r,g,b], grime: .18 });
const rice = cloth(.89,.73,.48), jade = cloth(.062,.45,.29), ink = cloth(.055,.145,.31);
const peel = cloth(.99,.26,.031), red = cloth(.68,.035,.028), gold = cloth(.91,.51,.094);
const brass = { ...P.brass, metal: .58 };

function trestle(s: Shape, w: number, h: number, tray = P.wood): void {
  for (const x of [w-.06,.06-w]) {
    for (const z of [-.16,.16]) s.tube([[x,0,z],[x,h,0]],.036,P.wood,6,true);
    s.box([x-.03,.21,-.14],[x+.03,.256,.14],P.red);
  }
  s.box([-w,h-.049,-.2],[w,h,.2],tray,{ bevel:.009 });
  s.tube([[-w+.06,.23,0],[w-.06,.23,0]],.031,P.wood,6);
  s.box([-w,h-.035,.199],[w,h-.018,.205],brass);
}

function heads(make: Make): Move {
  make(s => {
    trestle(s,.6,.88);
    for (let i = -1; i <= 1; i++) s.at([i * .36,.88,0],i * 11,() => {
      s.box([-.129,.083,-.101],[.129,.241,.107],i ? red : jade,{bevel:.03});
      s.box([-.116,.143,.09],[.116,.202,.159],gold,{bevel:.018});
      for (const k of [-1,1]) {
        const x = k*.076;
        s.tube([[x,.233,0],[k*.104,.315,-.03],[k*.098,.37,-.01]],.018,brass,6,true);
        s.tube([[x,.224,.051],[x,.224,.129]],.051,rice,10,true);
        s.tube([[x,.224,.129],[x,.224,.139]],.027,P.black,8,true);
        s.box([x-.014,.105,.122],[x+.014,.149,.147],rice);
        s.tube([[x,.108,.12],[k*.19,.14,.153],[k*.2,.176,.146]],.006,brass,5);
      }
      s.box([-.05,.229,-.064],[.05,.295,.058],jade,{bevel:.008});
      s.tube([[-.037,.271,.059],[.031,.271,.059]],.005,gold,5);
      s.tube([[0,.04,.12],[0,.134,.12]],.055,peel,9,true);
      s.tube([[0,.114,.13],[.025,.145,.133]],.007,jade,5);
    });
  });
  const jaws = make(s => {
    for (let i = -1; i <= 1; i++) s.at([i*.36,0,0],i * 11,() => {
      s.box([-.111,.005,-.062],[.111,.042,.173],red,{bevel:.012});
      for (const x of [-.084,.084]) s.box([x-.01,.033,.132],[x+.01,.071,.155],rice);
    });
  }, [0,.88,0]);
  return t => { jaws.rotation.x = -.045 * (1+Math.sin(t*2)); };
}
// The rail is the hinge. Both ties loop over its 28 mm radius. Pleats widen
// below a narrow waist, so the bottom can catch light when a cook lifts a corner.
function apron(s: Shape, i: number): void {
  const p = [cloth(.027,.07,.153), cloth(.034,.14,.101), cloth(.24,.028,.025)][i]!;
  const tape = cloth(.51,.362,.217), denim = cloth(.038,.086,.125);
  const cut = (x: number, y: number, pleat = 0): V3 => [x,y, .03+pleat];
  const face = (a: V3,b: V3,c: V3,d: V3,fabric: Paint) => {
    s.quad(a,b,c,d,fabric); s.quad(a,d,c,b,fabric);
  };
  for (const k of [-1,1]) {
    s.tube([[k*.066,-.187,.041],[k*.043,-.043,.037],[k*.031,.023,.029],
      [k*.031,.039,-.016],[k*.035,-.021,-.044],[k*.064,-.175,.017]],.009,tape,6);
    s.tube([[k*.066,-.184,.026],[k*.066,-.184,.048]],.011,brass,8,true);
  }
  face(cut(-.132,-.45),cut(.132,-.45),cut(.081,-.16),cut(-.081,-.16),p);
  s.tube([cut(-.08,-.16),cut(.08,-.16)],.006,tape,5);
  for (let n = 0; n < 6; n++) {
    const hem = (j: number) => cut(.049*(j-3), -.89-.01*i-.009*Math.sin(i+j), j%2 ? .021 : -.011);
    const seam = (j: number) => cut(.044*(j-3), -.45);
    face(hem(n),hem(n+1),seam(n+1),seam(n),p);
    s.tube([hem(n),hem(n+1)],.004,tape,5);
  }
  s.box([-.144,-.473,.013],[.144,-.443,.04],tape);
  s.box([-.076,-.724,.041],[.079,-.59,.053],i===2 ? denim : tape,{bevel:.005});
  const thread = i===2 ? rice : ink;
  s.tube([[-.033,-.655,.058],[-.02,-.696,.058],[.031,-.679,.058],[.031,-.616,.058]],.008,thread,5);
  for (let j=0;j<5;j++) {
    const x = -.065+.027*j;
    s.tube([[x,-.604,.057],[x+.016,-.604,.057]],.0025,thread,5);
  }
}

function till(make: Make, aprons: boolean): Move {
  make(s => {
    for (const x of [-.47,.47]) {
      s.box([x-.041,0,-.2],[x+.041,.05,.2],P.wood);
      s.tube([[x,.01,0],[x,1.41,0]],.026,P.iron,6,true);
      s.tube([[x,1.29,0],[x,1.38,0]],.032,brass,6);
    }
    s.tube([[-.52,1.32,0],[.52,1.32,0]],.028,P.wood,8,true);
    s.box([-.5,.191,-.14],[.5,.228,.15],P.planks);
    if (!aprons) {
      s.box([-.46,.42,-.09],[.46,1.28,-.025],P.red);
      for (let i = 0; i < 6; i++) {
        const x = i*.14-.35;
        s.box([x-.061,.69,-.022],[x+.061,1.225,.008],rice);
        for (let n = 0; n < 5; n++) s.box([x-.039,.834+n*.071,.008],[x+.013+.017*(n%2),.85+n*.071,.014],ink);
        s.tube([[x-.035,.805,.024],[x+.035,1.164,.024]],.009,red,6);
        s.tube([[x,.735,.008],[x,.735,.023]],.026,red,7,true);
      }
    }
  });
  const item = make(s => {
    if (aprons) for (let i = 0; i < 3; i++) s.at([(i-1)*.302,0,0],i*4-4,() => apron(s,i));
    else {
      s.tube([[-.341,0,.01],[.341,0,.01]],.058,rice,9,true);
      s.box([-.286,-.253,.037],[.286,.015,.051],rice);
      for (const x of [-.18,0,.18]) s.box([x-.047,-.145,.052],[x+.047,-.081,.058],red);
    }
  },[0,aprons ? 1.32 : .62,aprons ? 0 : .076]);
  return (t,h,latch) => { item.rotation.x = -.04-.1*latch - h*.43 - .027*Math.sin(t*1.67); };
}

function radio(make: Make, kind: Piece | undefined): Move {
  make(s => {
    trestle(s,.47,.82);
    s.box([-.4,.82,-.132],[.4,1.27,.043],P.black,{bevel:.019});
    s.box([-.366,.856,.04],[.366,1.239,.057],P.iron);
    for (let i = 0; i < 6; i++) s.box([-.29,.893+i*.048,.057],[-.146,.907+i*.048,.066],P.black);
    for (const x of [.052,.217]) s.tube([[x,.918,.064],[x,.918,.122]],.046,brass,10,true);
    s.tube([[-.41,.983,0],[-.457,.67,-.033],[-.232,.492,-.071],[.14,.79,-.112]],.014,P.black,6);
    if (kind === 'shared') {
      s.tube([[0,1.243,0],[0,1.618,0],[0,1.63,.12]],.02,brass,7,true);
    } else if (kind === 'bench' || kind === 'private') {
      s.box([-.14,.993,.056],[.315,1.207,.073],rice);
      if (kind === 'bench') {
        for (const x of [-.095,-.012]) s.box([x,1.046,.073],[x+.024,1.159,.081],ink);
        s.tube([[.073,1.101,.083],[.099,1.05,.083],[.212,1.05,.083],[.226,1.16,.083]],.014,red,6);
      } else {
        s.tube([[-.09,1.06,.09],[.098,1.06,.09],[.098,1.154,.09],[.26,1.154,.09]],.012,jade,6);
      }
    }
  });
  if (kind === 'shared') {
    const bell = make(s => {
      for (const [y,r] of [[-.198,.14],[-.169,.116],[-.103,.087],[-.049,.061]] as const)
        s.tube([[0,y,0],[0,y+.066,0]],r,brass,12,true);
      s.tube([[0,-.198,0],[0,-.232,0]],.036,P.black,8,true);
      s.tube([[0,-.222,0],[0,-.391,0]],.011,red,6,true);
      s.tube([[0,-.384,0],[0,-.44,0]],.033,gold,7,true);
    },[0,1.61,.12]);
    return (_,h,latch,t) => { bell.rotation.z = .06*latch + h*Math.sin(t*12.6)*.55; };
  }
  if (kind === 'loop') {
    const flags = [red,rice,jade].map((p,i) => make(s => {
      s.tube([[0,0,0],[0,.307,0]],.012,brass,5,true);
      s.box([-.067,.18,-.014],[.077,.33,.014],p,{bevel:.005});
      for (let n = 0; n <= i; n++) s.box([-.04+n*.033,.214,.014],[-.022+n*.033,.292,.022],P.black);
    },[(i-1)*.24,1.262,.012]));
    return (_,h,latch) => flags.forEach((a,i) => {
      a.rotation.x = -1.27 + (i===1 ? latch*1.235 + h*.24 : 0);
    });
  }
  if (kind === 'private' || kind === 'bench') {
    const hammer = make(s => {
      s.tube([[0,0,0],[0,.219,0]],.011,brass,6);
      s.tube([[-.037,.198,0],[.037,.198,0]],.028,red,8,true);
    },[0,.974,.137]);
    return (_,h,latch,t) => { hammer.rotation.z = .48 - latch*.65 + .91*h*Math.cos(6*Math.PI*t); };
  }
  return () => {};
}
function reserve(make: Make, wind: boolean): Move {
  const item = make(s => {
    if (wind) {
      s.tube([[0,0,-.097],[0,0,.03]],.039,brass,9,true);
      s.tube([[0,0,.024],[.171,0,.024]],.025,P.red,6,true);
      s.tube([[.169,0,0],[.169,0,.17]],.036,P.wood,8,true);
    } else for (let i = 0; i < 3; i++) s.at([i*.11,0,i*.011],4-i*5,() => {
      s.tube([[0,0,0],[0,.035,-.104]],.011,brass,6,true);
      s.box([-.052,-.23,-.01],[.055,-.024,.01],rice);
      s.box([-.052,-.061,.01],[.055,-.033,.018],ink);
      s.box([-.052,-.265,-.01],[i === 1 ? .014 : .034,-.226,.01],rice);
      s.box([-.011,-.034,-.024],[.011,.022,.02],red);
    });
  },[-.205,1.032,.169]);
  return (_,h,latch,t) => {
    if (wind) item.rotation.z = -Math.PI*2*t + latch*.7;
    else item.rotation.x = -.14 - .6*h - latch*.21;
  };
}
export function counter(make: Make, piece: Piece, beside: Piece | undefined): Move {
  switch (piece) {
    case 'eaves': return heads(make);
    case 'credit': case 'seconds': return till(make,piece === 'seconds');
    case 'winder': case 'tickets': {
      radio(make,beside)(0,0,0,1);
      return reserve(make,piece === 'winder');
    }
    default: return radio(make,piece);
  }
}
