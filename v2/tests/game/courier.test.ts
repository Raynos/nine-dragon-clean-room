// The Courier's body in a talk on the screen: he looks at whoever he talks with, speaks on his own line and listens on
// theirs, and is nobody's listener once the talk is over.
import { describe, expect, it } from 'vitest';
import type { Mover } from '../../src/actors/mover';
import type { Fight } from '../../src/combat/fight';
import type { Rides } from '../../src/core/rides';
import { CourierBody, type Talking } from '../../src/game/courier';
import type { Hero } from '../../src/hero/hero';

const still = { x: 0, y: 0, z: 0 }, eyes = { x: 1, y: 1.5, z: 2 };
const mover = { pos: still, facing: 0, vel: still, grounded: true, st: 'move', sprinting: false, zip: null, hook: null } as unknown as Mover;
const fighter = { act: null, drawn: null, down: false };
const fight = { on: () => {}, fighting: false, fighter } as unknown as Fight;
const body = (talk: () => Talking | null) => new CourierBody({} as Hero, mover, fight, {} as Rides, () => null, talk, (face) => { face.jaw = 0.4; return 0; });

describe('the Courier in a talk', () => {
  it('looks at whoever he talks with and listens while the line is theirs', () => {
    expect(body(() => ({ eyes, mine: false })).state(still, null)).toMatchObject({ lookAt: eyes, gaze: eyes, listen: 1, speak: 0, face: null, talk: 0 });
  });
  it('speaks on his own line: his mouth has the shapes of it, and his hands are told', () => {
    expect(body(() => ({ eyes, mine: true })).state(still, null)).toMatchObject({ lookAt: eyes, gaze: eyes, listen: 0, speak: 1, face: { jaw: 0.4 } });
  });
  it('beaten, he goes down on a knee and stays down; let up, he gets up and is himself again', () => {
    const states: unknown[] = [], b = new CourierBody({ update: (_: number, s: unknown) => states.push(s), anim: {} } as unknown as Hero, mover, fight, { carrying: null } as unknown as Rides, () => null);
    const last = () => states.at(-1) as { mode: string; down: { t: number; up: number; knee: boolean } | null };
    b.draw(0.1, still, null, 1);
    expect(last()).toMatchObject({ mode: 'move', down: null });
    fighter.down = true;
    for (let i = 0; i < 20; i++) b.draw(0.1, still, null, 1);
    expect(last().mode).toBe('down');
    expect(last().down).toMatchObject({ knee: true, up: Infinity });
    expect(last().down!.t).toBeCloseTo(1.9, 5);
    fighter.down = false;
    b.draw(0.1, still, null, 1);
    expect(last().down!.up).toBeCloseTo(2, 5);
    for (let i = 0; i < 14; i++) b.draw(0.1, still, null, 1);
    expect(last()).toMatchObject({ mode: 'move', down: null });
  });
  it('says so when there is no talk: the body does not keep the last one', () => {
    expect(body(() => null).state(still, null)).toMatchObject({ lookAt: null, gaze: null, face: null, talk: 0, speak: 0, listen: 0 });
  });
});
