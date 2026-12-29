import { TO } from '../../../districts/rope-street/where';
import { BRASS, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { board } from './forks';
import { POLE } from './jobs';
import { instruments } from './stops';

// Lowering the load at the last fork leaves a repair at Fook's.
// A repeat trip does not take down an existing shutter. The three
// fittings occupy the back of the counter, inside the old posts.
export function repairs(street: Scenery) {
  const y=TO.east*Math.PI/180, cs=Math.cos(y), sn=Math.sin(y), h=instruments.low;
  const at=(x:number,up:number,z:number)=>({x:h.x+cs*x+sn*z,y:h.y+up,z:h.z-sn*x+cs*z});
  function fitted(){
    const job=street.life.read(POLE);
    return job ? job.occurrence - (job.result==='won'?0:1) : 0;
  }
  street.add('rope-street',h,s=>{
    board(s,'shutter');
    for(const k of [-1,1]){
      const z=k*.294;
      s.box([.207,-.028,z-.022],[.321,.018,z+.023],BRASS);
    }
  },{change(g,_t,hour){
    if(fitted()<1)return false;
    const open=Math.max(0,Math.min(1,hour-5,21-hour));
    const turn=.774*open;
    g.position.copy(at(.926-.306*Math.cos(turn),1.251,-.293+.306*Math.sin(turn)));
    g.rotation.set(Math.PI/2,y+turn,0,'YXZ');
  }}).name='market/fitted-shutter';
  street.add('rope-street',h,s=>{
    board(s,'rail');
    for(const z of [-.38,.38])s.box([-.08,-.127,z-.039],[.08,.08,z+.039],BRASS);
  },{change(g){
    if(fitted()<2)return false;
    g.position.copy(at(-.821,1.21,-.228));
    g.rotation.set(Math.PI/2,y,-.038,'YXZ');
  }}).name='market/fitted-rail';
  street.add('rope-street',h,s=>{
    board(s,'yoke');
    for(const z of [-.312,.312])s.tube([[0,-.036,z],[0,.198,z]],.012,WOOD,5);
  },{change(g){
    if(fitted()<3)return false;
    g.position.copy(at(.055,1.998,.324));
    g.rotation.y=y+Math.PI/2;
  }}).name='market/fitted-yoke';
}
