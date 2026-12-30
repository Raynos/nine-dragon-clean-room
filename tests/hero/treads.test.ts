import { beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { create, type Hero } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { HeroState } from '../../src/hero/state';
import { onTreads, RAYS, type Treads } from '../../src/hero/treads';
import { M } from '../../src/metrics';
import { box, floor, Hands, yard } from '../move/hands';
import boxes from './well-stair.json';
import whole from './whole-stair.json';

// The main tower's stair, third flight, cut out of the city as it stands (19 treads, 17.5 cm each): there one foot hung 28 cm over its tread.
interface Slab { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number } }
const slabs: Slab[] = (boxes as number[][]).map(([x, y, z, hx, hy, hz, a, b, c, d]) => ({ ...box(x, y, z, hx, hy, hz), ...(d === undefined ? {} : { rot: { x: a, y: b, z: c, w: d } }) }));
/** the highest level top there, not over his knee */
function tread(x: number, z: number, y: number): number {
  let best = -Infinity;
  for (const b of slabs) {
    const r = b.rot; if (r && Math.abs(r.x) + Math.abs(r.z) > 1e-3) continue;
    const a = r ? 2 * Math.atan2(r.y, r.w) : 0, dx = x - b.x, dz = z - b.z, u = Math.cos(a) * dx - Math.sin(a) * dz, w = Math.sin(a) * dx + Math.cos(a) * dz;
    if (Math.abs(u) <= b.hx && Math.abs(w) <= b.hz && b.y + b.hy < y + 0.3) best = Math.max(best, b.y + b.hy);
  }
  return best;
}
const FOOT = { x: -16.25, y: 126.9, z: 29.73 }, HEAD = { x: -19.68, y: 129.9, z: 26.92 }, UP = Math.atan2(HEAD.x - FOOT.x, HEAD.z - FOOT.z);
const stateOf = (h: Hands['hero']): HeroState => ({ pos: { x: h.pos.x, y: h.pos.y - M.bodySkin, z: h.pos.z }, facing: h.facing, vel: { ...h.vel }, grounded: h.grounded, mode: h.st as HeroState['mode'], armed: false, travelling: h.st === 'move' });
const person = (): Hero => create(HIM.params, HIM.seed, 'npc');
/** m: the sole of a foot over the tread it is on */
function gaps(h: Hero, y: number): number[] {
  h.group.updateMatrixWorld(true);
  return (['toeL', 'toeR'] as const).map((n) => { const p = new Vector3().setFromMatrixPosition(h.bones[h.rig.id[n]].matrixWorld); return p.y - h.rig.restPos[h.rig.id[n]].y - tread(p.x, p.z, y); });
}
const bones = (h: Hero): number[] => [...h.group.position.toArray(), ...h.bones.flatMap((b) => [...b.position.toArray(), ...b.quaternion.toArray()])];

describe('his feet on a stair', () => {
  let hands: Hands;
  beforeAll(async () => { hands = new Hands(await yard(slabs), { x: FOOT.x, y: FOOT.y + 0.4, z: FOOT.z }); });
  const stand = (k: number, facing: number): HeroState => { hands.pad.push(0, 0); hands.hero.teleport({ x: FOOT.x + (HEAD.x - FOOT.x) * k, y: FOOT.y + 3 * k + 0.35, z: FOOT.z + (HEAD.z - FOOT.z) * k }, facing); hands.run(0.5); return { ...stateOf(hands.hero), facing }; };

  it('stand on their treads, within 2 cm, at eight spots', () => {
    for (const [i, k] of [0.08, 0.2, 0.31, 0.44, 0.55, 0.67, 0.78, 0.9].entries()) for (const armed of [false, true]) {
      const st = { ...stand(k, UP + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4]), armed }, h = person(), t = onTreads(h, hands.place.phys, () => true), was = person();
      for (let n = 0; n < 90; n++) { h.update(1 / 60, st); was.update(1 / 60, st); expect(t.rays).toBeLessThanOrEqual(RAYS); }
      expect(was.bones[0].position.y - h.bones[0].position.y, `hips at spot ${i}`).toBeLessThan(0.35);
      for (const g of gaps(h, st.pos.y)) expect(Math.abs(g), `spot ${i}${armed ? ', armed' : ''}`).toBeLessThan(0.02);
      // (and there they stay: no shuffling from one tread to the other)
      for (let n = 0; n < 240; n++) { h.update(1 / 60, st); expect(h.anim.feet.L.planted && h.anim.feet.R.planted, `spot ${i}, picture ${n}`).toBe(true); }
    }
  });
  /** the mean gap under the feet that carry him, over one walk */
  const walk = (up: boolean, speed: number, on: boolean): number => {
    const from = up ? { x: -15.2, y: 126.95, z: 30.5 } : { x: -20.3, y: 130.35, z: 26.4 }, yaw = up ? UP : UP + Math.PI, ux = Math.sin(yaw), uz = Math.cos(yaw);
    hands.pad.push(0, 0); hands.hero.teleport({ ...from }, yaw); hands.run(0.4);
    const h = person(); let t: Treads | null = null, sum = 0, n = 0; if (on) t = onTreads(h, hands.place.phys, () => true);
    for (let i = 0; i < 400; i++) {
      hands.stick(ux * speed, uz * speed); hands.tick(); const st = stateOf(hands.hero); if ((st.pos.x - from.x) * ux + (st.pos.z - from.z) * uz > 5.6) break;
      h.update(1 / 60, st); if (t) expect(t.rays).toBeLessThanOrEqual(RAYS); if (i < 20) continue;
      const g = gaps(h, st.pos.y + 0.35); for (const [k, sd] of (['L', 'R'] as const).entries()) if (h.anim.feet[sd].planted) { sum += Math.abs(g[k]); n++; }
    }
    expect(n).toBeGreaterThan(10); return sum / n;
  };
  it('carry him up and down on the treads, not over them', () => {
    for (const up of [true, false]) for (const speed of [0.35, 0.6, 1]) { const now = walk(up, speed, true); expect(now, `${up ? 'up' : 'down'} at ${speed}`).toBeLessThan(0.05); expect(now).toBeLessThan(walk(up, speed, false) / 4); }
  });
  /** every picture of a walk over the stair, from a stand on the landing before it */
  const strides = (up: boolean, speed: number, sees: (h: Hero, i: number, st: HeroState) => void): void => {
    const from = up ? { x: -15.2, y: 126.95, z: 30.5 } : { x: -20.3, y: 130.35, z: 26.4 }, yaw = up ? UP : UP + Math.PI, ux = Math.sin(yaw), uz = Math.cos(yaw);
    hands.pad.push(0, 0); hands.hero.teleport({ ...from }, yaw); hands.run(0.4); const h = person(); onTreads(h, hands.place.phys, () => true);
    for (let i = -30; i < 400; i++) { if (i >= 0) hands.stick(ux * speed, uz * speed); hands.tick(); const st = stateOf(hands.hero); if ((st.pos.x - from.x) * ux + (st.pos.z - from.z) * uz > 5.6) return; h.update(1 / 60, st); h.group.updateMatrixWorld(true); if (i > 0) sees(h, i, st); }
  };
  const joint = (h: Hero, n: string): Vector3 => new Vector3().setFromMatrixPosition(h.bones[h.rig.id[n as 'footL']].matrixWorld);
  it('fold no shin up level behind him on the way up, and clear the edges', () => {
    for (const speed of [0.35, 0.5, 0.7]) strides(true, speed, (h, i, st) => { for (const sd of ['L', 'R'] as const) {
      if (i < 25 || h.anim.feet[sd].planted) continue; const k = joint(h, 'shin' + sd), a = joint(h, 'foot' + sd);
      expect(Math.atan2(Math.hypot(k.x - a.x, k.z - a.z), k.y - a.y) * 180 / Math.PI, `at ${speed}, picture ${i}`).toBeLessThan(80);
      const g = gaps(h, st.pos.y + 0.35)[sd === 'L' ? 0 : 1]; expect(g, `boot at ${speed}, picture ${i}`).toBeGreaterThan(-0.04);
    } });
  });
  it('let his hips go with the stair: no picture more than 3 cm beside its own fall, and no jolt from one to the next', () => {
    for (const up of [true, false]) for (const speed of [0.35, 0.5, 0.7, 1]) { let last = NaN, was = NaN; strides(up, speed, (h, i, st) => {
      const y = joint(h, 'hips').y, step = y - last, own = 0.7 * Math.hypot(st.vel.x, st.vel.z) / 60, at = `${up ? 'up' : 'down'} at ${speed}, picture ${i}`;
      if (last === last) { expect(Math.abs(step), at).toBeLessThan(own + 0.032); if (was === was) expect(Math.abs(step - was), 'jolt, ' + at).toBeLessThan(0.03); was = step; } last = y;
    }); }
  });
  // (he floated down it at half a stick: whichever foot carried him was on its tread, and for half a second none did)
  // (two counts. By height: both soles 5 cm or more over their treads; on a level floor that is nine pictures at most. And strictly: no foot that is set down AND has come down to its
  // tread, though the one he pushes off with may still be at the floor. A runner on a level floor has twelve of those, the first step down a stair up to fourteen)
  it('have both soles off the stair for nine pictures at most, and none that carries him for fourteen, at every speed, from the first step to the last', () => {
    for (const up of [true, false]) for (let pace = 7; pace <= 20; pace++) for (const back of [0, 0.15, 0.3, 0.45]) {
      const speed = pace / 20, yaw = up ? UP : UP + Math.PI, ux = Math.sin(yaw), uz = Math.cos(yaw), from = up ? { x: -15.7 - ux * back, y: 126.95, z: 30.1 - uz * back } : { x: -19.9 - ux * back, y: 130.3, z: 26.7 - uz * back };
      hands.pad.push(0, 0); hands.hero.teleport({ ...from }, yaw); hands.run(0.4); const h = person(); onTreads(h, hands.place.phys, () => true); let air = 0, none = 0, gone = 0;
      for (let i = -30; i < 240 && gone < 5.3 + back; i++) {
        if (i >= 0) hands.stick(ux * speed, uz * speed); hands.tick(); const st = { ...stateOf(hands.hero), armed: true }; gone = (st.pos.x - from.x) * ux + (st.pos.z - from.z) * uz;
        h.update(1 / 60, st); const [l, r] = gaps(h, st.pos.y + 0.35), { L, R } = h.anim.feet; air = Math.min(l, r) < 0.05 ? 0 : air + 1; none = (L.planted && l < 0.05) || (R.planted && r < 0.05) ? 0 : none + 1;
        expect(air, `${up ? 'up' : 'down'} at ${speed}, from ${back} m before it, picture ${i}`).toBeLessThanOrEqual(9); expect(none, `no foot that carries, ${up ? 'up' : 'down'} at ${speed}, from ${back} m, picture ${i}`).toBeLessThanOrEqual(14);
      }
      expect(gone, 'he came to its end').toBeGreaterThan(5);
    }
  }, 60000);
  // (his boot was inside the stair in half of all pictures on the way up, and jumped 39 cm in one. Beside his own climb a foot goes up or down 12 cm in a picture on a level floor too)
  it('go over the edges, not through them, and jump nowhere', () => {
    for (const up of [true, false]) for (const speed of [0.5, 0.6, 0.7, 0.8, 0.9, 1]) { let all = 0, inside = 0;
      for (const back of [0, 0.2, 0.5]) {
        const yaw = up ? UP : UP + Math.PI, ux = Math.sin(yaw), uz = Math.cos(yaw), from = up ? { x: -15.7 - ux * back, y: 126.95, z: 30.1 - uz * back } : { x: -19.9 - ux * back, y: 130.3, z: 26.7 - uz * back };
        hands.pad.push(0, 0); hands.hero.teleport({ ...from }, yaw); hands.run(0.4); const h = person(); onTreads(h, hands.place.phys, () => true); let gone = 0; const ys: number[] = [], was = [NaN, NaN];
        for (let i = -30; i < 240 && gone < 5.3 + back; i++) {
          if (i >= 0) hands.stick(ux * speed, uz * speed); hands.tick(); const st = { ...stateOf(hands.hero), armed: true }; gone = (st.pos.x - from.x) * ux + (st.pos.z - from.z) * uz; h.update(1 / 60, st);
          const gap = gaps(h, st.pos.y + 0.35); ys.push(st.pos.y); const own = ys.length > 8 ? (ys[ys.length - 1] - ys[ys.length - 9]) / 8 : 0; all++; if (Math.min(...gap) < -0.04) inside++;
          (['toeL', 'toeR'] as const).forEach((n, k) => { const y = joint(h, n).y, d = Math.abs(y - was[k] - own); was[k] = y; if (i > 0) expect(d, `${n} ${up ? 'up' : 'down'} at ${speed}, from ${back} m before it, picture ${i}`).toBeLessThan(0.15); });
        }
      }
      expect(inside / all, `boot in the stair, ${up ? 'up' : 'down'} at ${speed}`).toBeLessThanOrEqual(0.01);
    }
  }, 60000);
  it('fold no shin up level on a slow way down', () => {
    strides(false, 0.35, (h, i) => { if (i < 25) return; for (const sd of ['L', 'R'] as const) { if (h.anim.feet[sd].planted) continue; const k = joint(h, 'shin' + sd), a = joint(h, 'foot' + sd); expect(Math.atan2(Math.hypot(k.x - a.x, k.z - a.z), k.y - a.y) * 180 / Math.PI, `picture ${i}`).toBeLessThan(85); } });
  });
  it('stand as high after a way down as where he has always stood', () => {
    const st0 = stand(0.7, UP + Math.PI), h = person(), fresh = person(); onTreads(h, hands.place.phys, () => true); onTreads(fresh, hands.place.phys, () => true);
    const way = { x: Math.sin(UP + Math.PI), z: Math.cos(UP + Math.PI) };
    for (let n = 60; n >= 0; n--) h.update(1 / 60, { ...st0, vel: { x: way.x * 2, y: -1.35, z: way.z * 2 }, pos: { x: st0.pos.x - way.x * n / 30, y: st0.pos.y + 0.675 * n / 30, z: st0.pos.z - way.z * n / 30 } });
    for (let n = 0; n < 120; n++) { h.update(1 / 60, st0); fresh.update(1 / 60, st0); }
    expect(Math.abs(h.group.position.y - fresh.group.position.y)).toBeLessThan(0.002);
  });
  it('are let go within the fade where he may not, and take him back as gently', () => {
    const st = stand(0.44, UP), h = person(); let may = true; const t = onTreads(h, hands.place.phys, () => may);
    for (let n = 0; n < 30; n++) h.update(1 / 60, st); expect(t.on).toBe(1);
    may = false; h.update(1 / 60, st); expect(t.on).toBeGreaterThan(0.8); for (let n = 0; n < 8; n++) h.update(1 / 60, st); expect(t.on).toBe(0); expect(h.ground).toBeNull();
    may = true; h.update(1 / 60, st); expect(t.on).toBeLessThan(0.2);
    for (const no of [{ mode: 'climb' }, { grounded: false }, { action: { name: 'parry', t: 0 } }, { clip: { name: 'cut', u: 0 } }, { blow: { from: 0, t: 0, power: 1 } }]) { for (let n = 0; n < 30; n++) h.update(1 / 60, st); for (let n = 0; n < 9; n++) h.update(1 / 60, { ...st, ...no } as HeroState); expect(h.ground, JSON.stringify(no)).toBeNull(); }
  });
});

// (the walks above end short of a landing. Over the whole stair, three flights and two landings, his boot went through each landing's edge at a run, coming and going)
describe('over the landings of a whole stair', () => {
  const WAY = [[-15.4, 126.6, 30.3], [-16.25, 127.1, 29.7], [-18, 128.7, 28.3], [-19.65, 130, 26.95], [-20.9, 130.4, 25.7], [-22.3, 131.8, 24], [-23.6, 133.2, 22.4], [-24.3, 133.5, 21.4], [-25.2, 134.4, 20], [-26.2, 135.5, 18.5], [-26.9, 136.6, 17]];
  let hands: Hands;
  beforeAll(async () => { hands = new Hands(await yard((whole as number[][]).map(([x, y, z, hx, hy, hz, a, b, c, d]) => ({ ...box(x, y, z, hx, hy, hz), ...(d === undefined ? {} : { rot: { x: a, y: b, z: c, w: d } }) }))), { x: -16.25, y: 127.3, z: 29.73 }); });
  for (const up of [true, false]) it(`his boot goes ${up ? 'up' : 'down'} over the edges and jumps nowhere`, () => {
    for (const speed of [0.5, 0.6, 0.7, 0.8, 0.9, 1]) { let all = 0, inside = 0;
      for (const on of [0, 0.15, 0.3, 0.45, 0.6]) {
        const way = up ? WAY : [...WAY].reverse(), [a, b] = way, n = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / n, uz = (b[2] - a[2]) / n;
        hands.pad.push(0, 0); hands.hero.teleport({ x: a[0] + ux * on, y: a[1] + 0.45, z: a[2] + uz * on }, Math.atan2(ux, uz)); hands.run(0.5); const h = person(); onTreads(h, hands.place.phys, () => true);
        let k = 1, air = 0; const ys: number[] = [], was = [NaN, NaN];
        for (let i = -30; i < 700; i++) {
          const q = hands.hero.pos; while (k < way.length && Math.hypot(way[k][0] - q.x, way[k][2] - q.z) < 0.35) k++; if (k >= way.length) break;
          const dx = way[k][0] - q.x, dz = way[k][2] - q.z, l = Math.hypot(dx, dz); if (i >= 0) hands.stick(dx / l * speed, dz / l * speed); hands.tick(); const st = { ...stateOf(hands.hero), armed: true }; h.update(1 / 60, st); h.group.updateMatrixWorld(true);
          ys.push(st.pos.y); const own = ys.length > 8 ? (ys[ys.length - 1] - ys[ys.length - 9]) / 8 : 0, at = `${up ? 'up' : 'down'} at ${speed}, from ${on} m, picture ${i}`;
          const gap = (['toeL', 'toeR'] as const).map((n, m) => {
            const p = new Vector3().setFromMatrixPosition(h.bones[h.rig.id[n]].matrixWorld), r = hands.place.phys.cast(p.x, p.y + 0.35, p.z, 0, -1, 0, 1.6), d = Math.abs(p.y - was[m] - own); was[m] = p.y;
            if (i > 1) expect(d, `${n} ${at}`).toBeLessThan(0.15); return r ? p.y - h.rig.restPos[h.rig.id[n]].y - (p.y + 0.35 - r.t) : 0;
          });
          if (i < 1) continue; all++; if (Math.min(...gap) < -0.04) inside++;
          // (Why eleven here and nine on the flight above: his first step off a landing up the next flight has ten or eleven now and then, at 0.55 to 0.7. The landing is level, the foot he
          // stands on stays down there while the stair takes him up, and it no longer bears him before the other one is on its tread. Hurried, that one threw the steps after it out of their beat)
          air = Math.min(...gap) < 0.05 ? 0 : air + 1; expect(air, `both soles off, ${at}`).toBeLessThanOrEqual(11);
        }
        expect(k, 'he came to its end').toBe(way.length);
      }
      expect(inside / all, `boot in the stair, ${up ? 'up' : 'down'} at ${speed}`).toBeLessThanOrEqual(0.01);
    }
  }, 60000);
});

it('running out of a jump or a glide does not carry its downward grade onto the pavement', async () => {
  const place = await yard([floor(0)]);
  for (const mode of ['move', 'glide'] as const) for (const hz of [20, 30, 60]) {
    const h = person(), t = onTreads(h, place.phys, () => true);
    const st: HeroState = { mode, grounded: false, facing: 0, pos: { x: 0, y: 0, z: 0 },
      vel: { x: 0, y: -2.6, z: 2.7 }, armed: false };
    for (let i = hz; i > 0; --i) {
      st.pos.y = 2.6*i/hz; st.pos.z = -2.7*i/hz;
      h.update(1/hz, st);
    }
    st.mode = 'move'; st.grounded = true;
    st.pos.y = 0; st.vel.y = 0; st.vel.z = 6;
    for (let i = 0; i < hz; ++i) {
      st.pos.z = 6*i/hz;
      h.update(1/hz, st);
      expect(h.ground?.rise?.(), `${mode} ${hz} Hz frame ${i}`).toBe(0);
      expect(h.group.position.y).toBeGreaterThan(-.002);
      expect(t.rays).toBeLessThanOrEqual(RAYS);
    }
  }
});

it('does not start down towards the light-well beam through a solid rail', async () => {
  // The west landing has a beam one metre lower on the far side.
  // At a run the first ray can reach that beam from two metres away.
  for (const rail of [true, false]) {
    const place = await yard([box(-3,-.5,0,3,.5,5), floor(-1),
      ...(rail ? [box(0,.5,0,.05,.55,5)] : [])]);
    const h = person(), t = onTreads(h, place.phys, () => true);
    const st: HeroState = { mode: 'move', grounded: true, facing: Math.PI/2,
      pos: { x: -4, y: 0, z: 0 }, vel: { x: 6, y: 0, z: 0 }, armed: true };
    for (let i = 0; i < 10; ++i) {
      st.pos.x += .2;
      const ground = t.for(1/30, st, true)!;
      ground(st.pos.x + 2.25, 0, 0);
      expect(t.rays).toBeLessThanOrEqual(RAYS);
    }
    const grade = t.for(1/30, st, true)!.rise!();
    if (rail) expect(grade).toBe(0);
    else expect(grade).toBeLessThan(0);
  }
});

it('on a lift he stands on its floor, up and down, and takes it for no stair', async () => {
  const hands = new Hands(await yard([floor(0)]), { x: 0, y: 0.05, z: 0 }), h = person(), t = onTreads(h, hands.place.phys, () => !h.lifted); let y = 6;
  for (let i = 0; i < 240; i++) {
    h.lifted = i > 5; const v = i < 120 ? -1.35 : 1.35, walks = i % 80 > 40 ? 1.2 : 0; y += i > 5 ? v / 60 : 0;
    h.update(1 / 60, { pos: { x: 0, y, z: walks ? i / 50 : 0 }, facing: 0, vel: { x: 0, y: i > 5 ? v : 0, z: walks }, grounded: true, mode: 'move', armed: false, travelling: true });
    if (i > 6) { expect(Math.abs(h.group.position.y - y), `picture ${i}`).toBeLessThan(1e-6); expect((t as unknown as { climb: number }).climb).toBe(0); }
  }
});

it('steps up onto a lift without a jump', () => {
  const h = person(); let last = NaN;
  for (let i = 0; i < 60; i++) {
    const y = 6 + (i > 20 ? 0.12 : 0) + (i > 21 ? (i - 21) * 0.0225 : 0); h.lifted = i > 21;
    h.update(1 / 60, { pos: { x: 0, y, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, travelling: true });
    if (i) expect(h.group.position.y - last, `picture ${i}`).toBeLessThan(0.055); last = h.group.position.y;
    if (i > 45) expect(Math.abs(last - y)).toBeLessThan(0.004);
  }
});

it('on a level floor changes no bone, standing, walking, running and turning', async () => {
  const hands = new Hands(await yard([floor(0)]), { x: 0, y: 0.05, z: 0 }), a = person(), b = person(), t = onTreads(b, hands.place.phys, () => true); hands.run(0.5);
  for (let i = 0; i < 420; i++) {
    const v = i < 60 ? 0 : i < 150 ? 0.4 : i < 300 ? 1 : 0, yaw = i / 70; hands.stick(Math.sin(yaw) * v, Math.cos(yaw) * v); hands.tick(); const st = stateOf(hands.hero);
    a.update(1 / 60, st); b.update(1 / 60, { ...st, pos: { ...st.pos }, vel: { ...st.vel } }); expect(bones(b), `picture ${i}`).toEqual(bones(a));
  }
  expect(t.on).toBe(1);
});
