import { expect, test, vi } from 'vitest';
import { Group } from 'three/webgpu';
import { album } from '../../src/photos/album';
import * as paper from '../../src/zone/neighbourhood/dragon-gate/mount';
import type { Playing } from '../../pages/one/types';
import { keeperIn, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';
import { peg } from '../../src/zone/neighbourhood/dragon-gate/kite-stall';
import { onShow } from '../../src/zone/neighbourhood/dragon-gate/show';
import type { Offer, Zone } from '../../src/zone/open';
import kites from '../../src/zone/open/kites';
import { street } from '../../src/zone/people';
import type { Mark } from '../../src/mmo/state';
import { SaveShelf } from './saves/shelf';

function square(book = new SaveShelf(), sceneStarts?: (shot: Playing) => boolean, aspect = 1.6) {
  const visit = book.visit(), scene = new Group();
  const hero = { pos: { x: -11.6, y: 250.03, z: 112.5 }, grounded: true };
  const notes: string[] = [], sounds: string[] = [], pays: string[] = [];
  let offers: readonly Offer[] = [], marks: readonly Mark[] = [], calm = true, saves = 0;
  const zone = {
    game: { scene, hero, cam: { eye: { x: -11, y: 253, z: 116 } }, camera: { aspect }, sound: (s: string) => sounds.push(s) }, visit,
    fight: { phys: { sweepBall: () => sceneStarts ? Infinity : 0 } },
    plays: sceneStarts,
    haul: { gives: (_: unknown, from: string) => pays.push(from) },
    mmo: { note: (a: { text: string }) => notes.push(a.text) },
    get calm() { return calm; },
    offers: (a: Offer[]) => { offers = a; }, marks: (m: Mark[]) => { marks = m; },
    near: (p: typeof hero.pos, r: number) => Math.hypot(p.x - hero.pos.x, p.y - hero.pos.y, p.z - hero.pos.z) <= r,
    soon() { saves++; expect(visit.keep()).toBe('kept'); },
  } as unknown as Zone;
  const run = kites.begin(zone)!;
  return {
    scene, visit, hero, notes, sounds, pays, seller: keeperIn(scene)!,
    get menu() { return offers; }, get serves() { return offers[0]; }, get signs() { return marks; }, get writes() { return saves; },
    fly() { hero.grounded = calm = false; run.tick(.1); },
    land() { hero.grounded = calm = true; run.tick(.1); },
    wait(dt: number) { run.tick(dt); },
    end() { run.end(); },
    resume(plays?: (shot: Playing) => boolean) { run.end(); return square(book.copy(), plays); },
  };
}

test.each(['red', 'jade'] as Silk[])('catch %s, leave, return, deliver, and find it still hanging the next day', silk => {
  const a = square(new SaveShelf('old-stair'));
  const other = silk === 'red' ? 'jade' : 'red';
  expect(a.seller.available(silk)).toBe(true);
  expect(a.seller.hook(silk)).toBeNull();
  expect(a.seller.parcel?.(silk)).toBeNull();
  a.fly();
  a.seller.take(silk);
  a.seller.take(silk);
  expect(a.writes).toBe(1);
  expect(a.seller.available(silk)).toBe(false);
  expect(a.seller.available(other)).toBe(true);
  expect(a.serves).toBeUndefined();
  expect(a.notes).toEqual([]);
  const b = a.resume();
  expect(keeperIn(a.scene)).toBeUndefined();
  b.land();
  expect(b.serves?.word).toBe('Return ' + silk + ' kite');
  expect(b.seller.parcel?.(silk)).toBe(0);
  expect(b.signs).toHaveLength(1);
  const use = b.serves!;
  b.hero.pos.z -= 8;
  use.press();
  expect(b.seller.hook(silk)).toBeNull();
  b.hero.pos.z += 8;
  use.press(); use.press();
  expect(b.writes).toBe(1);
  expect(b.serves).toBeUndefined();
  expect(b.signs).toEqual([]);
  expect(b.seller.hook(silk)).toEqual(peg[silk]);
  expect(b.seller.parcel?.(silk)).toBeNull();
  expect(b.seller.hook(other)).toBeNull();
  const c = b.resume();
  c.land();
  expect(c.seller.hook(silk)).toEqual(peg[silk]);
  expect(c.seller.parcel?.(silk)).toBeNull();
  expect(c.seller.available(silk)).toBe(false);
  expect(c.seller.available(other)).toBe(true);
  expect(c.serves).toBeUndefined();
  expect(c.notes).toEqual([]);
  c.end();
});

test('the silk travels to its hook only during the return shot, with ownership safe across a skip or interruption', () => {
  let playing: Playing;
  const a = square(new SaveShelf(), shot => { playing = shot; return true; });
  a.seller.take('red'); a.land(); a.serves!.press();
  expect(a.seller.hook('red')).toEqual(peg.red);
  expect(a.seller.parcel?.('red')).toBe(0);
  playing!.tick(.37);
  expect(a.seller.parcel?.('red')).toBeCloseTo(.37);
  expect(a.seller.parcel?.('jade')).toBeNull();
  playing!.skip?.();
  expect(a.seller.parcel?.('red')).toBeNull();
  playing!.stop();
  a.seller.take('jade'); a.land(); a.serves!.press();
  playing!.tick(.15);
  expect(a.seller.parcel?.('jade')).toBeCloseTo(.15);
  expect(a.seller.parcel?.('red')).toBeNull();
  playing!.stop();
  expect(a.seller.parcel?.('jade')).toBeNull();
  const c = a.resume();
  expect(c.seller.hook('red')).toEqual(peg.red);
  expect(c.seller.hook('jade')).toEqual(peg.jade);
  expect(c.seller.parcel?.('jade')).toBeNull();
  c.end();
});

test('a touch player gets the stick back from both handoffs without tapping or skipping', () => {
  const shots: Playing[] = [];
  const a = square(new SaveShelf(), shot => { shots.push(shot); return true; }, 402 / 874);
  for (const silk of ['jade', 'red'] as const) {
    a.seller.take(silk); a.land(); a.serves!.press();
    const shot = shots.shift()!;
    expect(shot.hands).toBe('none');
    let steps = 0;
    while (steps < 240 && shot.tick(1 / 24) === 'on') steps++;
    expect(steps / 24).toBeGreaterThan(silk === 'jade' ? 3 : 9);
    expect(steps).toBeLessThan(240);
    shot.stop();
    expect(a.seller.parcel?.(silk)).toBeNull();
    expect(a.seller.hook(silk)).toEqual(peg[silk]);
  }
  a.end();
});

test('two trips pay once, change the invitation and leave both hooks occupied', () => {
  const a = square();
  a.seller.take('red');
  a.land();
  const first = a.serves!;
  first.press();
  expect(a.pays).toEqual([]);
  a.seller.take('jade');
  a.land();
  first.press();
  expect(a.seller.hook('jade')).toBeNull();
  const last = a.serves!;
  last.press(); last.press();
  expect(a.pays).toHaveLength(1);
  expect(a.sounds.length).toBeGreaterThanOrEqual(2);
  const b = a.resume();
  a.seller.take('red'); last.press();
  expect(a.writes).toBe(4);
  b.land();
  for (const silk of ['red', 'jade'] as const) {
    expect(b.seller.available(silk)).toBe(false);
    expect(b.seller.hook(silk)).toEqual(peg[silk]);
  }
  expect(b.pays).toHaveLength(0);
  b.end();
});

test('the stall can take both together on a later walk and never while the wind still has him', () => {
  const a = square();
  a.fly();
  a.seller.take('jade');
  a.seller.take('red');
  a.land();
  const give = a.serves!;
  expect(give.word).toBe('Return both kites');
  a.fly(); give.press();
  expect(a.pays).toEqual([]);
  a.land(); a.serves!.press(); give.press();
  expect(a.pays).toHaveLength(1);
  expect(a.writes).toBe(3);
  expect(a.seller.hook('jade')).toEqual(peg.jade);
  expect(a.seller.hook('red')).toEqual(peg.red);
  a.end();
});

test('the hawker waves to the courier, then turns toward the silk and leaves the counter to the next story', () => {
  const id = 'dragon-gate/stall-1', a = square();
  a.seller.take('jade');
  a.land();
  expect(street.posts.get(id)?.job).toBe('wave');
  expect(street.posts.get(id)?.look.y).toBeCloseTo(a.hero.pos.y + 1.56);
  expect(a.notes[0]).toContain('jade kite');
  a.serves!.press();
  expect(street.posts.get(id)?.look).toEqual(peg.jade.at);
  for (let i = 0; i < 13; i++) a.land();
  a.hero.pos.z += .17;
  a.land();
  const reply = street.posts.get(id)!;
  expect(reply.pose).toBe('laughs');
  expect(reply.look.y).toBeCloseTo(a.hero.pos.y + 1.56);
  expect(reply.look.z).toBe(a.hero.pos.z);
  expect(peg.jade.at).toEqual({ x: -13.16, y: 252.16, z: 113.81 });
  for (let i = 0; i < 24; i++) a.land();
  expect(street.posts.has(id)).toBe(false);
  a.seller.take('red'); a.land();
  const festival = { x: 0, z: 0, look: a.hero.pos };
  street.posts.set(id, festival);
  a.serves!.press();
  a.end();
  expect(street.posts.get(id)).toBe(festival);
  street.posts.delete(id);
});

test('a photographer can ask for the swallows without another delivery, reward or forced picture', async () => {
  const shots: Playing[] = [];
  const a = square(new SaveShelf(), shot => { shots.push(shot); return true; }, 402 / 874);
  let launches = 0;
  const stop = onShow(a.scene, { lamp: peg.red.at, swallows: () => launches++ });
  for (const silk of ['jade', 'red'] as const) {
    a.seller.take(silk); a.land(); a.serves!.press();
    shots.shift()!.stop(); a.wait(1);
    expect(a.serves).toBeUndefined();
    if (silk === 'jade') { a.wait(15); expect(a.serves).toBeUndefined(); }
  }
  a.wait(12);
  expect(a.serves?.word).toBe('Watch swallow fireworks');
  expect(a.signs).toEqual([]);
  const first = a.serves!;
  a.hero.pos.z -= 9;
  first.press(); a.wait(.1);
  expect(a.serves).toBeUndefined();
  a.hero.pos.z += 9;
  a.fly(); first.press();
  expect(a.serves).toBeUndefined();
  a.land(); first.press();
  expect(launches).toBe(0);
  const retry = a.serves!;
  retry.press(); retry.press();
  expect(launches).toBe(1);
  expect(a.serves).toBeUndefined();
  const shot = shots.shift()!;
  const roof = shot.lens!(0)!;
  expect(roof.eye.y).toBeGreaterThan(273);
  expect(roof.fov).toBeGreaterThan(96);
  expect(shot.prompt).toBeNull();
  expect(shot.tick(4.5)).toBe('on');
  expect(shot.prompt).toEqual({ press: 'photo', text: 'Take a photo' });
  // The receipt should replace the instruction only once both birds
  // survived the shutter. A missed shot still needs its touch button.
  const sky = { id:'sky-only', place:'Dragon Gate', taken:2, width:402, height:874, blob:new Blob(['*'],{type:'image/jpeg'}) };
  try {
    await album.keep(sky);
    expect(shot.prompt?.text).toBe('Take a photo');
    await album.keep({ ...sky, id:'sky-pair', subject:'swallows' });
    expect(shot.prompt).toBeNull();
  } finally {
    await album.remove('sky-only'); await album.remove('sky-pair');
  }
  expect(shot.lens!(0)).toEqual(roof);
  expect(a.seller.parcel?.('red')).toBeNull();
  shot.skip!();
  expect(shot.prompt).toBeNull();
  expect(shot.tick(.1)).toBe('done');
  shot.stop(); a.wait(6); retry.press();
  expect(launches).toBe(1);
  expect(a.serves).toBeUndefined();
  a.wait(7); a.serves!.press();
  expect(launches).toBe(2);
  const next = shots.shift()!;
  expect(next.tick(3.1)).toBe('on');
  expect(next.prompt?.text).toBe('Take a photo');
  expect(next.tick(5)).toBe('done');
  next.stop();
  expect(a.writes).toBe(4);
  expect(a.pays).toHaveLength(1);
  stop(); a.end();
});

test('a saved pair can be watched on return, only with a present display and an available lens', () => {
  const a = square();
  a.seller.take('red'); a.seller.take('jade');
  a.land(); a.serves!.press();
  let free = false, launches = 0;
  const b = a.resume(() => free);
  b.land();
  expect(b.serves).toBeUndefined();
  const display = { lamp: peg.jade.at, swallows: () => launches++ };
  const stop = onShow(b.scene, display);
  b.land();
  const stale = b.serves!;
  stale.press();
  expect(launches).toBe(0);
  free = true; stop(); stale.press(); b.land();
  expect(b.serves).toBeUndefined();
  const leave = onShow(b.scene, display);
  b.land(); b.serves!.press();
  expect(launches).toBe(1);
  expect(b.writes).toBe(0);
  expect(b.pays).toEqual([]);
  b.end(); leave();
});

test('the seller keeps the actual print, the encore is still free, and deletion takes it down', async () => {
  const a = square();
  a.seller.take('red'); a.seller.take('jade');
  a.land(); a.serves!.press();
  const shots: Playing[] = [];
  const b = a.resume(shot => { shots.push(shot); return true; });
  let launches = 0;
  const stop = onShow(b.scene, {lamp:peg.jade.at,swallows:() => launches++});
  const id = 'pair-for-the-children';
  const maker = vi.spyOn(paper,'mount').mockImplementation(async frame => {
    expect(frame.id).toBe(id);
    expect(frame.paper?.exposure).toBe(.62);
    return new paper.Mount({width:640,height:360} as HTMLCanvasElement,paper.border(frame.width,frame.height));
  });
  try {
    await album.keep({id,place:'Dragon Gate',taken:3,width:1440,height:900,subject:'swallows',blob:new Blob(['*'],{type:'image/jpeg'})});
    await album.wash(id,.62);
    await vi.waitFor(() => { b.land(); expect(b.serves?.word).toBe('Give swallow print'); });
    const gift = b.serves!;
    b.fly(); gift.press();
    expect((await album.read())[0].paper?.given).toBeUndefined();
    b.land();
    b.serves!.press(); b.serves?.press(); gift.press();
    await vi.waitFor(() => expect(shots).toHaveLength(1));
    expect(maker).toHaveBeenCalledOnce();
    expect(b.scene.children).toHaveLength(1);
    const shot = shots.shift()!;
    // A shader request, or even an attempted draw, does not mean the
    // first frame actually included the paper and the jaws of the clip.
    expect(shot.lens!(0)).toBeNull();
    const scene = b.scene;
    const record = {info:{render:{drawCalls:0}}};
    for (const child of scene.children[0].children) {
      Reflect.apply(child.onBeforeRender,child,[record,scene]);
      Reflect.apply(child.onAfterRender,child,[record,scene]);
      expect(shot.tick(.06)).toBe('on');
      expect(shot.lens!(0)).toBeNull();
      Reflect.apply(child.onBeforeRender,child,[record,scene]);
      record.info.render.drawCalls++;
      Reflect.apply(child.onAfterRender,child,[record,scene]);
    }
    expect(shot.tick(.04)).toBe('on');
    expect(shot.lens!(0)!.hero).toBe(false);
    expect(shot.tick(.43)).toBe('on');
    shot.skip!(); expect(shot.tick(.1)).toBe('done'); shot.stop();
    b.wait(3);
    expect(b.menu.map(p => p.word)).toEqual(['Watch swallow fireworks','Look at print']);
    expect(b.pays).toHaveLength(0);
    expect(launches).toBe(0);
    expect(b.sounds).toContain('lantern-paper');
    await album.remove(id);
    await vi.waitFor(() => { b.land(); expect(b.scene.children).toHaveLength(0); });
    b.wait(.1); b.serves!.press();
    expect(launches).toBe(1);
  } finally {
    maker.mockRestore();
    stop(); b.end();
    if (album.temporary(id)) await album.remove(id);
  }
});
