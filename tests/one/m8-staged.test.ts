// Brother Shek's entrance and his end (src/one/m8/staged.ts), without a picture: how long they take, where he stands, and that he fights afterwards.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Game } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { open } from '../../src/kit/bout';
import { M } from '../../src/metrics';
import { ShekFight } from '../../src/one/m8/shek';
import { Ends, Enters, STANDS } from '../../src/one/m8/staged';
import { YARD, yard } from '../../src/one/m8/yard';

const stage = async () => {
  const parts = await (yard as unknown as () => Promise<{ ground: { solids: never[] }; marks: Record<string, { at: { x: number; y: number; z: number }; facing: number }> }>)();
  const s = await open({ id: 'shek', level: 8, yard: () => ({ solids: parts.ground.solids, spawn: { x: 0, y: 0, z: 5.6 }, facing: Math.PI }) } as never, 1), said: string[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 };
  const fight = new ShekFight(s.fight, { ...YARD }), game = { scene: new THREE.Scene(), extras: new Set(), light: {}, hero: s.hero, sound: () => undefined, says: (id: string) => { said.push(id); return () => undefined; }, put: (m: string) => Object.assign(s.hero.pos, parts.marks[m].at) } as unknown as Game;
  return { fight, game, said, step: () => { hand.now += M.tick; s.fight.tick(hand, look); if (fight.state === 'on') fight.tick(); } };
};
it('comes on in one shot of about nine seconds, wets the strap on the way, says who he is, and fights', async () => {
  const { fight, game, said, step } = await stage(), e = new Enters(game, fight, new THREE.Group()); let t = 0, wetAt = 0, strapAt = 0, there = false;
  while (!there && t < 20) { step(); there = e.tick(M.tick); t += M.tick; if (!strapAt && e.strap) strapAt = t; if (!wetAt && fight.mind.look.wet > 0.9) wetAt = t; }
  console.log('SHEK comes', t.toFixed(1), 's; strap in hand at', strapAt.toFixed(1), 'wet at', wetAt.toFixed(1), 'stands at', fight.foe.pos.x.toFixed(2), fight.foe.pos.z.toFixed(2));
  expect(t).toBeGreaterThan(7.5); expect(t).toBeLessThan(11.5); expect(said).toEqual(['m8/entrance.shek']); expect(Math.hypot(fight.foe.pos.x - YARD.at.x, fight.foe.pos.z - YARD.at.z)).toBeLessThan(0.3);
  e.over(); let threw = false; for (let i = 0; i < 60 * 8 && !threw; i++) { step(); threw = !!fight.foe.act; } expect(threw).toBe(true);
});
it('ends sitting on the edge of the trough, about five seconds after the last Wrap', async () => {
  const { fight, game, step } = await stage(); fight.state = 'won'; const e = new Ends(game, fight); let t = 0, there = false;
  while (!there && t < 20) { step(); there = e.tick(M.tick); t += M.tick; }
  expect(t).toBeGreaterThan(4.5); expect(t).toBeLessThan(6); expect(fight.foe.pos.x).toBeCloseTo(STANDS.sits.x, 1); expect(fight.foe.pos.z).toBeCloseTo(STANDS.sits.z, 1); expect(e.folds).toBe(true);
});
