import { Scene, Vector3, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import { people } from '../../src/districts/hum-street/people';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { streetLife } from '../../src/zone/street-life';
import street from '../../src/zone/neighbourhood/hum-street/orders';
import { FAN } from '../../src/zone/neighbourhood/hum-street/voice';
import { linesFor, progress } from '../../src/zone/supply/timetable';
import { SaveShelf } from './saves/shelf';

const site = async (phone = false) => {
  const scene = new Scene(), visit = new SaveShelf('after-mission-6').visit();
  const life = streetLife(visit), sounds: string[] = [];
  const place = new Scenery({ visit, calm: true, game: { scene, told: { phone },
    sound(id: string) { sounds.push(id); } }, near: () => true } as unknown as Zone, life);
  expect(street).toHaveProperty('scene');
  const { show } = await street.scene();
  show(place); await place.ready();
  const get = (name: string) => scene.getObjectByName(name)!;
  function tick(dt: number) { visit.city.tick(dt); place.draw(); place.draw(); }
  return { scene, visit, life, place, sounds, get, tick };
};

test.each([true, false])('the loose plug, the reply and the clamp agree through loading, phone %s', async phone => {
  const { scene, life, place, get, tick } = await site(phone);
  const plug = get('spare plug'), strip = get('fan paper'), needle = get('fan pointer');
  const initial = plug.rotation.z;
  expect(life.start(FAN,{ occurrence: 1, step: 'plug' })).toBe(true);
  tick(.1); expect(plug.rotation.z).toBeCloseTo(initial);
  life.advance(FAN, 1, { step: 'vane' }); tick(.69);
  expect(Math.abs(plug.rotation.z-initial)).toBeGreaterThan(.6);
  const moves: number[] = [], pointer: number[] = [];
  for (let n=0; n<150; n++) { tick(.06); moves.push(strip.rotation.x); pointer.push(needle.rotation.z); }
  expect(Math.max(...moves)-Math.min(...moves)).toBeGreaterThan(.4);
  expect(Math.max(...pointer)-Math.min(...pointer)).toBeGreaterThan(.4);
  const shoe = get('sliding pickup'), x = shoe.position.z;
  life.advance(FAN,1,{ step:'rib' }); tick(.23);
  expect(Math.abs(shoe.position.z-x)).toBeCloseTo(.124,3);
  let tris = 0, draws = 0;
  scene.traverse(item => {
    const m = item as Mesh;
    if (!m.isMesh) return;
    const p = m.geometry.getAttribute('position');
    expect(p.array.every(Number.isFinite)).toBe(true);
    tris += (m.geometry.index?.count ?? p.count) / 3; draws++;
  });
  expect(tris).toBeGreaterThan(900); expect(tris).toBeLessThan(16000);
  expect(draws).toBeLessThanOrEqual(16);
  place.end();
  expect(scene.children).toHaveLength(0); expect([...guestsIn(scene)]).toHaveLength(0);
});

test.each(['bench','private'])('the two apprentices leave different working equipment for %s', async choice => {
  const { scene, life, place, get, tick } = await site();
  life.start(FAN,{ occurrence:1, step:'pair' }); tick(.04);
  expect([...guestsIn(scene)].flatMap(g => g.now(.02)).map(q => q.who.id)).toContain('visitor/hei');
  expect(get('open lesson').visible).toBe(false);
  expect(get('practice loop').visible).toBe(false);
  // The fixed practice box now shares the street mesh. Check the actual
  // brass pin under each needle, including the frame change into world space.
  const stand = get('apprentice circuit');
  scene.updateMatrixWorld(true);
  for (const id of ['reply 0','reply 1']) {
    const dial = get(id);
    expect(dial.position.y - (215 + 1.523)).toBeGreaterThan(.5);
    expect(dial.position.y - 215).toBeGreaterThan(2);
    expect(Math.abs(dial.position.x - (75.72 - 3.924))).toBeLessThan(.3);
    let gap = Infinity;
    stand.traverse(item => {
      const mesh = item as Mesh;
      if (!mesh.isMesh) return;
      const p = mesh.geometry.getAttribute('position'), q = new Vector3();
      for (let i=0;i<p.count;i++) {
        q.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
        gap = Math.min(gap,q.distanceTo(dial.position));
      }
    });
    expect(gap).toBeLessThan(.03);
  }
  life.finish(FAN,1,{result:'won',choice}); tick(.12);
  expect(get('open lesson').visible).toBe(choice==='bench');
  expect(get('practice loop').visible).toBe(choice==='private');
  place.end();
});

test('both wheels stay out of the teaching bay through a return and the long empty sort', async () => {
  const { scene, life, place, visit, tick } = await site();
  life.start(FAN, { occurrence: 1, step: 'pair' });
  life.finish(FAN, 1, { result: 'won', choice: 'bench' });
  tick(visit.city.clock.until(10));
  const line = linesFor('light'), meter = line.hands.find(q => q.id === 'meter')!;
  // Record every apprentice and listener position. A later visit can put
  // the same cart and these visitors at any phase against each other.
  const desks = [street.stops.pair];
  const met = new Set<string>();
  for (let i = 0; i < 160; i++) {
    tick(.25);
    for (const at of guestsIn(scene)) for (const a of at.now(.25)) {
      if (!['visitor/hei','visitor/kit','visitor/talkback-listener'].includes(a.who.id)) continue;
      met.add(a.who.id); desks.push({ ...a.pos });
    }
  }
  place.end();
  expect(met.size).toBe(3);
  let least = Infinity;
  for (let t = 0; t < line.cycle; t += .08) {
    const { at, yaw } = progress(line, meter, t);
    if (at.z > -162) continue;
    for (const ahead of [0, .44, .86]) {
      const x = at.x + ahead*Math.sin(yaw), z = at.z + ahead*Math.cos(yaw);
      for (const q of desks) least = Math.min(least,(x-q.x)**2+(z-q.z)**2);
    }
  }
  expect(Math.sqrt(least)).toBeGreaterThan(.64);
});

test('the apprentices stay to finish an accepted call, then close for the night', async () => {
  const { scene, life, place, visit, tick } = await site();
  const here = () => [...guestsIn(scene)].flatMap(g => g.now(.02)).map(q => q.who.id);
  tick(visit.city.clock.until(2));
  expect(here()).not.toContain('visitor/hei');
  life.start(FAN, { occurrence: 1, step: 'pair' });
  expect(here()).toContain('visitor/kit');
  life.finish(FAN, 1, { result: 'won', choice: 'bench' });
  tick(visit.city.clock.until(4));
  expect(here()).not.toContain('visitor/hei');
  tick(visit.city.clock.until(10));
  expect(here()).toContain('visitor/talkback-listener');
  expect(here()).toContain('visitor/kit');
  place.end();
});

test('the radio mender and the lamp seller are the same workers throughout their rounds', () => {
  const book = [...people.stands,...people.rounds];
  for (const name of ['Sui, radio mender','Chun-kit, lamp seller']) {
    const all = book.filter(q => q.name === name);
    expect(all.length, name).toBeGreaterThan(1);
    expect(new Set(all.map(q=>q.is)).size).toBe(1);
    expect(new Set(all.map(q=>q.voice)).size).toBe(1);
    for (let h = 0; h<24; h++) expect(all.filter(q=>{
      if(!q.hours) return true;
      const [a,b]=q.hours; return a<b ? h>=a&&h<b : h>=a||h<b;
    }), name+' at '+h).toHaveLength(1);
  }
});
