import { expect, it } from 'vitest';
import { DAY } from '../../src/zone/clock';
import { settle } from '../../src/zone/city/district';
import news from '../../src/zone/parts/news';
import wire, { HANDLES } from '../../src/zone/parts/wire';
import { report } from '../../src/zone/public/away';
import { streetLife } from '../../src/zone/street-life';
import { changed, closed, duty, greeting, matches, meet, shift, stepAt, timeLeft } from '../../src/zone/wire/shift';
import { regulars } from '../../src/zone/wire/regulars';
import { walks } from '../../src/zone/wire/routes';
import { SaveShelf } from './saves/shelf';

settle(() => false);
it('three different encounters per person and a different place on a missed shift', () => {
  const v = new SaveShelf().visit(), names = new Set<string>();
  v.holdHour(11);
  for (const id of HANDLES) {
    names.add(regulars[id].name);
    const here = shift(v,id,false), first = meet(v,id);
    expect(meet(v,id).meetings).toBe(1);
    const said = new Set([greeting(id,first)]);
    const other = shift(v,id,false,{ ...first, apart: true });
    expect(walks[id][other].stops[0].at).not.toEqual(walks[id][here].stops[0].at);
    for (let i = 0; i < 3; i++) {
      v.earner.person.played += 35;
      said.add(greeting(id,meet(v,id)));
    }
    expect(said.size).toBe(3);
    expect(first.meetings).toBe(3);
  }
  expect(names.size).toBe(12);
});

it('held light controls the shift even as the city clock advances', () => {
  const v = new SaveShelf().visit();
  v.holdHour(10);
  expect(duty(v,'tin-cup')?.district).toBe('kitchen-line');
  expect(duty(v,'last-leaf')).toBeNull();
  expect(duty(v,'offcut')).toBeNull();
  expect(shift(v,'reed',false)).toBe(0);
  expect(shift(v,'reed',true)).toBe(1);
  v.city.clock.tick(DAY*7+.5);
  expect(duty(v,'tin-cup')?.district).toBe('kitchen-line');
  v.holdHour(20);
  expect(duty(v,'tin-cup')?.district).toBe('dragon-gate');
  expect(closed(v,'new-tower')).toBe(true);
  expect(v.file.mine.get(wire).met).toEqual({});
});

it('the same handoff is reconstructed after a week, in every order of asking for a worker', () => {
  const trip = { out: { way: [], lengths: [0,7.5] }, back: { way: [], lengths: [0,9.4] } };
  for (let n = 0; n < HANDLES.length; n++) {
    const saved = new Map<number, ReturnType<typeof stepAt>>();
    for (let now = 0; now <= 7*DAY; now += 30) saved.set(now, stepAt(trip,now,n));
    let agrees = true;
    for (const [now,p] of [...saved].reverse()) agrees &&= JSON.stringify(stepAt(trip,now,n)) === JSON.stringify(p);
    expect(agrees).toBe(true);
    expect(new Set(Array.from(saved.values(), p => p.motion))).toEqual(new Set(['habit','hold','carry']));
  }
});

it('a live handoff has a deadline, a specific occurrence and no forecast masquerading as news', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  life.start('event/on-the-cart', { step: 'warning', occurrence: 5, due: 67 });
  const a = duty(v,'long-step')!;
  expect(timeLeft(v,a.event!)).toBe(' · 1:07 left');
  expect(changed(v,a)).toMatch(/No result/);
  expect(matches(a,{ kind:'public', id:a.id, cause:'on-the-cart', occurrence: 4 })).toBe(false);
  expect(matches(a,{ kind:'public', id:a.id, cause:'on-the-cart', occurrence: 5 })).toBe(true);
  life.advance('event/on-the-cart',5,{ step:'push', progress:2 });
  expect(duty(v,'long-step')?.key).not.toBe(a.key);
  v.earner.person.played += 68;
  expect(duty(v,'long-step')?.event).toBeUndefined();
  expect(changed(v,duty(v,'long-step')!)).not.toMatch(/bed|door|cage/);
  expect(life.read('event/on-the-cart')?.result).toBeUndefined();
});

it('only a participant knows first. Neighbours and far streets hear the saved result after 600 and 1800 seconds', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  v.holdHour(20);
  life.start('event/on-the-cart',{ step:'push', occurrence:1 });
  life.finish('event/on-the-cart',1,{ result:'lost' });
  report(v,'on-the-cart','lost');
  const hears = () => changed(v,duty(v,'tin-cup')!);
  const far = () => changed(v,duty(v,'spare-coil')!);
  expect(changed(v,duty(v,'long-step')!)).toMatch(/boarded/);
  v.city.clock.tick(599);
  expect(hears()).not.toMatch(/boarded/);
  v.city.clock.tick(1);
  expect(hears()).toMatch(/boarded/);
  v.city.clock.tick(1199);
  expect(far()).not.toMatch(/boarded/);
  v.city.clock.tick(1);
  expect(far()).toMatch(/boarded/);
  life.mend('event/on-the-cart',1,'boards'); report(v,'on-the-cart','won');
  expect(changed(v,duty(v,'long-step')!)).toMatch(/boarded.*repair/);
  expect(hears()).not.toMatch(/repair/);
  v.city.clock.tick(600);
  expect(hears()).toMatch(/boarded.*repair/);
  expect(v.file.mine.get(news).said).toEqual({});
});

it('freight news travels from Porters’ Row and the two West Market callers keep distinct records', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  v.earner.person.level = 10;
  v.quests.save.over.push({ id:'m2',how:'done' },{ id:'m6',how:'done' });
  life.start('event/blackout',{ step:'guard', who:'freight', occurrence:1 });
  life.finish('event/blackout',1,{ result:'lost' });
  report(v,'blackout','lost');
  expect(changed(v,duty(v,'spare-coil')!)).toMatch(/freight hall/);
  const far = () => changed(v,duty(v,'reed')!);
  expect(far()).not.toMatch(/freight hall/);
  v.city.clock.tick(1800);
  expect(far()).toMatch(/freight hall/);
  life.start('event/on-the-cart',{ step:'push', occurrence:1 });
  expect(duty(v,'long-step')?.event?.id).toBe('on-the-cart');
  expect(changed(v,duty(v,'spare-coil')!)).toMatch(/freight hall/);
  life.finish('event/on-the-cart',1,{ result:'won' });
  report(v,'on-the-cart','won');
  expect(changed(v,duty(v,'long-step')!)).toMatch(/bed/);
  expect(changed(v,duty(v,'spare-coil')!)).toMatch(/freight hall/);
});
