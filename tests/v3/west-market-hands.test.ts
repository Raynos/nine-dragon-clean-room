import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { TOLL } from '../../src/districts/west-market/toll';
import type { Person } from '../../src/kit/carry';
import { BASKET } from '../../src/zone/neighbourhood/west-market/basket';
import { handsOf } from '../../src/zone/neighbourhood/west-market/carry';
import { hands } from '../../src/zone/neighbourhood/west-market/hands';
import { POLE, TOWEL } from '../../src/zone/neighbourhood/west-market/jobs';
import { stops } from '../../src/zone/neighbourhood/west-market/stops';
import { endOf, pointAt, startOf } from '../../src/zone/neighbourhood/west-market/turns';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function fixture(id: string, step: string, at: Vec, who = 'upper') {
  const visit = new SaveShelf('after-mission-6').visit();
  const life = streetLife(visit), sounds: string[] = [], notes: string[] = [], awards: string[] = [];
  life.start(id, { occurrence: 1, step, who });
  const game = {
    armed: true,
    hero: { pos: { ...at }, people: [] as Person[], grounded: true, room: () => true,
      take(p: Person) { this.people.push(p); return true; }, empty() { this.people.length = 0; } },
    sound(s: string) { sounds.push(s); },
  };
  let current: Offer | undefined;
  const o = {
    game, visit, calm: true, film: false, busy: true,
    offers(list: Offer[]) { current = list[0]; },
    near(p: Vec, r: number) {
      const h = game.hero.pos;
      return Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) < r;
    },
    soon() {}, mmo: { note(n: {text: string}) { notes.push(n.text); } },
    haul: { gives(_: unknown, name: string) { awards.push(name); } },
  };
  const handler = hands(o as unknown as Zone, life);
  const tick = (p?: Vec) => {
    if (p) Object.assign(game.hero.pos, p);
    handler.tick(1 / 60);
  };
  const press = () => {
    tick(); expect(current).toBeDefined();
    const old = current!;
    old.press();
    old.press();
    tick();
  };
  const walk = (p: Vec) => {
    const a = { ...game.hero.pos };
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      tick({ x: a.x + s * (p.x - a.x), y: a.y + s * (p.y - a.y), z: a.z + s * (p.z - a.z) });
    }
  };
  tick();
  return { o, game, visit, life, awards, notes, press, tick, walk, handler, get offer() { return current; } };
}

test('the low house still offers a free weighing after the last receipt',()=>{
  const q=fixture(BASKET,'match',stops.porch);
  q.life.finish(BASKET,1,{result:'won',choice:'low'});
  const record=JSON.stringify(q.life.read(BASKET));
  let turns=0,press=false;
  const input={move:{x:0,y:0},isHeld:()=>false,consume:()=>press,letGo(){}};
  const plays=(p:import('../../pages/one/types').Playing,done:(how:'done')=>void)=>{
    turns++;input.move.x=0;press=false;
    expect(p.tick(.26)).toBe('on');
    input.move.x=-1;p.tick(.04);p.tick(.42);
    expect(p.prompt?.text).toContain('centre');
    press=true;
    expect(p.tick(.04)).toBe('done');
    p.stop();done('done');return true;
  };
  Object.assign(q.o,{input,plays});
  q.tick();
  const old=q.offer!;
  expect(old.word).toBe('Test Fook’s scale');
  q.tick(stops.beam);old.press();
  expect(turns).toBe(0);
  q.tick(stops.porch);q.press();q.press();
  expect(turns).toBe(2);
  expect(q.notes).toHaveLength(2);
  expect(q.awards).toEqual([]);
  expect(JSON.stringify(q.life.read(BASKET))).toBe(record);
});

for (const who of ['upper', 'lower']) test(who + ' end, pause at every ledge and give the load back once', () => {
  const q = fixture(POLE, 'lift0', stops.sling, who);
  for (let i = 0; i < 6; i++) {
    q.press();
    expect(handsOf(q.visit)).toMatchObject({ leg: i, upper: who === 'upper' });
    expect(q.game.hero.people).toHaveLength(1);
    expect(q.game.armed).toBe(false);
    for (let s = startOf(i); s < endOf(i); s += .14) q.tick(pointAt(s));
    q.tick(pointAt(endOf(i)));
    q.press();
    expect(q.game.hero.people).toEqual([]);
    expect(q.game.armed).toBe(true);
    expect(handsOf(q.visit)).toBeUndefined();
    q.visit.city.clock.tick(120);
  }
  expect(q.life.read(POLE)?.result).toBe('won');
  expect(q.awards).toEqual(['The Blind Turn']);
});

test('a dropped towel load returns to the nearest saved fork and the late hand cannot claim it', () => {
  const q = fixture(TOWEL, 'lift', stops.hook);
  q.press();
  q.walk(stops.towel);
  const late = q.offer!;
  expect(late).toBeDefined();
  q.tick(stops.gate);
  late.press();
  expect(q.life.read(TOWEL)?.step).toBe('lift');
  expect(q.game.hero.people).toHaveLength(0);
  q.tick(stops.hook); q.press(); q.walk(stops.towel); q.press();
  expect(q.life.read(TOWEL)?.step).toBe('back');
  q.o.film = true;
  q.tick();
  expect(q.life.read(TOWEL)?.step).toBe('take');
  q.o.film = false;
  q.press(); q.walk(stops.hook); q.press();
  expect(q.awards).toEqual(['Who Was Here First?']);
  expect(q.game.hero.people).toHaveLength(0);
});

test('a save made halfway through the third descent resumes on the last board, without a borrowed pose', () => {
  const q = fixture(POLE, 'go2', pointAt(startOf(2) + 3));
  expect(q.life.read(POLE)).toMatchObject({ step:'lift2', where:'first' });
  expect(q.game.hero.people).toEqual([]);
  q.tick(stops.first); q.press();
  const passenger: Person = { id:'visitor', how:'back', kilos:45 };
  q.game.hero.people.splice(0, 1, passenger);
  q.handler.end();
  expect(q.game.hero.people).toEqual([passenger]);
  expect(q.life.read(POLE)?.step).toBe('lift2');
  expect(q.awards).toEqual([]);
});

test('a past victory cannot free another load after the toll gang has returned', () => {
  const q = fixture(BASKET, 'clear', stops.gong);
  expect(q.offer?.word).toContain('witnesses');
  q.visit.beatCamp(TOLL); q.tick();
  expect(q.offer?.word).toBe('Free the rice');
  const late = q.offer!;
  q.visit.city.clock.tick(61);
  late.press();
  expect(q.awards).toEqual([]);
  q.press();
  expect(q.life.read(BASKET)?.step).toBe('bell');
});

test('an actual clear landing offers the non-bell finish with no second payment', () => {
  const q = fixture(BASKET, 'clear', stops.gong);
  q.visit.beatCamp(TOLL); q.press();
  expect(q.life.read(BASKET)).toMatchObject({ result:'won', choice:'public' });
  expect(q.awards).toEqual(['The Weight of the Basket']);
});

test('the roof seat has a real Get up action and a stick exit, separate from sitting down', () => {
  for (const stick of [false,true]) {
    const q = fixture('secret/west-market/shoe', 'seat', stops.seat);
    let pressed = true, released = false;
    const input = {
      move:{x:0,y:0},
      consume: () => { const old = pressed; pressed = false; return old; },
      letGo() { released = true; },
    };
    const plays = (p: import('../../pages/one/types').Playing) => {
      expect(p.tick(.22)).toBe('on');
      expect(p.prompt).toBeNull();
      pressed = false;
      expect(p.tick(.31)).toBe('on');
      expect(p.prompt).toMatchObject({press:'interact',text:'Get up'});
      if (stick) input.move.x = .84;
      else pressed = true;
      expect(p.tick(.02)).toBe('done');
      p.stop();
      return true;
    };
    Object.assign(q.o, { input, plays });
    q.press();
    expect(released).toBe(true);
    const receipt=JSON.stringify(q.life.read('secret/west-market/shoe'));
    expect(q.offer?.word).toBe('Sit with the porter again');
    const old=q.offer!;
    released=false; input.move.x=0;
    q.tick(stops.shoe);old.press();
    expect(released).toBe(false);
    q.tick(stops.seat);q.press();
    expect(released).toBe(true);
    expect(q.notes).toHaveLength(1);
    expect(JSON.stringify(q.life.read('secret/west-market/shoe'))).toBe(receipt);
    expect(q.awards).toEqual([]);
  }
});
