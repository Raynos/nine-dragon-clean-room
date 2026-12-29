// A visitor can work the shop's hardware. The carried thing moves with the hinge or line.
import type { Game, Mark } from '../../../pages/one/types';
import { P, type Paint } from '../../look/hall/paints';
import { Props } from '../stories/props';
import type { Delivery } from './shifts';
import { counter, type Make, type Move } from './return-work';

const felt: Paint = { scan:'plain', tint:[.103,.277,.216], grime:.26 };
const linen: Paint = { scan:'plain', tint:[.84,.69,.49], grime:.21 };
const cotton: Paint = { scan:'plain', tint:[.07,.184,.34] };
const red: Paint = { scan:'plain', tint:[.79,.128,.08] };
const brass: Paint = { ...P.brass, metal:.5 };

function trolley(make: Make, pot: boolean, late: boolean): Move {
  make(s => {
    for (const x of [-.318,.318]) for (const z of [-.144,.144]) {
      s.tube([[x-.028,.084,z],[x+.028,.084,z]],.084,P.black,10,true);
      s.tube([[x-.031,.084,z],[x+.031,.084,z]],.037,brass,8,true);
      s.tube([[x,.084,z],[x,.787,z]],.025,P.iron,7);
    }
    s.tube([[-.319,.74,-.15],[-.319,.988,-.213],[.319,.988,-.213],[.319,.74,-.15]],.024,brass,6,true);
    for (const y of [.217,.733]) {
      s.box([-.37,y,-.193],[.37,y+.047,.193],P.planks,{bevel:.006});
      s.box([-.351,y+.047,-.178],[.351,y+.065,.178],pot ? P.iron : felt);
    }
    if (pot) {
      s.tube([[0,.79,0],[0,1.057,0]],.181,P.iron,14,true);
      s.tube([[0,1.029,0],[0,1.065,0]],.19,brass,14,true);
      if (late) s.tube([[0,1.062,0],[0,1.067,0]],.165,{...linen,tint:[.57,.275,.08],wet:1},14,true);
      for (const k of [-1,1]) {
        s.tube([[k*.136,1.01,.053],[k*.26,1.03,0],[k*.136,1.01,-.053]],.015,brass,6);
        for (let i=0;i<5;i++) s.tube([[k*.16,.28+i*.038,.022],[k*.16,.339+i*.038,.022]],.104,linen,9,true);
      }
      if (!late) {
        s.box([-.11,.518,.182],[.11,.777,.196],linen);
        for (let i=0;i<6;i++) s.box([-.085+i*.029,.592,.197],[-.071+i*.029,.732,.205],red);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        s.box([-.26,.801+i*.06,-.142],[.048,.86+i*.06,.139],i===1 ? cotton : felt,{bevel:.014});
        s.tube([[.125,.824+i*.043,0],[.252,.824+i*.043,0]],.044,linen,9,true);
      }
      s.tube([[-.251,.287,.013],[.262,.287,.013]],.093,felt,9,true);
    }
  });
  if (pot) {
    const lid = make(s => {
      s.tube([[0,0,.18],[0,.038,.18]],.195,P.iron,14,true);
      s.tube([[-.07,.024,.18],[-.053,.095,.18],[.053,.095,.18],[.07,.024,.18]],.017,brass,6);
      if (!late) s.tube([[0,.036,-.011],[0,.077,.356]],.013,red,6);
    }, [0,1.068,-.18]);
    return (_,h) => { lid.rotation.x = late ? -.67 - .5*h : -.038*h; };
  }
  const brake = make(s => {
    s.tube([[0,0,0],[0,-.12,.048]],.019,brass,7);
    s.box([-.078,-.153,.016],[.078,-.095,.128],felt,{bevel:.009});
  },[.314,.164,.162]);
  return (_,h,latch) => { brake.rotation.x = -1.03*(1-latch) - .26*h; };
}
function seam(make: Make): Move {
  make(s => {
    s.box([-.435,0,-.275],[.432,.052,.128],cotton,{bevel:.009});
    for (const x of [-.35,.35]) {
      s.tube([[x,.052,-.18],[x,.13,-.18]],.073,P.iron,9,true);
      s.tube([[x,.13,-.18],[x,.16,-.18]],.045,brass,9,true);
    }
    s.tube([[-.392,.052,.127],[.392,.052,.127]],.017,red,6,true);
  });
  const flap = make(s => {
    s.box([-.382,0,0],[.382,.017,.28],linen,{bevel:.005});
    s.tube([[-.388,.023,.256],[.388,.023,.256]],.021,red,6,true);
    for (let i=0; i<8; i++) {
      const x = -.34+i*.09;
      s.tube([[x,.022,.075],[x+.052,.025,.127],[x+.085,.024,.075]],.008,cotton,5);
    }
  },[0,.061,-.051]);
  return (t,h,latch) => { flap.rotation.x = -.17 - .085*Math.sin(t*2.9) - latch*.12 - .77*h; };
}
function kite(make: Make): Move {
  make(s => {
    s.box([-.197,0,-.152],[.197,.086,.152],P.wood);
    for (const x of [-.135,.135]) {
      s.tube([[x,.08,0],[x,1.15,0]],.035,P.red,7,true);
      s.tube([[x,1,0],[x,1.08,0]],.041,brass,7,true);
    }
    s.tube([[-.211,.985,0],[.211,.985,0]],.074,brass,8,true);
    s.tube([[-.116,.985,0],[.116,.985,0]],.113,linen,11,true);
  });
  const line = make(s => {
    for (const x of [-.078,.078]) s.tube([[x,0,0],[x,1,0]],.007,linen,5,true);
  },[0,1.02,0]);
  const head = make(s => {
    const A = [-.425,.245,0] as const, B = [0,-.315,.046] as const, C = [.425,.245,0] as const, D = [0,.584,.034] as const;
    s.quad(A,B,C,D,cotton); s.quad(A,D,C,B,cotton);
    s.tube([A,[0,.25,.061],C],.012,linen,5,true);
    s.tube([B,[0,.25,.061],D],.018,red,6,true);
    for (const k of [-1,1]) {
      s.tube([[k*.08,-.51,.061],[k*.08,0,0],[k*.24,.26,.041]],.012,linen,5,true);
      s.tube([[k*.22,.105,.052],[k*.22,.101,.12]],.033,brass,8,true);
    }
    s.box([-.164,-.652,-.025],[.164,-.467,.12],red,{bevel:.018});
    s.box([-.021,-.652,-.028],[.021,-.466,.123],linen);
  });
  return (t,h,latch) => {
    const turn = .086*Math.sin(1.4*t)+.027*Math.sin(2.7*t);
    const length = 1.08 + 1.36*latch + .51*h + .024*Math.sin(2.2*t);
    line.rotation.z = turn; line.scale.y = length;
    head.rotation.z = turn;
    head.position.set(-Math.sin(turn)*length,1.02+Math.cos(turn)*length,0);
  };
}
export function arrange(game: Game, stand: Mark, d: Delivery) {
  const p = new Props(game), group = p.group;
  group.name = 'return/' + d.piece;
  group.position.set(stand.at.x,stand.at.y,stand.at.z); group.rotation.y = stand.facing;
  const make: Make = (draw,[x,y,z] = [0,0,0]) => {
    const g = p.add(draw,{x,y,z}); g.visible = true; return g;
  };
  let ended = false, elapsed = 0, age = 2, used = d.seen, latch = d.seen ? 1 : 0;
  try {
    const move = d.piece === 'table' || d.piece === 'pad' ? trolley(make,d.piece === 'table', d.late)
      : d.piece === 'pair' ? kite(make) : d.piece === 'edge' ? seam(make) : counter(make,d.piece,d.beside);
    const tick = (dt: number) => {
      elapsed += dt; age += dt;
      if (used) latch = Math.min(1,latch+dt/.94);
      const t = Math.min(1,age/1.6), h = t < 1 ? Math.sin(Math.PI*t) : 0;
      move(elapsed,h,latch*latch*(3-2*latch),t);
    };
    tick(0);
    void p.readies().catch((e: unknown) => { if (!ended) console.warn('Street counter',e); });
    return {
      tick,
      turn() { used = true; age = 0; },
      stop() { ended = true; p.stop(); },
    };
  } catch (error) { p.stop(); throw error; }
}
