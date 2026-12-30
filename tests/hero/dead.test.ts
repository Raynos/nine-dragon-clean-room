// The jiangshi as a body: the colour of the dead, a paper over its face that is clear of the face and has a light on it,
// arms straight out, legs that do not bend on the ground or off it, a claw, and a fall it gets up from.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { GANG } from '../../src/hero/gang';
import { DEAD } from '../../src/hero/dead';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

const make = (n = 0, tier: 'npc' | 'npcPhone' = 'npc'): Hero => { const r = GANG.hopper[n]; return create(r.params, r.seed, tier, { outfit: r.outfit, oneBody: true }); };
const state = (): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, hookTarget: { x: 0, y: 1.3, z: 10 } });
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
const run = (h: Hero, st: HeroState, seconds: number): void => { for (let i = 0; i < Math.round(seconds * 60); i++) h.update(1 / 60, st); };
const each = (h: Hero, fn: (x: number, y: number, z: number, mat: number, c: [number, number, number], name: string) => void) => {
  for (const m of h.meshes as any[]) {
    const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position'), col = m.geometry?.getAttribute('color');
    if (!mat || m.name === 'cloth') continue;
    for (let i = 0; i < mat.count; i++) fn(pos.getX(i), pos.getY(i), pos.getZ(i), mat.getX(i), [col.getX(i), col.getY(i), col.getZ(i)], m.name);
  }
};
const near = (c: readonly number[], k: readonly number[], tol = 0.02) => Math.abs(c[0] - k[0]) + Math.abs(c[1] - k[1]) + Math.abs(c[2] - k[2]) < tol;
const straight = (h: Hero, sd: string) => at(h, 'thigh' + sd).distanceTo(at(h, 'foot' + sd)) / (at(h, 'thigh' + sd).distanceTo(at(h, 'shin' + sd)) + at(h, 'shin' + sd).distanceTo(at(h, 'foot' + sd)));

describe('the jiangshi', () => {
  it('is the colour of the dead where a Carp Boy is the colour of the living, and no two are one corpse', () => {
    const tone = (h: Hero) => { const s = [0, 0, 0]; let n = 0; each(h, (_x, _y, _z, mat, c) => { if (mat === 5) { s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++; } }); return s.map((v) => v / n); };
    for (let n = 0; n < GANG.hopper.length; n++) { const d = tone(make(n)); expect(d[1], `hopper ${n}`).toBeGreaterThan(d[0] * 1.1); expect(d[1], `hopper ${n}`).toBeGreaterThan(d[2]); }
    const r = GANG.cleaver_boy[0], live = tone(create(r.params, r.seed, 'npc', { outfit: r.outfit, oneBody: true }));
    expect(live[0]).toBeGreaterThan(live[1] * 1.2);
    expect(new Set(GANG.hopper.map((g) => g.seed)).size).toBe(GANG.hopper.length);
    expect(GANG.hopper[0].outfit.coat!.col).not.toEqual(GANG.hopper[1].outfit.coat!.col);
  });

  it('has a paper from its cap\'s brim to its chin, clear of the face, with red strokes and a seal that is a light; a cap with a bead over it', () => {
    for (const tier of ['npc', 'npcPhone'] as const) {
      const h = make(0, tier), M = h.rig.m;
      let paper = 0, strokes = 0, seal = 0, lights = 0, touching = 0, lo = Infinity, hi = -Infinity, top = 0, bead = 0;
      each(h, (x, y, z, mat, c) => {
        top = Math.max(top, y);
        if (mat === 9) { lights++; if (near(c, DEAD.jade, 0.01) && z > 0.1 * M.hk && Math.abs(x) < 0.03 * M.hk) seal++; }
        if (near(c, DEAD.bead, 0.01) && y > M.headY + 0.22 * M.hk && Math.abs(x) < 0.03 * M.hk && Math.abs(z) < 0.04 * M.hk) bead++;
        if (mat !== 0 || z < 0.1 * M.hk || y < M.headY - 0.13 * M.hk || Math.abs(x) > 0.04 * M.hk) return;
        if (near(c, DEAD.paper, 0.01)) { paper++; lo = Math.min(lo, y); hi = Math.max(hi, y); if (h.marks!.sdf(x / M.hk, (y - M.headY) / M.hk, z / M.hk) < 0.003) touching++; }
        if (near(c, DEAD.mark, 0.01)) strokes++;
      });
      expect(paper, tier).toBeGreaterThan(20);
      expect(touching, `${tier}: paper in the face`).toBe(0);
      expect(hi - lo, tier).toBeGreaterThan(0.2 * M.hk);
      expect(strokes, tier).toBeGreaterThan(60);
      expect(seal, tier).toBeGreaterThan(10);
      // its one light
      expect(lights, tier).toBe(seal);
      expect(top, tier).toBeGreaterThan(M.H + 0.04 * M.hk);
      expect(bead, tier).toBeGreaterThan(8);
      // no triangle is half a light
      for (const m of h.meshes as any[]) { const mat = m.geometry?.getAttribute('mat'), idx = m.geometry?.index; if (!mat || m.name === 'cloth') continue; for (let i = 0; i < idx.count; i += 3) { const a = mat.getX(idx.getX(i)) === 9, b = mat.getX(idx.getX(i + 1)) === 9, c = mat.getX(idx.getX(i + 2)) === 9; expect((a || b || c) && !(a && b && c), tier).toBe(false); } }
    }
  });

  it('stands with both arms straight out in front, feet together, on legs that do not bend', () => {
    const h = make(), st = state(), s = h.rig.m.H / 1.75;
    expect(h.anim.carry).toBe('claws');
    run(h, st, 1);
    const chest = at(h, 'chest'), sh = at(h, 'armL').y;
    for (const sd of ['L', 'R']) {
      const hand = at(h, 'hand' + sd);
      expect(hand.z - chest.z, sd).toBeGreaterThan(0.45 * s);
      expect(Math.abs(hand.y - sh), sd).toBeLessThan(0.12 * s);
      // straight: the wrist is as far from the shoulder as the arm is long
      expect(hand.distanceTo(at(h, 'arm' + sd)) / (at(h, 'arm' + sd).distanceTo(at(h, 'fore' + sd)) + at(h, 'fore' + sd).distanceTo(hand)), sd).toBeGreaterThan(0.985);
      expect(straight(h, sd), sd).toBeGreaterThan(0.985);
    }
    expect(Math.abs(at(h, 'footL').x - at(h, 'footR').x)).toBeLessThan(0.2 * s);
    expect(Math.abs(at(h, 'footL').z - at(h, 'footR').z)).toBeLessThan(0.02);
  });

  it('goes up and comes down as a plank: off the ground its legs are as straight and its arms as far out, and it lands with a hand\'s width of give', () => {
    const h = make(), st = state(), s = h.rig.m.H / 1.75;
    run(h, st, 1);
    const stoodFoot = at(h, 'footL').y, stoodHips = at(h, 'hips').y, stoodHand = at(h, 'handL').clone();
    // a hop as the fight throws one: 0.34 s in the air, 0.9 m on
    const g = 30, air = 0.34, v0 = (g * air) / 2;
    let low = Infinity;
    for (let i = 1; i <= Math.round(air * 60); i++) {
      const k = i / 60; st.grounded = false; st.pos.y = v0 * k - 0.5 * g * k * k; st.vel.y = v0 - g * k; st.vel.z = 0.9 / air; st.pos.z = 0.9 * k / air;
      h.update(1 / 60, st);
      for (const sd of ['L', 'R']) expect(straight(h, sd), `in the air ${i} ${sd}`).toBeGreaterThan(0.98);
      // the feet go up with it: no leg is left on the ground
      expect(at(h, 'footL').y - st.pos.y, `foot ${i}`).toBeGreaterThan(stoodFoot - 0.01);
      expect(at(h, 'footL').y - st.pos.y, `foot ${i}`).toBeLessThan(stoodFoot + 0.06 * s);
      expect(at(h, 'handL').z - st.pos.z, `hand ${i}`).toBeGreaterThan(stoodHand.z - 0.08 * s);
      expect(Math.abs(at(h, 'handL').y - st.pos.y - stoodHand.y), `hand ${i}`).toBeLessThan(0.14 * s);
    }
    st.grounded = true; st.pos.y = 0; st.vel.y = 0; st.vel.z = 0; st.pos.z = 0.9;
    for (let i = 0; i < 30; i++) { h.update(1 / 60, st); low = Math.min(low, at(h, 'hips').y); }
    expect(stoodHips - low).toBeGreaterThan(0.02 * s);
    expect(stoodHips - low).toBeLessThan(0.09 * s);
    expect(Math.abs(at(h, 'hips').y - stoodHips)).toBeLessThan(0.01);
  });

  it('takes the weight of the landing over several pictures even when winding up a shove', () => {
    const h = make(0, 'npcPhone'), st = state(), dt = 1 / 60;
    run(h, st, 1);
    const height = () => at(h, 'chest').y - h.group.position.y;
    // A seal pulse in the long fight starts while the hopper is coming down.
    // On contact the ribcage used to drop the whole 6 cm in a single tick.
    const samples: number[] = [];
    for (let i = -19; i <= 16; i++) {
      const t = Math.min(i * dt, 0);
      st.grounded = i >= 0;
      st.pos.y = -16 * t * (t + 1 / 3);
      st.vel.y = i >= 0 ? 0 : -32 * t - 16 / 3;
      if (i >= -5) st.action = { name: 'shove', t: (i + 5) * dt / 1.1 };
      h.update(dt, st);
      if (i >= -1) samples.push(height());
    }
    expect(samples[0] - Math.min(...samples)).toBeGreaterThan(.036);
    expect(Math.max(...samples.slice(1).map((v, i) => Math.abs(v - samples[i])))).toBeLessThan(.027);
  });

  it('throws both hooked hands up over its head and rakes them down in front; knocked down it lies flat, and gets up with its arms out again', () => {
    const h = make(), st = state(), s = h.rig.m.H / 1.75;
    run(h, st, 1);
    const hold = (t: number) => { st.action = { name: 'claw', t }; run(h, st, 0.3); return { L: at(h, 'handL').clone(), R: at(h, 'handR').clone(), head: at(h, 'head').clone(), chest: at(h, 'chest').clone() }; };
    const up = hold(1), down = hold(1.25);
    for (const sd of ['L', 'R'] as const) {
      expect(up[sd].y, sd).toBeGreaterThan(up.head.y + 0.05 * s);
      expect(down[sd].y, sd).toBeLessThan(down.chest.y - 0.1 * s);
      expect(down[sd].z, sd).toBeGreaterThan(down.chest.z);
    }
    st.action = null; run(h, st, 0.6);
    st.mode = 'down'; st.down = { t: 0, up: 1.2 };
    for (let i = 0; i < 60; i++) { st.down = { t: i / 60, up: 1.2 }; h.update(1 / 60, st); }
    expect(at(h, 'head').y).toBeLessThan(0.45 * s);
    for (let i = 60; i < 110; i++) { st.down = { t: i / 60, up: 1.2 }; h.update(1 / 60, st); }
    st.mode = 'move'; st.down = null; run(h, st, 1);
    expect(at(h, 'head').y).toBeGreaterThan(h.rig.m.H * 0.85);
    for (const sd of ['L', 'R']) { expect(at(h, 'hand' + sd).z - at(h, 'chest').z, sd).toBeGreaterThan(0.45 * s); expect(straight(h, sd), sd).toBeGreaterThan(0.985); }
  });
});
