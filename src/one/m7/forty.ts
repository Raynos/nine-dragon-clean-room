// Mission 7, "Find out who they are": he drops through the hatch into the changing room. Forty people are taking off their hats. He reads the lifts' log, the old man
// speaks to him, he says what he tells them, and boots come up the stair: the woman in green stands in the doorway, and it buys him ten seconds to the hoist.
import * as THREE from 'three/webgpu';
import type { Beat } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { GAO_OPEN, WOMAN_IN_GREEN } from '../../hero/lift';
import { Cast } from '../m4/cast';
import { HO } from '../m4/folk';
import { painted } from '../../look/terrace/furnish';
import { falseBeard } from '../../faces/false-beard';
import type { Goes } from '../plain';
import { headed, type Standing } from '../standing';
import { People, type Spot } from './people';
import { hook, ROOM } from './room';
import { chat } from './talk';

/** s she holds the door; how near (m) he has to be to read the log, and to be spoken to */
export const HOLDS = { door: 10, reads: 1.3, talks: 1.9 } as const;
/** where the woman in green waits, behind Gao */
export const GREEN = { x: -2.6, y: 0, z: -2.1, facing: 0.9 } as const;
/** Where the other thirty-eight are: at their hooks along the wall, on the bench before it, and in twos in the room. Nobody stands between the hatch, the log and the hoist */
export const AT: readonly Spot[] = Array.from({ length: 38 }, (_, i) => {
  const r = (k: number): number => hash2(i, k) - 0.5;
  if (i < 17) return { at: [hook(i)[0] * 1.02 + r(3) * 0.1, 2.72 + r(4) * 0.16], facing: r(5) * 0.7, busy: true };
  if (i < 25) return { at: [-4.2 + (i - 17) * 1.02 + r(3) * 0.2, 2.02 + r(4) * 0.2], facing: Math.PI + r(5), busy: i % 2 === 0 };
  if (i < 33) { const g = Math.floor((i - 25) / 2), e = (i - 25) % 2 ? 1 : -1, x = [-4.4, -2.9, 1.9, 3.2][g]!, z = [1.3, 1.0, 1.15, 0.95][g]!; return { at: [x + e * 0.34, z + r(4) * 0.1], facing: (e > 0 ? -1 : 1) * (Math.PI / 2 + r(5) * 0.4), busy: false }; }
  const k = i - 33; return { at: ([[-4.45, -2.6], [-4, -2.2], [-3.45, -2.65], [-3.35, -1.75], [-2.75, -2.72]] as const)[k]!, facing: Math.PI / 2 + r(5), busy: k % 2 === 0 };
});

/** The beard he wore in the lift, now in his right hand: he has it by the middle of its band, and it hangs straight down however he moves that hand, its front to whoever he talks to */
const inHand = new WeakMap<Standing, () => void>(), BAND = new THREE.Vector3(0, -0.047, 0.03), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function pinched(gao: Standing): () => void {
  const hangs = new THREE.Group(), hair = falseBeard(11), fist = gao.body.sockets.gripR; hair.position.copy(BAND).negate(); hangs.add(hair); hangs.scale.setScalar(0.92 * gao.body.body.s); fist.add(hangs);
  return () => { hangs.quaternion.copy(fist.getWorldQuaternion(_q).invert()).multiply(_t.setFromAxisAngle(UP, gao.facing)); };
}

export const forty: Beat = ({ game, fresh }) => {
  const { marks, hero } = game, all = People.of(game, AT), c = Cast.in(game), { log } = ROOM, exit = marks.hoist.at; if (fresh) game.put('start');
  const gao = c.has('gao') ?? c.put('gao', GAO_OPEN, { ...marks.gao.at, facing: marks.gao.facing }), green = c.has('green') ?? c.put('green', WOMAN_IN_GREEN, { ...GREEN }); gao.bears = 'loose'; green.bears = 'before';
  // (the two who come up the stair; till then they are there and not seen, so that nothing of them is made while he looks)
  const guards = [0, 1].map((i) => { const g = c.put(`stair-${i}`, { ...HO, seed: 4021 + 7 * i }, { x: -ROOM.x - 0.9 - i * 0.7, y: -9, z: ROOM.stair.z, facing: Math.PI / 2 }); g.looks = () => (told ? hero.pos : null); return g; });
  if (painted() && !inHand.has(gao)) { inHand.set(gao, pinched(gao)); void headed(gao.body, 'gao'); void headed(green.body, 'green-woman'); }
  const talk = chat(game, 'forty', { who: { gao, 'woman-in-green': green }, line: (l) => { if (l === 'opened') all.still = true; } }), near = (p: Vec, d: number): boolean => Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < d && hero.pos.y < 0.6;
  let read = false, on = false, told = false, t = 0; const LOG = { x: log.x, y: log.y, z: log.z + 0.3 };
  gao.looks = green.looks = () => (read ? hero.pos : null);
  const reads = (): void => { read = true; game.sound('table_tap', LOG); }, ends = (): void => { on = false; told = true; all.seen = null; talk.stop(); t = 0; all.still = true; green.bears = null; green.goes(-ROOM.x + 0.55, ROOM.stair.z, Math.PI / 2, 2.4); green.looks = null; gao.looks = () => hero.pos; for (const [i, g] of guards.entries()) { g.put(-ROOM.x - 0.9 - i * 0.7, ROOM.stair.z, Math.PI / 2); g.body.group.visible = true; } };
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get hands() { return on ? 'none' as const : 'walk' as const; }, get lens() { return on ? talk.lens : undefined; },
    get to() { return on ? null : !read ? { x: log.x, y: 0, z: log.z + 0.9 } : !told ? marks.talk.at : exit; },
    get todo() { return on ? null : !read ? { text: "Read the lifts' log", at: LOG } : !told ? { text: 'Talk to the old man', at: { ...gao.pos, y: gao.pos.y + 1.6 } } : { text: 'Get out by the hoist', at: exit }; },
    use: () => (!read && near({ ...LOG, z: log.z }, HOLDS.reads) ? { at: LOG, word: 'Read', press: reads } : null),
    tick(dt) {
      t += dt; if (read && !told && !on && near(gao.pos, HOLDS.talks)) { on = true; all.seen = gao.pos; }
      if (on) { if (talk.tick(dt) !== 'on') ends(); return 'on'; }
      if (!told) return 'on';
      // (boots on the stair, nearer and nearer; she stands in the doorway with her arms out)
      if (Math.floor(t / 0.42) !== Math.floor((t - dt) / 0.42) && t < HOLDS.door) game.sound('boots', { x: -ROOM.x - 3 + 2 * Math.min(1, t / 4), y: -1.5 + 1.5 * Math.min(1, t / 4), z: ROOM.stair.z });
      // (they do not strike her: they take her by the arms and set her aside, and then they are in the room)
      if (t >= HOLDS.door && t - dt < HOLDS.door) { green.goes(-ROOM.x + 0.75, ROOM.stair.z - 1.35, 1.1, 1.1); green.bears = 'before'; guards[0]!.goes(-ROOM.x + 0.75, ROOM.stair.z - 0.35, Math.PI / 2, 1.3); guards[1]!.goes(-ROOM.x + 0.55, ROOM.stair.z + 0.45, Math.PI / 2, 1.3); }
      return near(exit, 0.9) ? 'done' : 'on';
    },
    draw(dt, k) { if (on) talk.draw?.(dt, k); inHand.get(gao)?.(); },
    skip() { if (!read) reads(); else if (!told) { if (on) talk.skip?.(); else { game.put('talk'); on = true; } } else game.put('hoist'); },
    stop() { talk.stop(); },
  };
  return playing;
};
