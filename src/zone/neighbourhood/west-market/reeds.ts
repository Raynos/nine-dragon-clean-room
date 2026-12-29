import { ROAD } from '../../../districts/west-market/where';
import type { Paint, V3 } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { showing } from './pass';
import { blue, dark, rice } from './reed';
import { crossing, middle } from './stops';

// Twin lengths of split cane inlaid along the courier line. The paired
// grips at both ends use the same pale and dark bindings as the basket.
const white: Paint={ scan:'wood-planks', tint:[1.47,1.32,.94], grime:.41, wet:.3 };
const tea: Paint={ scan:'wood-planks', tint:[.36,.15,.066], grime:.42, wet:.28 };
export function reeds(street: Scenery) {
  const { north, south, half, slope }=crossing;
  const z=(north+south)/2, at={x:middle(z),y:ROAD+.019,z};
  street.add('west-market',at,s=>{
    const point=(x:number,v:number,h=0):V3=>[x+v*slope,h,v];
    const line=(x:number,d:number,a:number,b:number,p:Paint,h=0)=>{
      s.quad(point(x,a,h),point(x,b,h),point(x+d,b,h),point(x+d,a,h),p);
    };
    for(const sign of [-1,1]){
      const k=sign*(half-.045);
      for(let i=0;i<17;i++){
        const a=north-z+i;
        line(k-.05,.1,a+.012,a+.94,sign<0?white:tea);
        line(k-.02,.04,a+.017,a+.93,sign>0?white:tea,.004);
        const b=a+.67+.05*(i%4);
        line(k-.058,.116,b,b+.076,white,.008);
      }
      for(const v of [north-z+.06,south-z-.57]){
        const x=sign*.18, p=sign<0?white:tea;
        line(x-.122,.056,v,v+.38,p);
        line(x+.066,.056,v,v+.38,p);
        line(x-.122,.244,v+.38,v+.441,p);
        line(x-.121,.242,v+.053,v+.112,white,.005);
      }
    }
  },{range:34}).name='market/porter-crossing';

  street.add('west-market',at,s=>{
    for(const side of [-1,1]){
      const u=side*.083;
      s.tube([[0,.02,0],[-.061,-.06,u],[-.081,-.199,1.35*u],
        [.079,-.195,1.35*u],[.059,-.063,u],[0,.02,0]],.018,side<0?rice:dark,5);
    }
    s.tube([[0,-.033,-.066],[0,-.035,.061]],.026,blue,6);
  },{range:42,change(g){
    const {o,life}=street, {him,hero}=o.game;
    if (!showing(o,life) || !him.group.visible) return false;
    him.sockets.gripL.getWorldPosition(g.position);
    g.rotation.y=hero.facing;
  }}).name='market/paired-reeds';
}
