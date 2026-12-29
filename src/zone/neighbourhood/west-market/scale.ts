import type { Group } from 'three/webgpu';
import { east } from '../../../districts/west-market/where';
import { BRASS, WOOD, can, plain, turned } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { weighing } from './grips';
import { basket, blue, dark, ink, lead, pale, red, rice, table } from './reed';
import { pull } from './pull';
import { instruments } from './stops';

const market = 'west-market';
const iron = plain([.038,.029,.034], { wet: .76 });
const scrub = plain([.078,.076,.089], { wet: 1 });

/** Positive tilt lowers the empty pan. The sliding weight and the engraved
 * scale occupy the same range of travel, 77 mm per cut. */
export function balance(step: string | undefined, now: number, fraction?: number) {
  const right = step === 'long' || step === 'wrap';
  const idle = !step || step === 'left';
  const aim = idle || step === 'short' || step === 'right' ? 2 : right ? 5 : 3;
  const k = now % 8;
  const stone = idle && k >= 3.1 && k < 7;
  const tick = fraction !== undefined ? fraction * 6
    : step === 'short' ? 4 : step === 'right' || step === 'long' ? 2 : step === 'wrap' ? 5 : 3;
  const tilt = idle ? (stone ? .004 : -.143) : (aim - tick) * .064;
  return { right, stone, x: .151 + tick * .077, tilt };
}

export function scale(street: Scenery): void {
  const at = instruments.beam, face = east(.24), yaw = face * Math.PI / 180;
  const pivot = { ...at, y: at.y + 1.34 };
  const read = () => street.life.read(BASKET);
  const posted = () => {
    const r = read();
    return r?.choice === 'public' || (!r?.result && r?.load === 'brass');
  };
  let state = balance(undefined, 0);
  let phase=0;
  street.each(time => {
    const r = read();
    phase=weighing(street,time);
    const held = r && (r.step === 'short' || r.step === 'long') ? street.hand(BASKET) : null;
    state = balance(r?.result ? 'done' : r?.step, phase, held?.fraction);
  });

  street.add(market, at, s => {
    // A worn foot on the scale side. The ring of darker paving runs under
    // the crossbar, where water runs off the scrubbed basket every evening.
    for (let i = 0; i < 6; i++) {
      const x = -.66 + .16*i, z = i % 3 * .039;
      s.box([x,-.006,z-.174],[x+.159,.015,z+.391-(i%2)*.086],scrub);
    }
    table(s,.716,.404);
    for (const x of [-.039,.039]) s.box([x-.028,.394,-.115],[x+.028,1.642,-.018],WOOD);
    s.box([-.255,1.461,-.097],[.255,1.673,.02],iron, { bevel: .018 });
    for (let i = -2; i <= 2; i++) {
      const x = i * .073;
      s.box([x-.009,1.572,.019],[x+.009,i ? 1.628 : 1.665,.031],i ? rice : red);
    }
    can(s,[0,1.27,.016],.075,.086,BRASS,10);
    s.box([.481,.399,-.202],[.684,.453,-.003],blue);
    for (let i = 0; i < 3; i++) can(s,[.52+i*.059,.45,-.107],.031,.047,lead,6);
  }, { face }).name = 'market/empty-measure';

  street.add(market, pivot, s => {
    s.box([-.68,-.024,.026],[.704,.032,.072],BRASS, { bevel: .008 });
    s.tube([[0,0,.053],[0,.264,.059]],.014,red,6);
    for (let i = 0; i < 7; i++) {
      const x = .151+i*.077;
      s.box([x-.009,-.027,.072],[x+.009,.028,.084],i === 2 || i === 5 ? red : ink);
    }
    for (const x of [-.49,.49]) {
      const y = x < 0 ? -.583 : -.414;
      for (const z of [-.201,.201]) s.tube([[x,0,.04],[x,y,z+.04]],.009,iron,4);
      turned(s,[x,y-.026,.04],[[0,0],[.154,0],[.26,.038],[.24,.046],[.17,.022],[0,.022]],BRASS,10);
    }
  }, { face, change(g) { g.rotation.z = state.tilt; } }).name = 'market/needle';

  function hang(g: Group, x: number, y: number, z: number) {
    const sin = Math.sin(state.tilt), cos = Math.cos(state.tilt), u = x*cos-y*sin;
    g.position.set(at.x + u*Math.cos(yaw)+z*Math.sin(yaw), pivot.y + x*sin+y*cos, at.z-u*Math.sin(yaw)+z*Math.cos(yaw));
  }
  street.add(market,pivot,s => basket(s,[0,0,0],'open'), { face, change(g,time) {
    hang(g,-.49,-.585,.04);
    const r = read();
    const turn = r?.step === 'long' ? Math.min(1, (time-r.updated)/.46) : 1;
    g.rotation.y = yaw + (state.right ? Math.PI*turn : 0);
  } }).name = 'market/two-handles';
  const runner=street.add(market,pivot,s => {
    s.box([-.046,-.063,0],[.046,.064,.09],lead, { bevel:.011 });
    s.box([-.012,-.089,.087],[.012,.091,.102],rice);
  }, { face, change(g) { hang(g,state.x,0,.028); g.rotation.z=state.tilt; } });
  runner.name='market/brass-runner';
  pull(street,'beam',runner);
  street.add(market,pivot,s => can(s,[0,0,0],.072,.081,lead,6), { face, change(g) {
    if (!state.stone) return false;
    hang(g,.49,-.417+Math.max(0,1-(phase-3.1)*8)*.018,.062);
  } }).name = 'market/pebble';
  street.add(market,pivot,s => {
    for(const sign of [-1,1]){
      const x=.089*sign;
      s.tube([[0,.424,-.076],[x,.194,.046],[x,.058,.061]],.009,sign>0?blue:rice,5);
      can(s,[x,.022,.061],.052,.047,BRASS,9);
      can(s,[x,.059,.061],.016,.017,ink,7);
    }
  }, {face,change(g){
    if(read()?.choice!=='low')return false;
    hang(g,.49,-.416,.04);
  }}).name='market/test-pair';
  street.add(market, at, s => {
    s.box([-.48,.154,.3],[.48,.403,.327],BRASS,{bevel:.012});
    for (let i=0;i<3;i++) {
      const x = -.313+.29*i;
      for (let n=0;n<[2,3,5][i];n++)
        s.box([x+n*.034,.199,.326],[x+n*.034+.019,.347,.336], i===1 ? red : ink);
    }
  }, {face,change:posted}).name = 'market/tare';

  const bell = instruments.bell, turn = east(-6.89)+180;
  street.add(market,bell,s => {
    for(const x of [-.39,.39]) s.box([x-.035,0,-.043],[x+.035,1.887,.044],WOOD);
    s.box([-.486,1.78,-.088],[.486,1.895,.073],red);
    turned(s,[0,1.295,0],[[.209,0],[.201,.069],[.154,.112],[.113,.39],[0,.482]],BRASS,12);
    s.tube([[.36,1.75,0],[.361,1.64,.02],[.36,1.59,.01]],.034,pale,5);
  }, {face:turn}).name='market/witness';
  const clapper=street.add(market,{...bell,y:bell.y+1.557},s=>{
    s.tube([[0,0,0],[0,-.347,.011],[0,-.81,.018]],.021,dark,6);
    can(s,[0,-.374,.011],.07,.127,ink,7);
    s.box([-.048,-.851,-.034],[.048,-.566,.059],red,{bevel:.014});
  }, {face:turn,change(g){
    const hand=read()?.step==='bell'?street.hand(BASKET):null;
    g.rotation.z=.57*(hand?.fraction??0);
  }});
  clapper.name='market/rope';
  pull(street,'bell',clapper);
  street.add(market,bell,s=>{
    basket(s,[0,.02,.12],'rice');
    s.tube([[.753,.459,.603],[.396,.414,.29],[.264,.301,.144],[.104,.208,.192],[.109,.291,.192]],.034,iron,7);
  }, {face:turn,change:()=>posted() && !read()?.result}).name='market/toll-hook';
}
