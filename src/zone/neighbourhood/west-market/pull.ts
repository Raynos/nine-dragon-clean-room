import { Vector3, type Group } from 'three/webgpu';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { BASKET } from './basket';
import { dark, pale, red } from './reed';
import { dials } from './stops';

const up=new Vector3(0,1,0);

// A reed to slide each test weight, a braided tail to pull the bell.
// Read the rendered right palm and the travelling socket every frame.
export function pull(street:Scenery,place:keyof typeof dials,part:Group){
  const point=dials[place],rope=place==='bell';
  const v=new Vector3(),tip=new Vector3();
  street.add(place==='low'?'rope-street':'west-market',point,s=>{
    s.tube([[0,0,0],[0,1,0]],rope?.013:.011,rope?dark:pale,6);
    s.tube([[0,0,0],[0,.075,0]],.019,red,6);
    s.tube([[0,.931,0],[0,1,0]],.015,BRASS,6);
  },{range:5,change(g){
    const hand=street.hand(BASKET),{game,film}=street.o;
    if(hand?.tool.face!==point || film || !game.him?.group.visible || !part.visible)return false;
    game.him.sockets.gripR.getWorldPosition(g.position);
    if(place==='low')tip.set(0,.821,.257);
    else tip.set(0,rope?-.74:0,rope?.018:.1);
    part.localToWorld(tip);
    v.subVectors(tip,g.position);
    g.scale.y=v.length();
    if(g.scale.y<.014)return false;
    g.quaternion.setFromUnitVectors(up,v.normalize());
  }}).name='market/pull-'+place;
}
