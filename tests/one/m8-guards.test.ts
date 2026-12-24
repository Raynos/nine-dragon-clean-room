// The line of guards before the coffin: he forbids it, Shek answers, the helmets come off, and the lane is free before the coffin is there.
import * as THREE from 'three/webgpu';
import { MID, TOP, UP } from '../../src/one/m8/where';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { HALT, Line, high } from '../../src/one/m8/guards';
import { K } from '../../src/kit/numbers';
import { LANE } from '../../src/one/m8/lane';

/** the coffin's front end goes along the middle of the lane, as fast as four can walk with it */
const walks = (pace: number, until: number, each?: (line: Line, c: { x: number; z: number }) => void) => {
  const said: string[] = [], c = { x: 0, z: 11 }, game = { scene: new THREE.Scene(), extras: new Set(), camera: new THREE.PerspectiveCamera(), light: {}, says: (id: string) => { said.push(id); return () => undefined; } } as unknown as Game, line = new Line(game, () => c); game.extras.add(line);
  for (let i = 0; i < 60 * 90 && c.x < until; i++) { if (c.z > -11.3) c.z -= pace / 60; else c.x += pace / 60; for (const e of game.extras) e.tick?.(1 / 60); each?.(line, c); }
  return { said, line, c, game };
};
it('lets the coffin through before it is there, and touches nobody', () => {
  let near = Infinity, shek = Infinity; const { said, line } = walks(1, 33, (l, c) => { if (c.z > -11.2) return; for (const s of [l.officer, ...l.men.map((m) => m.s)]) { if (s.pos.x > c.x - 2.4 && s.pos.x < c.x + 0.4) near = Math.min(near, Math.abs(s.pos.z - c.z)); shek = Math.min(shek, Math.hypot(s.pos.x - l.shek.pos.x, s.pos.z - l.shek.pos.z)); } });
  console.log('GUARDS beside the coffin', near.toFixed(2), 'm, nearest to Shek', shek.toFixed(2), 'm'); expect(said).toEqual(['m8/guards.fifty', 'm8/guards.one']); expect(near).toBeGreaterThan(1); expect(shek).toBeGreaterThan(0.6); expect(line.men.every((m) => m.off)).toBe(true);
});
it('Ho is the first to have his helmet off, and the officer is the last in the road', () => {
  let alone = 0; const first: number[] = []; walks(K.coffinPace, 26, (l) => { l.men.forEach((m, i) => { if (m.off && !first.includes(i)) first.push(i); }); if (l.t > 0 && l.men.every((m) => Math.abs(m.s.pos.z + 11.3) > 1.2) && Math.abs(l.officer.pos.z + 11.3) < 0.3) alone += 1 / 60; });
  console.log('GUARDS the officer by himself', alone.toFixed(1), 's'); expect(first[0]).toBe(3); expect(alone).toBeGreaterThan(3); expect(alone).toBeLessThan(3.6);
});
it('has the horn at his mouth as he shouts', () => {
  const at = new THREE.Vector3(), head = new THREE.Vector3(), way = new THREE.Vector3(); let seen = '';
  walks(K.coffinPace, 24, (l) => { if (seen || l.t < 1.2) return; for (let i = 0; i < 90; i++) l.officer.draw?.(1 / 60); l.draw(); const { sockets, group } = l.officer.body; group.updateMatrixWorld(true); const horn = sockets.gripR.getObjectByName('the loudhailer')!; horn.getWorldPosition(at); sockets.head.getWorldPosition(head); horn.getWorldDirection(way); seen = `${(at.y - head.y).toFixed(2)} ${(head.x - at.x).toFixed(2)} ${(at.z - head.z).toFixed(2)} looks ${way.x.toFixed(2)}`; });
  console.log('GUARDS the horn against his head: up, before, aside', seen); expect(way.x).toBeLessThan(-0.95); expect(Math.abs(at.y - head.y)).toBeLessThan(0.3); expect(head.x - at.x).toBeGreaterThan(0.08);
});
it('leaves nothing behind, and stands on the steps', () => { const { game, line } = walks(1, 5); line.stop(); expect(game.extras.size).toBe(0); expect(game.scene.children.length).toBe(0); expect(high(0, MID)).toBeCloseTo(UP); expect(high(0, MID + 20)).toBeCloseTo(TOP); expect(high(LANE.guards, -11.3)).toBeCloseTo(1.02); expect(HALT.ho).toBeGreaterThan(HALT.answers); });
