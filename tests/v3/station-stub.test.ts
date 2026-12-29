import { expect, test } from 'vitest';
import { streetLife } from '../../src/zone/street-life';
import lane from '../../src/zone/neighbourhood/station-road/orders';
import { stub, STUB } from '../../src/zone/neighbourhood/station-road/stub';
import { settle, take, turn } from '../../src/zone/neighbourhood/work';
import { SaveShelf } from './saves/shelf';

function play(shelf: SaveShelf) {
  const visit = shelf.visit(), life = streetLife(visit);
  const now = () => visit.city.clock.now;
  const read = () => turn(life,stub,now());
  function press(step: string, index = 0) {
    const t = read()!;
    expect(t.step).toBe(step);
    expect(lane.stops).toHaveProperty(t.at);
    return take(life,stub,t,index,now());
  }
  return { read, life, visit, now, press };
}

test('walking the station before taking the ticket creates no order or supper', () => {
  const a = play(new SaveShelf('after-mission-6'));
  expect(lane.work).toContain(stub);
  expect(a.read()?.started).toBe(false);
  expect(a.life.read(STUB)).toBeUndefined();
  expect(lane.clues[0]!.read(a.life,20.1)).toBeUndefined();
});

for (const save of ['after-mission-6','all-over']) test.each(['hatch','punch'])(
  'carry the cuts across two title returns, '+save+' with %s',
  choice => {
    const shelf = new SaveShelf(save), a = play(shelf);
    const first = a.read()!;
    expect(a.press('halves')?.changed).toBe(true);
    expect(take(a.life,stub,first,0,a.now())).toBeNull();
    a.press('clock');
    expect(a.read()?.tool).toMatchObject({kind:'dial',aim:1});
    a.press('paste');
    expect(a.press('hands')?.changed).toBe(false);
    expect(a.life.read(STUB)).toMatchObject({step:'hands',load:'clock-cut'});
    a.visit.keep();
    const copy = shelf.copy(), b = play(copy);
    b.visit.city.tick(2159);
    b.press('hands',1); b.press('crossing');
    expect(b.read()?.at).toBe('tin');
    expect(b.press('tin')?.changed).toBe(false);
    expect(settle(b.life,stub,()=>{ throw Error('early pay'); })).toBe(false);
    b.press('tin',1);
    const stale = b.read()!;
    expect(b.life.read(STUB)).toMatchObject({where:'hatch',load:'three-slices'});
    b.press('window', choice==='punch'?1:0);
    expect(take(b.life,stub,stale,0,b.now())).toBeNull();
    b.visit.keep();
    const back = copy.copy(), c = play(back), rewards: string[] = [];
    expect(c.life.read(STUB)).toMatchObject({choice,result:'won'});
    expect(c.read()).toBeNull();
    const clue = (hour: number) => lane.clues[0]!.read(c.life,hour);
    expect(clue(20.1)).toContain(choice==='hatch'?'mandarins':'clinic');
    expect(clue(6)).toContain(choice==='hatch'?'drying':'programme');
    expect(settle(c.life,stub,k=>rewards.push(k))).toBe(true);
    c.visit.keep();
    const d = play(back.copy());
    expect(settle(d.life,stub,k=>rewards.push(k))).toBe(false);
    expect(rewards).toEqual(['side']);
  });
