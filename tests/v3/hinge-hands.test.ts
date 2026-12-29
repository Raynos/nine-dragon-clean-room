import { Group } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Page } from '../../src/menu/data';
import { counter, introduce } from '../../src/zone/neighbourhood/new-tower/counter';
import { CHUTE, HINGE, MAP, RUN } from '../../src/zone/neighbourhood/new-tower/fitter';
import { hands, tryFor } from '../../src/zone/neighbourhood/new-tower/hands';
import { stops, type Site } from '../../src/zone/neighbourhood/new-tower/stops';
import { sill, tub, washing } from '../../src/zone/neighbourhood/new-tower/washer';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Offer, Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import hours from '../../story/city-hours.json';
import { SaveShelf } from './saves/shelf';

function place() {
  const visit = new SaveShelf('red-door').visit(), life = streetLife(visit);
  const { clock } = visit.city;
  clock.tick(clock.until(12.03));
  const game = { hero: { pos: { ...stops.bench }, grounded: true }, scene: new Group(), sound() {} };
  let offers: readonly Offer[] = [], page: Page | null = null, paid = 0;
  const notes: string[] = [], state = { calm: true };
  const z = {
    game, visit, get calm() { return state.calm; },
    offers(list: Offer[]) { offers = list; },
    near(p: typeof game.hero.pos, r: number) {
      const at = game.hero.pos;
      return Math.hypot(at.x - p.x, at.z - p.z, at.y - p.y) <= r;
    },
    menu(use: (shut: () => void) => Page) { page = use(() => { page = null; }); },
    mmo: { note(m: { text: string }) { notes.push(m.text); } },
    haul: { gives() { paid++; } }, soon() {},
  } as unknown as Zone;
  const end = introduce(z), street = new Scenery(z, life);
  hands(street);
  function step(site: Site, dt = .2) {
    game.hero.pos = { ...stops[site] };
    clock.tick(dt);
    street.draw();
    return offers[0];
  }
  function press(site: Site, index = 0, dt = .2) {
    const q = step(site, dt);
    expect(q?.at, site).toEqual(stops[site]);
    q.press();
    if (page) {
      const row = page.rows().filter(r => 'act' in r)[index];
      if ('act' in row) row.do();
    }
  }
  const close = () => { street.end(); end(); };
  return { visit, life, step, press, close, game, street, notes, state,
    offers: () => offers, pay: () => paid, clock };
}

test('both marks have to be visited, the porter must finish and the brass must line up', () => {
  const p = place();
  p.press('bench');
  const held = p.step('stair');
  expect(held.hold).toBeGreaterThan(.2);
  expect(p.step('stair')).toBe(held);
  held.press();
  expect(p.step('stair')).toBeUndefined();
  p.press('arc');
  p.press('load');
  p.press('pin');
  expect(p.notes.at(-1)).toContain('room');
  expect(p.life.read(HINGE)?.step).toBe('pin');
  p.press('pin', 0, tryFor);
  expect(p.notes.at(-1)).toContain('shoulder');
  p.press('pin', 0, 2.2);
  expect(p.life.read(HINGE)?.step).toBe('fit');
  p.press('bench', 1);
  expect(p.life.read(HINGE)?.choice).toBe('shelf');
  p.press('shelf');
  expect(p.notes.at(-1)).toContain('wrapper');
  expect(p.pay()).toBe(1);
  p.close();
});

test('one button stays caught, the second joint steadies it and a wrong address returns the parcel', () => {
  const p = place();
  expect(p.step('trace')).toBeUndefined();
  p.press('chute');
  p.press('chute');
  expect(p.life.read(CHUTE)?.step).toBe('slide');
  expect(p.notes.at(-1)).toContain('button');
  p.press('chute', 0, 19);
  expect(p.life.read(CHUTE)?.result).toBe('won');
  p.press('trace');
  p.press('shelf');
  expect(p.life.read(RUN)?.load).toBe('fan');
  expect(p.notes.at(-1)).toContain('corners');
  p.press('tea');
  expect(p.life.read(RUN)?.choice).toBe('fan');
  expect(p.pay()).toBe(2);
  p.close();
});

test('feet must be on the stack and the cloth open before the rubbing is taken', () => {
  const p = place();
  p.press('kite');
  p.game.hero.grounded = false;
  expect(p.step('crate')).toBeUndefined();
  p.game.hero.grounded = true;
  const up = p.step('crate');
  p.game.hero.pos.y -= 1.18;
  up.press();
  expect(p.life.read(MAP)?.step).toBe('up');
  p.press('crate');
  p.press('trace');
  const lap = 9.6;
  p.press('wash', 0, lap + .11 - p.clock.now % lap);
  expect(p.life.read(MAP)?.step).toBe('wash');
  p.press('wash', 0, 3);
  expect(p.life.read(MAP)?.choice).toBe('fold');
  expect(p.pay()).toBe(0);
  p.close();
});

test('Yan-yi cleans, trades a white bar for blue and gathers both ends before the shift stops', () => {
  const p = place();
  washing(p.street);
  const [q] = guestsIn(p.game.scene);
  p.clock.tick(p.clock.until(8));
  expect(p.step('wash')?.word).toContain('tub');
  expect(q.now(0)[0].pos).toEqual(tub);
  expect(q.now(0)[0].holds).toEqual(['tub']);
  p.clock.tick(p.clock.until(11.01));
  expect(p.step('wash')?.word).toContain('bars');
  const before = q.now(0)[0].inHands;
  expect(typeof before).toBe('function');
  p.clock.tick(18.4);
  expect(q.now(0)[0].inHands).not.toBe(before);
  p.clock.tick(p.clock.until(20.7));
  expect(p.step('wash')?.word).toContain('line');
  expect(q.now(0)[0].pos).toEqual(sill);
  p.life.start(MAP, { occurrence: 1, step: 'wash' });
  expect(p.step('wash')?.word).toContain('Rub');
  expect(p.offers()).toHaveLength(1);
  p.clock.tick(p.clock.until(21.1));
  expect(p.step('wash')).toBeUndefined();
  expect(q.now(0)).toHaveLength(0);
  p.close();
  expect([...guestsIn(p.game.scene)]).toHaveLength(0);
});

test('darkness, fighting, the mission and retirement silence stale buttons without progress', () => {
  const p = place(), q = p.step('chute');
  p.state.calm = false;
  q.press();
  expect(p.step('chute')).toBeUndefined();
  p.state.calm = true;
  p.clock.tick(p.clock.until(21.02));
  q.press();
  expect(p.step('chute')).toBeUndefined();
  expect(p.step('bench')?.word).toContain('hours');
  p.clock.tick(p.clock.until(7.1));
  p.visit.quests.save.past[hours.lastDay] = ['studio'];
  q.press();
  expect(p.step('bench')).toBeUndefined();
  delete p.visit.quests.save.past[hours.lastDay];
  const recent = p.step('chute');
  p.close();
  recent.press();
  expect(p.life.read(CHUTE)).toBeFalsy();
  expect(p.offers()).toEqual([]);
  expect(counter(p.visit)).toBeUndefined();
});
