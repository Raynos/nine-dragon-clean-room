import { expect, test } from 'vitest';
import { Box3, Scene, Vector3 } from 'three/webgpu';
import { Shape } from '../../src/look/parts/shape';
import { guestsIn } from '../../src/zone/people';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { load } from '../../src/zone/supply/cargo';
import { lines, linesFor, progress, type Goods } from '../../src/zone/supply/timetable';
import { show } from '../../src/zone/supply/view';
import { ticket } from '../../src/zone/supply/ledger';
import { SaveShelf } from './saves/shelf';

test('the Cloud Gardens courier makes room for a traveller at the post and keeps the freight clock', async () => {
  const line = linesFor('wind'), hand = line.hands[0], visit = new SaveShelf().visit();
  for (const wall of [-1, 1]) {
    const scene = new Scene(), pos = { x: 213, y: 412, z: -122.7 };
    const phys = {
      cast: (_x: number, _y: number, _z: number, dx: number) => wall * dx > 0 ? { t: .1 } : null,
      below: (_x: number, y: number) => ({ t: y - 412 }),
    };
    const o = { visit, game: { scene, hero: { pos } }, fight: { place: { phys } }, near: () => true } as unknown as Zone;
    const view = show(o, streetLife(visit), line, hand);
    await view.ready();
    const sample = () => [...guestsIn(scene)].flatMap(q => q.now(.05)).find(a => a.who.id === 'supply/pattern')!.pos;
    let clear = Infinity, fastest = 0;
    let prev = null;
    // Includes the return turn and repeated sorting trips to the post.
    for (let i = 0; i < 760; i++) {
      const time = i / 20 - line.offset;
      view.tick(time, .05);
      const p = sample(), at = progress(line, hand, time).at;
      clear = Math.min(clear, Math.hypot(p.x - pos.x, p.z - pos.z));
      expect((p.x - at.x) * wall).toBeLessThan(.001);
      if (prev) fastest = Math.max(fastest, Math.hypot(p.x - prev.x, p.z - prev.z) * 20);
      prev = { ...p };
    }
    expect(clear).toBeGreaterThan(.77);
    expect(fastest).toBeLessThan(2.4);
    pos.y += 3;
    for (let i = 0; i <= 30; i++) view.tick((760 + i) / 20 - line.offset, .05);
    const onTime = progress(line, hand, 790 / 20 - line.offset).at;
    expect(sample().x).toBeCloseTo(onTime.x);
    expect(sample().z).toBeCloseTo(onTime.z);
    view.stop();
  }
});

test('pass each bowl separately through the East Cliff window above the pavement', async () => {
  const visit = new SaveShelf().visit(), scene = new Scene(), life = streetLife(visit);
  const line = linesFor('breakfast'), id = 'job/supply/breakfast';
  const o = { visit, game: { scene }, near: () => true } as unknown as Zone;
  const view = show(o, life, line, line.hands[1]);
  await view.ready();
  const visible = () => scene.children[0].children.filter(p =>
    p.visible && p.position.z > 10.13 && p.position.z < 10.5 && p.position.y > 250.9 && p.position.y < 251.23);
  life.start(id, { occurrence: 1, step: 'one', where: 'sash', load: 'three' });
  for (const [step, count] of [['one', 0], ['two', 1], ['three', 2]] as const) {
    if (count) life.advance(id, 1, { step, where: 'sash', load: count === 1 ? 'two' : 'one' });
    view.tick(visit.city.clock.now + .65, .1);
    expect(visible()).toHaveLength(count);
  }
  life.finish(id, 1, { result: 'won', choice: 'window' });
  view.tick(visit.city.clock.now + 1, .1);
  expect(visible()).toHaveLength(3);
  view.stop();
  expect(scene.children).toHaveLength(0);
});

test('holding the shelf turns the two Rope Street porters together and releasing it sets them back', async () => {
  const visit = new SaveShelf().visit(), scene = new Scene(), life = streetLife(visit);
  const line = linesFor('bedding'), id = 'job/supply/bedding';
  let held = false;
  const o = { visit, game: { scene, hand: { isHeld: () => held } }, near: () => true } as unknown as Zone;
  const view = show(o, life, line, line.hands[1]);
  await view.ready();
  const pair = () => [...guestsIn(scene)].flatMap(q => q.now(.05)).filter(a => a.who.id.startsWith('supply/shelf-'));
  life.start(id, { occurrence: 1, step: 'hold', where: 'shelf', load: 'shelf' });
  view.tick(1, .016);
  expect(pair()).toHaveLength(2);
  const from = pair().map(a => ({ ...a.pos }));
  held = true;
  view.tick(1.1, .1);
  view.tick(2.33, .1);
  for (const [i, body] of pair().entries()) {
    expect(Math.hypot(body.pos.x - from[i].x, body.pos.z - from[i].z)).toBeGreaterThan(.78);
    expect(body.pose).toBeTypeOf('function');
  }
  held = false;
  view.tick(2.36, .03);
  view.tick(3.8, .05);
  expect(pair().map(a => a.pos)).toEqual(from);
  expect(life.read(id)?.step).toBe('hold');
  view.stop();
  expect(pair()).toHaveLength(0);
});

test('a load fits between both hands, keeps its colours and never becomes a NaN triangle', () => {
  const width: Record<Goods, number> = { breakfast:.32, bedding:.5, light:.28, materials:.35, wind:.56 };
  for (const id of Object.keys(width) as Goods[]) for (const back of [false, true]) {
    const s = new Shape(); load(s,id,back);
    const g = s.build();
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(new Vector3());
    expect(size.x,id).toBeCloseTo(width[id],1);
    expect(size.y,id).toBeGreaterThan(.05);
    expect(size.z,id).toBeLessThan(.46);
    expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);
    g.dispose();
  }
});

test('every stage renders actual moving crew, retires them and frees every prop on unload', async () => {
  const visit = new SaveShelf().visit(), scene = new Scene(), life = streetLife(visit);
  const o = {visit,game:{scene},near:()=>true} as unknown as Zone;
  for (const line of lines) {
    for (const hand of line.hands) {
      const view=show(o,life,line,hand);
      await view.ready();
      const sample=() => [...guestsIn(scene)].flatMap(q=>q.now(.05)).find(a=>a.who.id==='supply/'+hand.id);
      view.tick(hand.first-line.offset+3.15,.05);
      const body=sample()!, p={...body.pos};
      expect(body.pose).toBeTypeOf('function');
      view.tick(hand.first-line.offset+3.35,.2);
      expect(sample()?.doing).toBe('walk');
      expect(Math.hypot(body.pos.x-p.x,body.pos.z-p.z)).toBeGreaterThan(.05);
      expect(scene.children).toHaveLength(1);
      view.stop();
      expect([...guestsIn(scene)]).toHaveLength(0);
      expect(scene.children).toHaveLength(0);
    }
  }
});

test('the cook has a real seat at the next meal, the bowl and seat are in the room and gone when the hero leaves', async () => {
  const visit=new SaveShelf().visit(), scene=new Scene(), life=streetLife(visit), line=linesFor('breakfast');
  const o={visit,game:{scene},near:()=>true} as unknown as Zone, view=show(o,life,line,line.hands[2]);
  const chairs=()=>[...guestsIn(scene)].flatMap(q=>q.now(.016)).filter(a=>a.doing==='sit');
  await view.ready();
  view.tick(1,.016);expect(chairs().length).toBe(0);
  life.start(ticket(line),{ occurrence:1,step:'sealed',due:5 });
  life.finish(ticket(line),1,{ choice:'walk',result:'won' });
  view.tick(6,.016);expect(chairs().length).toBe(1);
  expect(chairs()[0].pos).toEqual({x:68.5,y:211,z:2.5});
  expect(new Box3().setFromObject(scene).isEmpty()).toBe(false);
  view.stop();expect(chairs()).toHaveLength(0);
});
