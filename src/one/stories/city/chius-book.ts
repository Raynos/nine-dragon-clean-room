// The Windows Still Dark, its second part, after mission 9: it's another stair, the one up to the New Tower. On the kite maker's terrace five men have been sent for Mr Chiu's book. They have it
// by one corner, and he has it by the other. When it is over he counts the pages. (The rest of the story is at home on the West Market's railing: ../west-market/the-windows-still-dark.ts)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { TERRACES, X0, landing, levelOf } from '../../../districts/tower-stair/plan';
import { OWN } from '../../../foes/kinds';
import { Band } from '../../../zone/stories/band';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { CHIU, open, shut } from '../west-market/the-windows-still-dark';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-windows-still-dark', HIM = 'mr-chiu', Y = levelOf('kites'), T = TERRACES.kites, at = (x: number, z: number, up = 0): Vec => ({ x, y: Y + up, z });
/** he has the terrace's southern railing at his back, and looks at whoever comes in from the stair */
export const HE = at(T.x0 + 2.6, T.z1 - 0.85);
/** the first has the book's other corner; one more crowds him, and three look on */
const STANDS: readonly (readonly [x: number, z: number, own: string])[] = [[0, -1.25, 'cleaver'], [-1.35, -0.45, 'docker'], [1.5, -0.5, 'cleaver'], [1.35, -2.4, 'runner'], [-1.25, -2.6, 'cleaver']];
/** where he goes when it is over: on to the landing, and by its other side */
const [from, to] = landing(T.on), OFF = { x: X0 + 0.9, z: (from + to) / 2 + 0.6 };
interface Things { shut: THREE.Group; open: THREE.Group; free: boolean }
const things = new WeakMap<Tools, Things>();

/** between his hands and the other's, by a corner each; or, once that one has let go, against his own chest */
function held(t: Tools, by: Vec | null, time: number): void {
  const { shut: book } = things.get(t)!, a = t.cast.get(HIM).pos; book.visible = true;
  if (!by) { book.position.set(a.x, a.y + 0.98, a.z - 0.2); book.rotation.set(0, 0, 0.12); return; }
  const pull = Math.sin(time * 5.2) * 0.035, x = (a.x + by.x) / 2, z = (a.z + by.z) / 2; book.position.set(x, a.y + 1.02 + Math.abs(pull) * 0.4, z + pull); book.rotation.set(0.25, Math.atan2(by.x - a.x, by.z - a.z) + PI / 2, 0.5 + pull * 2);
}
function fights(t: Tools): Act {
  const { fight, game } = t.o, it = things.get(t)!; let over = 0, time = 0;
  const band = new Band(t, {
    foes: 'book-takers', den: ID, groups: [2, 3], near: 5.5, out: (h) => Math.abs(h.y - Y) > 2.6 || Math.hypot(h.x - HE.x, h.z - HE.z) > 15,
    sends(i, as) { const [x, z, own] = STANDS[i]!, p = { x: HE.x + x, y: Y + 0.05, z: HE.z + z }; return fight.spawn('cleaver_boy', shownLevel(t.quest), p, { own: OWN[own], facing: Math.atan2(HE.x - p.x, HE.z - p.z), ...as }); },
    fell(i) { if (i === 0) game.sound('cloth', HE); },
  });
  /** the one with the corner in his hand, as long as he has it: whoever wakes lets go of it */
  const his = (): Vec | null => { const f = band.men[0]; return !f || band.fallen.length || f.awake || !f.alive || it.free ? null : f.pos; };
  return {
    tick(dt) { time += dt; band.tick(); if (band.men[0]?.awake) it.free = true; over = band.left.length ? 0 : over + dt; if (over > 1.2) t.done(); },
    offers: () => [], to: () => band.to ?? HE, count: () => band.count, draw: () => held(t, his(), time), end: () => { band.end(); },
  };
}

export const story: Story = {
  quest: ID, giver: HIM, tells: (step) => step === 'book' || step === 'landing', roles: { [HIM]: CHIU }, places: {}, acts: { book: fights }, follows: ['landing'],
  stands: { [`${ID}/landing`]: { at: { x: HE.x - 0.5, y: Y + 0.05, z: HE.z - 1.35 }, facing: 0.35 } },
  begin(t) { things.set(t, { shut: t.props.add(shut), open: t.props.add(open), free: false }); },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, now = quests.step(ID), fights = step === 'book' && !!now && quests.ready(now), was = cast.has(HIM); it.shut.visible = it.open.visible = false; it.free = false;
    if (fights || step === 'landing') {
      cast.put(HIM, { ...HE, facing: PI }).bears = 'before'; if (fights) return;
      // (open in his hands: he counts the pages)
      it.open.visible = true; it.open.position.set(HE.x, HE.y + 1.06, HE.z - 0.3); it.open.rotation.set(-0.95, PI, 0, 'YXZ'); return;
    }
    // he buttons it in and goes on, as long as somebody has just been with him; whoever comes back later doesn't meet him here
    if (step === 'round' && was) { const s = cast.get(HIM); s.bears = null; s.looks = null; s.goes(OFF.x, OFF.z, 0, 1.2); } else cast.hide(HIM);
  },
  end(t) { things.delete(t); },
};
