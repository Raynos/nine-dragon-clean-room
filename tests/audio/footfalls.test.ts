import { describe, expect, it } from 'vitest';
import { HisSounds, type Heard } from '../../src/audio/his-sounds';
import type { Footfall, FootPlants, Ground } from '../../src/audio/body-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { idleState } from '../../src/hero/state';

const ear = { eye: { x: 1, y: 1.7, z: -3 }, look: { yaw: 0 } };
const shoes = () => ({
  L: { x: .12, y: .08, z: .1, planted: true },
  R: { x: -.12, y: .08, z: -.1, planted: true },
});
function walk(rains?: (x: number, y: number, z: number) => boolean, canvas?: number) {
  const events: Footfall[] = [], cues: { id: SfxId; opts?: PlayOpts }[] = [];
  let reads = 0;
  const floor = (x: number): Ground => x < 0 ? 'wood' : 'metal';
  const hero = {
    st: 'move' as const, pos: { x: 0, y: .03, z: 0 }, vel: { x: 0, y: 0, z: 6.3 },
    grounded: true, heavy: 0, facing: .6,
    place: { phys: { below(x: number, y: number) {
      reads++;
      return x > .8 ? null : { floor: floor(x), t: y, canvas };
    } } },
  };
  const mock: Heard = { play: (id, opts) => cues.push({ id, opts }), loop() {}, setListener() {}, update() {} };
  const sound = new HisSounds(hero, mock, rains);
  sound.onStep = event => events.push(event);
  return { hero, events, cues, sound, reads: () => reads, frame: (feet: FootPlants | null, dt = 1 / 60) => sound.update(dt, ear, feet) };
}

describe('footfalls in the single game', () => {
  it.each([20,30,60])('lets the last step take his weight when he stops at %i Hz', rate => {
    const w = walk(() => true), feet = shoes(), dt = 1/rate;
    const turn = () => w.frame(feet,dt);
    turn();
    feet.L.planted = false;
    for (let i=0;i<rate/10;i++) turn();
    // The controller has stopped against the shop door. The lifted
    // boot still has a tenth of a second to go before taking weight.
    w.hero.vel.z = 0;
    for (let i=1;i<rate/10;i++) turn();
    expect(w.events).toEqual([]);
    feet.L.planted = true; turn();
    expect(w.events).toMatchObject([{side:'L',surface:'metal',wet:true,landing:false}]);
    const hit = w.events[0];
    expect(hit.speed).toBeGreaterThan(1.4);
    expect(hit.speed).toBeLessThan(2.7);
    expect(hit.strength).toBeLessThan(.45);
    expect(w.cues.filter(c=>c.id.startsWith('step_')).map(c=>c.id)).toEqual(['step_metal','step_wet']);
    // Repositioning an idle foot cannot replay it, even the same foot.
    feet.R.planted = false; turn(); feet.R.planted = true; turn();
    feet.L.planted = false; turn(); feet.L.planted = true; turn();
    // An interrupted stride loses all its momentum.
    for (const cut of [false,true]) {
      w.hero.vel.z = 6;
      feet.R.planted = false; turn();
      w.hero.vel.z = 0;
      if (cut) w.frame(null,dt);
      else for (let i=0;i<rate/2;i++) turn();
      turn();
      feet.R.planted = true; turn();
    }
    expect(w.events).toHaveLength(1);
  });

  it('loads the canvas between the rails and deadens it when soaked', () => {
    const press = (canvas: number, wet: boolean, load: number) => {
      const w = walk(() => wet, canvas), feet = shoes();
      w.hero.heavy = load;
      w.frame(feet);
      feet.R.planted = false; w.frame(feet);
      feet.R.planted = true; w.frame(feet);
      for (let i = 0; i < 10; i++) w.frame(feet);
      expect(w.events).toMatchObject([{ side: 'R', surface: 'wood', wet }]);
      expect(w.cues.filter(c => c.id === 'step_wet')).toHaveLength(wet ? 1 : 0);
      const drum = w.cues.filter(c => c.id === 'canvas-give');
      expect(drum).toHaveLength(canvas > 0 ? 1 : 0);
      const wood = w.cues.find(c => c.id === 'step_wood')!.opts!;
      if (canvas > 0) expect(drum[0].opts!.pos).toEqual(wood.pos);
      return { wood: wood.volume!, cloth: drum[0]?.opts };
    };
    const seam = press(0, false, 0), mid = press(1, false, 0);
    const wet = press(1, true, 0), half = press(1, false, .5), full = press(1, false, 1);
    expect(mid.wood).toBeLessThan(.5 * seam.wood);
    expect(wet.cloth!.pitch!).toBeLessThan(mid.cloth!.pitch!);
    expect(wet.cloth!.delay!).toBeGreaterThan(mid.cloth!.delay!);
    expect(half.cloth!.volume!).toBeGreaterThan(mid.cloth!.volume!);
    expect(full.cloth!.volume!).toBeGreaterThan(half.cloth!.volume!);
  });

  it('waits for the sole, resolves the floor at that foot and crosses the seam without jitter or repeated hits', () => {
    const w = walk(x => x < 0), feet = shoes();
    for (let i = 0; i < 30; i++) w.frame(feet);
    expect(w.cues).toEqual([]);
    feet.L.planted = false; w.frame(feet);
    feet.L.planted = true; w.frame(feet);
    for (let i = 0; i < 12; i++) w.frame(feet);
    feet.R.planted = false; w.frame(feet);
    feet.R.planted = true; w.frame(feet);
    expect(w.reads()).toBe(2);
    expect(w.events).toMatchObject([
      { side: 'L', surface: 'metal', wet: false, landing: false, pos: { x: .12, y: 0, z: .1 } },
      { side: 'R', surface: 'wood', wet: true, landing: false, pos: { x: -.12, y: 0, z: -.1 } },
    ]);
    expect(w.cues.filter(c => c.id.startsWith('step_')).map(c => c.id)).toEqual(['step_metal', 'step_wood', 'step_wet']);
    expect(w.cues[0].opts?.pos?.x).toBe(.12);
    expect(w.cues.find(c => c.id === 'step_wood')?.opts?.pos?.x).toBe(-.12);
  });

  it('reports one landing in a muted game and never reports a phantom plant after a cut or beside a drop', () => {
    const w = walk(), feet = shoes();
    const aboard: Footfall[] = [];
    const carried: Footfall[] = [];
    w.sound.onDeckStep = step => aboard.push(step);
    w.sound.onWeight = step => carried.push(step);
    w.frame(feet);
    w.hero.grounded = false; w.hero.pos.y = 2;
    feet.L.planted = feet.R.planted = false;
    for (let i = 0; i < 6; i++) w.frame(feet);
    w.hero.pos.y = .03; w.hero.grounded = true;
    w.frame(feet);
    feet.L.planted = feet.R.planted = true;
    w.frame(feet);
    expect(w.events).toHaveLength(1);
    expect(aboard).toEqual(w.events);
    expect(carried).toEqual(w.events);
    w.sound.onDeckStep = undefined;
    expect(w.events[0]).toMatchObject({ landing: true, facing: .6, speed: 6.3 });
    expect(w.cues.filter(c => c.id === 'land')).toHaveLength(1);
    for (let i = 0; i < 20; i++) w.frame(feet);
    feet.L.planted = false; w.frame(feet);
    w.frame(null);
    feet.L.planted = true; w.frame(feet);
    feet.R.planted = false; w.frame(feet);
    feet.R.x = .9; feet.R.planted = true; w.frame(feet);
    feet.L.planted = false; w.frame(feet);
    w.hero.pos.z += 16; feet.L.planted = true; w.frame(feet);
    expect(w.events).toHaveLength(1);
  });

  it('gives a faster or loaded step more weight and a different pitch without spending a voice on idle foot shifts', () => {
    const strike = (speed: number, load: number) => {
      const w = walk(), feet = shoes();
      w.hero.vel.z = speed; w.hero.heavy = load;
      feet.L.planted = false; w.frame(feet);
      feet.L.planted = true; w.frame(feet);
      return w;
    };
    expect(strike(0, 0).events).toHaveLength(0);
    const walk1 = strike(1.5, 0), run = strike(6, 0), heavy = strike(6, .8);
    expect(walk1.events[0].strength).toBeLessThan(run.events[0].strength);
    expect(run.events[0].strength).toBeLessThan(heavy.events[0].strength);
    expect(heavy.events[0].strength).toBeLessThanOrEqual(1);
    expect(heavy.cues[0].opts!.pitch!).toBeLessThan(run.cues[0].opts!.pitch!);
    expect(heavy.cues[0].opts!.volume!).toBeGreaterThan(run.cues[0].opts!.volume!);
  });

  it.each([2.3, 6.3])('brakes on the lower tread with a heavier contact than level travel at %f m/s', speed => {
    function on(change: number, movingFloor = false) {
      const w = walk(), feet = shoes();
      w.hero.vel.z = speed;
      w.hero.vel.y = -2; // normal grounded controller velocity, even on a level floor
      feet.L.planted = false;
      w.frame(feet);
      const L = { ...feet.L, planted: true, fy: feet.L.y - change, up: !movingFloor && change > 0, down: !movingFloor && change < 0 };
      w.frame({ ...feet, L });
      const strikes = w.cues.filter(c => c.id.startsWith('step_'));
      expect(strikes).toHaveLength(1);
      expect(w.events).toHaveLength(1);
      expect(w.reads()).toBe(1);
      return { ...strikes[0].opts!, strength: w.events[0].strength };
    }
    const down = on(-.67), up = on(.67), level = on(0);
    expect(down.volume!).toBeGreaterThan(level.volume! * 1.4);
    expect(down.pitch!).toBeLessThan(level.pitch!);
    expect(up.pitch!).toBeGreaterThan(level.pitch!);
    expect(down.strength).toBeGreaterThan(up.strength);
    expect(down.strength).toBeGreaterThan(on(-.17).strength);
    expect(on(-.67, true)).toEqual(level);
  });

  it.each([[1 / 60], [1 / 30], [1 / 60, 1 / 20, 1 / 30, 1 / 24]])('follows Ren’s real gait across fixed and uneven frame times starting at %f', (...times: number[]) => {
    const rig = buildRig(resolveParams({}, 5), .02, false), anim = new Animator(rig, sockets(rig), 5, 1);
    const w = walk(), st = idleState();
    st.travelling = true; st.vel.z = 6.3;
    let plants = 0, t = 0;
    for (let i = 0; t < 6; i++) {
      const dt = times[i % times.length], l = anim.feet.L.planted, r = anim.feet.R.planted;
      st.pos.z += dt * st.vel.z; w.hero.pos.z = st.pos.z; t += dt;
      anim.update(dt, st, null);
      if ((!l && anim.feet.L.planted) || (!r && anim.feet.R.planted)) plants++;
      w.frame(anim.feet, dt);
      expect(w.events.length, 'contact at ' + t).toBe(plants);
    }
    expect(plants).toBeGreaterThan(16);
    expect(w.reads()).toBe(plants);
  });
});
