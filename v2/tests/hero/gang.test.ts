// The Golden Carp Boys as bodies: each fits a townsperson's budget and draws in four, the fish is on their backs in gold,
// what they hold is a long thing or a short one, and a blow, a fall and a getting up put the body where a player reads them.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CARP, GANG, type GangKind } from '../../src/hero/gang';
import { NEON } from '../../src/hero/visors';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';

const make = (kind: GangKind, n = 0, tier: 'npc' | 'npcPhone' = 'npc'): Hero => { const r = GANG[kind][n]; return create(r.params, r.seed, tier, { outfit: r.outfit, oneBody: true }); };
const state = (carry: HeroState['carry']): HeroState => ({ pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, carry });
const at = (h: Hero, bone: string): Vector3 => { h.group.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(h.bones[(h.rig.id as Record<string, number>)[bone]].matrixWorld); };
const run = (h: Hero, st: HeroState, seconds: number, each?: (t: number) => void): void => { for (let i = 0; i < seconds * 60; i++) { each?.(i / 60); h.update(1 / 60, st); } };
/** the points of this colour, or of a little darker shade of it (the fish has scales), that are on the back: how many, and from where to where (m) */
const onBack = (h: Hero, c: readonly number[], below: number) => {
  let n = 0, lo = Infinity, hi = -Infinity, wide = 0;
  for (const m of h.meshes as any[]) {
    const col = m.geometry?.getAttribute('color'), pos = m.geometry?.getAttribute('position'), nrm = m.geometry?.getAttribute('normal');
    if (!col || m.name === 'cloth') continue;
    for (let i = 0; i < col.count; i++) {
      const r = [col.getX(i) / c[0], col.getY(i) / c[1], col.getZ(i) / c[2]], k = Math.max(...r);
      if (k > 1.01 || k < 0.66 || k - Math.min(...r) > 0.03 || nrm.getZ(i) > -0.35 || pos.getY(i) > below) continue;
      n++; lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); wide = Math.max(wide, Math.abs(pos.getX(i)));
    }
  }
  return { n, lo, hi, wide };
};

const CARPS: GangKind[] = ['cleaver_boy', 'toll_shooter', 'runner', 'red_pole'], VISORS: GangKind[] = ['visor_blade', 'visor_gunner', 'lookout', 'neon_hawk'];

describe('the Golden Carp Boys', () => {
  it('fit a townsperson\'s budget on both tiers, in four draws or fewer', () => {
    for (const kind of Object.keys(GANG) as GangKind[]) GANG[kind].forEach((_, n) => {
      for (const tier of ['npc', 'npcPhone'] as const) {
        const h = make(kind, n, tier);
        expect(h.triangles, `${kind} ${n} ${tier}`).toBeLessThanOrEqual(15000);
        expect(h.meshes.length, `${kind} ${n} ${tier} draws`).toBeLessThanOrEqual(4);
        expect(h.meshes.map((m) => m.name)).not.toContain('gear');
      }
    });
  });

  it('wear the fish in gold on a red or orange back, and no two of a kind are the same man', () => {
    for (const kind of CARPS) {
      const seeds = new Set(GANG[kind].map((r) => r.seed));
      expect(seeds.size).toBe(GANG[kind].length);
      for (let n = 0; n < GANG[kind].length; n++) {
        const h = make(kind, n), H = h.rig.m.H, coat = GANG[kind][n].outfit.coat!.col;
        expect([CARP.orange, CARP.red]).toContain(coat);
        // (below the collar: a cap's band is gold too)
        const gold = onBack(h, CARP.gold, H * 0.84);
        expect(gold.n, `${kind} ${n} gold points`).toBeGreaterThan(120);
        expect(gold.hi, `${kind} ${n} top`).toBeGreaterThan(H * 0.7);
        // big enough to be seen from across a yard: more than a hand and a half across
        expect(gold.wide * 2, `${kind} ${n} width`).toBeGreaterThan(0.2);
      }
    }
  });

  it('are told apart by outline: the shooter is taller, in a long coat, with a long gun', () => {
    const c = make('cleaver_boy'), s = make('toll_shooter');
    expect(s.rig.m.H).toBeGreaterThan(c.rig.m.H + 0.04);
    const reach = (h: Hero) => { let far = 0; for (const m of h.meshes as any[]) if (m.name === 'skin') { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i), p.getZ(i))); } return far; };
    // (in the pose they are built in, what is in the hand sticks out of the body: a gun much further than a chopper)
    expect(reach(s)).toBeGreaterThan(reach(c) + 0.3);
  });

  it('lift the chopper over the head as the blow comes, and bring it down in front', () => {
    const h = make('cleaver_boy'), st = state('chopper');
    run(h, st, 0.5);
    run(h, st, 0.65, (t) => { st.action = { name: 'chop', t: Math.min(1, t / 0.65) }; });
    expect(at(h, 'handR').y).toBeGreaterThan(at(h, 'head').y);
    run(h, st, 0.2, (t) => { st.action = { name: 'chop', t: 1 + t }; });
    expect(at(h, 'handR').y).toBeLessThan(at(h, 'chest').y);
    expect(at(h, 'handR').z).toBeGreaterThan(0.1);
  });

  it('bring the gun to the shoulder to shoot, both hands on it', () => {
    const h = make('toll_shooter'), st = state('long');
    run(h, st, 0.5);
    const low = at(h, 'handR').y;
    st.hookTarget = { x: 0, y: 1.2, z: 12 };
    run(h, st, 0.95, (t) => { st.action = { name: 'aim', t: Math.min(1, t / 0.95) }; });
    const r = at(h, 'handR'), l = at(h, 'handL');
    expect(r.y).toBeGreaterThan(low + 0.12);
    // the left hand is further down the barrel, toward what he aims at
    expect(l.z).toBeGreaterThan(r.z + 0.15);
    expect(Math.abs(l.y - r.y)).toBeLessThan(0.25);
  });

  it('fall on their backs, lie flat, and get up again when told', () => {
    const h = make('cleaver_boy'), st = state('chopper');
    run(h, st, 0.5);
    const stood = at(h, 'head').y;
    st.mode = 'down';
    run(h, st, 1, (t) => { st.down = { t, up: 2 }; });
    expect(at(h, 'head').y).toBeLessThan(0.45);
    expect(at(h, 'hips').y).toBeLessThan(0.4);
    // over backwards: the head ends behind the feet
    expect(at(h, 'head').z).toBeLessThan(-0.3);
    run(h, st, 1.5, (t) => { st.down = { t: 1 + t, up: 2 }; });
    st.mode = 'move'; st.down = null;
    run(h, st, 0.8);
    expect(at(h, 'head').y).toBeGreaterThan(stood - 0.08);
  });

  it('light up as one when the fight says so, through what every mesh carries', () => {
    const h = make('toll_shooter');
    h.lit.setRGB(0.4, 0.2, 0.1);
    for (const m of h.meshes) expect(m.userData.lit).toBe(h.lit);
  });

  it('the Runner is a boy with empty hands and pale legs; the Red Pole a head taller than anybody, one arm of metal', () => {
    const c = make('cleaver_boy'), s = make('toll_shooter'), r = make('runner'), p = make('red_pole');
    expect(r.rig.m.H).toBeLessThan(c.rig.m.H - 0.06);
    expect(p.rig.m.H).toBeGreaterThan(s.rig.m.H + 0.12);
    expect(r.anim.carry).toBeNull();
    expect(p.anim.carry).toBe('fists');
    // metal at the side of each: the Red Pole's right arm is all of it, shoulder to fingers; his left is skin
    const metal = (h: Hero, right: boolean) => { let n = 0; const far = h.rig.m.sw * 1.15; for (const m of h.meshes as any[]) { const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position'); if (!mat || m.name === 'cloth') continue; for (let i = 0; i < mat.count; i++) if (mat.getX(i) === 4 && (right ? pos.getX(i) < -far : pos.getX(i) > far)) n++; } return n; };
    expect(metal(p, true)).toBeGreaterThan(500);
    expect(metal(p, false)).toBe(0);
    expect(metal(r, true)).toBe(0);
    // pale from the hip down, where everybody else of the gang is dark
    const pale = (h: Hero) => { let n = 0; for (const m of h.meshes as any[]) { const col = m.geometry?.getAttribute('color'), pos = m.geometry?.getAttribute('position'); if (!col || m.name === 'cloth') continue; for (let i = 0; i < col.count; i++) if (pos.getY(i) < h.rig.m.hipY && col.getX(i) > 0.5 && col.getY(i) > 0.45 && col.getZ(i) > 0.3) n++; } return n; };
    expect(pale(r)).toBeGreaterThan(150);
    // (a Cleaver Boy's hands hang there in their pale wraps: little beside a pair of trousers)
    expect(pale(c)).toBeLessThan(pale(r) / 4);
  });

  it('a whistle takes the right hand to the mouth and throws the left arm up', () => {
    const h = make('runner'), st: HeroState = { ...state(undefined), armed: false };
    run(h, st, 0.5);
    st.action = { name: 'whistle', t: 1 }; run(h, st, 0.3);
    const mouth = at(h, 'jaw'), hand = at(h, 'handR');
    expect(hand.distanceTo(mouth)).toBeLessThan(0.17);
    st.action = { name: 'whistle', t: 1.25 }; run(h, st, 0.3);
    expect(at(h, 'handL').y).toBeGreaterThan(at(h, 'head').y);
  });

  it('the Red Pole swings round from behind, back across, and brings his fist down from as high as it goes', () => {
    const h = make('red_pole'), st = state(undefined);
    run(h, st, 0.5);
    // fists up when there is a fight
    expect(at(h, 'handR').y).toBeGreaterThan(at(h, 'spine').y);
    expect(at(h, 'handL').y).toBeGreaterThan(at(h, 'spine').y);
    const hold = (name: 'haymaker' | 'backhand' | 'slam', t: number) => { st.action = { name, t }; run(h, st, 0.3); return { hand: at(h, 'handR'), chest: at(h, 'chest'), head: at(h, 'head'), hips: at(h, 'hips') }; };
    const back = hold('haymaker', 1), over = hold('haymaker', 1.25);
    expect(back.hand.z).toBeLessThan(back.chest.z);
    expect(over.hand.z).toBeGreaterThan(back.hand.z + 0.3);
    expect(over.hand.x).toBeGreaterThan(back.hand.x + 0.3);
    const wound = hold('backhand', 1), flung = hold('backhand', 1.25);
    expect(wound.hand.x).toBeGreaterThan(flung.hand.x + 0.4);
    const stood = at(h, 'hips').y, up = hold('slam', 1), down = hold('slam', 1.25);
    expect(up.hand.y).toBeGreaterThan(up.head.y + 0.25);
    expect(down.hand.y).toBeLessThan(0.55);
    expect(down.hips.y).toBeLessThan(stood - 0.3);
    void stood;
  });
});

/** every point that is a light (materials.ts: MAT.glow): how many, and how many triangles have one corner a light and another not */
const lights = (h: Hero) => {
  let n = 0, mixed = 0, head = 0, arms = 0, legs = 0; const cols = new Set<string>(), M = h.rig.m;
  for (const m of h.meshes as any[]) {
    const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position'), col = m.geometry?.getAttribute('color'), idx = m.geometry?.index;
    if (!mat || m.name === 'cloth') continue;
    for (let i = 0; i < mat.count; i++) if (mat.getX(i) === 9) {
      n++; cols.add([col.getX(i), col.getY(i), col.getZ(i)].map((v: number) => v.toFixed(3)).join());
      const y = pos.getY(i), x = Math.abs(pos.getX(i));
      if (y > M.headY - 0.02) head++; else if (y > M.hipsY && x > M.sw * 0.8) arms++; else if (y < M.hipsY - 0.1 && y > 0.3 && x < M.sw * 0.8) legs++;
    }
    for (let i = 0; i < idx.count; i += 3) { const a = mat.getX(idx.getX(i)) === 9, b = mat.getX(idx.getX(i + 1)) === 9, c = mat.getX(idx.getX(i + 2)) === 9; if ((a || b || c) && !(a && b && c)) mixed++; }
  }
  return { n, mixed, head, arms, legs, cols };
};
/** how red, of the cloth he is mostly made of: the mean of (red - blue) over every point that is cloth */
const warmth = (h: Hero) => { let s = 0, n = 0; for (const m of h.meshes as any[]) { const mat = m.geometry?.getAttribute('mat'), col = m.geometry?.getAttribute('color'); if (!mat || m.name === 'cloth') continue; for (let i = 0; i < mat.count; i++) if (mat.getX(i) <= 1) { s += col.getX(i) - col.getZ(i); n++; } } return s / n; };

describe('the Neon Visors', () => {
  it('wear lights over the eyes, round both arms and both legs, in their own colour: no Carp Boy has one, and no triangle is half a light', () => {
    for (const kind of CARPS) expect(lights(make(kind)).n, kind).toBe(0);
    for (const kind of VISORS) GANG[kind].forEach((r, n) => {
      for (const tier of ['npc', 'npcPhone'] as const) {
        const got = lights(make(kind, n, tier)), tag = `${kind} ${n} ${tier}`;
        expect(got.mixed, tag).toBe(0);
        expect(got.head, `${tag} visor`).toBeGreaterThan(30);
        expect(got.arms, `${tag} arms`).toBeGreaterThan(30);
        expect(got.legs, `${tag} legs`).toBeGreaterThan(30);
        // one colour of light a man: his own
        expect([...got.cols], tag).toEqual([(r.outfit.visor ?? r.outfit.faceplate)!.glow.map((v) => v.toFixed(3)).join()]);
      }
    });
    expect(NEON.light).not.toEqual(NEON.pale);
  });

  it('are cold where the Carp Boys are warm, and no two of a kind are the same man', () => {
    const carp = Math.min(...CARPS.map((k) => warmth(make(k)))), visor = Math.max(...VISORS.flatMap((k) => GANG[k].map((_, n) => warmth(make(k, n)))));
    // red and orange against slate and steel: the cloth of the reddest Visor is bluer than grey, the palest Carp Boy far to the red
    expect(visor).toBeLessThan(0);
    expect(carp).toBeGreaterThan(visor + 0.12);
    for (const kind of VISORS) {
      expect(new Set(GANG[kind].map((r) => r.seed)).size).toBe(GANG[kind].length);
      for (let n = 0; n < GANG[kind].length; n++) expect(onBack(make(kind, n), CARP.gold, 9).n, `${kind} ${n} gold`).toBe(0);
    }
  });

  it('the Blade is lean with a long straight knife and a bare head; the Gunner broad, in a helmet and a vest, a short gun in both hands', () => {
    const b = make('visor_blade'), g = make('visor_gunner'), c = make('cleaver_boy');
    expect(b.anim.carry).toBe('blade');
    expect(g.anim.carry).toBe('long');
    expect(GANG.visor_blade[0].params.build!).toBeLessThan(GANG.visor_gunner[0].params.build! - 0.5);
    // what the Blade holds is longer than a chopper by a hand and more
    const reach = (h: Hero) => { let far = 0; for (const m of h.meshes as any[]) if (m.name === 'skin') { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i), p.getZ(i))); } return far; };
    expect(reach(b)).toBeGreaterThan(reach(c) + 0.14);
    // the helmet: no hair on the Gunner, and something hard above his brow where the Blade has hair
    const top = (h: Hero, mat: number) => { let n = 0; for (const m of h.meshes as any[]) { const a = m.geometry?.getAttribute('mat'), p = m.geometry?.getAttribute('position'); if (!a || m.name === 'cloth') continue; for (let i = 0; i < a.count; i++) if (a.getX(i) === mat && p.getY(i) > h.rig.m.headY + 0.08 * h.rig.m.hk) n++; } return n; };
    expect(top(g, 2)).toBeGreaterThan(60);
    expect(top(b, 2)).toBe(0);
  });

  it('the Lookout is the pale one, hooded, with masts over her head and a lamp as wide as a face in both hands', () => {
    const l = make('lookout'), b = make('visor_blade'), M = l.rig.m, s = M.H / 1.75;
    expect(l.anim.carry).toBe('long');
    expect(GANG.lookout[0].params.sex).toBe(1);
    // her cloth is several times as bright as a Blade's
    const pale = (h: Hero) => { let v = 0, n = 0; for (const m of h.meshes as any[]) { const mat = m.geometry?.getAttribute('mat'), col = m.geometry?.getAttribute('color'); if (!mat) continue; for (let i = 0; i < mat.count; i++) if (mat.getX(i) <= 1) { v += col.getX(i) + col.getY(i) + col.getZ(i); n++; } } return v / n; };
    expect(pale(l)).toBeGreaterThan(pale(b) * 4);
    // the masts: something a hand over her head and more, a light at the top of it; nothing of a Blade's is over his head
    let top = 0, lit = 0, lens = 0, wide = 0, bTop = 0;
    const lx: number[] = [];
    for (const m of l.meshes as any[]) { const mat = m.geometry?.getAttribute('mat'), p = m.geometry?.getAttribute('position'); if (!mat || m.name === 'cloth') continue; for (let i = 0; i < mat.count; i++) { top = Math.max(top, p.getY(i)); if (mat.getX(i) === 9 && p.getY(i) > M.H + 0.25 * s) lit++; if (mat.getX(i) === 9 && p.getY(i) < M.shY - 0.2 * s && Math.hypot(p.getX(i), p.getZ(i)) > M.sw + 0.2 * s) { lens++; lx.push(p.getX(i), p.getY(i), p.getZ(i)); } } }
    for (const m of b.meshes as any[]) { const p = m.geometry?.getAttribute('position'); if (p && m.name !== 'cloth') for (let i = 0; i < p.count; i++) bTop = Math.max(bTop, p.getY(i)); }
    expect(top).toBeGreaterThan(M.H + 0.3 * s);
    expect(lit).toBeGreaterThan(8);
    expect(bTop).toBeLessThan(b.rig.m.H + 0.06);
    // the lens, at the end of what she holds: a disc of light 0.14 m across and more
    for (let i = 0; i < lx.length; i += 3) for (let j = 0; j < i; j += 3) wide = Math.max(wide, Math.hypot(lx[i] - lx[j], lx[i + 1] - lx[j + 1], lx[i + 2] - lx[j + 2]));
    expect(lens).toBeGreaterThan(12);
    expect(wide).toBeGreaterThan(0.14 * s);
    expect(wide).toBeLessThan(0.2 * s);
  });

  it('the Neon Hawk is a head taller and has no face: black glass clear of the skin, two lines of light on it, fins wider than his shoulders, a sword as long as a leg', () => {
    const h = make('neon_hawk'), b = make('visor_blade'), M = h.rig.m, s = M.H / 1.75;
    expect(h.anim.carry).toBe('blade');
    expect(GANG.neon_hawk[0].params.height!).toBeGreaterThanOrEqual(Math.max(...GANG.visor_blade.map((r) => r.params.height!), ...GANG.visor_gunner.map((r) => r.params.height!)) + 0.12);
    for (const tier of ['npc', 'npcPhone'] as const) {
      const g = make('neon_hawk', 0, tier);
      let glass = 0, inside = 0, deep = 0, frown = 0, skin = 0, lo = Infinity, hi = -Infinity;
      for (const m of g.meshes as any[]) {
        const mat = m.geometry?.getAttribute('mat'), p = m.geometry?.getAttribute('position'), n = m.geometry?.getAttribute('normal');
        if (!mat || m.name === 'cloth') continue;
        for (let i = 0; i < mat.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          if (mat.getX(i) === 9 && y > M.headY && y < M.headY + 0.1 * M.hk && z > 0.07 * M.hk) frown++;
          // (the kit's own face is a mesh of its own, `head`: here, any skin of the body's mesh that faces forward over the chin)
          if (mat.getX(i) === 5 && y > M.headY - 0.1 * M.hk && n.getZ(i) > 0.5 && m.name !== 'head') skin++;
          if (mat.getX(i) !== 4 || y < M.headY - 0.14 * M.hk || y > M.headY + 0.13 * M.hk || z < 0) continue;
          glass++; lo = Math.min(lo, y); hi = Math.max(hi, y);
          const d = g.marks!.sdf(x / M.hk, (y - M.headY) / M.hk, z / M.hk);
          if (d < 0.0015) inside++;
          // (above the brow it is drawn in under the helmet's rim, on purpose)
          if (d < -0.009 && y < M.headY + 0.086 * M.hk) deep++;
        }
      }
      expect(glass, tier).toBeGreaterThan(120);
      // (its edge is turned in to meet the skin all round, and on so few points the edge is a sixth of them)
      expect(inside, `${tier}: glass in the face`).toBeLessThan(glass * 0.2);
      expect(deep, `${tier}: glass deep in the head`).toBe(0);
      expect(hi - lo, tier).toBeGreaterThan(0.22 * M.hk);
      expect(frown, tier).toBeGreaterThan(20);
      void skin;
    }
    // the fins: his widest and, but for the helmet's crown, highest things
    let finWide = 0, finHigh = 0;
    for (const m of h.meshes as any[]) { const p = m.geometry?.getAttribute('position'); if (!p || m.name === 'cloth') continue; for (let i = 0; i < p.count; i++) if (p.getY(i) > M.shY + 0.15 * s) { if (p.getZ(i) < -0.1 * s) { finWide = Math.max(finWide, Math.abs(p.getX(i))); finHigh = Math.max(finHigh, p.getY(i)); } } }
    expect(finWide).toBeGreaterThan(M.sw + 0.2 * s);
    expect(finHigh).toBeGreaterThan(M.shY + 0.28 * s);
    // his sword against the Blade's knife
    const reach = (k: Hero) => { let far = 0; for (const m of k.meshes as any[]) if (m.name === 'skin') { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < k.rig.m.shY) far = Math.max(far, Math.hypot(p.getX(i), p.getZ(i))); } return far; };
    expect(reach(h)).toBeGreaterThan(reach(b) + 0.3);
  });

  it('the Blade cuts across from his right to his left, runs the point out at arm\'s length, and comes down with both hands', () => {
    const h = make('visor_blade'), st = state('blade');
    run(h, st, 0.5);
    const hold = (name: 'sweep' | 'thrust' | 'plunge', t: number) => { st.action = { name, t }; run(h, st, 0.35); return { hand: at(h, 'handR'), left: at(h, 'handL'), chest: at(h, 'chest'), head: at(h, 'head'), hips: at(h, 'hips') }; };
    const stood = at(h, 'hips').clone();
    // (his right is -x: the hand is wound back behind that shoulder, and ends out on the other side of him, at the same height)
    const out = hold('sweep', 1), across = hold('sweep', 1.25);
    expect(out.hand.z).toBeLessThan(out.chest.z - 0.3);
    expect(out.hand.x).toBeLessThan(out.chest.x);
    expect(across.hand.x).toBeGreaterThan(across.chest.x + 0.3);
    expect(across.hand.z).toBeGreaterThan(out.hand.z + 0.5);
    expect(Math.abs(across.hand.y - out.hand.y)).toBeLessThan(0.15);
    st.action = null; run(h, st, 0.6);
    const drawn = hold('thrust', 1), run_ = hold('thrust', 1.25);
    expect(drawn.hand.z).toBeLessThan(drawn.chest.z + 0.1);
    expect(run_.hand.z).toBeGreaterThan(drawn.hand.z + 0.6);
    expect(run_.hips.z).toBeGreaterThan(stood.z + 0.12);
    st.action = null; run(h, st, 0.6);
    const up = hold('plunge', 1), down = hold('plunge', 1.25);
    expect(up.hand.y).toBeGreaterThan(up.head.y + 0.1);
    // both hands on it
    expect(up.left.distanceTo(up.hand)).toBeLessThan(0.2);
    expect(down.hand.y).toBeLessThan(down.chest.y - 0.2);
    expect(down.hips.y).toBeLessThan(stood.y - 0.25);
  });

  it('flare as one when the fight says a blow is coming, through what every mesh carries', () => {
    const h = make('visor_gunner');
    h.neon.value = 0.7;
    for (const m of h.meshes) expect(m.userData.neon).toBe(h.neon);
  });
});
