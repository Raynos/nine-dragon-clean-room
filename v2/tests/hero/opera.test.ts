// The Painted Faces as bodies: black with one strong colour and a white mask, lamps for eyes, an outline each, their own
// blows; and nothing of theirs on anybody else.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { GANG, type GangKind } from '../../src/hero/gang';
import { OPERA, painted } from '../../src/hero/opera';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroActionName, HeroState } from '../../src/hero/state';

const FACES: GangKind[] = ['painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask'], OTHERS = (Object.keys(GANG) as GangKind[]).filter((k) => !FACES.includes(k));
const made = new Map<string, Hero>();
const make = (kind: GangKind, n = 0, tier: 'npc' | 'npcPhone' = 'npc'): Hero => { const key = `${kind} ${n} ${tier}`, r = GANG[kind][n]; if (!made.has(key)) made.set(key, create(r.params, r.seed, tier, { outfit: r.outfit, oneBody: true })); return made.get(key)!; };
const state = (h: Hero): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, carry: h.anim.carry ?? undefined, hookTarget: { x: 0, y: 1.3, z: 10 } });
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
const run = (h: Hero, st: HeroState, seconds: number): void => { for (let i = 0; i < seconds * 60; i++) h.update(1 / 60, st); };
/** every point of the body's own mesh (not its simulated cloth): its place, material and colour */
const each = (h: Hero, fn: (x: number, y: number, z: number, mat: number, c: [number, number, number]) => void) => {
  for (const m of h.meshes as any[]) {
    const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position'), col = m.geometry?.getAttribute('color');
    if (!mat || m.name === 'cloth' || m.name === 'head' || m.name === 'eyeShade') continue;
    for (let i = 0; i < mat.count; i++) fn(pos.getX(i), pos.getY(i), pos.getZ(i), mat.getX(i), [col.getX(i), col.getY(i), col.getZ(i)]);
  }
};
const near = (c: readonly number[], k: readonly number[], tol = 0.02) => Math.abs(c[0] - k[0]) + Math.abs(c[1] - k[1]) + Math.abs(c[2] - k[2]) < tol;

describe('the Painted Faces', () => {
  it('wear a lacquered mask in front of the face, clear of it but for its turned-in edge, with two lamps for eyes; nobody else has one', () => {
    for (const kind of OTHERS) { let n = 0; each(make(kind), (_x, _y, _z, mat) => { if (mat === 6) n++; }); expect(n, kind).toBe(0); }
    for (const kind of FACES) GANG[kind].forEach((r, n) => {
      for (const tier of ['npc', 'npcPhone'] as const) {
        const h = make(kind, n, tier), M = h.rig.m, tag = `${kind} ${n} ${tier}`;
        let shell = 0, lamps = 0, inside = 0, deep = 0, front = 0, lo = Infinity, hi = -Infinity;
        each(h, (x, y, z, mat, c) => {
          if (mat === 9 && y > M.headY && z > 0.05 && near(c, r.outfit.mask!.glow, 0.01)) lamps++;
          if (mat !== 6 || y < M.headY - 0.14 * M.hk) return;
          shell++; lo = Math.min(lo, y); hi = Math.max(hi, y);
          if (z > 0.08 * M.hk) front++;
          // the head's own surface, in its own units from the head bone
          const d = h.marks!.sdf(x / M.hk, (y - M.headY) / M.hk, z / M.hk);
          if (d < 0.0015) inside++;
          if (d < -0.009) deep++;
        });
        expect(shell, tag).toBeGreaterThan(400);
        // (its edge is turned in to meet the skin at the temples, and goes no deeper than a centimetre)
        expect(inside, `${tag}: mask points in the face`).toBeLessThan(shell * 0.05);
        expect(deep, `${tag}: mask points deep in the head`).toBe(0);
        expect(front, tag).toBeGreaterThan(shell * 0.4);
        // brow to under the chin
        expect(hi - lo, tag).toBeGreaterThan(0.24 * M.hk);
        expect(lamps, tag).toBeGreaterThan(20);
      }
    });
  });

  it('are black from neck to ankle on white soles, with one strong colour that is seen from behind too', () => {
    for (const kind of FACES) GANG[kind].forEach((r, n) => {
      const h = make(kind, n), M = h.rig.m, own = r.outfit.yoke!.col, tag = `${kind} ${n}`;
      let cloth = 0, dark = 0, theirs = 0, back = 0, sole = 0;
      each(h, (_x, y, z, mat, c) => {
        if (mat === 0 && y < M.shY - 0.15 && y > 0.2) { cloth++; if (c[0] + c[1] + c[2] < 0.06) dark++; else if (near(c, own, 0.05) || near(c, OPERA.white, 0.05)) theirs++; }
        if (mat === 0 && z < -0.05 && y > M.shY - 0.12 && near(c, own)) back++;
        if (mat === 8 && near(c, OPERA.white)) sole++;
      });
      // (what is not black is the sash, in his colour, or an edge in white)
      expect(dark / cloth, tag).toBeGreaterThan(0.45);
      expect((dark + theirs) / cloth, tag).toBeGreaterThan(0.97);
      expect(back, `${tag}: colour on the back`).toBeGreaterThan(20);
      expect(sole, `${tag}: white soles`).toBeGreaterThan(20);
    });
    // each kind its own colour, and none of them a Carp Boy's gold or orange
    const cols = FACES.map((k) => GANG[k][0].outfit.yoke!.col);
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) expect(near(cols[i], cols[j], 0.12), `${FACES[i]} ${FACES[j]}`).toBe(false);
  });

  it('have an outline each: wool over the Knife\'s brow, feathers as long as a leg, a winged cap, four flags and a pole', () => {
    const top = (h: Hero) => { let hi = 0, wide = 0; each(h, (x, y) => { hi = Math.max(hi, y); if (y > h.rig.m.headY) wide = Math.max(wide, Math.abs(x)); }); return { over: hi - (h.rig.m.H + h.rig.m.sole), wide }; };
    const k = top(make('painted_knife')), d = top(make('rope_dart')), s = top(make('lantern_smoker')), r = top(make('red_mask'));
    expect(k.over).toBeGreaterThan(0.03); expect(k.over).toBeLessThan(0.12);
    expect(d.over).toBeGreaterThan(0.45);
    expect(s.wide).toBeGreaterThan(0.3); expect(s.over).toBeLessThan(0.2);
    expect(r.over).toBeGreaterThan(0.25); expect(r.wide).toBeGreaterThan(0.4);
    expect(make('red_mask').rig.m.H).toBeGreaterThan(Math.max(...FACES.slice(0, 3).map((f) => make(f).rig.m.H)) + 0.15);
    // what they carry, and so how
    expect(make('painted_knife').anim.carry).toBe('blade');
    expect(make('rope_dart').anim.carry).toBe('blade');
    expect(make('lantern_smoker').anim.carry).toBe('lantern');
    expect(make('red_mask').anim.carry).toBe('long');
    // the lantern is a light, and it is his
    let lit = 0; each(make('lantern_smoker'), (_x, _y, _z, mat, c) => { if (mat === 9 && near(c, OPERA.violet, 0.01)) lit++; });
    expect(lit).toBeGreaterThan(60);
  });

  it('no triangle of theirs is half a light', () => {
    for (const kind of FACES) for (const m of make(kind).meshes as any[]) {
      const mat = m.geometry?.getAttribute('mat'), idx = m.geometry?.index;
      if (!mat || !idx) continue;
      let mixed = 0;
      for (let i = 0; i < idx.count; i += 3) { const a = mat.getX(idx.getX(i)) === 9, b = mat.getX(idx.getX(i + 1)) === 9, c = mat.getX(idx.getX(i + 2)) === 9; if ((a || b || c) && !(a && b && c)) mixed++; }
      expect(mixed, `${kind} ${m.name}`).toBe(0);
    }
  });

  it('each painted face is its own: black eyes on all, the same on both sides but for the half face, and no two alike', () => {
    const grid = (style: number) => { const g: number[] = []; for (let a = -1; a <= 1.001; a += 0.05) for (let y = -0.1; y <= 0.145; y += 0.007) g.push(painted(style, a, y)); return g; };
    const all = [0, 1, 2, 3, 4].map(grid);
    for (const style of [0, 1, 2, 3, 4]) {
      expect(painted(style, 0.4, 0.052), `${style}`).toBe(2); expect(painted(style, -0.4, 0.052), `${style}`).toBe(2);
      let odd = 0, n = 0;
      for (let a = 0.05; a <= 1; a += 0.05) for (let y = -0.1; y <= 0.145; y += 0.007) { n++; if (painted(style, a, y) !== painted(style, -a, y)) odd++; }
      if (style === 2) expect(odd / n).toBeGreaterThan(0.5); else expect(odd, `${style}`).toBe(0);
    }
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) expect(all[i].filter((v, k) => v !== all[j][k]).length / all[i].length, `${i} ${j}`).toBeGreaterThan(0.08);
  });

  it('the Rope Dart draws far back and throws along the line; the Red Mask lifts his pole over his head and brings it down, both hands on it', () => {
    const hold = (h: Hero, st: HeroState, name: HeroActionName, t: number) => { st.action = { name, t }; run(h, st, 0.35); return { hand: at(h, 'handR'), left: at(h, 'handL'), chest: at(h, 'chest'), head: at(h, 'head'), hips: at(h, 'hips') }; };
    const d = make('rope_dart'), sd = state(d);
    run(d, sd, 0.5);
    const back = hold(d, sd, 'cast', 1), out = hold(d, sd, 'cast', 1.25);
    expect(back.hand.z).toBeLessThan(back.chest.z - 0.15);
    expect(back.left.z).toBeGreaterThan(back.chest.z + 0.3);
    expect(out.hand.z).toBeGreaterThan(back.hand.z + 0.7);
    expect(Math.abs(out.hand.x)).toBeLessThan(0.3);
    const r = make('red_mask'), sr = state(r);
    run(r, sr, 0.5);
    const stood = at(r, 'hips').clone(), up = hold(r, sr, 'cleave', 1), down = hold(r, sr, 'cleave', 1.25);
    expect(up.hand.y).toBeGreaterThan(up.head.y + 0.05);
    expect(down.hand.y).toBeLessThan(down.chest.y - 0.1);
    expect(down.hand.z).toBeGreaterThan(stood.z + 0.25);
    expect(down.hips.y).toBeLessThan(stood.y - 0.1);
    for (const p of [up, down]) { const apart = p.left.distanceTo(p.hand); expect(apart).toBeGreaterThan(0.2); expect(apart).toBeLessThan(0.65); }
  });

  it('the Lantern Smoker lifts his lantern as a blow comes, whichever it is, and swings it down as it lands', () => {
    const h = make('lantern_smoker'), st = state(h);
    run(h, st, 0.6);
    const rest = at(h, 'handR').clone();
    for (const name of ['halt', 'shove'] as const) {
      st.action = { name, t: 0.9 }; run(h, st, 0.35);
      const up = at(h, 'handR').clone();
      st.action = { name, t: 1.2 }; run(h, st, 0.2);
      const swung = at(h, 'handR').clone();
      expect(up.y, name).toBeGreaterThan(rest.y + 0.25);
      expect(swung.z, name).toBeGreaterThan(up.z + 0.08);
      expect(swung.y, name).toBeLessThan(up.y - 0.15);
      st.action = null; run(h, st, 0.6);
      expect(at(h, 'handR').distanceTo(rest), name).toBeLessThan(0.05);
    }
  });
});
