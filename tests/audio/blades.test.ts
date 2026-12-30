import { expect, it } from 'vitest';
import { fightCues } from '../../src/audio/fight-cues';
import { RECORDED } from '../../src/audio/recorded';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import type { Hit } from '../../src/combat/events';
import { OWN } from '../../src/foes/kinds';
import type { Deck } from '../../src/move/deck';
import { box } from '../bot';
import { ring } from '../combat/ring';

async function stage() {
  const r = await ring({ level: 4 }), heard: { id: SfxId; opts: PlayOpts }[] = [];
  const man = r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: 2 });
  const guard = r.fight.spawn('cleaver_boy', 2, { x: 2, y: 50, z: 0 }, { own: OWN.baton });
  const drone = r.fight.spawn('cleaver_boy', 2, { x: -2, y: 50, z: 0 }, { own: OWN.gundrone });
  fightCues(r.fight, { play: (id, opts = {}) => heard.push({ id, opts }) });
  const blow = (foe = man, alter?: Partial<Hit>) => {
    heard.length = 0;
    r.fight.emit({ type: 'hit', hit: { foe, at: foe.chest, amount: 10, dx: 0, dz: 1, weapon: 'jian', move: 'cut', crit: false, blocked: false, behind: false, killed: false, heavy: false, stop: 4, ...alter } });
    return heard.map(h => h.id);
  };
  return { r, heard, blow, guard, drone };
}

it.each([
  [-.1,.2,.75,'blade_post'], [0,4,.55,'blade_rail'], [3.8,4,.55,'blade_rail'], [0,4,2,'hit_metal'],
] as const)('hears the real metal span at x %d and half width %d', async (x,width,h,sound) => {
  // Also strike within a hand of a rail's end. It has to sound like
  // the middle even with only one ray finding the support.
  const r = await ring({ level:5, boxes:[{ ...box(x,50+h,-.55,width,h,.2),floor:'metal' }] });
  try {
    const heard: { id:SfxId; opts:PlayOpts }[] = [];
    fightCues(r.fight,{ play:(id,opts={})=>heard.push({ id,opts }) });
    r.hand.tap('attack'); r.run(.7);
    r.hand.tap('heavy'); r.run(1);
    const surface = heard.filter(h=>h.id===sound);
    const strikes = r.of('clang');
    expect(strikes).toHaveLength(2);
    expect(surface.map(h=>h.opts.pos)).toEqual(strikes.map(s=>s.wall?.at));
    expect(surface[1].opts.volume!).toBeGreaterThan(surface[0].opts.volume!);
    if (sound!=='hit_metal') expect(surface[0].opts.pitch).toBe(surface[1].opts.pitch);
    expect(heard.filter(h=>h.id==='blade_clash')).toHaveLength(2);
  } finally { r.fight.phys.world.free(); }
});

it('places both the wall impact and the ringing blade at the point of contact', async () => {
  const { r, heard } = await stage();
  const at = { x:-.81,y:51.12,z:-.42 }, normal = { x:1,y:0,z:0 };
  const ring = (floor: 'metal'|'wood'|'tile'|'stone'|'wet'|'dirt', heavy = false) => {
    heard.length = 0;
    r.fight.emit({ type:'clang', wall:{ at, normal, floor, heavy } });
    expect(heard).toHaveLength(2);
    for (const { opts } of heard) expect(opts.pos).toEqual(at);
    expect(heard[1].id).toBe('blade_clash');
    return heard.slice();
  };
  const steel = ring('metal'), wood = ring('wood'), soil = ring('dirt');
  expect(steel[0].id).toBe('hit_metal');
  expect(wood[1].opts.volume!).toBeLessThan(steel[1].opts.volume!);
  expect(soil[1].opts.volume!).toBeLessThan(wood[1].opts.volume!);
  expect(ring('wood',true)[0].opts.pitch!).toBeLessThan(wood[0].opts.pitch!);
  const attacks = [steel,wood,soil,ring('stone'),ring('tile'),ring('wet')];
  expect(new Set(attacks.map(s=>s[0].id)).size).toBe(6);
  // A fighter's own block still sounds at the fighter.
  heard.length = 0;
  r.fight.emit({ type:'clang' });
  expect(heard.map(h=>h.id)).toEqual(['hit_metal']);
});

it('a shove against the pipe and a crash into loose links sound at the point of contact without doubling the catch', async () => {
  const { r, guard, heard } = await stage();
  const at = { x: 2.54, y: 51.1, z: .2 };
  const e = { type: 'rail_hit', deck: {} as Deck, at, dx: 1, dz: 0, wet: .7, speed: 2, chain: false, caught: false } as const;
  r.fight.emit(e);
  r.fight.emit({ ...e, speed: 7, foe: guard });
  r.fight.emit({ ...e, speed: 6, chain: true });
  r.fight.emit({ ...e, speed: 8, caught: true, foe: guard });
  at.z += 4;
  expect(heard.map(h => h.id)).toEqual(['rail_pipe', 'rail_pipe', 'rail_chain']);
  expect(heard[0].opts.volume!).toBeLessThan(heard[1].opts.volume!);
  expect(heard[0].opts.pitch!).toBeGreaterThan(heard[1].opts.pitch!);
  for (const h of heard) expect(h.opts.pos?.z).toBe(.2);
});

it('uses different contacts on cloth, plate, a raised baton and a machine', async () => {
  const { heard, blow, guard, drone } = await stage();
  expect(blow()).toEqual(['jian_hit', 'blade_cut']);
  expect(blow(guard)).toEqual(['hit_armor', 'blade_cut']);
  expect(blow(guard, { blocked: true })).toEqual(['block', 'blade_clash']);
  expect(blow(drone)).toEqual(['hit_metal', 'blade_clash']);
  expect(blow(guard, { weapon: 'guandao' })).toEqual(['guandao_hit', 'blade_cut']);
  expect(heard[0].opts.pos).toEqual(guard.chest);
  expect(blow(guard, { weapon: 'firework' })).toEqual([]);
  expect(blow(guard, { weapon: 'rail-rifle' })).toEqual(['thunder_crack']);
  expect(RECORDED.blade_cut?.[0]).toBe('sword-hit');
  expect(RECORDED.blade_clash?.[0]).toBe('sword-clash');
  expect(RECORDED.blade_air?.[0]).toBe('sword-swing');
});

it('sounds a heavier roof strike for the drop than for a vault, then water from the same spot if wet', async () => {
  const { r, heard, guard } = await stage();
  const at = { ...guard.pos }, p = { ...at };
  const land = (speed: number, wet: number) => r.fight.emit({ type: 'deck_impact', at, speed, wet, foe: guard });
  land(8, 0);
  land(21, .94);
  at.z += 4;
  expect(heard.map(h => h.id)).toEqual(['deck_strike', 'deck_strike', 'step_wet']);
  for (const hit of heard) expect(hit.opts.pos).toEqual(p);
  expect(heard[1].opts.volume!).toBeGreaterThan(heard[0].opts.volume! * 1.35);
  expect(heard[1].opts.pitch!).toBeLessThan(heard[0].opts.pitch!);
});

it('locates a guard’s approach on each heel without letting a squad mask a warning', async () => {
  const { r, heard, guard } = await stage();
  const foot = (side: 'L' | 'R', speed: number, wet: number) => {
    const at = { ...guard.pos, x: side === 'L' ? 2.2 : 1.8 };
    r.fight.emit({ type: 'deck_step', at, speed, wet, foe: guard, side });
    at.x += 3;
  };
  foot('L', 2, 0);
  foot('R', 4, 1);
  r.run(.2);
  foot('R', 4, .73);
  expect(heard.map(h => h.id)).toEqual(['step_metal', 'step_metal', 'step_wet']);
  expect(heard.map(h => h.opts.pos?.x)).toEqual([2.2, 1.8, 1.8]);
  expect(heard[0].opts.volume!).toBeLessThan(heard[1].opts.volume!);
  expect(heard[1].opts.delay ?? 0).toBe(0);
});

it('lets a human fall with cloth and equipment while a machine spins down', async () => {
  const { r, heard, guard, drone } = await stage();
  const down = (foe: typeof guard, cause: 'hero' | 'gave_up' | 'lost') =>
    r.fight.emit({ type: 'kill', foe, cause, credited: cause === 'hero', xp: 0 });
  down(guard, 'hero');
  down(drone, 'hero');
  down(guard, 'gave_up');
  down(drone, 'lost');
  expect(heard.map(h => h.id)).toEqual(['body_fall', 'enemy_die']);
  expect(heard[0].opts.pos).toEqual(guard.pos);
  expect(heard[1].opts.pos).toEqual(drone.pos);
});

it('keeps the sleeve and displaced air in the recess with him and softens a shortened stroke', async () => {
  // At the tea house the blade hiss used to come from 65 cm behind
  // the latched door. The knuckles were through the opposite jamb.
  const r = await ring({ boxes:[
    box(-.58,51.3,0,.1,1.3,1.1), box(.76,51.3,0,.1,1.3,1.1),
    box(0,51.3,-.45,1.3,1.3,.1),
  ] });
  try {
    const heard: PlayOpts[] = [];
    fightCues(r.fight, { play:(_id,o={}) => heard.push(o) });
    for (const move of ['cut','back cut']) {
      const sign = move === 'cut' ? 1 : -1;
      r.hero.facing = Math.PI;
      heard.length = 0;
      r.fight.emit({ type:'swing', move, weapon:'jian', heavy:false });
      const [arm,air] = heard;
      for (const h of [arm,air]) {
        expect(h.pos!.x).toBeGreaterThan(-.47);
        expect(h.pos!.x).toBeLessThan(.65);
        expect(h.pos!.z).toBeGreaterThan(-.34);
      }
      expect(air.pos!.z).toBeLessThan(-.14);
      expect(arm.pos!.x*sign).toBeGreaterThan(.29);
      expect(air.pos!.x*sign).toBeLessThan(-.29);
      expect(air.volume!).toBeLessThan(.53);
      expect(air.delay!).toBeGreaterThan(.05);
    }
  } finally { r.fight.phys.world.free(); }
});

it('starts the sleeve on the leading side and carries the edge to the opposite side, reversed on the back cut', async () => {
  const { r, heard } = await stage();
  r.hero.facing = 0;
  for (const move of ['cut', 'back cut'] as const) {
    heard.length = 0;
    r.fight.emit({ type: 'swing', move, heavy: false, weapon: 'jian' });
    expect(heard.map(h => h.id)).toEqual(['jian_swing', 'blade_air']);
    const [arm, edge] = heard.map(h => h.opts);
    const sign = move === 'cut' ? 1 : -1;
    expect((arm.pos!.x - r.hero.pos.x) * sign).toBeLessThan(-.3);
    expect((edge.pos!.x - r.hero.pos.x) * sign).toBeGreaterThan(.3);
    expect((arm.delay ?? 0)).toBeLessThan(.04);
    expect(edge.delay).toBeGreaterThan(.05);
    expect(edge.delay).toBeLessThan(.15);
  }
  heard.length = 0;
  r.fight.emit({ type: 'swing', move: 'guandao-cut', weapon: 'guandao', heavy: false });
  expect(heard[0].id).toBe('guandao_swing');
});
