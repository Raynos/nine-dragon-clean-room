import { afterEach, expect, test, vi } from 'vitest';
import type { Footfall } from '../../src/audio/body-sounds';
import { impacts } from '../../src/combat/haptics';
import type { Deck } from '../../src/move/deck';
import { ring } from './ring';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const step: Footfall = { pos: { x: 0, y: 0, z: 0 }, speed: 0, facing: 0, side: 'L', landing: true, surface: 'metal', wet: false, strength: 1 };

test('a hard drop has weight, metal rings more than dirt and a step never buzzes', async () => {
  const { fight } = await ring({ level: 3, seed: 4 });
  const playEffect = vi.fn(async (_type: string, _effect: GamepadEffectParameters) => 'complete');
  vi.stubGlobal('navigator', { getGamepads: () => [null, { connected: true, vibrationActuator: { playEffect } }] });
  const hand = { device: 'gamepad' as const, blocked: false, vibration: .5 };
  const land = impacts(fight, hand);
  vi.spyOn(performance, 'now').mockReturnValueOnce(10).mockReturnValueOnce(500).mockReturnValue(1000);
  land(step); land({ ...step, surface: 'dirt' }); land({ ...step, strength: .7 });
  const [iron, dirt, soft] = playEffect.mock.calls;
  expect(iron![0]).toBe('dual-rumble');
  expect(iron![1].weakMagnitude).toBeGreaterThan(dirt![1].weakMagnitude!);
  expect(iron![1].strongMagnitude).toBeGreaterThan(soft![1].strongMagnitude!);
  expect(iron![1].strongMagnitude).toBeLessThanOrEqual(.5);
  land({ ...step, landing: false });
  hand.blocked = true; land(step);
  hand.blocked = false; hand.vibration = 0; land(step);
  expect(playEffect).toHaveBeenCalledTimes(3);
});

test('a blade that catches metal rings in the fingers and a hard swing carries more weight', async () => {
  const { fight } = await ring({ level: 3 });
  const playEffect = vi.fn(async (_type: string, _effect: GamepadEffectParameters) => 'complete');
  vi.stubGlobal('navigator', { getGamepads: () => [{ connected:true, vibrationActuator:{ playEffect } }] });
  impacts(fight, { device:'gamepad', blocked:false, vibration:1 });
  vi.spyOn(performance,'now').mockReturnValueOnce(50).mockReturnValueOnce(450).mockReturnValue(900);
  const wall = { at:{x:.84,y:51,z:0}, normal:{x:-1,y:0,z:0}, heavy:false };
  fight.emit({ type:'clang',wall:{ ...wall, floor:'wood' } });
  fight.emit({ type:'clang',wall:{ ...wall, floor:'metal' } });
  fight.emit({ type:'clang',wall:{ ...wall, floor:'metal', heavy:true } });
  const [wood,steel,heavy] = playEffect.mock.calls.map(c=>c[1]);
  expect(wood.weakMagnitude!).toBeLessThan(steel.weakMagnitude!);
  expect(heavy.strongMagnitude!).toBeGreaterThan(steel.strongMagnitude!);
  expect(wood.duration!).toBeLessThan(steel.duration!);
});

test('the bar stops the blade nearer the hand than the brass post', async () => {
  const { fight } = await ring();
  try {
    const playEffect = vi.fn(async (_type:string,_effect:GamepadEffectParameters) => 'complete');
    vi.stubGlobal('navigator',{ getGamepads:()=>[{ connected:true, vibrationActuator:{ playEffect } }] });
    impacts(fight,{ device:'gamepad', blocked:false, vibration:1 });
    vi.spyOn(performance,'now').mockReturnValueOnce(100).mockReturnValue(500);
    const at = { x:0,y:51,z:-.35 }, normal = { x:0,y:0,z:1 };
    for (const fixture of ['post','rail'] as const)
      fight.emit({ type:'clang',wall:{ at,normal,floor:'metal',heavy:false,fixture } });
    const [post,rail] = playEffect.mock.calls.map(c=>c[1]);
    expect(post.weakMagnitude!).toBeGreaterThan(rail.weakMagnitude!);
    expect(post.strongMagnitude!).toBeLessThan(rail.strongMagnitude!);
    expect(post.duration!).toBeLessThan(rail.duration!);
  } finally { fight.phys.world.free(); }
});

test('a knockdown cuts through a glancing hit but multiple contacts never buzz over it', async () => {
  const { fight } = await ring({ level: 3, seed: 1 });
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', { vibrate });
  impacts(fight, { device: 'touch', blocked: false, vibration: 1 });
  vi.spyOn(performance, 'now').mockReturnValue(100);
  fight.emit({ type: 'clang' });
  fight.emit({ type: 'scathed', how: 'down', what: 'steam', amount: 25, hp: 75, dx: 1, dz: 0 });
  fight.emit({ type: 'clang' });
  expect(vibrate).toHaveBeenCalledTimes(2);
  expect(vibrate.mock.calls[1]![0][0]).toBeGreaterThan(vibrate.mock.calls[0]![0][0]);
});

test('only a collision with his own shoulder reaches the controller', async () => {
  const r = await ring({ level: 3 }), [foe] = r.face(['cleaver_boy'], 2);
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', { vibrate });
  impacts(r.fight, { device: 'touch', blocked: false, vibration: 1 });
  vi.spyOn(performance, 'now').mockReturnValueOnce(10).mockReturnValueOnce(500).mockReturnValue(1000);
  const e = { type: 'rail_hit', deck: {} as Deck, at: r.hero.pos, dx: 1, dz: 0, speed: 3, chain: false, caught: false, wet: 0 } as const;
  r.fight.emit({ ...e, foe });
  expect(vibrate).not.toHaveBeenCalled();
  r.fight.emit(e);
  r.fight.emit({ ...e, speed: 7 });
  expect(vibrate).toHaveBeenCalledTimes(2);
  expect(vibrate.mock.calls[1]![0][0]).toBeGreaterThan(vibrate.mock.calls[0]![0][0]);
});

test('a controller that disappears during a hit cannot interrupt the fight', async () => {
  const { fight } = await ring({ level: 3, seed: 5 });
  const playEffect = vi.fn(async () => { throw new Error('lost'); });
  vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, vibrationActuator: { playEffect } }] });
  impacts(fight, { device: 'gamepad', blocked: false, vibration: 1 });
  fight.emit({ type: 'clang' });
  expect(playEffect).toHaveBeenCalledOnce();
});
