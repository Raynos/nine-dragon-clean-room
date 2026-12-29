// A patch of a route is drawn only while it is streamed. City time determines all positions
// again on entry. The crowd owns bodies and gestures. Props owns the few movable pieces.
import type { Zone } from '../open';
import type { Life } from '../neighbourhood/work';
import { stands } from '../city/now';
import { Props } from '../stories/props';
import { point, sites, type Site } from './sites';
import { crateOnRope, type Hand, type Line } from './timetable';
import { Carrier, put } from './hands';
import { counter } from './receivers';
import { load, WOOD } from './cargo';

export interface View { ready(): Promise<void>; tick(now:number,dt:number): void; stop():void }

export function show(o: Zone, life:Life, r:Line, h:Hand | 'school' | 'rope'): View {
  const props = new Props(o.game), ready = () => props.readies();
  if (h==='rope') {
    const bed = props.add(s=>load(s,'bedding',false)), frame = props.add(s=>load(s,'bedding',true));
    const cable = props.add(s=>s.tube([[0,0,0],[0,1,0]],.018,WOOD,5));
    return {ready,tick(now) {
      bed.visible=frame.visible=cable.visible=false;
      const run=crateOnRope(r,now);
      if(!run || !stands('rope-street') || !o.near(run.at,46)) return;
      const q=run.back?frame:bed;
      put(q,run.at,Math.PI/2 + Math.sin(now*.92)*.065);
      put(cable,run.at,0,.085);
      cable.scale.y=253-run.at.y-.085;
    }, stop:()=>props.stop()};
  }
  if(h==='school') {
    const desk=counter(o,life,props,r,'school','the-well');
    return {ready,tick:desk.tick,stop(){desk.stop();props.stop();}};
  }
  const courier = new Carrier(o,r,h,props), desks = [counter(o,life,props,r,h.site,h.district)];
  if(h.id==='well') desks.push(counter(o,life,props,r,'stool','meal-rail'));
  if(h.id==='east') desks.push(counter(o,life,props,r,'sash','station-road'));

  // When a job sends the hero round a corner, colour and materials lead to the second
  // interaction. These are small tools, clear of the hero's head and the travel post.
  const more: Partial<Record<Site, Site[]>> = {
    east:['walk'], shelf:['stair','rope'], ward:['relay','branch'], anvil:['stores'], sail:['lee','runner'],
  };
  const tools=(more[h.site]??[]).map(site=>{
    const where=point(sites[site]);
    const sign=props.add(s=>{
      s.box([-.18,0,-.15],[.18,.135,.15],WOOD);
      s.at([0,.134,0],0,()=>load(s,r.id,false));
    },where);
    return { site, sign, where };
  });
  return {
    ready,
    tick(now,dt) {
      courier.tick(now,dt);
      for(const desk of desks) desk.tick(now);
      if(tools.length) {
        const step=life.read('job/supply/'+r.id);
        for(const {site,sign,where} of tools) sign.visible=!!step && !step.result &&
          step.where===site && o.near(where,26) && stands(h.district);
      }
    },
    stop(){courier.stop();for(const desk of desks) desk.stop();props.stop();},
  };
}
