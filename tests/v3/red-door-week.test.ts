import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { Rng } from '../../src/core/rng';
import { Clock, DAY } from '../../src/zone/clock';
import { settle } from '../../src/zone/city/district';
import { AUDIENCE } from '../../src/zone/neighbourhood/red-door/audience';
import { shifts } from '../../src/zone/neighbourhood/red-door/crew';
import { visitRoute } from '../../src/zone/neighbourhood/residents';
import type { Scenery } from '../../src/zone/neighbourhood/scenery';

afterEach(() => settle(() => false));

test.each([undefined,'screen','lids'])('seven days of exits, returns and load order with %s', choice => {
  const clock = new Clock({t:0, seed:190441}), rng = new Rng(clock.seed);
  // A busy day before the change, a day of mourning and then both
  // possible surviving workplaces. The clock itself starts at dusk.
  const passed = (id:string) => id===hours.rent || (id===hours.stair && clock.day()>=3) ||
    (id===hours.burial && clock.day()>=4);
  const story = {
    done: passed,
    holds(o:{past?: string[]}) {
      return o.past?.[0]===hours.stair && (clock.day()>=3 ||
        (clock.day()===2 && clock.hour() >= (o.past[1]==='eat'?17:18)));
    },
  };
  const street = {o:{visit:{quests:story}},life:{read:(key:string)=>key===AUDIENCE && choice?{choice}:undefined}} as unknown as Scenery;
  function coming(reverse=false) {
    const rows=shifts(street);
    if(reverse)rows.reverse();
    const actors=rows.flatMap(row=>row.specs.map(spec=>({ district:row.district, see:visitRoute(spec) })));
    return () => actors.flatMap(({district,see})=>{
      const q=see(clock.now,clock.hour());
      return q?[{district,id:q.who.id,pos:{...q.pos},pose:q.pose,held:q.holds,facing:q.facing}]:[];
    }).sort((a,b)=>a.id.localeCompare(b.id));
  }
  const here=coming(), jobs=new Set<string>(), mouths=new Set<string>();
  let crossings=0, day=-1;
  for(const end=clock.now+DAY*7; clock.now<end; clock.tick(rng.range(1.5,9))) {
    if(day!==clock.day()) {
      day=clock.day();
      settle(passed);
    }
    const live=here();
    const afterMeal=story.holds({past:[hours.stair,'eat']});
    if(new Set(live.map(q=>q.id)).size!==live.length)throw Error('Two shifts at '+clock.now);
    for(const q of live) {
      if(afterMeal&&q.district==='red-door')throw Error('Worker in the closing house');
      if(q.pose==='tells'&&clock.day()===3)throw Error('The cook broke the silence');
      if(q.held?.length)jobs.add(q.id);
      if(q.id==='visitor/ah-tim'&&typeof q.pose==='string')mouths.add(q.pose);
    }
    if(rng.chance(.2)) {
      // A new scene may stream in even if all its workers were absent
      // on the previous frame. All path and prop choices must agree.
      expect(coming(rng.chance(.5))()).toEqual(live);
      crossings++;
    }
  }
  expect(crossings).toBeGreaterThan(550);
  expect(jobs).toEqual(new Set(['visitor/ah-tim','visitor/po']));
  for(const pose of ['calls','laughs','pot','fold','listen','tells'])expect(mouths).toContain(pose);
});
