// A sound line carries the freight. The porter mends the OTHER line
// across the handboard, inside the shadow of the slatted screen.
import { TO } from '../../../districts/rope-street/where';
import { BRASS, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { blue, dark, ink, pale, red, rice } from './reed';
import { stair } from './stops';

const rope='rope-street';
const floor=stair(2.09,-4.97,232.45), face=TO.west;
export const helper=stair(1.55,-4.09,232.5);
function smooth(t:number){
  const u=Math.max(0,Math.min(t,1));
  return u*u*(3-2*u);
}
export function spliceAt(time:number) {
  const t=time%23, travel=smooth((t-2)/8)-smooth((t-15)/7);
  const up=2.014-1.988*travel;
  // The top of the bale goes behind the hood at 1.46 m.
  const join=smooth((t-5.66)/.7)-smooth((t-20.9)/1.01);
  return {up,join};
}

export function splice(street:Scenery) {
  let state=spliceAt(0);
  street.each(time=>{ state=spliceAt(time); });
  street.add(rope,floor,s=>{
    for(const x of [-.671,.633]){
      s.box([x-.053,-.017,-.221],[x+.051,3.199,-.109],WOOD);
      s.box([x-.084,.015,-.24],[x+.072,.178,-.094],ink);
      s.tube([[x,2.287,-.18],[x,3.114,-1.039]],.044,WOOD,6);
      s.box([x-.046,3.085,-1.231],[x+.045,3.207,.142],dark);
    }
    s.box([-.753,3.109,-1.091],[.716,3.211,-.874],WOOD);
    s.tube([[-.241,3.018,-.966],[.006,3.018,-.966]],.132,ink,12,true);
    s.tube([[-.136,3.018,-.966],[-.093,3.018,-.966]],.138,BRASS,12);
    for(const y of [.429,.777]){
      s.tube([[-.677,y,-.184],[.627,y,-.176]],.052,WOOD,6,true);
    }
    for(let i=0;i<4;i++){
      const x=i*.323-.706;
      s.box([x,1.449,-.619],[x+.328,1.498,-.121],i%2?blue:ink);
      s.box([x,1.337,-.601],[x+.319,1.469,-.557],i%2?ink:blue);
    }
    s.box([-.74,.882,-.273],[.742,.957,.203],WOOD);
    s.box([-.512,.956,-.017],[.562,.974,.162],ink);
    // The two split ends are pale where the knife passed through.
    for(const k of [-1,1]){
      s.tube([[.721*k,.994,.079],[.649*k,1.014,.067],[.091*k,1.011,.066]],.033,dark,6);
      for(let i=0;i<3;i++)s.tube([[.113*k,1.011,.066],[.048*k,.984+i*.028,.076]],.009,pale,4);
    }
    s.tube([[.664,.973,.067],[.741,.689,.144],[.734,.538,.098]],.034,dark,6);
    s.box([-.726,.734,.123],[-.476,.916,.146],blue);
    s.box([-.711,.774,.146],[-.521,.817,.158],rice);
  },{face}).name='market/handboard';
  street.add(rope,floor,s=>{
    s.tube([[-.171,1.013,.064],[.188,1.013,.064]],.039,pale,7);
    for(let i=0;i<8;i++){
      const x=i*.046-.17;
      s.tube([[x,1.013,.066],[x+.019,1.013,.066]],.052,i%3?rice:red,7);
    }
  },{face,change(g){g.scale.x=Math.max(.009,state.join);return state.join>.01;}}).name='market/splice';
  street.add(rope,floor,s=>{
    for(const x of [-.128,.128]){
      s.tube([[x,1.037,.069],[x,.971,.219],[x,.81,.246]],.009,blue,5);
      s.tube([[x,.814,.233],[x,.814,.257]],.042,BRASS,9,true);
    }
  },{face,change:()=>state.join>.95 && street.life.read(BASKET)?.choice==='low'}).name='market/splice-pair';
  const top={...floor,y:floor.y+3.018};
  street.add(rope,top,s=>{
    s.tube([[-.117,0,-.966],[-.117,-1,-.966]],.019,pale,6);
  },{face,change(g){g.scale.y=3.018-state.up-.784;}}).name='market/sound-line';
  street.add(rope,floor,s=>{
    const z=-.966;
    s.box([-.441,0,z-.21],[.209,.479,z+.209],blue,{bevel:.046});
    for(const x of [-.333,.086]){
      s.box([x-.019,.012,z-.216],[x+.019,.461,z+.216],rice);
      for(const k of [-1,1])
        s.tube([[x,.406,z+.213*k],[x,.486,z+.171*k],[-.117,.784,z]],.017,pale,5);
    }
    s.tube([[-.117,.719,z],[-.117,.8,z]],.043,red,6);
  },{face,change(g){g.position.y=floor.y+state.up;}}).name='market/crossing';
}
