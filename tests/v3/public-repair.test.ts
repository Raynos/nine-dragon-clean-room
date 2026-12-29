import { expect, test } from 'vitest';
import { Big, type BigEvent, type Staged, type How } from '../../src/zone/big';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { report } from '../../src/zone/public/away';
import { oldRepair } from '../../src/zone/public/repair';
import { eventKey, incidents } from '../../src/zone/public/sites';
import events from '../../src/zone/parts/events';
import { SaveShelf } from './saves/shelf';

function visit(box: SaveShelf, id: 'on-the-cart' | 'one-tap') {
  const v = box.visit(), at = { x: 0, y: 0, z: 0 };
  const state = { offered: [] as readonly Offer[], paid: 0 };
  const o = { busy:true, step:415, game: { hero: { pos: at }, sound() {} }, mmo: { note() {} }, offers(set: Offer[]) { state.offered = set; },
    marks() {}, visit: v, soon() { v.keep(); }, haul: { gives() { ++state.paid; } } } as unknown as Zone;
  const stage: Staged = { can: () => true, begins() {}, rests() {}, tick: () => null, leaves: () => 'left', end() {} };
  const event = { id, name: incidents[id].name, level: 1, first: 30, again: { won: 2400, left: 1500, lost: Infinity },
    witnessed: (_o: Zone, how: How) => report(v, id, how), makes: async () => stage } satisfies BigEvent;
  let big: Big;
  oldRepair(o, id, stage, () => big.mends());
  big = new Big(o, event, stage);
  big.tick(0.1);
  return { v, big, stage, state, use() { const h = state.offered[0]!; Object.assign(at, h.at); h.press(); } };
}

for (const [id, how] of [['on-the-cart', 'lost'], ['on-the-cart', 'left'], ['one-tap', 'left']] as const) {
  test(id + ' ' + how + ' remembers an interrupted repair and never counts the job as a first win', () => {
    const box = new SaveShelf(), v = box.visit(), key = eventKey(id);
    const life = streetLife(v);
    life.start(key, { occurrence: 1, step: 'first' }); life.finish(key, 1, { result: how });
    v.file.mine.get(events).been[id] = { how, at: 12, won: 0 };
    report(v, id, how); v.keep();
    const a = visit(box, id), first = a.state.offered[0]!;
    expect(first.word).toBe(incidents[id].repair[how]);
    first.press(); expect(a.stage.can()).toBe(true);
    a.use(); expect(a.stage.can()).toBe(false);
    a.big.end();
    const b = visit(box, id); expect(b.state.offered[0]?.at).not.toEqual(first.at);
    b.use(); b.big.tick(0.2);
    expect(b.state.paid).toBe(1); expect(b.big.been).toMatchObject({ how: 'won', won: 0 });
    b.big.end();
    const c = visit(box, id);
    expect(c.state.offered).toEqual([]);
    expect(c.state.paid).toBe(0);
    expect(streetLife(c.v).read(key)).toMatchObject({ result: how, repaired: 'mend', paid: ['repair'] });
  });
}

test('the padlock route still belongs to the original tap fight', () => {
  const box = new SaveShelf(), v = box.visit();
  v.file.mine.get(events).been['one-tap'] = { how: 'lost', at: 0, won: 0 }; v.keep();
  expect(visit(box, 'one-tap').state.offered).toEqual([]);
});
