// The gantry behind the cloth (missions/m11-m15.md, M13, 3. Showtime): a sheet as big as a block of flats hangs from a bridge, a projector throws Uncle Shing on
// it from behind, and beside the projector stands the company's relay. Whoever fights here fights in the beam, and his shadow is twenty metres tall.
// A first plain staging, a place of its own till Station Road has the bridge. The four thousand in front of the cloth are only heard so far.
//
// Metres, y up, 0 the boards. The lens looks along +z; the cloth hangs 28 m away. The boards are as wide as in the test of the rules (tests/one/m13-showtime.test.ts).
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Extra, Game, Host, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { Beam, cloth, shaft } from '../../screens/beam';
import { Channel, snow } from '../../screens/channel';
import { FILMS } from '../../screens/on';
import { Show } from '../../screens/show';
import { flat, once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import type { Paint } from '../../look/hall/paints';
import { WU_ROLE } from '../m5-folk';
import { painted } from '../../look/terrace/furnish';
import { wuHead } from '../m5-hall';
import { Standing } from '../standing';
import { SHOW, Showtime, type Side } from './showtime';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.02, z), facing });
export const DECK = { hx: 13, z0: -1.9, z1: 5.1, mid: 1.6 } as const;
/** the lens of the projector, and the middle of the cloth */
export const LENS = V(0, 0.95, 0), CLOTH = V(0, 0.95, 28), RELAY = V(5.4, 0, DECK.z0 + 0.45);
const STEEL: Paint = { scan: 'metal-flaking', tint: [0.42, 0.44, 0.48], wet: 0.9, grime: 0.8 }, PLATE: Paint = { scan: 'metal-sheet', tint: [0.3, 0.32, 0.34], wet: 0.9, grime: 0.7 }, HOUSE: Paint = { scan: 'metal-sheet', tint: [0.2, 0.24, 0.22], wet: 0.4, grime: 0.6 };
const WALL: Paint = { scan: 'plain', tint: [0.1, 0.11, 0.14], wet: 0.3 }, WARM: [number, number, number] = [1, 0.66, 0.34];

export const bridge: BuildPlace = () => {
  const s = new Set4(), { shape } = s, { hx, z0, z1 } = DECK, r = dice(1313);
  s.floor(-hx, hx, 0, z0, z1, PLATE, 0.3); for (const z of [z0 + 0.1, z1 - 0.1]) shape.box([-hx, -0.75, z - 0.1], [hx, -0.3, z + 0.1], STEEL);
  // rails, and nobody goes over them; where the light goes through there is only a kerb to see
  for (const [a, b, z] of [[-hx, hx, z0], [-hx, -4.6, z1], [4.6, hx, z1]] as const) { for (const y of [0.55, 1.05]) shape.tube([[a, y, z], [b, y, z]], 0.03, STEEL, 6); for (let x = a; x <= b + 0.01; x += (b - a) / Math.round((b - a) / 2)) shape.tube([[x, 0, z], [x, 1.05, z]], 0.03, STEEL, 6); }
  shape.box([-4.6, 0, z1 - 0.06], [4.6, 0.14, z1 + 0.06], STEEL);
  for (const [x0, x1, a, b] of [[-hx, hx, z0 - 0.3, z0], [-hx, hx, z1, z1 + 0.3], [-hx - 0.3, -hx, z0, z1], [hx, hx + 0.3, z0, z1]] as const) s.box(x0, x1, 0, 6, a, b, STEEL, { unseen: true });
  // the projector: a box on legs and two reels, behind its own lens
  s.box(-0.24, 0.24, 0.62, 1.3, -1.4, -0.24, HOUSE, { bevel: 0.03 }); for (const x of [-0.2, 0.2]) for (const z of [-1.3, -0.34]) shape.tube([[x * 1.4, 0, z], [x, 0.62, z]], 0.025, STEEL, 6);
  shape.tube([[0, 0.95, -0.26], [0, 0.95, -0.08]], 0.075, HOUSE, 16); for (const z of [-1.05, -0.55]) shape.tube([[-0.06, 1.44, z], [0.06, 1.44, z]], 0.15, HOUSE, 24, true);
  // the relay: a steel cabinet with a cable to every district
  s.box(RELAY.x - 0.7, RELAY.x + 0.7, 0, 2, z0, z0 + 0.7, { ...HOUSE, tint: [0.36, 0.42, 0.4] }, { bevel: 0.02 }); for (let i = 0; i < 9; i++) shape.tube([[RELAY.x - 0.6 + i * 0.15, 2, z0 + 0.35], [RELAY.x - 0.7 + i * 0.17, 3 + r() * 0.4, z0], [RELAY.x - 0.8 + i * 0.22, 9, z0 - 3 - r() * 3]], 0.022, WALL, 5);
  // the bridge over it, from which the cloth hangs, and a house at either side
  shape.box([-27, 13.2, CLOTH.z - 1.6], [27, 14, CLOTH.z + 1.6], STEEL); for (const x of [-27, 27]) { shape.box([x - 6, -30, -14], [x + 6, 26, CLOTH.z + 24], WALL); const w = x < 0 ? x + 6.02 : x - 6.02; for (let y = -8; y < 24; y += 3.2) for (let z = -11; z < CLOTH.z + 20; z += 3.4) if (r() < 0.45) shape.box([w - 0.02, y, z], [w + 0.02, y + 1.5, z + 1.6], { scan: 'plain', tint: WARM, glow: 0.015 + r() * 0.035 }); }
  for (const x of [-9.5, 9.5]) s.lamp([x, 2.7, z0 + 0.3], WARM, 26, 11);
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, lights: { clock: 20.5, open: 0.6, faces: 1.1 }, gone: -4,
    marks: { start: mark(-10.5, DECK.mid, Math.PI / 2), relay: mark(RELAY.x - 1.6, 0.4, Math.PI / 2), /* (his back to the projector: he sees his own shadow first) */ beam: mark(0, DECK.mid + 0.6, 0) }, box: { min: V(-hx, -0.5, z0), max: V(hx, 2, z1) },
  };
};

/** The film, the cloth, and everybody's shadow on it. In a test there is no picture, and none of this */
export class Throw implements Extra {
  /** 1 it runs, 0 its lamp is out */ power = 1; /** how much blood is on the glass */ stain = 0;
  private readonly channel = new Channel(); private readonly player = new Show(); private readonly beam: Beam; private readonly hung: THREE.Object3D[];
  /** what is stiff (a hat, a sword) hangs on a bone: the beam's look through its lens needs one that hangs on nothing */
  private readonly stiff = new Map<THREE.Mesh, THREE.Mesh>();
  constructor(private readonly game: Game & Pick<Host, 'screen'>) {
    this.channel.put(this.player); this.player.play([FILMS.close]); this.beam = new Beam(this.channel.picture, { from: [LENS.x, LENS.y, LENS.z], to: [CLOTH.x, CLOTH.y, CLOTH.z], wide: 39, behind: true, bright: 2.3, astray: 0.028 });
    const rays = shaft(this.beam); this.hung = [cloth(this.beam), rays]; (game.light as unknown as { dark?: { clear(m: THREE.Material): void } }).dark?.clear(rays.material as THREE.Material); game.scene.add(...this.hung); game.extras.add(this);
  }
  /** what the projector throws: his film, or the other picture. (There is no film of Kit's yet: till then it is snow) */
  shows(what: 'shing' | 'kit'): void { this.channel.put(what === 'shing' ? this.player : snow()); }
  private bodies(): THREE.Object3D[] { const foes = (this.game as unknown as { foes?: ReadonlyMap<unknown, { body: { group: THREE.Object3D } }> }).foes; return [this.game.him.group, ...[...(foes?.values() ?? [])].map((b) => b.body.group)]; }
  draw(dt: number): void {
    const { renderer } = this.game.screen, { beam } = this, who: THREE.Mesh[] = []; beam.power.value = this.power; beam.stain.value = this.stain;
    for (const g of this.bodies()) {
      const p = g.position; if (!g.visible || p.z < 0.3 || Math.abs(p.x) > 1.2 + p.z * 0.75) continue; g.updateMatrixWorld(true);
      g.traverseVisible((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).transparent) return; if ((m as THREE.SkinnedMesh).isSkinnedMesh) { who.push(m); return; }
        let q = this.stiff.get(m); if (!q || q.geometry !== m.geometry) { q = new THREE.Mesh(m.geometry, m.material); q.userData = m.userData; /* (whose cloth it is) */ q.matrixAutoUpdate = false; q.frustumCulled = false; this.stiff.set(m, q); } q.matrix.copy(m.matrixWorld); q.matrixWorldNeedsUpdate = true; who.push(q);
      });
    }
    beam.people = who; this.channel.tick(renderer); beam.tick(renderer, dt);
  }
  stop(): void { for (const o of this.hung) o.removeFromParent(); this.stiff.clear(); this.beam.dispose(); this.channel.dispose(); }
}
export const film = once((game: Game): Throw | null => (painted() ? new Throw(game as Game & Pick<Host, 'screen'>) : null));
/** Foreman Wu at the cabinet, as mission 5 has her */
export const wu = once((game: Game) => { const w = new Standing(game.scene, WU_ROLE, { x: RELAY.x, y: 0, z: RELAY.z + 0.75, facing: Math.PI }); game.extras.add(w); game.light.edge?.on(w.body.group); void wuHead(w.body); return w; });

/** Up to the relay */
export const relay: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); film(game); const w = wu(game), to = game.marks.relay.at; w.looks = () => (flat(game.hero.pos, w.pos) < 5 ? game.hero.pos : null);
  return { hands: 'walk', to, skip() { game.put('relay'); }, tick: () => (flat(game.hero.pos, to) < 1.3 ? 'done' : 'on'), stop() { w.looks = null; } } as Playing;
};
const LINE: Readonly<Record<Side, string>> = { left: 'left', behind: 'behind', head: 'head' };
/** Two minutes for Wu, in the projector's light */
export const beam: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('beam'); const thrown = film(game); wu(game); if (thrown) { thrown.stain = 0; thrown.power = 1; thrown.shows('shing'); } let word: (() => void) | null = null, over = 0; const say = (id: string): void => { word?.(); word = game.says(`m13/beam.${id}`); };
  const show = new Showtime(game.fight, { ends: [V(-DECK.hx + 1.5, 0.05, DECK.mid), V(DECK.hx - 1.5, 0.05, DECK.mid)], tries, on: (e) => {
    if (e.type === 'shout') say(LINE[e.side]); if (e.type === 'shot') game.sound('hit_metal', V(-9.5, 2.7, DECK.z0)); if (e.type === 'won') { say('show'); if (thrown) thrown.stain = 1; }
  } });
  return {
    duel: false, show, get count() { const left = Math.max(0, Math.ceil(SHOW.secs - show.t)); return `Wu ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; },
    tick(dt: number) { show.tick(game.fight.look.yaw); if (show.state === 'lost') return 'lost'; if (show.state === 'won') { over += dt; if (over > 3) return 'done'; } return 'on'; },
    stop() { word?.(); show.stop(); },
  } as unknown as Playing;
};
/** Is it on?: the truth for eleven seconds, and then Uncle Shing. `at` s: who says what (story/lines/m13.json) */
export const ON_AIR: readonly (readonly [at: number, line: string])[] = [[1.4, 'on'], [3.6, 'soup'], [7.2, 'mums'], [9.6, 'sister'], [14.5, 'whale'], [20, 'extras'], [25, 'fei'], [28.5, 'letter'], [35, 'tea']];
export const AIR = { /** the picture changes, and goes again */ kit: 0.6, gone: 11.6, over: 40 } as const;
/** It plays by itself, and he can walk along the gantry */
export const isItOn: Beat = ({ game, fresh }) => {
  if (fresh) game.put('beam'); const thrown = film(game), w = wu(game); let t = 0, next = 0, left = false, word: (() => void) | null = null, now: 'shing' | 'kit' = 'shing'; w.looks = () => CLOTH; if (thrown) thrown.power = 1;
  const show = (what: 'shing' | 'kit'): void => { if (what === now) return; now = what; thrown?.shows(what); };
  return {
    hands: 'walk', skip() { left = true; },
    tick(dt) { t += dt; show(t >= AIR.kit && t < AIR.gone ? 'kit' : 'shing'); while (next < ON_AIR.length && ON_AIR[next][0] <= t) { word?.(); word = game.says(`m13/is-it-on.${ON_AIR[next++][1]}`); } return left || t > AIR.over ? 'done' : 'on'; },
    stop() { word?.(); show('shing'); w.looks = null; },
  } as Playing;
};
