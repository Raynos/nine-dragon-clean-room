import { afterEach, expect, test } from 'vitest';
import { Big, type BigEvent, type Staged, type How } from '../../src/zone/big';
import { Keeper } from '../../src/zone/keeper';
import type { Zone } from '../../src/zone/open';
import events from '../../src/zone/parts/events';
import { errand } from '../../src/zone/pay';
import { street } from '../../src/zone/people';
import { streetLife, type StreetEntry, type StreetStep } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

afterEach(() => { street.event = null; street.soon = null; });
const id = 'dock-alarm', key = 'event/' + id;
const alarm: BigEvent = { id, name: 'At the pier', level: 1, first: 10, again: { won: 600, lost: 1200, left: 60 }, makes: () => Promise.reject(new Error('staged separately')) };

function pier(box: SaveShelf) {
  const visit = box.visit(), keeper = new Keeper(visit, null), life = streetLife(visit);
  const state = { can: true, begun: 0, saved: null as Readonly<StreetEntry> | null, outcome: null as How | null, busy: false,
    away: null as How | null, next: { step: 'bell' } as StreetStep, paid: 0, threw: false, seen: [] as (How | undefined)[], notes: [] as string[] };
  const staged: Staged = {
    can: () => state.can, begins() { state.begun++; }, tick: () => state.outcome, rests(_, been) { state.seen.push(been?.how); },
    leaves: () => 'left', end() {}, save: () => state.next,
    resume(saved) { state.saved = saved; state.next = { step: saved.step, who: saved.who, load: saved.load, where: saved.where }; },
    away: () => state.away,
  };
  const zone = { visit, calm: true, get busy() { return state.busy; }, soon: () => keeper.soon(), mmo: { note(n: { what: string }) { state.notes.push(n.what); } },
    haul: { level: 3, gives() { if (state.threw) throw Error('failed'); state.paid++; } } } as unknown as Zone;
  const big = new Big(zone, alarm, staged);
  const tick = (dt = 0.1) => { big.tick(dt); keeper.tick(dt); };
  return { state, visit, keeper, big, tick, here: () => life.read(key) };
}

test('an unload suspends a delivery and only a free street resumes it at the last handoff', () => {
  const box = new SaveShelf('after-mission-2'), first = pier(box);
  first.tick(11); expect(first.state.begun).toBe(1);
  first.state.next = { step: 'transfer', who: 'ning', load: 'steel', where: 'lower-pier', progress: 2 };
  first.tick();
  first.big.end(); first.keeper.stop();
  expect(first.visit.before).toHaveLength(0);
  expect(first.big.been).toBeNull(); expect(street.event).toBeNull();
  const back = pier(box); back.state.busy = true; back.tick(11);
  expect(back.state.saved).toBeNull(); expect(back.state.begun).toBe(0);
  back.state.busy = false; back.tick(2);
  expect(back.state.saved).toMatchObject({ occurrence: 1, ...first.state.next });
  expect(back.state.begun).toBe(0);
  expect(back.state.notes).toEqual([]);
  expect(street.event).toBe(id);
  back.state.outcome = 'won'; back.tick(); back.big.end(); back.big.end();
  expect(back.state.paid).toBe(1); expect(back.big.been?.won).toBe(1);
  const loot = back.visit.earner.person.coins;
  const returned = pier(box); returned.tick(11);
  expect(returned.visit.earner.person.coins).toBe(loot);
  expect(returned.here()).toMatchObject({ result: 'won', occurrence: 1, paid: ['first'] });
  expect(returned.state.seen).toEqual(['won']); expect(returned.state.paid).toBe(0);
  returned.visit.earner.person.played += 601; returned.tick(2);
  returned.state.outcome = 'won'; returned.tick();
  expect(returned.here()).toMatchObject({ result: 'won', occurrence: 2, paid: ['repeat'] });
  expect(returned.big.been?.won).toBe(2);
});

test('a page hide saves the last safe point even between two ticks', () => {
  const box = new SaveShelf('red-door'), first = pier(box);
  first.tick(12); first.state.next = { step: 'gangway', where: 'tie-off', due: 889 };
  expect(first.keeper.now()).toBe('kept');
  street.event = null;
  const next = pier(box); next.tick(0.1);
  expect(next.state.saved).toMatchObject({ ...first.state.next, occurrence: 1 });
  next.state.away = 'left'; next.big.end(); next.keeper.stop();
  expect(pier(box).here()).toMatchObject({ result: 'left', paid: [] });
});

test('walk past a bell, return when eligible, lose and mend once without rewriting the loss', () => {
  const box = new SaveShelf('old-room'), first = pier(box);
  first.tick(11); first.state.outcome = 'left'; first.tick(); first.big.end();
  const missed = pier(box); missed.tick(11);
  expect(missed.state.begun).toBe(0); expect(missed.state.seen).toEqual(['left']);
  missed.visit.earner.person.played += 61; missed.tick(2);
  missed.state.outcome = 'lost'; missed.tick(); missed.big.end();
  expect(missed.state.paid).toBe(0);
  const fix = pier(box); fix.big.mends(); fix.big.mends(); fix.keeper.stop();
  expect(fix.state.paid).toBe(1);
  const again = pier(box); again.big.mends(); again.tick();
  expect(again.state.paid).toBe(0);
  expect(again.big.been).toMatchObject({ how: 'won', won: 0 });
  expect(again.here()).toMatchObject({ result: 'lost', repaired: 'mend', occurrence: 2, paid: ['repair'] });
  expect(again.state.seen).toEqual(['won']);
});

test('a pre-V3 loss can still be mended, and the first genuine win still pays as a side story', () => {
  const box = new SaveShelf('after-mission-6'), old = box.visit();
  old.file.mine.get(events).been[id] = { how: 'lost', at: 1, won: 0 }; old.keep();
  const fix = pier(box); fix.big.mends(); fix.keeper.stop();
  const win = pier(box); win.visit.earner.person.played += 601;
  const { level, coins } = win.visit.earner.person;
  win.tick(12); win.state.outcome = 'won'; win.tick();
  expect(win.visit.earner.person.coins).toBe(coins + errand('side', level).coins);
  expect(win.here()).toMatchObject({ result: 'won', occurrence: 2, paid: ['first'] });
});

test('a failed public reward is retried on return once at the original rate', () => {
  const box = new SaveShelf('after-mission-2'), interrupted = pier(box);
  const { coins, level } = interrupted.visit.earner.person;
  interrupted.tick(11); interrupted.state.threw = true; interrupted.state.outcome = 'won';
  expect(() => interrupted.tick()).toThrow('failed');
  expect(interrupted.visit.earner.person.coins).toBe(coins);
  interrupted.keeper.stop();
  const pay = pier(box); pay.tick(); pay.keeper.stop();
  expect(pay.state.paid).toBe(1); expect(pay.big.been?.won).toBe(1);
  const paid = pier(box); paid.tick();
  expect(paid.state.paid).toBe(0);
  expect(paid.visit.earner.person.coins).toBe(coins + errand('side', level).coins);
  expect(paid.here()).toMatchObject({ result: 'won', paid: ['first'] });
});
