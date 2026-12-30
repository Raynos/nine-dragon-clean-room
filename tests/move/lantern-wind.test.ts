import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { LanternWind } from '../../src/zone/neighbourhood/dragon-gate/wind';
import { SpringCamera } from '../../src/actors/camera';
import { FallCam } from '../../src/move/fall-cam';
import { box, floor, Hands, yard } from './hands';
import { holdsWind, rideWind } from '../../src/zone/neighbourhood/dragon-gate/wind-ride';
import { onShow } from '../../src/zone/neighbourhood/dragon-gate/show';
import { FireSky } from '../../src/districts/dragon-gate/festival-sky';
import type { Game, Playing } from '../../pages/one/types';

async function opening(x = -10.3, z = 117.59) {
  const place = await yard([
    floor(250, 10, -19, 114), box(-9.09, 250.55, 114, .08, .55, 10),
    box(-9.53, 250.78, 117.58, .18, .78, .19), floor(231.55, 8, 1, 114),
    box(-9.5, 252.81, 103.5, .2, 2.81, .2),
  ]);
  const d = new Hands(place, { x, y: 250.04, z });
  return { d, h: d.hero, wind: new LanternWind(d.hero, d.pad) };
}

it.each([[-10.3, 117.4], [-10.84, 117.21], [-9.55, 118.45]])('clears the rail and lands on this side of the well from %s,%s', async (x, z) => {
  const { d, h, wind } = await opening(x, z);
  expect(wind.begin()).toBe(true);
  let top = h.pos.y, east = h.pos.x, over = 0, span = 0, largest = 0;
  for (; span < 16; span += M.tick) {
    const prev = { ...h.pos };
    d.tick();
    top = Math.max(top, h.pos.y); east = Math.max(east, h.pos.x);
    largest = Math.max(largest, Math.hypot(h.pos.x - prev.x, h.pos.y - prev.y, h.pos.z - prev.z));
    if (h.st === 'glide') over += M.tick;
    if (wind.tick(M.tick) !== 'on') break;
  }
  wind.stop();
  // grounded includes the controller's short floor probe. Let the boots
  // settle onto the actual contact offset after control is returned.
  d.run(.15);
  expect(top).toBeGreaterThan(263);
  expect(top).toBeLessThan(269);
  expect(east).toBeGreaterThan(2.7);
  expect(over).toBeGreaterThan(8);
  expect(largest).toBeLessThan(.31);
  expect(span).toBeLessThan(14);
  expect(h.pos.x).toBeLessThan(-9.7);
  expect(h.pos.z).toBeLessThan(115);
  expect(h.pos.y).toBeCloseTo(250, 1);
  expect(h.grounded).toBe(true);
  expect(h.place.rising({ x: h.pos.x, y: 253, z: h.pos.z })).toBe(null);
  d.remove();
});

it('responds to the stick and preserves a voluntary fold while clearing the local column', async () => {
  const ends = [];
  for (const z of [-1, 1]) {
    const { d, h, wind } = await opening();
    wind.begin();
    d.stick(0, z);
    for (let j = 0; j < 160; j++) { d.tick(); wind.tick(M.tick); }
    expect(h.st).toBe('glide');
    expect(h.place.updraft(h.pos)).toBeGreaterThan(0);
    ends.push(h.pos.z);
    h.fold();
    expect(wind.tick(M.tick)).toBe('done');
    wind.stop();
    expect(h.place.rising(h.pos)).toBe(null);
    expect(h.st).toBe('move');
    d.remove();
  }
  expect(ends[1]! - ends[0]!).toBeGreaterThan(4);
});

it.each([false,true])('a short early steer still changes where the boots touch down, dive %s', async dive => {
  const results: number[] = [];
  for (const bearing of [-1, 0, 1]) {
    const { d, h, wind } = await opening();
    expect(wind.begin()).toBe(true);
    try {
      for (let j = 0; j < 1260; j++) {
        d.stick(0, j >= 48 && j < 129 ? bearing : 0);
        if (dive && j === 190) d.pad.tap('dodge');
        if (dive && j === 227) d.pad.tap('jump');
        d.tick();
        if (wind.tick(M.tick) === 'done') break;
      }
      wind.stop();
      d.run(.15);
      const note = JSON.stringify({ bearing, dive, at: h.pos, age: wind.age });
      expect(h.grounded && h.pos.x < -9.6, note).toBe(true);
      expect(h.pos.y, note).toBeCloseTo(250,1);
      expect(wind.caught, note).toBe(dive);
      expect(h.pos.z, note).toBeGreaterThan(110.5);
      expect(h.pos.z, note).toBeLessThan(114.2);
      results.push(h.pos.z);
    } finally { wind.stop(); d.remove(); d.place.phys.world.free(); }
  }
  expect(results[1]! - results[0]!, results.join(',')).toBeGreaterThan(.45);
  expect(results[2]! - results[1]!, results.join(',')).toBeGreaterThan(.45);
});

it.each([0, 168, 216, 267, 319])('keeps eight early steering choices distinct over the well and returns to a healthy deck, dive tick %i', async dive => {
  type Cross = { x: number; z: number };
  const straight: Cross[] = [];
  const gaps: number[] = [];
  // A short push, then the stick returns to centre. These are the same
  // 0.8–2.15 s controls as the paired live left and right flight captures.
  for (let turn = -1; turn < 8; turn++) {
    const { d, h, wind } = await opening();
    const dx = turn < 0 ? 0 : Math.sin(turn * Math.PI / 4);
    const dz = turn < 0 ? 0 : Math.cos(turn * Math.PI / 4);
    const note = () => JSON.stringify({ turn, dive, at: h.pos, age: wind.age, state: h.st });
    try {
      expect(wind.begin()).toBe(true);
      for (let j = 0; j < 1260; j++) {
        const push = j >= 48 && j < 129;
        d.stick(push ? dx : 0, push ? dz : 0);
        if (dive && j === dive) {
          expect(wind.canDive, note()).toBe(true);
          d.pad.tap('dodge');
        }
        if (dive && j === dive + 37) d.pad.tap('jump');
        d.tick();
        if (wind.tick(M.tick) === 'done') break;
        if (!dive && j >= 180 && j < 330) {
          const { x, z } = h.pos;
          if (turn < 0) straight[j] = { x, z };
          else gaps.push(dx * (x - straight[j]!.x) + dz * (z - straight[j]!.z));
        }
      }
      wind.stop();
      d.run(.15);
      const s = note();
      expect(h.grounded && h.pos.x < -9.6 && h.pos.z > 110.5 && h.pos.z < 114.2, s).toBe(true);
      expect(h.pos.y, s).toBeCloseTo(250, 1);
      expect(h.vital.hp, s).toBe(100);
      expect(wind.caught, s).toBe(!!dive);
    } finally { wind.stop(); d.remove(); d.place.phys.world.free(); }
  }
  if (!dive) {
    expect(gaps).toHaveLength(150 * 8);
    expect(Math.min(...gaps)).toBeGreaterThan(.35);
  }
});

it('winds into the leap, still rises when he lets go and only brakes hard once the cloth has spread', async () => {
  const { d, h, wind } = await opening();
  h.facing = Math.PI;
  expect(wind.begin()).toBe(true);
  const turns = [], fall: number[] = [], pull = [];
  let before = Math.PI;
  for (let j = 0; j < 300; j++) {
    if (j === 189) d.pad.tap('dodge');
    if (j === 226) d.pad.tap('jump');
    const v = h.vel.y;
    d.tick();
    if (j < 27) turns.push(before - h.facing);
    before = h.facing;
    if (j >= 189 && j < 226) fall.push(h.vel.y);
    if (j >= 226) pull.push((h.vel.y - v) / M.tick);
    wind.tick(M.tick);
  }
  expect.soft(turns[0]).toBeLessThan(.02);
  expect.soft(Math.max(...turns)).toBeLessThan(.11);
  expect.soft(turns[9]).toBeGreaterThan(.044);
  expect.soft(turns.reduce((a, b) => a + b, 0)).toBeCloseTo(Math.PI - Math.atan2(7, -2.2), 2);
  expect.soft(fall[0]).toBeGreaterThan(2);
  expect.soft(fall[5]).toBeLessThan(0);
  expect.soft(Math.min(...fall)).toBeGreaterThan(-28);
  const acceleration = fall.slice(1).map((v, i) => (fall[i]! - v) / M.tick);
  expect.soft(Math.max(...acceleration)).toBeLessThanOrEqual(M.gravityDown + .01);
  expect.soft(acceleration.at(-1)).toBeLessThan(acceleration[0]! - 5);
  // He still accelerates through the reach. The load begins to ease as
  // soon as his speed drops, instead of a long stretch of fixed braking.
  expect.soft(Math.max(...pull.slice(0, 6))).toBeLessThan(-10);
  expect.soft(Math.max(...pull.slice(0, 10))).toBeLessThan(2);
  expect.soft(pull[18]).toBeGreaterThan(38);
  expect.soft(Math.max(...pull)).toBeLessThan(M.gravityDown);
  expect.soft(pull[29]).toBeLessThan(pull[20]! - .3);
  expect.soft(pull[45]).toBeLessThan(pull[18]!);
  wind.stop();
  d.remove();
});

it.each([2.8, 3.6, 4.45, 5.32])('a timed dive at %ss can take the second current from below the gallery', async start => {
  const { d, h, wind } = await opening();
  expect(wind.begin()).toBe(true);
  let pressed = false, reopened = false, down = 0, up = 0, low = 300, summit = 0;
  let finish = false;
  for (let j = 0; j < 1200; j++) {
    if (wind.age >= start && !pressed) {
      expect(wind.canDive).toBe(true);
      d.pad.tap('dodge'); pressed = true;
    }
    if (h.st === 'dive' && wind.age - start >= .61 && !reopened) {
      d.pad.tap('jump'); reopened = true;
    }
    d.tick();
    if (pressed) {
      down = Math.min(down, h.vel.y); low = Math.min(low, h.pos.y);
      if (reopened) { summit = Math.max(summit, h.pos.y); up = Math.max(up, h.vel.y); }
    }
    if (wind.tick(M.tick) === 'done') { finish = true; break; }
  }
  wind.stop();
  const got = JSON.stringify({ low, summit, up, down, exit: h.pos, state: h.st, age: wind.age });
  expect(reopened, got).toBe(true);
  expect(down, got).toBeLessThan(-24);
  expect(low, got).toBeLessThan(249.8);
  expect(low, got).toBeGreaterThan(233);
  expect(up, got).toBeGreaterThan(7);
  expect(summit, got).toBeGreaterThan(261);
  expect(summit, got).toBeLessThan(269);
  expect(wind.caught, got).toBe(true);
  expect(h.pos.x, got).toBeLessThan(-9.6);
  expect(finish && h.grounded, got).toBe(true);
  expect(h.place.rising(h.pos)).toBe(null);
  d.remove();
});

it('a shallow pullout rises but earns no catch, and there is no forced reopening during a dive', async () => {
  for (const early of [true, false]) {
    const { d, h, wind } = await opening();
    wind.begin();
    let plunged = false, opened = false, highest = 0;
    for (let j = 0; j < 1200; j++) {
      if (j === 231) d.pad.tap('dodge');
      if (early && j === 238) d.pad.tap('jump');
      d.tick();
      if (h.st === 'dive') plunged = true;
      if (plunged && h.st === 'glide') opened = true;
      if (opened) highest = Math.max(highest, h.pos.y);
      if (wind.tick(M.tick) === 'done') break;
    }
    expect(plunged).toBe(true);
    expect(opened).toBe(early);
    expect(wind.caught).toBe(false);
    if (early) expect(highest).toBeGreaterThan(262);
    else expect(h.pos.y).toBeLessThan(232);
    wind.stop();
    expect(h.place.rising(h.pos)).toBe(null);
    d.remove();
  }
});

it('cannot lend him another jump or umbrella and leaves an unrelated column alone', async () => {
  const { d, h, wind } = await opening();
  h.place.setDraft('roof', { x: 1, y0: 250, y1: 260, z: 114, r: 2, lift: 7 });
  expect(h.takeWind(d.pad)).toBe(false);
  h.umbrella = false;
  expect(wind.begin()).toBe(false);
  h.umbrella = true;
  h.toss(8);
  expect(wind.begin()).toBe(false);
  wind.stop();
  expect(h.place.updraft({ x: 1, y: 252, z: 114 })).toBe(7);
  d.remove();
});

it('cues the open kite line on a live ride and folds it away when the rider leaves', async () => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { people: [] });
  const scene = {}, changes: string[] = [];
  const game = { hero, hand: d.pad, scene, cam: { yaw: 0, handsOff: 0 } } as unknown as Game;
  const off = onShow(scene, {
    lamp: h.pos,
    lines() { changes.push('offer'); return 'Bank right to catch the jade kite'; },
    fold() { changes.push('clear'); },
  });
  expect(rideWind({ game, plays: () => false })).toBe(false);
  expect(changes).toEqual([]);
  let ride!: Playing;
  expect(rideWind({ game, plays(p) { ride = p; return true; } })).toBe(true);
  for (let i = 0; i < 49; i++) { d.tick(); ride.tick(M.tick); }
  expect(ride.prompt?.text).toMatch(/jade/);
  for (let i = 0; i < 108; i++) { d.tick(); ride.tick(M.tick); }
  expect(ride.prompt?.press).toBe('dodge');
  off();
  ride.stop();
  expect(changes).toEqual(['offer', 'clear']);
  d.remove();
  d.place.phys.world.free();
});

it('offers a ride only during the procession with free hands and gives up the view when the player turns', async () => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { rooted: false, busy: false, tied: null, how: null, people: [] });
  const cam = { yaw: 0, handsOff: 2, leads(by: number) { this.yaw += by; } };
  const game = { hero, cam, hand: d.pad, sound() {} } as unknown as Game;
  const scene = {};
  expect(holdsWind(game.hero, scene)).toBe(false);
  let ready = true, rising = false;
  const close = onShow(scene, {
    lamp: hero.pos, get ready() { return ready; }, get rising() { return rising; },
  });
  expect(holdsWind(game.hero, scene)).toBe(false);
  ready = false; rising = true;
  expect(holdsWind(game.hero, scene)).toBe(true);
  rising = false;
  expect(holdsWind(game.hero, scene), 'back at the rail before the display ends').toBe(true);
  hero.rooted = true;
  expect(holdsWind(game.hero, scene)).toBe(false);
  hero.rooted = false;
  ready = true;
  expect(holdsWind(game.hero, scene)).toBe(false);
  close();
  expect(rideWind({ game, plays: () => false })).toBe(false);
  expect(h.grounded).toBe(true);
  let ride!: Playing;
  expect(rideWind({ game, plays: p => { ride = p; return true; } })).toBe(true);
  for (let j = 0; j < 90; j++) { d.tick(); ride.tick(M.tick); }
  expect(Math.abs(cam.yaw)).toBeGreaterThan(.23);
  expect(h.st).toBe('glide');
  cam.handsOff = 0;
  const was = cam.yaw;
  for (let j = 0; j < 60; j++) { d.tick(); ride.tick(M.tick); }
  expect(cam.yaw).toBe(was);
  ride.stop();
  expect(h.place.rising(h.pos)).toBe(null);
  d.remove();
});

it.each(['coast', 'dive', 'stop'])('signals the player and the square once along the way on %s', async way => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { people: [] });
  const cam = { yaw: 0, handsOff: 4, leads(by: number) { this.yaw += by; } };
  const scene = {}, heard: string[] = [], seen = new Set<string>();
  let speed = 0, tug = -1, tick = 0;
  const off = onShow(scene, {
    lamp: h.pos, scatter() { heard.push('scatter'); },
    pull(_at, v) { tug = tick; speed = v; heard.push('pull'); },
    salute(who) { heard.push(who); },
  });
  const game = { hero, cam, hand: d.pad, scene } as unknown as Game;
  let ride!: Playing;
  expect(rideWind({ game, plays: p => { ride = p; return true; } })).toBe(true);
  let delta = 0, summit = 0, landing = 1;
  for (let j = 0; j < 1150; j++) {
    tick = j;
    if (ride.prompt) seen.add(ride.prompt.press);
    if (way === 'dive' && j === 189) d.pad.tap('dodge');
    if (way === 'dive' && j === 226) d.pad.tap('jump');
    if (way === 'stop' && j === 50) ride.skip?.();
    const old = ride.shot!.tilt!;
    d.tick();
    if (ride.tick(M.tick) === 'done') break;
    if (j === 100) expect(ride.shot?.vista).toBe(true);
    if (j >= 141 && j <= 308) summit = Math.max(summit, ride.shot!.tilt!);
    if (j > 446) landing = Math.min(landing, ride.shot!.tilt!);
    delta = Math.max(delta, Math.abs(ride.shot!.tilt! - old));
  }
  ride.stop();
  off();
  expect([...seen]).toEqual(way === 'stop' ? ['walk'] : way === 'dive' ? ['walk', 'dodge', 'jump'] : ['walk', 'dodge']);
  expect(heard).toEqual(way === 'stop' ? ['scatter'] : way === 'dive' ? ['scatter', 'rise', 'pull', 'return'] : ['scatter', 'rise']);
  if (way === 'dive') {
    expect(speed).toBeGreaterThan(25);
    expect((tug - 226) * M.tick).toBeGreaterThan(.19);
    expect((tug - 226) * M.tick).toBeLessThan(.32);
  }
  if (way === 'coast') {
    expect(summit).toBeGreaterThan(.08);
    expect(landing).toBeLessThan(-.16);
    expect(ride.shot?.vista).toBe(false);
  }
  expect(delta).toBeLessThan(.06);
  expect(h.place.rising(h.pos)).toBe(null);
  d.remove();
});

it('keeps him over the rail in portrait when the arm trails the turn, without steering his controls', async () => {
  const { d, h } = await opening(-10.3, 118.3);
  const hero = Object.assign(h, { people: [] });
  const cam = new SpringCamera(h.place.phys), aspect = 390 / 844;
  for (let i = 0; i < 60; i++) cam.update(1 / 30, h.pos, aspect);
  const game = { hero, cam, hand: d.pad, camera: { aspect } } as unknown as Game;
  let ride!: Playing;
  expect(rideWind({ game, plays: p => { ride = p; return true; } })).toBe(true);
  // The arm traveling round the lookout at 20 Hz. Eye x,z / shoulder x,z
  // / yaw from the unassisted lens. The camera's look is new each draw.
  const frames = [
    [19, -9.22, 122.95, -8.61, 117.79, -.328],
    [31, -8.18, 122.94, -6.91, 117.26, -.55],
    [36, -7.72, 122.72, -6.01, 116.96, -.68],
    [47, -7.15, 121.85, -4.61, 116.45, -.88],
    [56, -6.79, 121.08, -3.69, 116.10, -.98],
  ];
  let tick = 0;
  for (const [when, x, z, hx, hz, yaw] of frames) {
    while (tick < when) { d.tick(); ride.tick(M.tick); tick++; }
    cam.look.yaw = yaw;
    Object.assign(cam.eye, { x, z });
    Object.assign(cam.hub, { x: hx, z: hz });
    const control = cam.yaw;
    ride.draw?.(.05, 0);
    const error = cam.look.yaw - Math.atan2(x - hx, z - hz);
    expect(Math.abs(Math.tan(error)) / (aspect * Math.tan(74 * Math.PI / 360))).toBeLessThan(.58);
    expect(cam.yaw).toBe(control);
  }
  ride.stop();
  d.remove();
});

function frame(h: Hands['hero'], cam: SpringCamera, lens: FallCam, ride: Playing, dt: number, aspect: number) {
  cam.gliding = h.st === 'glide';
  lens.update(dt, aspect);
  const old = { ...cam.shot };
  cam.shot.boom *= ride.shot!.boom!;
  cam.shot.tilt += ride.shot!.tilt!;
  cam.shot.rise += ride.shot!.rise!;
  cam.update(dt, h.pos, aspect);
  Object.assign(cam.shot, old);
}

it.each([1.6, 390 / 844])('keeps the chest in frame through the bottom turn at aspect %f', async aspect => {
  for (const stride of [2, 1, 3]) for (const delay of [16, 20, 23, 26, 29, 32, 36, 42, 46]) {
    const { d, h } = await opening();
    const hero = Object.assign(h, { people: [] });
    const cam = new SpringCamera(h.place.phys), lens = new FallCam(h, cam);
    cam.pitch = .04;
    const game = { hero, cam, hand: d.pad } as unknown as Game;
    const dt = stride * M.tick;
    for (let i = 0; i < 60; i++) cam.update(dt, h.pos, aspect);
    let ride!: Playing;
    rideWind({ game, plays: p => { ride = p; return true; } });
    let edge = 0, worst = 0, lost = 0, high = 0;
    for (let j = 0; j <= 480; j++) {
      if (j === 187) d.pad.tap('dodge');
      if (j === 187 + delay) d.pad.tap('jump');
      d.look.yaw = cam.yaw;
      d.tick();
      ride.tick(M.tick);
      if (j % stride !== 0) continue;
      frame(h, cam, lens, ride, dt, aspect);
      if (j < 180) continue;
      const { yaw, pitch } = cam.look;
      const ahead = (cam.eye.x - h.pos.x) * Math.sin(yaw) + (cam.eye.z - h.pos.z) * Math.cos(yaw);
      const angle = Math.atan2(h.pos.y + 1.28 - cam.eye.y, ahead) - pitch;
      const over = Math.abs(Math.tan(angle) / Math.tan(cam.fov * Math.PI / 360));
      high = Math.max(high, pitch);
      if (over > edge) { edge = over; worst = j; }
      if (!cam.heroShown || !cam.sees(h.pos, aspect)) lost++;
    }
    const label = JSON.stringify({ stride, delay, edge, worst, high, lost });
    expect.soft(edge, label).toBeLessThan(.56);
    expect.soft(lost, label).toBe(0);
    if (delay >= 36) expect.soft(high, label).toBeGreaterThan(.12);
    ride.stop();
    d.remove(); d.place.phys.world.free();
  }
});

it('looks up for the kites, down the well in a plunge and frees the eyes on a turn', async () => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { people: [] });
  const cam = { yaw:0,handsOff:3,leads(dyaw:number){ this.yaw+=dyaw; } };
  const game = { hero,cam,hand:d.pad } as unknown as Game;
  let ride!: Playing;
  expect(rideWind({ game,plays:p=>{ride=p;return true;} })).toBe(true);
  try {
    for(let j=0;j<318;j++) {
      if (j===189) d.pad.tap('dodge');
      if (j===226) d.pad.tap('jump');
      if (j===253) cam.handsOff = 0;
      if (j===254) cam.handsOff = 3;
      d.tick();
      ride.tick(M.tick);
      if (j===90) expect(ride.shot!.gaze).toBeGreaterThan(.43);
      if (j===159) expect(ride.shot!.grip).toBeGreaterThan(.87);
      if (j>=204) expect(ride.shot!.grip).toBe(0);
      if (j===235) expect(ride.shot!.gaze).toBeLessThan(-.39);
      if (j>=253) expect(ride.shot!.gaze).toBeNull();
    }
  } finally { ride.stop(); d.remove(); d.place.phys.world.free(); }
});

it('hands him the lens without a vertical jolt when he turns in the middle of a catch', async () => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { people: [] });
  const cam = new SpringCamera(h.place.phys), lens = new FallCam(h, cam);
  const game = { hero, cam, hand: d.pad } as unknown as Game;
  const dt = 3 * M.tick;
  for (let i = 0; i < 60; i++) cam.update(dt, h.pos, 1.6);
  let ride!: Playing;
  rideWind({ game, plays: p => { ride = p; return true; } });
  try {
    for (let j = 0; j <= 228; j++) {
      if (j === 187) d.pad.tap('dodge');
      if (j === 210) d.pad.tap('jump');
      d.look.yaw = cam.yaw;
      d.tick(); ride.tick(M.tick);
      if (j % 3) continue;
      const before = cam.look.pitch;
      if (j === 228) cam.turn(.07, 0);
      frame(h, cam, lens, ride, dt, 1.6);
      if (j === 228) expect(Math.abs(cam.look.pitch - before)).toBeLessThan(.06);
    }
  } finally { ride.stop(); d.remove(); d.place.phys.world.free(); }
});

it.each(['rise', 'return'])('the portrait lens picks up each %s shell before the sparks spread', async bank => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { people: [] });
  const cam = new SpringCamera(h.place.phys), lens = new FallCam(h, cam), aspect = 390 / 844;
  const scene = {}, dt = 2 * M.tick;
  const game = { hero, cam, hand: d.pad, scene, camera: { aspect } } as unknown as Game;
  const first = bank === 'rise' ? 0 : 3;
  const bankOf = new FireSky(true).shells.slice(first, first + 3);
  const inView = [0, 0, 0];
  let start = Infinity, now = 0;
  const off = onShow(scene, { lamp: h.pos, scatter() {}, salute(which) { if (bank === which) start = now; } });
  for (let j = 0; j < 60; j++) cam.update(dt, h.pos, aspect);
  let ride!: Playing;
  rideWind({ game, plays: p => { ride = p; return true; } });
  for (let j = 0; j < 730; j++) {
    if (bank === 'return' && j === 187) d.pad.tap('dodge');
    if (bank === 'return' && j === 223) d.pad.tap('jump');
    d.look.yaw = cam.yaw;
    d.tick();
    now = j * M.tick;
    if (ride.tick(M.tick) === 'done') break;
    if (j % 2) continue;
    frame(h, cam, lens, ride, dt, aspect);
    ride.draw?.(dt, 0);
    const { yaw, pitch } = cam.look;
    for (const [i, { delay, x, y, z }] of bankOf.entries()) {
      if (now - start < delay || now - start >= delay + .5) continue;
      const dx = x - cam.eye.x, dy = y - cam.eye.y, dz = z - cam.eye.z;
      const along = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const over = dy * Math.cos(pitch) - along * Math.sin(pitch);
      const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const half = (along * Math.cos(pitch) + dy * Math.sin(pitch)) * Math.tan(cam.fov * Math.PI / 360);
      if (Math.abs(across) < half * aspect * .89 && Math.abs(over) < half) inView[i]!++;
    }
  }
  expect(Math.min(...inView), String(inView)).toBeGreaterThanOrEqual(12);
  ride.stop();
  off();
  d.remove();
});
