// What The Wall leaves at the bottom (../riverside/the-wall.ts), after mission 12, when everybody eats in the station. If he was told, Leung sits bent over a bowl at the head of the long
// table, and Old Ming stands beside him with his change in a sock. If he wasn't, his wife is at one table and he at the next, reading an old newspaper aloud to her back. And whoever
// never went after that wire finds him there by himself.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import { FLOOR, TABLE } from '../../../districts/first-station/where';
import type { Shape } from '../../../look/parts/shape';
import { bowl, BRASS, can, CHINA, dyed, INOX, plain, soft, WOOD } from '../../../look/things/make';
import type { Story, Tools } from '../../../zone/stories/story';
import { aims, ROLES, stoops } from '../riverside/wall/who';

const ID = 'the-wall', HIM = 'leung', HER = 'mrs-leung', MING = 'old-ming', NORTH = Math.PI, EAST = Math.PI / 2, TOP = FLOOR + TABLE.high;
type Now = 'told' | 'kept' | 'late';
/** the head of the west table where one may walk across; and, further north, the two places that nobody else has, each on the west bench of its table: he looks at her back */
const END = TABLE.lengths[2][1], ALONG = -20.38, seat = (row: 0 | 1): { x: number; y: number; z: number; facing: number; sits: number } => ({ x: TABLE.rows[row] - TABLE.bench, y: FLOOR, z: ALONG, facing: EAST, sits: TABLE.seat });
const HEAD = { x: TABLE.rows[0], y: FLOOR, z: END + 0.52, facing: NORTH, sits: 0.46 }, BESIDE = { x: TABLE.rows[0] - 0.82, y: FLOOR, z: END + 0.3, facing: NORTH - 0.9 }, HIS = seat(0), HERS = seat(1);
const now = (o: Tools['o']): Now | null => { const { quests } = o.visit; if (!quests.done('m12') || quests.done('m20')) return null; if (quests.late(ID)) return 'late'; return quests.done(ID) ? (quests.chose(ID, 'leung') === 'told' ? 'told' : 'kept') : null; };
const SAYS: Readonly<Record<Now, readonly [scene: string, cue: string]>> = { told: ['bottom', 'mings-table'], kept: ['bottom', 'two-tables'], late: ['late', 'at-the-bottom'] };

const INK = plain([0.05, 0.05, 0.055]), SHEET = plain([0.42, 0.37, 0.26]), SOCK = dyed([0.16, 0.13, 0.1]);
const stool = (s: Shape): void => { s.box([-0.17, 0.41, -0.17], [0.17, 0.46, 0.17], WOOD, { bevel: 0.012 }); for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([[x * 0.17, 0, z * 0.17], [x * 0.13, 0.41, z * 0.13]], 0.014, INOX, 6); };
/** his bowl; a sock that has been full for fourteen years, and some of what was in it */
const supper = (s: Shape): void => {
  bowl(s, [0, 0, 0], 0.095, 0.07, CHINA, plain([0.4, 0.22, 0.07], { wet: 0.9 }), 18); s.tube([[0.03, 0.075, -0.09], [0.075, 0.08, 0.13]], 0.004, WOOD, 4); s.tube([[0.045, 0.075, -0.09], [0.095, 0.08, 0.12]], 0.004, WOOD, 4);
  soft(s, [-0.3, 0.035, -0.02], [0.2, 0.07, 0.09], SOCK, 3); soft(s, [-0.22, 0.03, -0.09], [0.09, 0.06, 0.13], SOCK, 5); for (let i = 0; i < 9; i++) can(s, [-0.16 + Math.cos(i * 2.4) * 0.028 * (i % 4), (i % 3) * 0.003, -0.14 - i * 0.012 + Math.sin(i * 2.4) * 0.03], 0.013, 0.003, BRASS, 10);
};
/** an old newspaper, open, its fold a little away from him: four pages of columns, in his own hands' metres (the middle of its lower edge at 0) */
function paper(s: Shape): void {
  for (const side of [-1, 1]) s.at([0, 0, 0.05], side * 13, () => {
    const x0 = side < 0 ? -0.29 : 0, x1 = side < 0 ? 0 : 0.29; s.box([x0, 0, 0], [x1, 0.4, 0.002], SHEET);
    for (const z of [-0.0012, 0.0024]) { s.box([x0 + 0.03, 0.34, z], [x1 - 0.03, 0.375, z + 0.0008], INK); for (let c = 0; c < 3; c++) for (let i = 0; i < 13; i++) { const w = 0.067, x = x0 + 0.03 + c * 0.081; if (c === 1 && i < 5) { if (!i) s.box([x, 0.2, z], [x + w, 0.318, z + 0.0008], plain([0.2, 0.18, 0.14])); continue; } s.box([x, 0.03 + (12 - i) * 0.0235, z], [x + w - ((i * 7 + c) % 5) * 0.006, 0.037 + (12 - i) * 0.0235, z + 0.0008], INK); } }
  });
}
interface Things { stool: THREE.Group; supper: THREE.Group; paper: THREE.Group; is: Now | null; extra: Extra }
const all = new WeakMap<Tools, Things>(), L = new THREE.Vector3(), R = new THREE.Vector3();
/** both forearms up before him, as one holds a newspaper; it hangs between his hands */
function reads(t: Tools, it: Things, time: number): void {
  const s = t.cast.get(HIM), f = s.facing, fx = Math.sin(f), fz = Math.cos(f), up = Math.sin(time * 0.9) * 0.03;
  for (const [side, e] of [['L', 1], ['R', -1]] as const) { const x = Math.cos(f) * e, z = -Math.sin(f) * e; aims(s, `arm${side}`, `fore${side}`, fx * 0.5 + x * 0.16, -0.85, fz * 0.5 + z * 0.16, 1); aims(s, `fore${side}`, `hand${side}`, fx * 0.9 + x * 0.12, 0.42 + up, fz * 0.9 + z * 0.12, 1); }
  const { sockets } = s.body; sockets.gripL.getWorldPosition(L); sockets.gripR.getWorldPosition(R); it.paper.position.copy(L).add(R).multiplyScalar(0.5); it.paper.position.y -= 0.06; it.paper.rotation.set(-0.3, f + Math.PI, 0, 'YXZ');
}
export const story: Story = {
  quest: ID, giver: HIM, roles: { [HIM]: ROLES[HIM]!, [HER]: ROLES[HER]!, [MING]: ROLES[MING]! }, places: { 'mings-long-table': HEAD }, traces: (o) => now(o) !== null,
  begin(t) {
    const { o, cast } = t; let said = false, time = 0;
    const extra: Extra = {
      tick(dt) {
        const it = all.get(t); if (!it?.is) return; time += dt; /* (what he has done may still change while he is down here) */ const is = now(o); if (is !== null && is !== it.is) { story.sets(t, null); return; }
        const at = it.is === 'told' ? HEAD : it.is === 'kept' ? HERS : HIS, near = o.near(at, 5.5); if (near && !said && o.calm) { said = true; const [scene, cue] = SAYS[it.is]; t.scene(scene); t.cue(cue); } else if (said && t.quiet && !o.near(at, 16)) t.scene(null);
      },
      draw() { const it = all.get(t); if (!it?.is) return; if (it.is !== 'told') reads(t, it, time); stoops(cast.get(HIM), it.is === 'told' ? 0.8 : 0.55); }, stop() {},
    };
    all.set(t, { stool: t.props.add(stool, HEAD, 0.2), supper: t.props.add(supper, { x: HEAD.x, y: TOP + 0.002, z: END - 0.24 }, NORTH), paper: t.props.add(paper), is: null, extra }); o.game.extras.add(extra);
  },
  sets(t) {
    const it = all.get(t)!, { cast } = t, is = (it.is = now(t.o)); it.stool.visible = it.supper.visible = is === 'told'; it.paper.visible = is === 'kept' || is === 'late'; cast.hide(HIM, HER, MING); if (!is) return;
    const him = cast.put(HIM, is === 'told' ? HEAD : HIS); him.looks = is === 'told' ? () => ({ x: HEAD.x, y: TOP - 1.5, z: END - 0.3 }) : is === 'late' ? () => (cast.far(HIM) < 5 ? t.o.game.hero.pos : null) : () => ({ x: HIS.x + 0.6, y: TOP - 1.2, z: HIS.z });
    if (is === 'told') cast.put(MING, BESIDE).bears = 'hip'; else if (is === 'kept') cast.put(HER, HERS);
  },
  end(t) { const it = all.get(t); if (it) t.o.game.extras.delete(it.extra); all.delete(t); },
};
