// A foe's body shows what the fight says of the foe, and nothing else: the clip of the blow that is coming, on the
// blow's own clock; the glow that grows with it; a body on the ground for as long as the fight has it there.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { FoeBody, type Shown } from '../../src/combat/bodies';
import { FOES, KINDS } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { GANG, type GangKind } from '../../src/hero/gang';
import { create } from '../../src/hero/hero';
import { M } from '../../src/metrics';
import { ring } from './ring';

const body = (kind: GangKind): FoeBody => { const r = GANG[kind][0], h = create(r.params, r.seed, 'npcPhone', { outfit: r.outfit, oneBody: true }); return new FoeBody(kind, h, h.rig.m.H); };
const shown = (now: number, hero: { x: number; y: number; z: number }): Shown => ({ now, flash: 0, flashColor: new THREE.Color(1, 1, 1), flashStrength: 0.9, hero, eye: { x: hero.x, y: hero.y + 2, z: hero.z + 5 }, frame: 0, seen: true });

it('a Cleaver Boy winds up his chop on the tell\'s clock, glows more as it comes, and strikes after', async () => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 2.2), b = body('cleaver_boy');
  b.give(f);
  expect(r.run(12, () => !!f.act)).toBe(true);
  let was = -1, glow = -1, struck = false;
  for (let i = 0; i < 4 / M.tick && f.act; i++) {
    r.tick();
    if (!f.act) break;
    b.show(f, M.tick, shown(r.fight.time, r.hero.pos));
    const a = b.st.action!;
    expect(a.name).toBe('chop');
    expect(a.t).toBeGreaterThanOrEqual(was - 1e-9);
    was = a.t;
    if (!f.act.tell.struck) { expect(a.t).toBeLessThanOrEqual(1); expect(b.hero.lit.r).toBeGreaterThanOrEqual(glow - 1e-9); glow = b.hero.lit.r; }
    else { struck = true; expect(a.t).toBeGreaterThanOrEqual(1); expect(a.t).toBeLessThan(2); expect(b.hero.lit.r).toBe(0); }
  }
  expect(struck).toBe(true);
  expect(glow).toBeGreaterThan(0.3);
  expect(b.st.carry).toBe('chopper');
});

it('a Toll Shooter aims where his line is laid, and lights white when hit', async () => {
  const r = await ring({ level: 1 }), [f] = r.face(['toll_shooter'], 9), b = body('toll_shooter');
  b.give(f);
  expect(r.run(14, () => !!f.act && f.act.a.strike === 'shot')).toBe(true);
  r.run(0.3);
  b.show(f, M.tick, shown(r.fight.time, r.hero.pos));
  expect(b.st.action?.name).toBe('aim');
  expect(b.st.hookTarget).not.toBeNull();
  expect(b.st.carry).toBe('long');
  const s = shown(r.fight.time, r.hero.pos);
  s.flash = 1;
  b.show(f, M.tick, s);
  expect(b.hero.lit.r).toBeCloseTo(b.hero.lit.b, 6);
  expect(b.hero.lit.r).toBeGreaterThan(0.3);
});

it('lies for as long as the fight has him down, gets up when it does, and when killed stays a while and goes', async () => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 6), b = body('cleaver_boy'), head = (): number => { b.hero.group.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(b.hero.bones[b.hero.rig.id.head].matrixWorld).y - f.pos.y; };
  b.give(f);
  for (let i = 0; i < 30; i++) b.show(f, 1 / 30, shown(r.fight.time, r.hero.pos));
  const stood = head();
  expect(stood).toBeGreaterThan(1.3);
  const o = f as unknown as { st: string; stT: number };
  o.st = 'down';
  // (the fight has a foe down for little more than a second: he is on his back well inside it, and on his way up at its end)
  let low = 9;
  for (let i = 0; i < FOES.down * 30; i++) { o.stT = i / 30; b.show(f, 1 / 30, shown(r.fight.time, r.hero.pos)); low = Math.min(low, head()); }
  expect(b.st.mode).toBe('down');
  expect(low).toBeLessThan(0.5);
  expect(head()).toBeGreaterThan(0.6);
  o.st = 'fight';
  for (let i = 0; i < 45; i++) b.show(f, 1 / 30, shown(r.fight.time, r.hero.pos));
  expect(head()).toBeGreaterThan(stood - 0.1);
  // killed, and let go by the fight: he lies, then is gone
  o.st = 'dead';
  for (let i = 0; i < 30; i++) { o.stT = i / 30; b.show(f, 1 / 30, shown(r.fight.time, r.hero.pos)); }
  b.lain = 0;
  let lay = 0;
  while (b.lie(1 / 30)) { lay += 1 / 30; if (lay < 2.5) expect(head()).toBeLessThan(0.5); expect(lay).toBeLessThan(6); }
  expect(lay).toBeGreaterThan(3);
});

it('a Red Pole and a Runner show their own blows, and only the one who fights keeps his fists up', async () => {
  const names: Record<string, string> = { hook: 'haymaker', backhand: 'backhand', slam: 'slam', whistle: 'whistle', shove: 'shove' };
  for (const kind of ['red_pole', 'runner'] as const) {
    const r = await ring({ level: 3 }), [f] = r.face([kind], 2.2), b = body(kind), seen = new Set<string>();
    b.give(f);
    for (let i = 0; i < 14 / M.tick; i++) {
      r.tick();
      b.show(f, M.tick, shown(r.fight.time, r.hero.pos));
      if (f.act && b.st.action && b.st.action.name !== 'stagger') { expect(b.st.action.name, f.act.a.id).toBe(names[f.act.a.id]); seen.add(f.act.a.id); }
      if (!f.alive) break;
    }
    expect(seen.size, kind).toBeGreaterThan(0);
    expect(b.st.carry).toBe(kind === 'red_pole' ? 'fists' : undefined);
    if (kind === 'runner') expect(b.st.armed).toBe(false);
  }
});

it('a Visor shows his own blows, his lights flare as each comes and are at their brightest as it lands, and go out with him', async () => {
  const names: Record<string, string> = { slash: 'sweep', lunge: 'thrust', drop: 'plunge', burst: 'aim', butt: 'club' };
  for (const kind of ['visor_blade', 'visor_gunner'] as const) {
    const seen = new Set<string>();
    let most = 0, rose = 0;
    for (const gap of [2.2, 5, 9]) {
      const r = await ring({ level: 9 }), [f] = r.face([kind], gap), b = body(kind);
      b.give(f);
      expect(b.hero.neon.value).toBe(0);
      let last = 0;
      for (let i = 0; i < 16 / M.tick; i++) {
        r.tick();
        b.show(f, M.tick, shown(r.fight.time, r.hero.pos));
        const n = b.hero.neon.value;
        if (f.act && b.st.action && b.st.action.name !== 'stagger') {
          expect(b.st.action.name, f.act.a.id).toBe(names[f.act.a.id]);
          seen.add(f.act.a.id);
          // (before the blow it only grows)
          if (!f.act.tell.struck) { expect(n).toBeGreaterThanOrEqual(last - 1e-6); if (n > last) rose++; }
        }
        if (!f.act && f.alive) expect(n).toBe(0);
        most = Math.max(most, n); last = f.act && !f.act.tell.struck ? n : 0;
        if (!f.alive) break;
      }
      expect(b.st.carry).toBe(kind === 'visor_blade' ? 'blade' : 'long');
      if (!f.alive) { b.show(f, M.tick, shown(r.fight.time, r.hero.pos)); expect(b.hero.neon.value).toBeLessThan(0); }
    }
    // (a Gunner keeps his distance from somebody who stands still: he only ever shoots here)
    expect(seen.size, `${kind}: ${[...seen]}`).toBeGreaterThanOrEqual(kind === 'visor_blade' ? 2 : 1);
    expect(most, kind).toBeGreaterThan(0.9);
    expect(rose, kind).toBeGreaterThan(20);
  }
});

it('a Painted Face, the Lookout, the Hawk and a Hopper show their own blows by their own names for them, and their lights flare as each comes', async () => {
  const names: Record<string, Record<string, string>> = {
    painted_knife: { stab: 'thrust', stab2: 'thrust', drop: 'plunge' }, rope_dart: { dart: 'cast', reap: 'sweep' },
    lantern_smoker: { lantern: 'halt', swing: 'shove' }, red_mask: { sweep: 'club', shaft: 'shove', cleave: 'cleave', vault: 'cleave' },
    // (and the two Visors of quest 6: the Lookout aims her lamp as a gun is aimed, the Hawk's three cuts are three)
    lookout: { mark: 'aim', kick: 'club' }, neon_hawk: { dash: 'thrust', dash2: 'sweep', dash3: 'chop', slash: 'sweep' },
    // (and the jiangshi, whose one light is the seal on its paper: it shines while the paper is loose)
    hopper: { claw: 'claw' },
  };
  const carry = { painted_knife: 'blade', rope_dart: 'blade', lantern_smoker: 'lantern', red_mask: 'long', lookout: 'long', neon_hawk: 'blade', hopper: 'claws' } as const;
  for (const kind of ['painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask', 'lookout', 'neon_hawk', 'hopper'] as const) {
    // (every blow of his has a clip of his own)
    for (const a of KINDS[kind].attacks) expect(names[kind][a.id], `${kind} ${a.id}`).toBeDefined();
    const seen = new Set<string>();
    let most = 0;
    for (const gap of [2.2, 6]) {
      const r = await ring({ level: 9 }), [f] = r.face([kind], gap), b = body(kind);
      b.give(f);
      expect(b.st.carry).toBe(carry[kind]);
      for (let i = 0; i < 14 / M.tick; i++) {
        r.tick();
        b.show(f, M.tick, shown(r.fight.time, r.hero.pos));
        if (f.act && b.st.action && b.st.action.name !== 'stagger') { expect(b.st.action.name, `${kind} ${f.act.a.id}`).toBe(names[kind][f.act.a.id]); seen.add(f.act.a.id); }
        most = Math.max(most, b.hero.neon.value);
        if (!f.alive) break;
      }
    }
    expect(seen.size, `${kind}: ${[...seen]}`).toBeGreaterThanOrEqual(1);
    expect(most, kind).toBeGreaterThan(0.9);
  }
});

it('a foe goes with the blow that lands on him, falls away from it, stands open when he is broken, and flies when he is thrown', async () => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 2.2), b = body('cleaver_boy');
  const o = f as unknown as { st: string; stT: number; facing: number; struck: Foe['struck'] };
  const show = () => b.show(f, 1 / 60, shown(r.fight.time, r.hero.pos));
  const dx = f.pos.x - r.hero.pos.x, dz = f.pos.z - r.hero.pos.z, l = Math.hypot(dx, dz);
  b.give(f);
  o.facing = Math.atan2(-dx, -dz);
  for (let i = 0; i < 4; i++) show();
  expect(b.st.blow ?? null).toBeNull();
  // struck from in front: the fight's clock stands still, and he is held at the furthest of it; no hand is laid on the whole body
  o.struck = { at: r.fight.time, x: dx / l, z: dz / l, hard: false };
  for (let i = 0; i < 12; i++) show();
  expect(b.st.blow).not.toBeNull();
  expect(b.st.blow!.t).toBeLessThan(0.07);
  expect(Math.abs(Math.atan2(Math.sin(b.st.blow!.from - o.facing), Math.cos(b.st.blow!.from - o.facing)))).toBeLessThan(0.2);
  expect(b.hero.group.rotation.x).toBe(0); expect(b.hero.group.rotation.z).toBe(0);
  // felled by it: onto his back. By one from behind: onto his face
  const way = (st: string) => { o.st = st; o.stT = 0.2; show(); return b.st.down!.way; };
  expect(way('dead')).toBe('back');
  o.st = 'fight'; o.struck = { at: r.fight.time, x: -dx / l, z: -dz / l, hard: true }; show();
  expect(b.st.blow!.power).toBeGreaterThan(1);
  expect(way('dead')).toBe('front');
  // broken is its own clip, on the clock of how long he is broken
  o.st = 'broken'; o.stT = 1.5; show();
  expect(b.st.action!.name).toBe('broken'); expect(b.st.action!.t).toBeCloseTo(1.5 / FOES.broken.common, 5); expect(b.st.armed).toBe(false);
  // thrown through the air, he is not standing in it
  o.st = 'air'; show();
  expect(b.st.mode).toBe('down'); expect(b.st.grounded).toBe(false);
});
