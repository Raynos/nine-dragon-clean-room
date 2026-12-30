import { expect, it } from 'vitest';
import { BodySounds, type Footfall, type Moves } from '../../src/audio/body-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { M } from '../../src/metrics';

const lamp = { x: 16, y: 252, z: -20 }, wrist = { x: 1, y: 251.5, z: -20 };
function haul() {
  const h: Moves = { st: 'zip', zip: { t: 0, a: { ...lamp } }, pos: { x: 1, y: 250, z: -20 }, vel: { x: 0, y: 0, z: 0 }, grounded: true };
  const cues: { id: SfxId; how?: PlayOpts }[] = [], air: number[] = [], contacts: Footfall[] = [];
  const sound = new BodySounds(h, { play: (id, how) => cues.push({ id, how }), loop: (id, n) => { if (id === 'wind') air.push(n); } });
  const step = (change: Partial<Moves> = {}) => {
    Object.assign(h, change);
    sound.update(1 / 30, { L: { ...h.pos, planted: h.grounded }, R: { ...h.pos, planted: h.grounded } }, e => contacts.push(e), wrist);
  };
  return { step, cues, air, contacts };
}

it('waits for actual tension, rings at the moving lamp and reels beside his wrist', () => {
  const { cues, step, air } = haul();
  step(); step({ zip: { a: lamp, t: .1 } });
  expect(cues.map(c => c.id)).toEqual(['grapple_fire']);
  expect(cues[0].how?.pos).toEqual(wrist);
  const a = { ...lamp, z: -19 };
  for (let i = 0; i < 8; i++) step({ grounded: false, vel: { x: 31, y: 1, z: 3 }, zip: { a, t: M.grappleWindup + i / 30 } });
  a.z = 15;
  const hit = cues.filter(c => c.id === 'grapple_hit'), reel = cues.filter(c => c.id === 'grapple_zip');
  expect(hit).toHaveLength(1);
  expect(hit[0].how?.pos?.z).toBe(-19);
  expect(hit[0].how?.delay).toBeGreaterThan(.035);
  expect(reel).toHaveLength(1);
  expect(reel[0].how?.pos).toEqual(wrist);
  expect(Math.max(...air)).toBeGreaterThan(.18);
  step({ st: 'vault', zip: null });
  expect(cues.filter(c => c.id === 'grapple_release')).toHaveLength(1);
  for (let i = 0; i < 20; i++) step({ st: 'move', grounded: true, vel: { x: 0, y: 0, z: 0 } });
  expect(air.at(-1)).toBeLessThan(.04);
});

it('makes no phantom bite after cancellation and a single weighted contact on a low vault', () => {
  const miss = haul();
  miss.step(); miss.step({ st: 'move', zip: null });
  expect(miss.cues.map(c => c.id)).toEqual(['grapple_fire']);
  const { step, contacts } = haul();
  step();
  step({ grounded: false, zip: { a: lamp, t: .2 } });
  step({ st: 'vault', zip: null, pos: { x: 1, y: 250.35, z: -20 } });
  step({ pos: { x: 1, y: 250.08, z: -20 } });
  for (let i = 0; i < 5; i++) step({ st: 'move', grounded: true, pos: { x: 1, y: 250, z: -20 } });
  expect(contacts).toHaveLength(1);
  expect(contacts[0].landing).toBe(true);
  expect(contacts[0].strength).toBeGreaterThan(.61);
});
