import { comes } from '../comes';
import type { Part, Zone } from '../open';
import type { Roost } from '../roosts/flight';
import { roosts } from '../roosts/sites';
import type { Welcome } from '../roosts/welcome';
import type { LoftView } from '../roosts/view';

async function meet(o:Zone,site:Roost) {
  const [{ Welcome },{ LoftView, prepare }]=await comes(()=>Promise.all([import('../roosts/welcome'),import('../roosts/view')]));
  const flock=await prepare(site);
  return () => {
    const day=new Welcome(o,site,flock);
    const view=new LoftView(day.flock.birds,site.at,day.drift);
    o.game.scene.add(view.mesh);
    return {day,view};
  };
}
type Stop = {day: Welcome; view: LoftView};

export function rails(o:Zone, load=meet) {
  let stop:Stop|undefined, loading=false, over=false, check=0, idle=0;
  function leave():void {
    if (!stop) return;
    stop.day.end();
    stop.view.end();
    stop=undefined;
  }
  function nearby():void {
    if (stop && !o.near(stop.day.site.at,50)) leave();
    if (over || stop || loading) return;
    const site=roosts.find(s=>o.near(s.at,36));
    if (!site) return;
    loading=true;
    void load(o,site).then(start=>{
      if (!over && o.near(site.at,50)) stop=start();
    }).catch((e:unknown)=>{
      check=12;
      console.warn('A roost was lost',e);
    }).finally(()=>{ loading=false; });
  }
  nearby();
  return {
    get shot() { return stop?.day.shot; },
    tick(dt:number) {
      if ((check-=dt)<=0) { check=.22; nearby(); }
      stop?.day.tick(dt);
    },
    draw(dt:number) {
      if (!stop) return;
      idle-=dt;
      const moving=stop.day.follow();
      if (!moving && idle>0) return;
      const only=idle>0 && !stop.day.flock.birds.some(b=>!b.ring && (b.state!=='rest' || b.spread>0));
      if (!only) idle=o.near(stop.day.site.at,6) ? .052 : .1;
      stop.view.draw(only);
    },
    end() { over=true; leave(); },
  };
}

export default {
  id:'roosts', places:['city'],
  begin(o) {
    if (o.inside || !o.game.him?.sockets?.gripL) return;
    return rails(o);
  },
} satisfies Part;
