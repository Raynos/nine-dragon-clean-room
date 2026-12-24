// The last scene of the show (src/one/m8/show.ts): she comes down through them and knocks, nothing is told to him, and he asks; or Lok does, if nobody has.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Crowd4 } from '../../src/one/m4/crowd';
import { ANSWERS } from '../../src/one/m8/answers';
import { SEAT } from '../../src/one/m8/bury';
import { DOOR, high, parts, SHOW, show, STAGE, way } from '../../src/one/m8/show';

function opens() {
  const scene = new THREE.Scene(), said: string[] = [], marks: string[] = [], sounds: string[] = [], hand = { move: { x: 0, y: 0 }, pressed: false, consume() { const was = this.pressed; this.pressed = false; return was; } }, hero = { pos: { x: -3.4, y: 0, z: 1.2 }, vel: { x: 0, y: 0, z: 0 } }, extras = new Set<{ tick?(dt: number): void }>(); let solids = 0, ended = 0; scene.add(...parts(STAGE.y));
  const phys = { addStatic: () => { solids++; return {}; }, world: { removeRigidBody: () => { solids--; } } }, game = { scene, hero, hand, extras, light: {}, camera: new THREE.PerspectiveCamera(), fight: { phys }, sound: (id: string) => sounds.push(id), says: (id: string) => { said.push(id); return () => undefined; }, mark: (name: string, option: string) => { marks.push(`${name} ${option}`); return true; }, put: (m: { at: typeof hero.pos }) => { hero.pos = { ...m.at }; } } as unknown as Game;
  const crowd = { sees: null, people: [{ seat: 0.4, job: 'sit', pose: null, pos: { x: 1, y: 0, z: 3 }, vel: { x: 0, y: 0, z: 0 }, facing: Math.PI }] } as unknown as Crowd4, beat = show({ game } as never, crowd, { mine: SEAT.mine, stage: STAGE.y }, () => { ended++; }); let state = 'on';
  const run = (secs: number): void => { for (let i = 0; i < secs * 60 && state === 'on'; i++) { for (const e of extras) e.tick?.(1 / 60); state = beat.tick(1 / 60) as string; } };
  return { beat, run, marks, said, sounds, hand, hero, crowd, scene, get state() { return state; }, get solids() { return solids; }, get ended() { return ended; } };
}
const KNOCK = 'hit_wood', knocked = (s: ReturnType<typeof opens>): void => { for (let i = 0; i < 600 && !s.sounds.includes(KNOCK); i++) s.run(0.1); expect(s.sounds).toContain(KNOCK); };
it('is played, and there is talk at the wall', () => { expect([ANSWERS.plays, ANSWERS.speaks]).toEqual([true, true]); });
it('goes as the script has it: her line, the lamp, the knock, his question, her name, the open door', () => {
  const s = opens(); s.run(2); expect(s.said).toEqual(['m8/show.front']); s.hero.pos = { x: -0.6, y: 0, z: 1 }; expect(s.beat.use!()!.word).toBe('Sit down'); s.beat.use!()!.press(); s.run(SHOW.up); expect(s.said.at(-1)).toBe('m8/show.thirty'); expect(s.scene.getObjectByName("the show's lamp")!.visible).toBe(false);
  s.hand.move.y = 1; s.run(3); expect(s.beat.hands).toBe('none'); s.hand.move.y = 0; knocked(s); s.run(SHOW.again + 1); const knocks = s.sounds.filter((x) => x === 'hit_wood').length; expect(knocks).toBeGreaterThanOrEqual(6); expect(s.beat.use!()).toBeNull(); expect(s.beat.hands).toBe('none');
  s.hand.move.y = 1; s.run(0.1); expect(s.beat.hands).toBe('walk'); s.hero.pos = { x: 0.1, y: 0, z: DOOR.near }; expect(s.beat.use!()).toBeNull(); s.hero.pos = { ...DOOR.mat }; const ask = s.beat.use!()!; expect(ask.word).toBe('Who is it?'); ask.press(); expect(s.said.at(-1)).toBe('m8/show.who'); expect(s.marks).toEqual(['door tao']); expect(s.solids).toBe(1);
  s.run(SHOW.opens + 0.2); expect(s.said.at(-1)).toBe('m8/show.su-wan'); expect(s.solids).toBe(0); expect((s.crowd.people[0] as unknown as { seat?: number }).seat).toBeUndefined(); expect(s.crowd.sees!.z).toBeCloseTo(DOOR.mat.z); s.run(60); expect(s.state).toBe('on'); s.hero.pos = { x: 2.5, y: 0, z: DOOR.mat.z }; s.run(0.1); expect(s.state).toBe('done');
  s.beat.stop(); expect(s.ended).toBe(1); expect(s.solids).toBe(0);
});
it('says "Get up" once she has knocked: on a phone there is no stick as long as he sits', () => { const s = opens(); s.hero.pos = { x: -0.6, y: 0, z: 1 }; s.beat.use!()!.press(); s.run(2); expect(s.beat.prompt).toBeNull(); knocked(s); expect(s.beat.prompt).toEqual({ press: 'interact', text: 'Get up' }); s.hand.pressed = true; s.run(0.1); expect(s.beat.hands).toBe('walk'); expect(s.beat.prompt).toBeNull(); s.beat.stop(); });
it('can be left at any time, and leaves nothing behind', () => { const s = opens(), n = s.scene.children.length; s.beat.skip!(); s.run(1); expect(s.state).toBe('done'); s.beat.stop(); expect(s.solids).toBe(0); expect(s.scene.children.length).toBe(n - 2); });
it('if nobody has asked, Lok goes round the door and does it; then he stands up with all of them, and it is over when he goes', () => {
  const s = opens(); s.hero.pos = { x: -0.6, y: 0, z: 1 }; s.beat.use!()!.press(); knocked(s); s.run(SHOW.waits - 0.5); expect(s.said).not.toContain('m8/show.lok'); s.run(6); expect(s.said).toContain('m8/show.lok'); expect(s.marks).toEqual(['door lok']); expect(s.beat.hands).toBe('none');
  s.run(SHOW.opens); expect(s.said.at(-1)).toBe('m8/show.su-wan'); expect(s.solids).toBe(0); expect(s.beat.hands).toBe('walk'); s.run(30); expect(s.state).toBe('on'); s.hero.pos = { ...s.hero.pos, x: s.hero.pos.x + 1.5 }; s.run(0.1); expect(s.state).toBe('done'); s.beat.stop(); expect(s.solids).toBe(0);
});
it('she steps down from the stage, between the two chairs and the first of the street', () => { expect(high(STAGE.table, STAGE.y)).toBe(STAGE.y); expect(high(-0.75, STAGE.y)).toBe(0); for (const p of way) if (p.z > -0.5 && p.z < 1) for (const x of [SEAT.his.x, SEAT.mine.x, -1.7]) expect(Math.abs(p.x - x)).toBeGreaterThan(0.6); });
