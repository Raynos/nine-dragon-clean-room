import type { Vec } from '../../core/hook';
import type { Part } from '../open';
import { comes } from '../comes';
import { streetLife } from '../street-life';
import { counters } from '../supply/counters';
import { lines, linesFor, type Hand, type Line } from '../supply/timetable';
import { point, sites } from '../supply/sites';
import type { View } from '../supply/view';

interface Patch {
  route: Line; h: Hand | 'school' | 'rope'; box: { min: Vec; max: Vec };
  view?: View; loading?: boolean;
}
const nearby = (p: Vec, q: Patch, r: number): boolean => {
  const { min:a, max:b } = q.box;
  return p.x >= a.x-r && p.x <= b.x+r && p.y >= a.y-r && p.y <= b.y+r && p.z >= a.z-r && p.z <= b.z+r;
};

export default {
  id:'supply', places:['city'],
  begin(o) {
    if(o.inside) return;
    const life = streetLife(o.visit), desks = counters(o,life), school = point(sites.school);
    const patches: Patch[] = lines.flatMap(route=>route.hands.map(h=>({route,h,box:h.box})));
    patches.push({route:linesFor('light'),h:'school',box:{min:school,max:school}},
      {route:linesFor('bedding'),h:'rope',box:{min:{x:-204,y:180,z:182},max:{x:-196,y:253,z:191}}});
    let stopped=false, cool=0;
    const live = new Set<View>();
    function close(p:Patch):void {
      if(!p.view) return;
      live.delete(p.view); p.view.stop(); p.view=undefined;
    }
    function around():void {
      const hero=o.game.hero.pos;
      for(const p of patches) {
        if(!nearby(hero,p,55)) {close(p);continue;}
        if(p.view || p.loading || !nearby(hero,p,40)) continue;
        p.loading=true;
        void comes(()=>import('../supply/view')).then(({show})=>{
          if(stopped || !nearby(o.game.hero.pos,p,55)) return;
          p.view=show(o,life,p.route,p.h);
          live.add(p.view);
          return p.view.ready();
        }).catch((e:unknown)=>{close(p);console.warn('Loading the supply counter:',e);}).finally(()=>{p.loading=false;});
      }
    }
    function draw(dt:number):void {
      const now=o.visit.city.clock.now;
      for(const v of live) v.tick(now,dt);
    }
    around();
    return {
      tick(dt){desks.tick(dt);cool-=dt;if(cool<=0){around();cool=.36;}},
      draw, early(){draw(0);},
      end(){stopped=true;desks.stop();for(const patch of patches)close(patch);},
    };
  },
} satisfies Part;
