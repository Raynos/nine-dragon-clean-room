// A two-string lift just east of the public hoist. Above the beam a boy
// turns the bowl onto a paddle. The white cuff in the dark window takes it.
import { HANDS, reserved, trainAt } from '../../../districts/kitchen-line/empty-stop-rail';
import type { Shape } from '../../../look/parts/shape';
import { BARE, BRASS, DARK, INOX, STEEL, WOOD, ball, can, dyed, wire } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { BASE, Cord, RISE, bowlAt } from './cord';
import { WINDOWS, mealFor } from './jobs';
import { site } from './places';
import { EMPTY } from './supper';
import { cord, guide, hot, iron, jade, punch, red, soot, white } from './ware';

// The original attendant faces north at (HANDS,278.03,-4.25).
// He works the T-bar with the near hand steady and the other sliding.
// Set the swivel beyond his right elbow so the pole misses his chest.
export const swivel={x:HANDS+.503,y:279.061,z:-4.594};

function winch(s: Shape) {
  // Bear on the steel bridge lip, the other end on the low parapet.
  for (const side of [-1, 1]) {
    const x = side * .19;
    s.box([x-.033,7.49,.23],[x+.033,7.63,.82], DARK);
    s.tube([[x,7.53,.16],[x,8.96,.106],[x-.014,9,.77]], .043, STEEL, 7);
    s.tube([[x,7.59,.69],[x,8.87,.12]], .025, STEEL, 6);
    s.tube([[x,-.56,0],[x,8.89,0]], .012, INOX, 5);
    s.tube([[x,-.62,.05],[x,-.48,-.41],[x,-.43,-.56]], .027, DARK, 6);
    s.tube([[x,-.53,-.012],[x,-.53,.198]], .046, STEEL, 7, true);
    s.box([x-.06,-.493,-.579],[x+.06,-.326,-.542], BRASS);
    s.tube([[x-.039,8.93,0],[x+.039,8.93,0]], .097, BRASS, 10, true);
    for (const end of [-1,1]) s.tube([[x+end*.039,8.93,0],[x+end*.047,8.93,0]], .11, DARK, 10, true);
    s.tube([[x,8.94,-.097],[x,-.162,-.097],[x,-.35,-.33]], .015, cord, 6);
  }
  s.box([-.238,8.872,.068],[.26,8.978,.141], red);
  s.at([swivel.x-BASE.x,swivel.y-BASE.y,swivel.z-BASE.z],0,()=>{
    for (const dx of [-.748,-.033]) {
      s.box([dx-.036,-.556,-.131],[dx+.036,-.097,-.064],STEEL);
      s.tube([[dx,-.384,-.098],[dx,-.089,.038]],.026,BRASS,6,true);
    }
    s.tube([[-.824,-.11,.042],[.028,-.11,.042],[.028,0,0]],.03,STEEL,7,true);
    s.tube([[-.79,-.11,.042],[-.634,-.11,.042]],.048,BARE,7,true);
    s.tube([[-.52,-.092,.042],[-.21,-.092,.042]],.048,red,7,true);
    s.tube([[-.395,-.075,-.054],[-.393,-.073,.126]],.031,WOOD,6,true);
    ball(s,[0,0,0],.065,BRASS,8);
  });
  s.box([-.246,-.48,-.347],[.586,-.413,-.214], WOOD, { top: BARE });
  s.tube([[.399,-.44,-.28],[.417,.41,-.26],[.23,.58,-.243]], .031, STEEL, 7);
  iron(s,[.4,.097,-.245], 1);
  wire(s, [.19,8.94,-.097],[.47,.176,-.27],.035,.01,cord);
  s.tube([[.48,.131,-.255],[.483,-.181,-.362],[.425,-.269,-.363],[.383,-.235,-.345],[.431,-.137,-.327]],.023,cord,6);
  s.tube([[.38,-.235,-.35],[.48,-.211,-.353]], .023, BARE, 6, true);
  s.box([.206,.242,-.323],[.57,.551,-.256], jade, { bevel:.013 });
  s.box([.22,.558,-.325],[.561,.592,-.218], BRASS);
  s.tube([[.139,-.414,-.235],[.382,-.408,-.24]], .068, red, 10, true);
}

const complexion = (far: boolean) => dyed(far ? [.5,.213,.093] : [.69,.329,.142]);
function passengers(s: Shape) {
  for (const far of [true, false]) {
    const skin=complexion(far), coat=far?jade:white;
    s.at([far ? .397 : -.397,0,far ? .7 : -2.064],far?0:180,()=>{
      for (const x of [-.104,.104]) {
        s.tube([[x,-.57,0],[x,-1.404,-.034]],.077,soot,7,true);
        s.box([x-.063,-1.418,-.11],[x+.063,-1.333,.114],DARK,{bevel:.021});
      }
      s.tube([[0,-.622,-.022],[0,-.308,-.038],[0,-.049,.004],[0,.074,.047]],.187,coat,10,true);
      s.tube([[0,.042,.062],[0,.183,.077]],.074,skin,7);
      ball(s,[0,.277,.1],.117,skin,10,1.21);
      ball(s,[0,.341,.054],.127,soot,9,.94);
      if(far) ball(s,[0,.402,-.045],.071,soot,8);
      else can(s,[0,.369,.078],.141,.045,jade,10);
      for(const x of [-.047,.047]) ball(s,[x,.28,.204],.013,soot,6,.68);
      s.tube([[0,.26,.193],[0,.237,.236]],.023,skin,6,true);
      s.tube([[-.124,.032,.02],[-.11,.175,.084],[-.095,.212,.083]],.091,coat,8,true);
      s.tube([[.126,.02,0],[.17,-.19,-.026],[.123,-.332,.122]],.071,coat,7,true);
      s.tube([[-.119,.106,.127],[0,.081,.185],[.115,.106,.127]],.028,far?white:red,7);
    });
  }
}

function cuff(s: Shape, far: boolean) {
  const skin = complexion(far), sign = far ? 1 : -1;
  // The hand rests palm up just below the rim. The reach stays under .64 m.
  const x = .29 * sign, side = far ? 1 : -1;
  s.tube([[x,.216,-.44*side],[.192*sign,.045,-.185*side],[.115*sign,-.086,-.079*side]],
    .081, far ? jade : white, 8, true);
  s.tube([[.151*sign,-.022,-.105*side],[.125*sign,-.073,-.086*side]], .089, far ? white : red, 8, true);
  s.tube([[.126*sign,-.079,-.077*side],[.047*sign,-.094,.03*side]], .04, skin, 8, true);
  for (let i=0; i<4; i++) {
    const z = (.054-.023*i)*side;
    s.tube([[.069*sign,-.089,z],[-.027*sign,-.087,z],[-.053*sign,-.072,z]], .012, skin, 5, true);
  }
  s.tube([[.081*sign,-.092,.027*side],[.098*sign,-.049,-.028*side],[.079*sign,-.031,-.057*side]], .015, skin, 5, true);
}

export function rig(street: Scenery): void {
  const tray = new Cord(), { hero } = street.o.game;
  street.onEnd(tray.hang(hero));
  const rail = () => trainAt(hero);
  const slip = () => {
    const t = street.life.read(WINDOWS);
    return t && !t.result ? mealFor(t.occurrence).window : 7;
  };
  const sealed = () => {
    const t = street.life.read(WINDOWS) ?? street.life.read(EMPTY);
    return t && !t.result && (t.step === 'call' || t.step === 'pass');
  };
  street.add(site, BASE, winch, { range: 31 }).name = 'kitchen/short cord';
  for (const [i, pane] of [4,7,9].entries()) street.add(site, BASE, s => punch(s,[.39,.394,-.331],i),
    { range:18, change: () => slip() === pane }).name = 'kitchen/window ' + pane;
  street.add(site, BASE, guide, {
    range: 27, change(g) { g.position.y = BASE.y + RISE * tray.up - .065; },
  }).name = 'kitchen/tray';
  street.add(site, BASE, s => {
    s.tube([[0,0,0],[.03,-.02,-.11],[.06,-.021,-.2],[0,.15,-.29],[-.05,.04,-.255]],.022,red,6);
    s.box([-.031,-.06,-.279],[.029,.15,-.243],white);
    s.box([-.031,.083,-.288],[.029,.118,-.277],red);
  }, { range: 22, change(g,t) {
    const train = rail();
    g.position.set(BASE.x+.41,BASE.y+.59,BASE.z-.22);
    g.rotation.z = (train?.open ?? 0)*1.2 + (train?.wash(BASE.x) ?? 0)*Math.sin(t*6)*.32;
  } }).name = 'kitchen/flag';
  street.add(site, BASE, hot, {
    range: 22, change(g) {
      if (!sealed() || reserved()) return false;
      g.position.copy(bowlAt(tray.up, tray.through));
    },
  }).name = 'kitchen/hot bowl';
  const handle = swivel;
  street.add(site,handle,s=>{
    s.tube([[0,0,0],[0,0,1]],.023,BARE,7,true);
    s.tube([[0,0,.025],[0,0,.105]],.031,red,7,true);
    s.tube([[0,0,.913],[0,0,.94]],.026,DARK,7,true);
  },{range:18,change(g) {
    if(!tray.lifting || !tray.through || reserved()) return false;
    const tip=bowlAt(1,Math.min(.546,tray.through));
    const x=tip.x-handle.x,y=tip.y-handle.y-.089,z=tip.z-handle.z;
    g.scale.z=Math.hypot(x,y,z);
    g.rotation.set(-Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z),0,'YXZ');
  }}).name='kitchen/paddle';
  street.add(site,handle,s=>{
    can(s,[0,-.095,0],.109,.027,WOOD,10,BRASS);
  },{range:18,change(g) {
    if(!tray.lifting || !tray.through || reserved()) return false;
    g.position.copy(bowlAt(1,Math.min(.546,tray.through)));
  }}).name='kitchen/paddle end';
  street.add(site, {x:HANDS,y:280.79,z:0}, passengers, {
    range:22, change:()=>!reserved() && rail()?.pane !== undefined,
  }).name='kitchen/through carriage';
  for (const far of [false, true]) street.add(site, BASE, s => cuff(s, far), {
    range: 22, change(g) {
      const a = rail()?.open ?? 0;
      if (a < .65 || reserved()) return false;
      const reach = Math.min(1,(a-.65)/.35);
      const z = bowlAt(tray.up, tray.through).z;
      const length = far ? Math.min(.61,Math.max(.31,z-.62)) : Math.min(.67,Math.max(.31,-2.148-z));
      g.scale.z = (.205+(length-.205)*reach)/.44;
      g.position.set(HANDS, 280.79, far ? .62+.44*g.scale.z : -2.148-.44*g.scale.z);
    },
  }).name = far ? 'kitchen/receiving hand' : 'kitchen/white sleeve';
}
