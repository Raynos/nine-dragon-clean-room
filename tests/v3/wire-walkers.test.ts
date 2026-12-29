import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group, Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Act, Go, Page } from '../../src/menu/data';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { settle } from '../../src/zone/city/district';
import type { Offer, Zone } from '../../src/zone/open';
import cityLine from '../../src/zone/open/wire';
import wire, { HANDLES, partner } from '../../src/zone/parts/wire';
import { guestsIn } from '../../src/zone/people';
import { causes, eventKey, freight, sites } from '../../src/zone/public/sites';
import { atEnd } from '../../src/zone/public/wire';
import { streetLife } from '../../src/zone/street-life';
import { atCounter, counters } from '../../src/zone/wire/counter';
import { handset, Kit, retire } from '../../src/zone/wire/kit';
import { Line, replies } from '../../src/zone/wire/line';
import { directions, markOf } from '../../src/zone/wire/guide';
import { wireRows } from '../../src/zone/wire/pause';
import { gap } from '../../src/zone/wire/routes';
import { duty } from '../../src/zone/wire/shift';
import { Walker } from '../../src/zone/wire/walker';
import { SaveShelf } from './saves/shelf';

const { city } = JSON.parse(readFileSync('pages/city/now.json','utf8'));
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/'+city+'.ways'))).buffer);
const nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id,t); }
settle(() => false);
const visit = (s = new SaveShelf()) => {
  const v = s.visit();
  // Only the prior mission facts needed by these workers. No event progress is assumed.
  v.earner.person.level = 20;
  for (const i of [1,2,6,8,12,15]) if (!v.quests.done('m'+i)) v.quests.save.over.push({ id:'m'+i,how:'done' });
  v.holdHour(11);
  return v;
};
it('the two handsets are supported by their radio case and have their own reachable use circle', () => {
  const sets = counters();
  expect(sets.map(p => p.district).sort()).toEqual(['hum-street','west-market']);
  for (const site of sets) {
    const step = nav.nearest(site.at,.65);
    expect(step,site.district).not.toBeNull();
    expect(atCounter(step!,site),site.district).toBe(true);
    expect(atCounter(site.radio,site)).toBe(false);
    expect(nav.path(site.radio,step!,6000,true)).toBeTruthy();
  }
  const phone = handset();
  phone.geometry.computeBoundingBox();
  expect(phone.geometry.boundingBox!.max.x).toBeLessThan(.28);
  expect(phone.position.y).toBeCloseTo(.362);
  retire(phone);
});

for (const id of HANDLES) it(id+' meets the player, walks on the floor and needs both actual handoffs', () => {
  const v = visit(), line = new Line(v,nav,() => {});
  if (id === 'offcut') v.quests.save.over.push({ id:'m9',how:'done' });
  const d = duty(v,id)!, { stops } = d.strip, actor = Walker.make(nav,d,16)!;
  const scene = new Scene(), kit = new Kit(scene,nav,id,d.strip);
  actor.show(scene);
  expect([...guestsIn(scene)][0]!.now(0)).toEqual([actor.live]);
  const story = JSON.stringify(v.quests.save), gear = JSON.stringify(v.gear);
  const hero = stops[0].at;
  for (const q of ['where','up','help','news'] as const) expect(line.answer(d,q,hero,0,actor).text.length).toBeGreaterThan(5);
  expect(line.request).toBeUndefined();
  line.answer(d,'take',hero,0,actor);
  expect(line.request).toMatchObject({ kind:'round',id,step:0 });
  expect(line.hand(d,actor)).toBeNull();
  const tick = (step: number) => {
    const feet = stops[step+1]!.at;
    for (let i=0; i<600; i++) {
      const was = { ...actor.live.pos };
      actor.tick(.05,i*.05,feet,line.request);
      line.advance(.05,d,actor,feet,true,0);
      const to = actor.live.pos;
      if (gap(to,was) > .21) throw Error('Skipped a step '+gap(to,was));
      if (actor.ready) break;
    }
    const h = line.hand(d,actor);
    expect(h).toMatchObject({ step, id });
    expect(line.act(d,actor,{ ...feet,y:feet.y+4 },h!)).toBeNull();
    expect(line.act(d,actor,feet,h!)).toBeTruthy();
    expect(line.act(d,actor,feet,h!)).toBeNull();
    kit.move(.6,true,actor.live.pos);
  };
  tick(0); expect(line.request).toMatchObject({ id,step:1 });
  tick(1); expect(line.request).toBeUndefined();
  expect(line.file.met[id]?.result).toBeTruthy();
  expect(JSON.stringify(v.quests.save)).toEqual(story);
  expect(JSON.stringify(v.gear)).toEqual(gear);
  actor.tick(.05,42,hero);
  expect(actor.ready).toBe(false);
  actor.end(); kit.end();
  expect([...guestsIn(scene)]).toHaveLength(0);
  expect(scene.children).toHaveLength(0);
});

for (const cause of causes) it(cause+' needs an actual partner before a hold and releases the worker on departure', () => {
  const box = new SaveShelf(), v = visit(box);
  if (cause === 'runaway') v.quests.save.over.push({ id:'m19',how:'done' });
  const life = streetLife(v), key = eventKey(cause);
  expect(life.start(key,{ step:'warning', occurrence:1, due:600 })).toBe(true);
  const id = partner[cause], d = duty(v,id)!;
  expect(d.event?.id).toBe(cause);
  const { at } = d.meeting, line = new Line(v,nav,()=>{}), a = Walker.make(nav,d,0);
  expect(a).not.toBeNull();
  const stand = { ...a!.live.pos };
  line.answer(d,'take',at,0,a!);
  expect(atEnd(v,cause)).toBe(false);
  for (let i=0; i<400 && !line.helping; i++) {
    a!.tick(.05,i*.05,at,line.request);
    line.advance(.05,d,a!,at,true,0);
  }
  expect(gap(stand,a!.live.pos)).toBeGreaterThan(.55);
  expect(line.helping).toBe(true);
  expect(atEnd(v,cause)).toBe(true);
  expect(life.read(key)).toMatchObject({ step:'warning', paid:[] });
  line.advance(.05,d,a!,at,false,0);
  expect(atEnd(v,cause)).toBe(false);
  v.keep();
  const again = box.visit();
  expect(atEnd(again,cause)).toBe(false);
  line.answer(d,'bye',at,0,a!);
  expect(line.request).toBeUndefined();
  for (let i=0; i<160; i++) a!.tick(.05,30+i*.05,at);
  expect(gap(a!.live.pos,stand)).toBeLessThan(.6);
  expect(a!.ready).toBe(false);
  expect(atEnd(v,cause)).toBe(false);
  expect(life.read(key)?.result).toBeUndefined();
});

it('one voluntary first turn expires on arrival, phase change and goodbye without changing the tracked job', () => {
  const v = visit(), life = streetLife(v), line = new Line(v,nav,()=>{});
  const q = duty(v,'spare-coil')!, hero = q.strip.stops[0].at, tracked = v.quests.save.tracked;
  expect(replies).toHaveLength(6);
  const via = directions(v,nav,hero,0,q,'where').turn!;
  expect(line.turn).toBeUndefined();
  expect(line.choose(via,hero,q)).toBe(true);
  expect(markOf(line.turn!)).toMatchObject({ at:via.corner, rim:true, over:null });
  expect(v.quests.save.tracked).toBe(tracked);
  line.checkTurn(via.corner,q);
  expect(line.turn).toBeUndefined();
  expect(line.choose(via,hero,q)).toBe(true);
  line.answer(q,'bye',hero,0);
  expect(line.turn).toBeUndefined();
  expect(line.choose(via,hero,q)).toBe(true);
  life.start('event/blackout',{ step:'warning', occurrence:1, due:360 });
  line.checkTurn(hero,duty(v,'spare-coil'));
  expect(line.turn).toBeUndefined();
  expect(line.request).toBeUndefined();
});

it('the city part keeps listening optional, preserves the dial and rejoins at the last physical handoff', () => {
  const box = new SaveShelf(), v = visit(box), file = v.file.mine.get(wire);
  const site = counters().find(c => c.district === 'hum-street')!, scene = new Scene();
  const hero = { pos:{ ...site.at }, vel:{ x:0, y:0, z:0 } }, notes: string[] = [];
  const set = new Group();
  set.name = 'radio'; set.position.copy(site.foot); set.userData.tuning = () => {};
  scene.add(set);
  let offers: readonly Offer[] = [], page: Page | undefined;
  const o = {
    place:'city', calm:true, input:{ blocked:false }, game:{ scene, hero, cam:{ yaw:0 } },
    visit:v, clock:v.city.clock, fight:{ nav, fighter:{ down:false }, fighting:false },
    mmo:{ pin() {}, note(n: { text:string }) { notes.push(n.text); } },
    offers(list: readonly Offer[]) { offers = list; },
    menu(open: (shut: () => void) => Page) { page = open(() => { page = undefined; }); },
    soon() {},
  };
  const run = cityLine.begin(o as unknown as Zone)!;
  const act = (p:Page, label:string) => p.rows().find((r):r is Act => 'act' in r && r.act === label)!.do();
  const go = (p:Page, label:string) => p.rows().find((r):r is Go => 'go' in r && r.go === label)!.open();
  const tick = (n=1) => { for (let i=0; i<n; i++) { o.clock.tick(.05); run.tick(.05); } };
  try {
    run.early(); tick();
    expect(set.getObjectByName('Street Wire · handset')).toBeTruthy();
    expect(offers[0]?.id).toBe('wire-handset');
    offers[0]!.press();
    expect(page!.rows()[0]).toMatchObject({ text:expect.stringContaining('city characters') });
    expect(file).toEqual(wire.fresh());
    act(page!,'Join the local line');
    const book = wireRows()[0]!.open(), coil = go(book,'Spare Coil');
    for (const [q,word] of replies) {
      if (q === 'take' || q === 'bye') continue;
      expect(go(coil,word).rows()[0]).toMatchObject({ text:expect.any(String) });
    }
    expect(file.met).toEqual({});
    expect(file.end).toBeUndefined();
    go(coil,"I'll take this end.");
    expect(file.end).toMatchObject({ id:'spare-coil', step:0 });
    hero.pos = { ...site.radio }; tick();
    expect(offers).toHaveLength(0);
    const d = duty(v,'spare-coil')!;
    hero.pos = { ...d.meeting.at }; tick(200);
    expect(notes).toHaveLength(1);
    expect(offers[0]?.word).toBe('Turn the spare contact');
    act(book,'Keep the line quiet');
    offers[0]!.press();
    expect(file.end).toMatchObject({ step:1 });
    expect(notes).toHaveLength(1);
    expect(v.keep()).toBe('kept');
    act(book,'Leave the line'); tick();
    expect(file.end).toBeUndefined();
    expect(scene.children).toEqual([set]);
    o.calm = false; tick();
    expect(wireRows()).toHaveLength(0);
    expect(offers).toHaveLength(0);
  } finally { run.end(); }
  expect(wireRows()).toHaveLength(0);
  expect([...guestsIn(scene)]).toHaveLength(0);
  expect(set.children).toHaveLength(0);
  const restored = box.copy().visit(), line = new Line(restored,nav,()=>{});
  expect(line.file).toMatchObject({ quiet:true, on:true, end:{ id:'spare-coil', step:1 } });
  const d = duty(restored,'spare-coil')!, a = Walker.make(nav,d,0)!;
  expect(line.hand(d,a)).toBeNull();
  const last = d.strip.stops[2].at;
  for (let i=0; i<240; i++) {
    a.tick(.05,i*.05,last,line.request);
    line.advance(.05,d,a,last,true,0);
  }
  const hand = line.hand(d,a)!;
  expect(hand.word).toBe('Test the second lamp');
  expect(line.act(d,a,last,hand)).toContain('Both steady');
  expect(line.request).toBeUndefined();
});

it('solo latches work on a quiet day without inventing a conversation or joint result', () => {
  const v = visit(), line = new Line(v,nav,()=>{}), d = duty(v,'hook-eye')!;
  line.set(false,true);
  line.solo(d);
  for (const stop of d.strip.stops.slice(1)) {
    const hand = line.hand(d,undefined)!;
    expect(line.act(d,undefined,stop.at,hand)).toBeTruthy();
  }
  expect(line.request).toBeUndefined();
  expect(line.file.met).toEqual({});
});

// The first stop of a public shift can be on a very different floor from its last. These
// requests persist through the move. A body has to walk to the new end before it helps again.
for (const route of [...causes,'freight'] as const) it(route+' reaches every working handle from a real neighbouring floor', () => {
  const v = visit(), line = new Line(v,nav,()=>{});
  const cause = route === 'freight' ? 'blackout' : route;
  if (cause === 'runaway') v.quests.save.over.push({ id:'m19',how:'done' });
  const life = streetLife(v), key = eventKey(cause), id = partner[cause];
  life.start(key,{ step:'warning', occurrence:1, due:600, who:route === 'freight' ? 'freight' : '' });
  const count = cause === 'on-the-cart' ? 13 : cause === 'one-tap' ? 2
    : route === 'freight' ? freight.length : sites[cause].length;
  const faults: string[] = [];
  let last: Walker | undefined;
  for (let progress = 0; progress < count; progress++) {
    if (progress) life.advance(key,1,{ step:'working', progress });
    const d = duty(v,id)!;
    const at = d.meeting.at;
    if (route === 'freight' && progress === 4) {
      expect(at).toEqual(freight[3].at);
      expect(d.event?.next).toEqual(freight[4]);
      expect(line.answer(d,'up',at,0).text).toMatch(/gallery iron/);
      expect(line.answer(d,'where',at,0).text).toMatch(/hall drum/);
    }
    const old = last?.live.pos;
    const from = old && last?.on === d.district && gap(old,at)<34 && Math.abs(old.y-at.y)<6 ? old : undefined;
    if (old && gap(old,at)>2.25) expect(atEnd(v,cause)).toBe(false);
    if (!progress) line.answer(d,'take',at,0);
    else line.lift();
    const actor = Walker.make(nav,d,0,from);
    if (!actor) { faults.push('no approach '+d.meeting.name+' '+JSON.stringify(at)); last = undefined; continue; }
    expect(atEnd(v,cause)).toBe(false);
    for (let i=0; i<600 && !line.helping; i++) {
      const previous = { ...actor.live.pos };
      actor.tick(.05,i*.05,at,line.request);
      line.advance(.05,d,actor,at,true,0);
      if (gap(previous,actor.live.pos)>.21) { faults.push('skipped a step at '+d.meeting.name); break; }
      if (!nav.nearest(actor.live.pos,.75)) { faults.push('no floor at '+d.meeting.name); break; }
    }
    if (!line.helping || !atEnd(v,cause)) faults.push('no hand at '+d.meeting.name+' '+progress+' '+JSON.stringify(at));
    last = actor;
  }
  expect(faults).toEqual([]);
  expect(life.read(key)?.result).toBeUndefined();
  line.dismiss();
  expect(atEnd(v,cause)).toBe(false);
});

it('Paper Bird calls off a missed run at the net, then waits at the start for a real rematch', () => {
  const box = new SaveShelf(), v = visit(box), line = new Line(v,nav,()=>{}), id = 'paper-bird';
  const d = duty(v,id)!, start = d.meeting.at, end = d.strip.stops[2].at, actor = Walker.make(nav,d,0)!;
  line.answer(d,'take',start,0);
  const advance = (p: typeof start) => {
    actor.tick(.05,0,p,line.request);
    line.advance(.05,d,actor,p,true,0);
  };
  for (let i=0; i<300 && !actor.ready; i++) advance(start);
  expect(line.act(d,actor,start,line.hand(d,actor)!)).toMatch(/striped post/);
  advance(start);
  const fallen = { x:164.8, y:390.48, z:-158 };
  advance(fallen);
  expect(line.request).toMatchObject({ id, step:0,elapsed:0 });
  expect(line.answer(d,'up',fallen,0).text).toMatch(/hold jump/i);
  expect(line.answer(d,'help',fallen,0).text).toMatch(/rematch/i);
  expect(line.file.met[id]?.best).toBeUndefined();
  v.keep();
  expect(box.visit().file.mine.get(wire).end).toMatchObject({ id,step:0,elapsed:0 });
  for (let i=0; i<300 && !actor.ready; i++) advance(start);
  expect(line.act(d,actor,end,line.hand(d,actor)!)).toBeNull();
  expect(line.act(d,actor,start,line.hand(d,actor)!)).toBeTruthy();
  for (let i=0; i<39; i++) advance({ x:start.x, y:start.y, z:start.z+(end.z-start.z)*i/39 });
  expect(line.act(d,actor,end,line.hand(d,actor)!)).toMatch(/first/);
  expect(line.file.met[id]?.best).toBeCloseTo(1.95);
});

it.each(['edge','pair'] as const)('Last Leaf inspects only the completed %s repair and keeps the shared seat free', choice => {
  const v = visit(), line = new Line(v,nav,()=>{}), id = 'last-leaf';
  const d = duty(v,id)!, life = streetLife(v), at = d.meeting.at, actor = Walker.make(nav,d,0)!;
  const key = 'tale/engine-row/gaps';
  life.start(key,{step:'inspect',occurrence:1,load:choice});
  expect(line.answer(d,'news',at,0).text).not.toMatch(/loose sail|balanced pair/);
  life.finish(key,1,{ result:'won',choice });
  line.answer(d,'take',at,0);
  for (let i=0; i<220 && !actor.ready; i++) actor.tick(.05,0,at,line.request);
  const h = line.hand(d,actor)!;
  expect(h.word).toMatch(/sail/);
  expect(line.act(d,actor,at,h)).toMatch(choice === 'edge' ? /loose sail/ : /balanced pair/);
  expect(line.next(d)?.name).toBe('garden seat');
  expect(life.read(key)).toMatchObject({ result:'won',choice });
});

it('the forked flag appears only for a rescue and the five stitches require a patched sail', () => {
  const v = visit(), scene = new Scene();
  const race = new Kit(scene,nav,'paper-bird',duty(v,'paper-bird')!.strip);
  const flag = scene.getObjectByName('Street Wire · forked tail')!;
  expect(flag.visible).toBe(false);
  race.move(.01,false,undefined,true);
  expect(flag.visible).toBe(true); expect(flag.rotation.z).toBeGreaterThan(.7);
  race.move(.01,false); expect(flag.visible).toBe(false);
  race.end();
  const bench = (patched: boolean) => {
    const sit = new Kit(scene,nav,'last-leaf',duty(v,'last-leaf')!.strip,patched);
    const tool = scene.getObjectByName('Street Wire · last-leaf · pickup') as import('three/webgpu').Mesh;
    const count = tool.geometry.getAttribute('position').count;
    sit.end(); return count;
  };
  expect(bench(true)-bench(false)).toBe(12*36);
  expect(scene.children).toHaveLength(0);
});
