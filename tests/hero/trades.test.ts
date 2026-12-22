// The story's people of the street as themselves: each fits a townsperson's budget, wears what only they wear, and keeps
// what their trade puts in their hand there, whatever the other hand is saying.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroActionName, HeroState } from '../../src/hero/state';
import { NAMED, type NamedId } from '../../src/hero/trades';

const make = (id: NamedId, tier: 'npc' | 'npcPhone' = 'npc'): Hero => { const r = NAMED[id]; return create(r.params, r.seed, tier, { outfit: r.outfit }); };
const state = (): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
/** the points of about this colour: how many, and the box they are in */
const coloured = (h: Hero, c: readonly number[], front: boolean | null = null, above = -Infinity) => {
  let n = 0, lo = Infinity, hi = -Infinity, far = 0;
  for (const m of h.meshes as any[]) {
    const col = m.geometry?.getAttribute('color'), pos = m.geometry?.getAttribute('position'), nrm = m.geometry?.getAttribute('normal');
    if (!col || m.name === 'cloth') continue;
    for (let i = 0; i < col.count; i++) {
      if (Math.abs(col.getX(i) - c[0]) + Math.abs(col.getY(i) - c[1]) + Math.abs(col.getZ(i) - c[2]) > 0.03 || (front !== null && nrm.getZ(i) > 0.2 !== front) || pos.getY(i) < above) continue;
      n++; lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); far = Math.max(far, Math.hypot(pos.getX(i), pos.getZ(i)));
    }
  }
  return { n, lo, hi, far };
};

describe('Auntie Seven and Conductor Pang', () => {
  it('fit a townsperson\'s budget on both tiers, and are two people', () => {
    for (const id of Object.keys(NAMED) as NamedId[]) for (const tier of ['npc', 'npcPhone'] as const) expect(make(id, tier).triangles, `${id} ${tier}`).toBeLessThanOrEqual(15000);
    expect(NAMED.seven.seed).not.toBe(NAMED.pang.seed);
    expect(NAMED.seven.params.face).not.toEqual(NAMED.pang.params.face);
    expect(make('seven').rig.m.H).toBeLessThan(make('pang').rig.m.H - 0.08);
  });

  it('she wears an apron\'s bib on her front and its straps on her back, and has the kettle in her hand', () => {
    const h = make('seven'), o = NAMED.seven.outfit, H = h.rig.m.H;
    const bib = coloured(h, o.apron!.col, true), straps = coloured(h, o.apron!.col, false);
    expect(bib.n).toBeGreaterThan(120);
    // (its straps go on up over the shoulders)
    expect(bib.lo).toBeLessThan(H * 0.62); expect(bib.hi).toBeGreaterThan(H * 0.72); expect(bib.hi).toBeLessThan(H * 0.9);
    expect(straps.n).toBeGreaterThan(30);
    expect(h.anim.carry).toBe('kettle');
    // copper, and well out from the body: a thing held, not a thing worn
    const kettle = coloured(h, [0.78, 0.34, 0.15]);
    expect(kettle.n).toBeGreaterThan(60);
    expect(kettle.far).toBeGreaterThan(0.3);
  });

  it('he wears the line\'s cap with a peak, brass down his front and a bag on a strap, and has the signal in his hand', () => {
    const h = make('pang'), o = NAMED.pang.outfit, H = h.rig.m.H;
    // (his boots are as dark as the peak: so only what is above his chin)
    const peak = coloured(h, o.cap!.peak!, null, H * 0.88), brass = coloured(h, o.buttons!), bag = coloured(h, o.satchel!);
    expect(peak.n).toBeGreaterThan(40); expect(peak.far).toBeGreaterThan(0.12);
    expect(brass.n).toBeGreaterThanOrEqual(5);
    expect(bag.n).toBeGreaterThan(20); expect(bag.hi).toBeLessThan(H * 0.66);
    expect(h.anim.carry).toBe('paddle');
    // the board's two faces: green to whoever he faces, red behind
    expect(coloured(h, [0.0137, 0.402, 0.0908]).n + coloured(h, [0.686, 0.0222, 0.0137]).n).toBeGreaterThan(20);
  });

  it.each([['seven', 'shrug'], ['seven', 'beckon'], ['pang', 'shrug'], ['pang', 'nod'], ['pang', 'beckon']] as [NamedId, HeroActionName][])('%s keeps hold of it through a %s, while the other hand talks', (id, name) => {
    const h = make(id), st = state();
    for (let i = 0; i < 60; i++) h.update(1 / 60, st);
    const rest = at(h, 'handR').sub(at(h, 'chest')), left = at(h, 'handL').sub(at(h, 'chest'));
    let moved = 0, talked = 0;
    for (let i = 0; i < 110; i++) {
      st.action = { name, t: i / 60 };
      h.update(1 / 60, st);
      moved = Math.max(moved, at(h, 'handR').sub(at(h, 'chest')).distanceTo(rest));
      talked = Math.max(talked, at(h, 'handL').sub(at(h, 'chest')).distanceTo(left));
    }
    // (a hand's breadth and a half: it goes with the chest as that leans and turns)
    expect(moved).toBeLessThan(0.16);
    // (a beckon is the right hand's: with that hand full, the left one does it)
    if (name !== 'nod') expect(talked).toBeGreaterThan(0.1);
    // the kettle hangs below the hip; the board is up before the shoulder
    const hand = at(h, 'handR').y, hips = at(h, 'hips').y;
    if (id === 'seven') expect(hand).toBeLessThan(hips + 0.02); else expect(hand).toBeGreaterThan(hips);
  });
});

describe('Chief Engineer Ma', () => {
  it('is taller than the other two and spare, in a long pale coat: nobody else in the story is that colour', () => {
    const ma = make('ma'), o = NAMED.ma.outfit;
    expect(ma.rig.m.H).toBeGreaterThan(make('pang').rig.m.H + 0.03);
    expect(NAMED.ma.params.build!).toBeLessThan(0);
    // to the shin, where a tunic ends at the thigh (the smaller the number, the longer the coat)
    expect(o.coat!.hem).toBeLessThan(NAMED.seven.outfit.coat!.hem - 0.05);
    // pale: lighter than anybody else's coat, and without a colour of its own
    const light = (c: readonly number[]) => c[0] + c[1] + c[2];
    for (const id of ['seven', 'pang'] as const) expect(light(o.coat!.col)).toBeGreaterThan(light(NAMED[id].outfit.coat!.col) + 0.5);
    expect(Math.max(...o.coat!.col) - Math.min(...o.coat!.col)).toBeLessThan(0.2);
    // her hands are free, and hang where they are seen: outside the skirt
    expect(ma.anim.carry).toBeNull();
    expect(ma.anim.armOut).toBeGreaterThan(0.05);
    // so do Pang's beside his short jacket, but not spread like wings
    const beside = make('pang').anim.armOut; expect(beside).toBeGreaterThan(0.05); expect(beside).toBeLessThan(0.2);
  });

  it('carries her drawings in a tube across her back, from the right hip to over the left shoulder', () => {
    const h = make('ma'), o = NAMED.ma.outfit, M = h.rig.m;
    let n = 0, lo = Infinity, hi = -Infinity, xLo = 0, xHi = 0, front = 0;
    for (const m of h.meshes as any[]) {
      const col = m.geometry?.getAttribute('color'), pos = m.geometry?.getAttribute('position'), mat = m.geometry?.getAttribute('mat');
      if (!col || m.name === 'cloth') continue;
      for (let i = 0; i < col.count; i++) {
        // (the tube's own leather: the strap on the coat is a darker shade of it)
        if (mat.getX(i) !== 2 || Math.abs(col.getX(i) - o.plans!.col[0]) + Math.abs(col.getY(i) - o.plans!.col[1]) + Math.abs(col.getZ(i) - o.plans!.col[2]) > 0.02) continue;
        n++;
        if (pos.getZ(i) > 0) front++;
        if (pos.getY(i) < lo) { lo = pos.getY(i); xLo = pos.getX(i); }
        if (pos.getY(i) > hi) { hi = pos.getY(i); xHi = pos.getX(i); }
      }
    }
    expect(n).toBeGreaterThan(20);
    expect(front).toBe(0);
    expect(hi - lo).toBeGreaterThan(0.33);
    // it stands over the shoulder, where it is seen from the front
    expect(hi).toBeGreaterThan(M.shY + 0.04);
    expect(xLo).toBeLessThan(-0.08); expect(xHi).toBeGreaterThan(0.08);
  });

  it('has a small lamp over her heart that is lit, and is nothing but a light', () => {
    for (const tier of ['npc', 'npcPhone'] as const) {
      const h = make('ma', tier), M = h.rig.m, c = NAMED.ma.outfit.plans!.lamp;
      let n = 0, mixed = 0, wide = 0;
      for (const m of h.meshes as any[]) {
        const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position'), col = m.geometry?.getAttribute('color'), idx = m.geometry?.index;
        if (!mat || m.name === 'cloth') continue;
        const xs: number[] = [];
        for (let i = 0; i < mat.count; i++) if (mat.getX(i) === 9) {
          n++; xs.push(pos.getX(i));
          expect(pos.getZ(i)).toBeGreaterThan(0.05);
          expect(pos.getY(i)).toBeGreaterThan(M.hipsY + 0.2); expect(pos.getY(i)).toBeLessThan(M.shY);
          expect(col.getX(i)).toBeCloseTo(c[0], 3); expect(col.getZ(i)).toBeCloseTo(c[2], 3);
        }
        if (xs.length) wide = Math.max(...xs) - Math.min(...xs);
        for (let i = 0; i < idx.count; i += 3) { const a = mat.getX(idx.getX(i)) === 9, b = mat.getX(idx.getX(i + 1)) === 9, d = mat.getX(idx.getX(i + 2)) === 9; if ((a || b || d) && !(a && b && d)) mixed++; }
      }
      expect(n, tier).toBeGreaterThan(8);
      expect(mixed, tier).toBe(0);
      // small: a thing of two fingers' breadth
      expect(wide, tier).toBeLessThan(0.05);
    }
  });
});

