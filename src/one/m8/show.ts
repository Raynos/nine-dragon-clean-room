// The last scene of the show, played on for Kang (missions/m06-m10.md, "3. The show"; `ANSWERS.plays` in answers.ts). Everything in it stands in the script, and so do its words
// (story/lines/m8.json, `show`). If nobody has asked 12 s after the first knock, Lok goes round the door and does it; who it was is kept (`door`).
//   the lady: before, on the stage, down through the crowd, at Kang's door; she knocks, and knocks again. Nobody tells the player that it is his turn
import * as THREE from 'three/webgpu';
import type { Beat, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import { block } from '../../kit/grey';
import { flat } from '../m2/talks';
import type { Crowd4 } from '../m4/crowd';
import { COLD_LADY } from '../m4/folk';
import type { Goes } from '../plain';
import { Standing, shot } from '../standing';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** from the paper-white of her sleeves to the bun: she has played this for thirty years */
const LADY: GangRole = { ...COLD_LADY, seed: 1194, params: { ...COLD_LADY.params, age: 57, height: 1.64, build: -0.25 }, outfit: { ...COLD_LADY.outfit, coat: { ...COLD_LADY.outfit.coat!, col: [0.62, 0.57, 0.48], hem: 0.9 } } };
/** ten years old; he sits at the end of the first row, in his good jacket */
const LOK: GangRole = { seed: 71, params: { height: 1.3, build: -0.7, muscle: -0.3, sex: 0, age: 10, skin: 0.42, headScale: 1.16 }, outfit: { ...COLD_LADY.outfit, coat: { ...COLD_LADY.outfit.coat!, col: [0.3, 0.2, 0.05], trim: [0.18, 0.12, 0.03], hem: 0.76 }, trousers: [0.05, 0.05, 0.06], hair: { col: [0.012, 0.01, 0.01], style: 'short' } } };
/** where he sits, and his way: out past the rows, between the tailor's table and the door's frame, and on to the mat */ const HIS = V(-2.9, 0, 0.9), ROUND: readonly Vec[] = [V(-3.1, 0, 1.6), V(-3.1, 0, 3.7), V(-1.35, 0, 4.1), V(-1.3, 0, 5.1), V(-0.3, 0, 5.05)];
/** the door that she knocks at: here it can be opened. Its far side is the street's */
export const DOOR = { z: 4.4, near: 3.55, mat: V(0, 0, 5.05), half: 0.52, high: 2.2, slab: "Kang's door" } as const;
/** s, from when he sits: her line, the lamp out, she gets up; how fast she walks (m/s); from one knock to the next; from his question to her answer, and to the open door */
export const SHOW = { line: 3, dark: 8.2, up: 10, pace: 0.85, first: 1.6, again: 7, answers: 2, opens: 4.4, /** s after the first knock that he has, and then Lok goes */ waits: 12, /** m/s */ lok: 2.1, /** s after the door is open: the first folds his chair, and from one to the next */ folds: 7, each: 0.7 } as const;
/** the planks lie over the terrace's rail: how high, from where to where, and where the table stands */
export const STAGE = { y: 1.15, front: -1.5, back: -5.4, table: -3.6 } as const;
/** from her chair to the door: between the two chairs and Yun, then up the middle of the crowd. The height of the stage under her feet */
const WAY: readonly Vec[] = [V(-1.06, STAGE.y, -2.1), V(-1.06, 0, -0.8), V(-1.06, 0, 0.75), V(0, 0, 1), V(0, 0, DOOR.near)];
export const high = (z: number, stage: number): number => (z < STAGE.front ? stage : stage * Math.max(0, 1 - (z - STAGE.front) / 0.7));

export interface Seats { mine: Vec; stage: number }
/** `crowd`: the street on its stools; `sits`: what the beat does with him while he sits; `ends`: puts everything back */
export const show = ({ game }: Parameters<Beat>[0], crowd: Crowd4, { mine, stage }: Seats, ends: () => void): Goes => {
  const { hero, scene } = game, lady = new Standing(scene, LADY, { x: -0.95, y: stage, z: STAGE.table, facing: PI / 2 }); game.extras.add(lady); game.light.edge?.on(lady.body.group);
  const slab = scene.getObjectByName(DOOR.slab), glow = scene.getObjectByName("the show's lamp"), { phys } = game.fight, shut = phys.addStatic([block(-DOOR.half, DOOR.half, 0, DOOR.high, DOOR.z - 0.04, DOOR.z + 0.04)]), eyes = V(0, stage + 1.05, STAGE.table); let solid = true;
  let t = 0, sat = 0, up = false, told = false, line = 0, leg = -1, knocks = 0, due = 0, asked = -1, through = false, skips = false, hush: (() => void) | null = null, talks = 0;
  const lok = new Standing(scene, LOK, { ...HIS, facing: PI }); lok.st.mode = 'sit'; lok.st.seat = 0.4; lok.looks = () => eyes; game.extras.add(lok); game.light.edge?.on(lok.body.group); let since = -1, his = -1, by: 'tao' | 'lok' = 'tao', rest: Vec | null = null;
  const says = (id: string, secs: number): void => { hush?.(); hush = game.says(`m8/show.${id}`); talks = secs; }, onMat = (): boolean => Math.abs(hero.pos.x) < 0.95 && Math.abs(hero.pos.z - DOOR.mat.z) < 0.6;
  const wants = (): boolean => { const m = (game.hand as unknown as { move: { x: number; y: number } }).move; return Math.hypot(m.x, m.y) > 0.3; };
  crowd.sees = eyes; lady.st.mode = 'sit'; lady.st.seat = 0.46; lady.looks = () => (leg < 0 ? V(0.95, stage - 0.4, STAGE.table) : null); lady.speaks = () => talks > 0; if (glow) glow.visible = true;
  return {
    // (he may get up as soon as she has knocked, and not before: till then it is her scene)
    get hands() { return sat && !up ? 'none' as const : 'walk' as const; }, skip() { skips = true; },
    /* (on a phone there is no stick as long as he sits: he never got up, and Lok always asked in his place) */ get prompt() { return sat && !up && knocks ? { press: 'interact' as const, text: 'Get up' } : null; },
    use: () => (!sat && flat(hero.pos, mine) < 1.7 ? { at: mine, word: 'Sit down', press: () => { sat = 0.01; game.sound('step_wood', mine); } } : knocks && asked < 0 && onMat() ? { at: V(0, 1.2, DOOR.z), word: 'Who is it?', press: () => { asked = 0; says('who', 1.6); game.mark?.('door', 'tao'); } } : null),
    body: () => (sat && !up ? { pos: V(mine.x, 0, mine.z + 0.02), facing: PI, vel: V(0, 0, 0), grounded: true, mode: 'sit', seat: 0.46, armed: false } : null),
    lens: () => { if (!sat || up) return null; const a = game.camera.aspect; if (leg < 3) return shot(V(0.05, 1.75, 2.2), V(-0.1, 1.5, STAGE.table), a < 1 ? 50 : 44, a); /* (he turns round in his chair, as they all do) */ return shot(V(0.9, 2.35, -1.3), V(0, 0.9, DOOR.z), a < 1 ? 56 : 50, a); },
    tick(dt) {
      t += dt; talks -= dt; if (!told && t > 1) { told = true; says('front', 2.4); }
      if (sat) sat += dt; if (!line && sat > SHOW.line) { line = 1; says('thirty', 4); } if (sat > SHOW.dark && glow?.visible) { glow.visible = false; game.sound('step_wood', lady.pos); }
      if (sat > SHOW.up && leg < 0) { leg = 0; lady.st.mode = 'move'; lady.st.seat = undefined; }
      if (leg >= 0 && leg < WAY.length && !lady.walking) { const at = WAY[leg++]!; lady.goes(at.x, at.z, 0, SHOW.pace); }
      if (asked < SHOW.opens) lady.pos.y = high(lady.pos.z, stage); if (leg >= 0 && !through) { eyes.x = lady.pos.x; eyes.y = lady.pos.y + 1.5; eyes.z = lady.pos.z; }
      // (she is behind them now: they turn round on their stools, each over his nearer shoulder)
      if (leg >= WAY.length - 1) for (const p of crowd.people as unknown as { pos: Vec; facing: number }[]) { const to = PI + (p.pos.x > 0 ? 1 : -1) * 1.25; p.facing += Math.sign(to - p.facing) * Math.min(Math.abs(to - p.facing), 1.1 * dt); }
      if (leg === WAY.length && !lady.walking && asked < 0 && (due += dt) > (knocks ? SHOW.again : SHOW.first)) { if (!knocks) { since = 0; game.sound('violin-holds'); } knocks++; due = 0; for (let i = 0; i < 3; i++) game.sound('hit_wood', V(0, 1.4, DOOR.z)); }
      if (sat && !up && knocks && (wants() || game.hand.consume('interact'))) { up = true; game.put({ at: V(mine.x, 0, mine.z + 0.75), facing: 0 }); game.sound('step_wood', mine); }
      // (nobody has asked: Lok does. It works as well, and it is a different scene)
      if (since >= 0 && asked < 0 && (since += dt) > SHOW.waits) { if (his < 0) { his = 0; lok.st.mode = 'move'; lok.st.seat = undefined; } if (!lok.walking) { if (his < ROUND.length) { const p = ROUND[his++]!; lok.goes(p.x, p.z, PI, SHOW.lok); } else { asked = 0; by = 'lok'; game.mark?.('door', 'lok'); says('lok', 1.6); } } }
      if (asked >= 0) {
        const was = asked; asked += dt; if (was < SHOW.answers && asked >= SHOW.answers) says('su-wan', 2);
        if (was < SHOW.opens && asked >= SHOW.opens) { through = true; if (solid) { solid = false; phys.world.removeRigidBody(shut); } game.sound('step_wood', V(0, 1, DOOR.z)); game.sound('violin-goes-on'); stand(crowd); /* (whoever still sits stands now, as they all do) */ if (sat && !up) { up = true; game.put({ at: V(mine.x, 0, mine.z + 0.75), facing: 0 }); game.sound('step_wood', mine); } if (by === 'tao') { lok.st.mode = 'move'; lok.st.seat = undefined; } }
        if (through && slab) slab.rotation.y = -1.75 * Math.min(1, (asked - SHOW.opens) / 0.9); if (through) { const who = by === 'lok' ? lok : hero; eyes.x = who.pos.x; eyes.y = who.pos.y + (by === 'lok' ? 1.1 : 1.5); eyes.z = who.pos.z; } if (asked > SHOW.opens + SHOW.folds) home(crowd, asked - SHOW.opens - SHOW.folds, dt);
        // she comes through, and stands beside him, out of the light. Then nothing happens for as long as he likes: it goes on when he steps off the mat
        if (was < SHOW.opens + 3 && asked >= SHOW.opens + 3) lady.goes(by === 'lok' ? 0.5 : hero.pos.x > 0 ? -0.62 : 0.62, DOOR.mat.z + 0.15, PI, 0.7);
        if (asked > SHOW.opens + 5) { rest ??= { ...hero.pos }; if (by === 'tao' ? !onMat() : flat(hero.pos, rest) > 1.2) return 'done'; }
      }
      return skips ? 'done' : 'on';
    },
    stop() { hush?.(); if (solid) phys.world.removeRigidBody(shut); if (slab) slab.rotation.y = 0; for (const s of [lady, lok]) { game.extras.delete(s); s.stop(); } ends(); },
  };
};
/** the whole street on its feet */
function stand(crowd: Crowd4): void { for (const p of crowd.people as unknown as { seat?: number; job: string | null; pose: string | null }[]) { p.seat = undefined; p.job = null; p.pose = 'listen'; } }
/** One after the other folds his chair and carries it home, to both ends of the terrace; `t`: s since the first */
function home(crowd: Crowd4, t: number, dt: number): void { (crowd.people as unknown as { pos: Vec; vel: Vec; facing: number; doing: string; pose: string | null; holds: readonly string[] }[]).forEach((p, i) => { if (t < i * SHOW.each || p.pos.y < -1) return; const way = p.pos.x < 0 ? -1 : 1, out = Math.abs(p.pos.x) > 6; if (out) { p.pos.y = -60; p.vel.x = 0; p.doing = 'stand'; return; } p.pos.x += way * 1.1 * dt; p.vel.x = way * 1.1; p.vel.z = 0; p.doing = 'walk'; p.pose = null; p.holds = ['crate']; p.facing = way * PI / 2; }); }
/** what the place needs for it: the door that opens, in place of the shut one, the lamp's glass that goes out, and the second chair on the stage is the lady's */
export function parts(stage: number): THREE.Object3D[] {
  const red = new THREE.MeshStandardNodeMaterial({ color: 0x6e1a14, roughness: 0.7 }), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a6a2c, roughness: 0.35, metalness: 0.9 }), hinge = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(2 * DOOR.half, DOOR.high, 0.06), red), knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), brass);
  leaf.position.set(DOOR.half, DOOR.high / 2, 0); knob.position.set(2 * DOOR.half - 0.1, 1.02, -0.06); leaf.castShadow = leaf.receiveShadow = true; hinge.add(leaf, knob); hinge.position.set(-DOOR.half, 0, DOOR.z); hinge.name = DOOR.slab;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.152, 14), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 1.3, 0.5) })); glass.position.set(-0.12, stage + 0.876, STAGE.table); glass.name = "the show's lamp"; return [hinge, glass];
}
/** the way she comes down through them stays free */
export const free = (x: number): boolean => Math.abs(x) > 0.62;
/** what the test asks her way about */
export const way = WAY;
export type ShowGame = Game;
