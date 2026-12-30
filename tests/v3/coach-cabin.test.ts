// Project the moving pail from Ho's real off hand through the dialogue lens.
// Canvas, people behind Ho and downloaded heads do not take part in his pose.
import { Group, PerspectiveCamera, Scene, Vector3, type Mesh } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { Cabin, FIRST, bucket } from '../../src/one/cabin';
import { CABLE_CAR, HATCH } from '../../src/move/cars';
import { Aisle } from '../../src/one/aisle';
import { shot } from '../../src/one/standing';
import { speaksHere } from '../../src/one/speaking';
import { Frame } from '../../src/zone/stories/as';

let aisle: Aisle;
vi.mock('../../src/one/crowds', () => ({ passengers: async () => ({ aisle: aisle = new Aisle([]), tick() {}, draw() {}, stop() {}, back() {} }) }));
vi.mock('../../src/one/standing', async (load) => ({ ...(await load<object>()), headed: async () => {} }));
vi.mock('../../src/yard/parts', () => ({ partsOf: async () => undefined }));

it('follows the moving rim, leads a turn to the sergeant with the eyes and finds the hatch on the last word', async () => {
  const car = { x: -8.9, y: 249, z: 66.4 }, extras = new Set<Extra>();
  const city = {
    scene: new Scene(), camera: new PerspectiveCamera(), extras, line: 'fit',
    hero: { pos: { x: car.x, y: car.y + .03, z: car.z + 3.4 } },
    him: { body: { s: 1 }, sockets: { sheath: new Group() } },
    talk: () => ({ tick: () => 'on', stop() {} }),
  } as unknown as Game;
  const frame = new Frame(city, () => car), game = frame.game;
  const beat = await bucket({ game, place: game, fresh: false, tries: 0, other: () => null });
  try {
    expect(city.talkPose).toBeTypeOf('function');
    aisle.pail.set(.26, 1.37, 2.24);
    const at = (t: number) => city.talkPose!(t)!;
    expect(at(.05).gaze?.z).toBeCloseTo(car.z + 2.24);
    car.z -= 5;
    aisle.pail.z -= .087;
    expect(at(.05).gaze?.z).toBeCloseTo(car.z + aisle.pail.z);
    expect(at(.22).gaze?.x).toBeCloseTo(car.x + aisle.young.x);
    expect(at(.28).face?.smileL).toBeGreaterThan(0);
    expect(at(.28).face?.jaw).toBeUndefined();
    const turn = at(.44);
    expect(turn.gaze?.x).toBeCloseTo(car.x + aisle.chief.x);
    expect(turn.lookAt?.x).toBeCloseTo(car.x + aisle.young.x);
    expect(at(.52).lookAt?.x).toBeCloseTo(car.x + aisle.chief.x);
    expect(at(.52).face?.smileL).toBe(0);
    expect(at(.82).gaze?.y).toBeCloseTo(car.y + CABLE_CAR.roof);
    expect(at(.82).gaze?.z).toBeCloseTo(car.z + HATCH.z);
    expect(at(1).gaze?.x).toBeCloseTo(car.x + aisle.young.x);
  } finally {
    beat.stop();
    for (const e of extras) e.stop();
  }
  expect(city.talkPose).toBeUndefined();
});

it('registers the inspector and guards for moving sole contacts in their own carriage', async () => {
  const on = vi.fn(), game = { scene: new Scene(), extras: new Set(), hero: { pos: { x: 0, y: 0, z: 3.4 } }, light: { edge: { on } } };
  const car = await Cabin.of(game as unknown as Game);
  try {
    for (const s of car.all) expect(on).toHaveBeenCalledWith(s.body.group);
  } finally { car.stop(); }
});

it('indicates the bucket with his gaze and hands, looks back to the courier and reacts to the warning', async () => {
  const scene = new Scene(), pos = { x: 0, y: .03, z: 3.4 }, game = { scene, extras: new Set(), hero: { pos }, line: 'evening' };
  const room = await Cabin.of(game as unknown as Game);
  const line = { who: 'ho', voice: 'm1/bucket.evening', talk: 'm1/bucket', text: 'Evening.' };
  let progress = 0;
  speaksHere(scene, () => line, { mouth: () => progress });
  const glance: number[] = [], reach: number[] = [];
  try {
    for (let i = 0; i <= 135; i++) {
      progress = i / 135;
      room.tick(1 / 30); room.draw(1 / 30); scene.updateMatrixWorld();
      glance.push(room.ho.body.anim.face.eyePitch);
      reach.push(room.ho.body.sockets.gripL.getWorldPosition(new Vector3()).z);
    }
    expect(glance[105]).toBeGreaterThan(glance[70] + .13);
    expect(glance[105]).toBeGreaterThan(glance[129] + .13);
    expect(reach[108]).toBeGreaterThan(reach[70] + .024);
    game.line = 'fit'; line.who = 'tao';
    room.draw(1 / 30);
    expect(room.ho.bears).toBeNull();
    game.line = 'other'; line.who = 'sergeant'; progress = .22;
    for (let i = 0; i < 12; i++) room.draw(1 / 30);
    expect(room.ho.st.lookAt!.x).toBeLessThan(-.8);
    expect(room.ho.body.anim.face.cur.wideEyes).toBeGreaterThan(.12);
  } finally { room.stop(); }
});

it('changes from a learned list to a request and recognises the warning after Ho hears his name', async () => {
  const game = { scene: new Scene(), extras: new Set(), hero: { pos: { x: 0, y: .03, z: 3.4 } }, line: 'evening' };
  const room = await Cabin.of(game as unknown as Game);
  const young = room.ho, chief = room.all[1];
  const question = vi.spyOn(young, 'spoken', 'get'), warning = vi.spyOn(chief, 'spoken', 'get');
  try {
    question.mockReturnValue(.61);
    const sharp = young.feels!()!;
    question.mockReturnValue(.93);
    const please = young.feels!()!;
    expect(sharp.squint ?? 0).toBeGreaterThan((please.squint ?? 0) + .12);
    expect(please.wideEyes ?? 0).toBeGreaterThan(.12);
    game.line = 'other';
    warning.mockReturnValue(0);
    const before = young.feels!()!;
    warning.mockReturnValue(.19);
    const heard = young.feels!()!, names = chief.feels!()!;
    warning.mockReturnValue(.85);
    const warns = chief.feels!()!;
    expect(heard.wideEyes ?? 0).toBeGreaterThan((before.wideEyes ?? 0) + .25);
    expect(warns.browDown ?? 0).toBeGreaterThan((names.browDown ?? 0) + .17);
    expect(warns.jaw).toBeUndefined();
    room.room();
    expect(chief.feels!()).toBeNull();
    expect(young.feels!()).toBeNull();
  } finally { question.mockRestore(); warning.mockRestore(); room.stop(); }
});

it('offers the open bucket over the caption throughout the first line', async () => {
  const scene = new Scene(), pos = { x: 0, y: .03, z: 3.4 };
  const room = await Cabin.of({ scene, extras: new Set(), hero: { pos }, line: 'evening' } as unknown as Game);
  const { body } = room.ho, grip = body.sockets.gripL;
  const bucket = grip.children.find(c => c.userData.level)!;
  const rim = bucket.children.find(c => (c as Mesh).geometry.type === 'TorusGeometry') as Mesh;
  const lenses = [1440 / 900, 402 / 874, 874 / 402].map(aspect => {
    const fov = shot(FIRST.eye, FIRST.at, FIRST.fov, aspect).fov;
    const c = new PerspectiveCamera(fov, aspect);
    c.position.copy(FIRST.eye);
    c.lookAt(FIRST.at.x, FIRST.at.y, FIRST.at.z);
    c.updateMatrixWorld();
    return c;
  });
  const p = new Vector3();
  let bottom = Infinity, side = 0, tilt = 0, slip = 0;
  try {
    for (let i = 0; i < 180; i++) {
      room.tick(1 / 30); room.draw(1 / 30); scene.updateMatrixWorld();
      if (i < 15) continue;
      // The audience follows the same moving rim as the lens.
      expect(aisle.pail.distanceTo(rim.getWorldPosition(p))).toBeLessThan(.008);
      slip = Math.max(slip, bucket.getWorldPosition(p).distanceTo(grip.getWorldPosition(new Vector3())));
      tilt = Math.max(tilt, p.set(0, 1, 0).transformDirection(bucket.matrixWorld).angleTo(new Vector3(0, 1, 0)));
      for (const c of lenses) {
        const { position } = rim.geometry.attributes;
        for (let j = 0; j < position.count; j++) {
          p.fromBufferAttribute(position, j).applyMatrix4(rim.matrixWorld).project(c);
          bottom = Math.min(bottom, p.y);
          side = Math.max(side, Math.abs(p.x));
        }
      }
    }
    console.log({ bottom, side, tilt, slip });
    expect(bottom).toBeGreaterThan(-.5);
    expect(side).toBeLessThan(.98);
    // The wire is a pivot. A loaded pail must respond to the glove but
    // cannot swing wide enough to strike the speaker or spill the knives.
    expect(tilt).toBeGreaterThan(.008);
    expect(tilt).toBeLessThan(.14);
    expect(slip).toBeLessThan(.001);
    expect(body.anim.S.shuts.L).toBe(true);
    room.room();
    expect(room.ho.bears).toBeNull();
  } finally { room.stop(); }
});

it('keeps a fixed grip, lags a hand moved sideways, overshoots and settles at rest', async () => {
  const scene = new Scene(), pos = { x: 0, y: .03, z: 3.4 };
  const room = await Cabin.of({ scene, extras: new Set(), hero: { pos }, line: 'evening' } as unknown as Game);
  const { body } = room.ho, grip = body.sockets.gripL;
  const bucket = grip.children.find(c => c.userData.level)!;
  const down = new Vector3(), pivot = new Vector3();
  try {
    const fall = (hz: number, x: number) => {
      body.group.position.x = x;
      scene.updateMatrixWorld();
      bucket.userData.level(1 / hz);
      scene.updateMatrixWorld();
      expect(bucket.getWorldPosition(pivot).distanceTo(grip.getWorldPosition(down))).toBeLessThan(.0001);
      return down.set(0, -1, 0).transformDirection(bucket.matrixWorld).x;
    };
    const angles: number[] = [];
    for (const hz of [30, 60, 90]) {
      expect(Math.abs(fall(hz, 0))).toBeLessThan(.001);
      let late = 0, overshoot = 0, finish = 0;
      for (let i = 1; i <= hz * 5; i++) {
        const x = Math.min(.031, .155 * i / hz), tilt = fall(hz, x);
        if (i === hz / 5) late = tilt;
        if (i > hz / 5) overshoot = Math.max(overshoot, tilt);
        finish = tilt;
      }
      expect(late).toBeLessThan(-.028);
      expect(overshoot).toBeGreaterThan(.012);
      expect(Math.abs(finish)).toBeLessThan(.001);
      angles.push(late);
      expect(Math.abs(fall(hz, 10))).toBeLessThan(.001);
    }
    expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(.004);
  } finally { room.stop(); }
});
