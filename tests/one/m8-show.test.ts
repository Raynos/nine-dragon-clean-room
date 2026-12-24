// The last scene of the show, if the owner lets it play on (src/one/m8/show.ts): she comes down through them and knocks, nobody asks but he, and nothing is told to him.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Crowd4 } from '../../src/one/m4/crowd';
import { ANSWERS } from '../../src/one/m8/answers';
import { SEAT } from '../../src/one/m8/bury';
import { DOOR, high, parts, SHOW, show, STAGE, way } from '../../src/one/m8/show';

function opens() {
  const scene = new THREE.Scene(), said: string[] = [], sounds: string[] = [], hand = { move: { x: 0, y: 0 } }, hero = { pos: { x: -3.4, y: 0, z: 1.2 }, vel: { x: 0, y: 0, z: 0 } }, extras = new Set<{ tick?(dt: number): void }>(); let solids = 0, ended = 0; scene.add(...parts(STAGE.y));
  const phys = { addStatic: () => { solids++; return {}; }, world: { removeRigidBody: () => { solids--; } } }, game = { scene, hero, hand, extras, light: {}, camera: new THREE.PerspectiveCamera(), fight: { phys }, sound: (id: string) => sounds.push(id), says: (id: string) => { said.push(id); return () => undefined; }, put: (m: { at: typeof hero.pos }) => { hero.pos = { ...m.at }; } } as unknown as Game;
  const crowd = { sees: null, people: [{ seat: 0.4, job: 'sit', pose: null, pos: { x: 1, y: 0, z: 3 }, facing: Math.PI }] } as unknown as Crowd4, beat = show({ game } as never, crowd, { mine: SEAT.mine, stage: STAGE.y }, () => { ended++; }); let state = 'on';
  const run = (secs: number): void => { for (let i = 0; i < secs * 60 && state === 'on'; i++) { for (const e of extras) e.tick?.(1 / 60); state = beat.tick(1 / 60) as string; } };
  return { beat, run, said, sounds, hand, hero, crowd, scene, get state() { return state; }, get solids() { return solids; }, get ended() { return ended; } };
}
it('is not played as long as the owner has not said so', () => { expect(ANSWERS.plays).toBe(false); });
it('goes as the script has it: her line, the lamp, the knock, his question, her name, the open door', () => {
  const s = opens(); s.run(2); expect(s.said).toEqual(['m8/show.front']); s.hero.pos = { x: -0.6, y: 0, z: 1 }; expect(s.beat.use!()!.word).toBe('Sit down'); s.beat.use!()!.press(); s.run(SHOW.up); expect(s.said.at(-1)).toBe('m8/show.thirty'); expect(s.scene.getObjectByName("the show's lamp")!.visible).toBe(false);
  s.hand.move.y = 1; s.run(3); expect(s.beat.hands).toBe('none'); s.hand.move.y = 0; s.run(30); const knocks = s.sounds.filter((x) => x === 'hit_wood').length; expect(knocks).toBeGreaterThanOrEqual(6); expect(s.beat.use!()).toBeNull(); expect(s.beat.hands).toBe('none');
  s.hand.move.y = 1; s.run(0.1); expect(s.beat.hands).toBe('walk'); s.hero.pos = { x: 0.1, y: 0, z: DOOR.near }; expect(s.beat.use!()).toBeNull(); s.hero.pos = { ...DOOR.mat }; const ask = s.beat.use!()!; expect(ask.word).toBe('Who is it?'); ask.press(); expect(s.said.at(-1)).toBe('m8/show.who'); expect(s.solids).toBe(1);
  s.run(SHOW.opens + 0.2); expect(s.said.at(-1)).toBe('m8/show.su-wan'); expect(s.solids).toBe(0); expect((s.crowd.people[0] as unknown as { seat?: number }).seat).toBeUndefined(); expect(s.crowd.sees!.z).toBeCloseTo(DOOR.mat.z); s.run(60); expect(s.state).toBe('on'); s.hero.pos = { x: 2.5, y: 0, z: DOOR.mat.z }; s.run(0.1); expect(s.state).toBe('done');
  s.beat.stop(); expect(s.ended).toBe(1); expect(s.solids).toBe(0);
});
it('can be left at any time, and leaves nothing behind', () => { const s = opens(), n = s.scene.children.length; s.beat.skip!(); s.run(1); expect(s.state).toBe('done'); s.beat.stop(); expect(s.solids).toBe(0); expect(s.scene.children.length).toBe(n - 1); });
it('she steps down from the stage, between the two chairs and the first of the street', () => { expect(high(STAGE.table, STAGE.y)).toBe(STAGE.y); expect(high(-0.75, STAGE.y)).toBe(0); for (const p of way) if (p.z > -0.5 && p.z < 1) for (const x of [SEAT.his.x, SEAT.mine.x, -1.7]) expect(Math.abs(p.x - x)).toBeGreaterThan(0.6); });
