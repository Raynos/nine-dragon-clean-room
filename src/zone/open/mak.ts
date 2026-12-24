// Mak in his round room (story-v2/bosses-and-zone.md; his rules: src/foes/bosses/mak.ts): twelve doors, three wedges, and he comes in by whichever he likes. The room, its leaves and its
// panes are the district's (src/districts/new-tower/mak.ts); here they turn as he and the hero turn them. A place without his mark has no Mak.
import * as THREE from 'three/webgpu';
import crews from '../../../story/crews.json';
import type { Solid } from '../../core/place';
import { DOORS, GROUPS, LEAVES, ROOM, atRest, shows, turned } from '../../districts/new-tower/mak';
import { makIn, type Mak, type Round } from '../../foes/bosses/mak';
import { MAK_BODY, makThings, type MakThings } from '../../foes/bosses/mak-body';
import { FoeBody } from '../../yard/bodies';
import { throwsUntil } from '../thrown';
import type { Part } from '../open';
import { worldBoss } from '../world-boss';

const ID = 'mak', LEVELS = [16, 18] as const, CREWS = crews.mak, SILLS = [1, 4, 7, 10] as const, RAD = Math.PI / 180;
/** the two that are ways through, on every other day too */ const WEST = 1, EAST = 7;
/** of the twelve, those that the men of the show flats have nailed up */ const NAILED = [2, 5, 8, 11] as const;
/** a wedge as he carries it, so many times as large before a sill: seen from across the room */ const LARGE = 2.7;
const xyz = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z }), sillOf = (group: number) => xyz(DOORS[SILLS[group]! - 1]!.at);
export const roundOf = (y: number): Round => ({ mid: { x: ROOM.x, y, z: ROOM.z }, r: ROOM.clear, doors: DOORS.map(({ n, at: [x, , z], wide }) => ({ n, at: { x, y, z }, wide })), groups: GROUPS, sills: SILLS, out: EAST });
/** ten of them lead nowhere: whoever leans on one that is shut stays in the room */
const shutOnes = (y: number): Solid[] => DOORS.filter(({ n }) => n !== WEST && n !== EAST).map(({ at: [x, , z], turn, wide }) => { const t = turn * RAD; return { x: x - Math.sin(t) * .06, y: y + 1.05, z: z - Math.cos(t) * .06, hx: wide / 2 + .04, hy: 1.05, hz: .05, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; });
const swings = (to: (door: number, open: number, was: number, dt: number) => number, dt: number): void => { LEAVES.forEach((l, i) => { turned[i] = to(l.door, l.open, turned[i]!, dt); }); };
const quiet = atRest();

// (`beside`: his room's box ends at the gate, and from the bridge one looks right through it. Without this he stood there only from 6 m off, out of the air)
export default { ...worldBoss({
  id: ID, name: 'Mak', body: MAK_BODY, reach: 3, greets: true, near: 30, /* (behind his doors as well: whoever lands where there is none is lost) */ floor: [6.4, 3], left: { m: 9, s: 3 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  open: (o) => o.visit.quests.behind(CREWS.after),
  learns: { mallet: 'A door swings before he comes through it. Kick wedges in: three of them, and nine doors are walls.', all: 'He aims until the last moment. Step aside then, and cut while he hangs in the wall.', poke: 'The frame leaves his mallet no room. Parry the chisel, and stay close to him.' },
  ground(o, { at: { y } }) { const { phys } = o.fight, body = phys.addStatic(shutOnes(y - .05)); return { end: () => { phys.world.removeRigidBody(body); } }; },
  stands({ o, mark, tries, level, parts, nav, beaten, presses }) {
    const { game, fight, visit } = o, floor = mark.at.y - .05, has = (id: string): boolean => visit.won.camps.includes(id), nailed: readonly number[] = has(CREWS.nailed) ? NAILED : [], group = new THREE.Group(), stuff = new THREE.Group();
    let on = false, over = false, offered = ''; const where = (n: number) => xyz(DOORS[n - 1]!.at), says = (text: string): void => { o.mmo.note({ type: 'say', text }); };
    const { foe, mak }: { foe: ReturnType<typeof makIn>['foe']; mak: Mak } = makIn(fight, level, { round: roundOf(floor), tries, nailed, alone: has(CREWS.alone), from: { at: { ...mark.at }, facing: mark.facing }, on: (e) => {
      if (e.type === 'draught' || e.type === 'opens') game.sound('door', where(e.door)); else if (e.type === 'shut') game.sound('land_heavy', where(e.door));
      else if (e.type === 'tap') { game.sound('mallet', sillOf(e.group)); if (e.n === 1) says('Three taps: he takes that wedge out. Kick it in again, or wait beside the door.'); }
      else if (e.type === 'wall') game.sound('land_heavy', foe.pos); else if (e.type === 'part' && e.part === 3) says('Eleven are shut. In the last frame his mallet has no room: go up to him.');
      else if (e.type === 'beaten') { on = false; over = true; presses([]); shows(); beaten(); }
    } }, { nav });
    // (a crossbow through a letter box: of a door that leads nowhere, is not nailed up, and lies across the room from him)
    const bow = throwsUntil(o, foe, CREWS.bow, { straight: true, from: (h) => { const all = DOORS.filter(({ n }) => n !== WEST && n !== EAST && !nailed.includes(n)), off = ({ at: [x, , z] }: (typeof DOORS)[number]): number => Math.hypot(x - h.x, z - h.z), { at: [x, , z], turn } = all.reduce((a, b) => (off(b) > off(a) ? b : a)), t = turn * RAD; return { x: x + Math.sin(t) * .15, y: floor + 1.05, z: z + Math.cos(t) * .15 }; } });
    const body = new FoeBody(foe, 'npc', { ...MAK_BODY, holds: true }, parts), things: MakThings = makThings(body.body);
    const wedges = GROUPS.map((_, g) => { const w = things.wedge(), { at: [x, , z], turn } = DOORS[SILLS[g]! - 1]!, t = turn * RAD; w.scale.setScalar(LARGE); w.position.set(x + Math.sin(t) * .1, floor + .015, z + Math.cos(t) * .1); w.rotation.y = t + Math.PI; w.visible = false; stuff.add(w); return w; });
    // (two boards across each that is nailed up)
    const plank = new THREE.BoxGeometry(1.3, .17, .035), pale = new THREE.MeshStandardNodeMaterial({ color: 0x9a7a4c, roughness: .8 });
    for (const n of nailed) for (const [high, lean] of [[1.5, .16], [.72, -.12]] as const) { const { at: [x, , z], turn } = DOORS[n - 1]!, t = turn * RAD, b = new THREE.Mesh(plank, pale); b.position.set(x + Math.sin(t) * .06, floor + high, z + Math.cos(t) * .06); b.rotation.set(0, t, lean, 'YXZ'); b.castShadow = b.receiveShadow = true; stuff.add(b); }
    group.add(body.body.group); game.scene.add(stuff);
    return {
      foe, wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); /* (behind his doors nobody sees him but as a shadow on a pane) */ body.body.group.visible = !on || mak.here; } },
      begins() { on = true; says(nailed.length ? 'Four are nailed up already. Of the others one wedge shuts three.' : 'Twelve doors. One wedge shuts three, and you have three wedges.'); },
      tick(dt) {
        if (!on) return; if (mak.part < 3) bow.tick(dt); shows(mak.state === 'draught' ? mak.door : mak.state === 'taps' ? SILLS[mak.tapping]! : null);
        const it = mak.offer(), now = it ? `${it.group} ${it.does}` : ''; if (now === offered) return; offered = now;
        presses(it ? [{ id: 'wedge', at: sillOf(it.group), reach: 1.7, word: it.does === 'wedge' ? 'Kick a wedge in' : 'Pull the wedge out', press: () => { mak.does(it); offered = '-'; } }] : []);
      },
      draw(dt) { bow.draw(dt); swings(on ? (n, open, was, d) => mak.turnOf(n, open, was, d) : (n, open, was, d) => was + ((n === WEST || n === EAST ? open : 0) - was) * Math.min(1, d * 5), dt); wedges.forEach((w, g) => { w.visible = !over && mak.part < 3 && mak.held.has(g); }); },
      count: () => (mak.part === 3 ? 'One door is left' : `${mak.left} ${mak.left === 1 ? 'wedge' : 'wedges'}`),
      end() { bow.end(); over = true; on = false; mak.end(); shows(); quiet.forEach((v, i) => { turned[i] = v; }); game.scene.remove(stuff); plank.dispose(); pale.dispose(); },
    };
  },
}), beside: true } satisfies Part;
