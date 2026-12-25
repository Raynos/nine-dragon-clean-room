// Behind the giant screen of Station Road (missions/m11-m15.md, M13, 3. Showtime): a sheet as big as a block of flats hangs there, a projector throws Uncle Shing on it from
// behind, and beside the projector stands the company's relay. Whoever fights here fights in the beam, and his shadow is twenty metres tall. The scaffold and the screen are the
// city's own (where.ts); the boards, the projector, the relay and the cloth are here only while it is played. The four thousand in front of the cloth are only heard so far.
//
// Metres of the boards, y up, 0 their top. The lens looks along +z; the cloth hangs 25 m away.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Host, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { GridNav } from '../../foes/nav';
import { dice } from '../../look/stand/street';
import { Beam, cloth, shaft } from '../../screens/beam';
import { Channel, snow } from '../../screens/channel';
import { FILMS } from '../../screens/on';
import { Show } from '../../screens/show';
import type { Lends } from '../../zone/city/lent';
import { flat, once } from '../m2/talks';
import type { Set4 } from '../../look/hall/build';
import type { Paint } from '../../look/hall/paints';
import { among } from '../among';
import { cityOf } from '../m14/where';
import { Cast } from '../m4/cast';
import { WU_ROLE } from '../m5-folk';
import { painted } from '../../look/terrace/furnish';
import { wuHead } from '../m5-hall';
import type { Standing } from '../standing';
import { SHOW, Showtime, type Side } from './showtime';
import { SHOW_AT } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const DECK = { hx: 13, z0: -1.9, z1: 5.1, mid: 1.6 } as const;
/** the lens of the projector, and the middle of the cloth: right behind the city's own screen, so it hangs a little lower than the lens stands */
export const LENS = V(0, 0.95, 0), CLOTH = V(0, -6.3, 25.3), RELAY = V(5.4, 0, DECK.z0 + 0.45), /** how wide the picture is there */ WIDE = 37;
export const SHOW_MARKS = { start: { at: V(-10.5, 0.05, DECK.mid), facing: Math.PI / 2 }, relay: { at: V(RELAY.x - 1.6, 0.05, 0.4), facing: Math.PI / 2 }, /* (his back to the projector: he sees his own shadow first) */ beam: { at: V(0, 0.05, DECK.mid + 0.6), facing: 0 } } as const;
const STEEL: Paint = { scan: 'metal-flaking', tint: [0.42, 0.44, 0.48], wet: 0.9, grime: 0.8 }, PLATE: Paint = { scan: 'metal-sheet', tint: [0.3, 0.32, 0.34], wet: 0.9, grime: 0.7 }, HOUSE: Paint = { scan: 'metal-sheet', tint: [0.2, 0.24, 0.22], wet: 0.4, grime: 0.6 };
const WALL: Paint = { scan: 'plain', tint: [0.1, 0.11, 0.14], wet: 0.3 }, WARM: [number, number, number] = [1, 0.66, 0.34];

export function boards(s: Set4): void {
  const { shape } = s, { hx, z0, z1 } = DECK, r = dice(1313), rail = (ax: number, az: number, bx: number, bz: number): void => { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2); for (const y of [0.55, 1.05]) shape.tube([[ax, y, az], [bx, y, bz]], 0.03, STEEL, 6); for (let i = 0; i <= n; i++) { const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k; shape.tube([[x, 0, z], [x, 1.05, z]], 0.03, STEEL, 6); } };
  s.floor(-hx, hx, 0, z0, z1, PLATE, 0.3); for (const z of [z0 + 0.1, z1 - 0.1]) shape.box([-hx, -0.75, z - 0.1], [hx, -0.3, z + 0.1], STEEL); for (const x of [-hx + 0.4, -4.4, 4.4, hx - 0.4]) for (const z of [z0 + 0.2, z1 - 0.2]) shape.tube([[x, -0.3, z], [x, -14, z]], 0.09, STEEL, 8);
  // a rail all round, that one can see and that holds. Nobody's shadow has it in front: the light goes over it from behind
  rail(-hx, z0, hx, z0); rail(-hx, z1, hx, z1); rail(-hx, z0, -hx, z1); rail(hx, z0, hx, z1);
  for (const [x0, x1, a, b] of [[-hx, hx, z0 - 0.1, z0 + 0.05], [-hx, hx, z1 - 0.05, z1 + 0.1], [-hx - 0.1, -hx + 0.05, z0, z1], [hx - 0.05, hx + 0.1, z0, z1]] as const) s.box(x0, x1, 0, 1.1, a, b, STEEL, { unseen: true });
  // the projector: a box on legs and two reels, behind its own lens
  s.box(-0.24, 0.24, 0.62, 1.3, -1.4, -0.24, HOUSE, { bevel: 0.03 }); for (const x of [-0.2, 0.2]) for (const z of [-1.3, -0.34]) shape.tube([[x * 1.4, 0, z], [x, 0.62, z]], 0.025, STEEL, 6);
  shape.tube([[0, 0.95, -0.26], [0, 0.95, -0.08]], 0.075, HOUSE, 16); for (const z of [-1.05, -0.55]) shape.tube([[-0.06, 1.44, z], [0.06, 1.44, z]], 0.15, HOUSE, 24, true);
  // the relay: a steel cabinet with a cable to every district
  s.box(RELAY.x - 0.7, RELAY.x + 0.7, 0, 2, z0, z0 + 0.7, { ...HOUSE, tint: [0.36, 0.42, 0.4] }, { bevel: 0.02 }); for (let i = 0; i < 9; i++) shape.tube([[RELAY.x - 0.6 + i * 0.15, 2, z0 + 0.35], [RELAY.x - 0.7 + i * 0.17, 3 + r() * 0.4, z0], [RELAY.x - 0.8 + i * 0.22, 9, z0 - 3 - r() * 3]], 0.022, WALL, 5);
  // the bar the cloth hangs from, and two lamps on poles
  const top = CLOTH.y + (WIDE * 9) / 16 / 2 + 1; shape.tube([[-WIDE / 2 - 1, top, CLOTH.z], [WIDE / 2 + 1, top, CLOTH.z]], 0.16, STEEL, 10);
  for (const { at: [x, y, z] } of LAMPS) { shape.tube([[x, 0, z], [x, y + 0.1, z]], 0.035, STEEL, 6); shape.box([x - 0.1, y, z - 0.1], [x + 0.1, y + 0.24, z + 0.1], { scan: 'plain', tint: WARM, glow: 0.75 }, { bevel: 0.04 }); }
}
const LAMPS = [-9.5, 9.5].map((x) => ({ at: [x, 2.6, DECK.z0 + 0.3] as const }));
export const SHOW_LIGHTS: readonly Lends[] = LAMPS.map(({ at: [x, y, z] }): Lends => { const p = SHOW_AT.to(x, y - 0.1, z + 0.1); return { at: [p.x, p.y, p.z], colour: WARM, power: 26 }; });

/** The film, the cloth, and everybody's shadow on it, told in the city's metres: its light asks where a thing is in the world. In a test there is no picture, and none of this */
export class Throw implements Extra {
  /** 1 it runs, 0 its lamp is out */ power = 1; /** how much blood is on the glass */ stain = 0;
  private readonly channel = new Channel(); private readonly player = new Show(); private readonly beam: Beam; private readonly hung: THREE.Object3D[]; private on = false;
  /** what is stiff (a hat, a sword) hangs on a bone: the beam's look through its lens needs one that hangs on nothing */
  private readonly stiff = new Map<THREE.Mesh, THREE.Mesh>();
  constructor(/** the city's own */ private readonly game: Game & Pick<Host, 'screen'>) {
    const from = SHOW_AT.to(LENS.x, LENS.y, LENS.z), to = SHOW_AT.to(CLOTH.x, CLOTH.y, CLOTH.z);
    this.channel.put(this.player); this.player.play([FILMS.close]); this.beam = new Beam(this.channel.picture, { from: [from.x, from.y, from.z], to: [to.x, to.y, to.z], wide: WIDE, behind: true, bright: 2.3, astray: 0.028 });
    const rays = shaft(this.beam); this.hung = [cloth(this.beam), rays]; (game.light as unknown as { dark?: { clear(m: THREE.Material): void } }).dark?.clear(rays.material as THREE.Material); 
  }
  /** it hangs there, or it is gone again */
  stands(yes: boolean): void { if (yes === this.on) return; this.on = yes; const { game, hung } = this; if (yes) { game.scene.add(...hung); game.extras.add(this); } else { for (const o of hung) o.removeFromParent(); game.extras.delete(this); } }
  /** what the projector throws: his film, or the other picture. (There is no film of Kit's yet: till then it is snow) */
  shows(what: 'shing' | 'kit'): void { this.channel.put(what === 'shing' ? this.player : snow()); }
  private bodies(): THREE.Object3D[] { const foes = (this.game as unknown as { foes?: ReadonlyMap<unknown, { body: { group: THREE.Object3D } }> }).foes; return [this.game.him.group, ...[...(foes?.values() ?? [])].map((b) => b.body.group)]; }
  draw(dt: number): void {
    const { renderer } = this.game.screen, { beam } = this, who: THREE.Mesh[] = []; beam.power.value = this.power; beam.stain.value = this.stain;
    for (const g of this.bodies()) {
      const p = SHOW_AT.from(g.position); if (!g.visible || Math.abs(p.y) > 8 || p.z > 9 || p.z < 0.3 || Math.abs(p.x) > 1.2 + p.z * 0.75) continue; g.updateMatrixWorld(true);
      g.traverseVisible((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).transparent) return; if ((m as THREE.SkinnedMesh).isSkinnedMesh) { who.push(m); return; }
        let q = this.stiff.get(m); if (!q || q.geometry !== m.geometry) { q = new THREE.Mesh(m.geometry, m.material); q.userData = m.userData; /* (whose cloth it is) */ q.matrixAutoUpdate = false; q.frustumCulled = false; this.stiff.set(m, q); } q.matrix.copy(m.matrixWorld); q.matrixWorldNeedsUpdate = true; who.push(q);
      });
    }
    beam.people = who; this.channel.tick(renderer); beam.tick(renderer, dt);
  }
  stop(): void { this.stands(false); this.stiff.clear(); this.beam.dispose(); this.channel.dispose(); }
}
const thrown = new WeakMap<Game, Throw>();
/** the one of this city. It hangs from the first beat up here to the last (src/one/stories/city/nobody-believes-a-screen.ts takes it down) */
export const film = (game: Game): Throw | null => { const city = cityOf(game); if (!painted()) return null; let t = thrown.get(city); if (!t) thrown.set(city, (t = new Throw(city as Game & Pick<Host, 'screen'>))); t.stands(true); return t; };
export const filmOff = (city: Game, forGood = false): void => { const t = thrown.get(city); if (!t) return; if (forGood) { t.stop(); thrown.delete(city); } else t.stands(false); };
/** Foreman Wu at the cabinet, as mission 5 has her */
export const wu = (game: Game): Standing => { const c = Cast.in(game), was = c.has('foreman-wu'); if (was) return was; const w = c.put('foreman-wu', WU_ROLE, { x: RELAY.x, z: RELAY.z + 0.75, facing: Math.PI }); void wuHead(w.body); return w; };
/** over the rail: he is set back where that beat has him */
const falls = (game: Game, to: keyof typeof SHOW_MARKS): void => { if (game.hero.pos.y < -4) game.put(to); };

/** Up to the relay */
export const relay: Beat = ({ game, fresh }) => {
  if (fresh || flat(game.hero.pos, game.marks.relay!.at) > 30) game.put('start'); film(game); const w = wu(game), to = game.marks.relay!.at; w.looks = () => (flat(game.hero.pos, w.pos) < 5 ? game.hero.pos : null);
  return { hands: 'walk', to, skip() { game.put('relay'); }, tick() { falls(game, 'start'); return flat(game.hero.pos, to) < 1.3 ? 'done' : 'on'; }, stop() { w.looks = null; } } as Playing;
};
/** She needs two minutes */
export const ten: Beat = ({ game, fresh }) => { if (fresh) game.put('relay'); film(game); return among(game, 'm13/ten', { 'foreman-wu': wu(game) }, 'foreman-wu', 'tao', /* (he stands against the sky; what the great screen beside him throws back lies on his face, from the front and low) */ (who) => (who === 'tao' ? { much: 1.1, up: -0.12 } : null)); };
const LINE: Readonly<Record<Side, string>> = { left: 'left', behind: 'behind', head: 'head' };
/** Two minutes for Wu, in the projector's light */
export const beam: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('beam'); const thrown = film(game); wu(game); if (thrown) { thrown.stain = 0; thrown.power = 1; thrown.shows('shing'); } let word: (() => void) | null = null, over = 0; const say = (id: string): void => { word?.(); word = game.says(`m13/beam.${id}`); };
  /* (the city's ways end at the scaffold: its men stood at both ends of the boards and never came) */ const { phys } = game.fight; phys.refreshQueries(); const nav = new GridNav(phys, { min: SHOW_AT.to(-DECK.hx, -0.5, DECK.z0), max: SHOW_AT.to(DECK.hx, 2, DECK.z1) });
  const show = new Showtime(game.fight, { nav, ends: [SHOW_AT.to(-DECK.hx + 1.5, 0.05, DECK.mid), SHOW_AT.to(DECK.hx - 1.5, 0.05, DECK.mid)], tries, on: (e) => {
    if (e.type === 'shout') say(LINE[e.side]); if (e.type === 'shot') game.sound('hit_metal', V(-9.5, 2.7, DECK.z0)); if (e.type === 'won') { say('show'); if (thrown) thrown.stain = 1; }
  } });
  return {
    duel: false, show, get count() { const left = Math.max(0, Math.ceil(SHOW.secs - show.t)); return `Wu ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; },
    tick(dt: number) {
      falls(game, 'beam'); /* (and whoever goes over the rail is gone) */ for (const f of show.men) if (!f.gone && f.pos.y < SHOW_AT.at.y - 4) game.fight.remove(f);
      show.tick(game.fight.look.yaw); if (show.state === 'lost') return 'lost'; if (show.state === 'won') { over += dt; if (over > 3) return 'done'; } return 'on';
    },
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
    hands: 'walk', to: game.marks.beam!.at, skip() { left = true; },
    tick(dt) { t += dt; falls(game, 'beam'); show(t >= AIR.kit && t < AIR.gone ? 'kit' : 'shing'); while (next < ON_AIR.length && ON_AIR[next][0] <= t) { word?.(); word = game.says(`m13/is-it-on.${ON_AIR[next++][1]}`); } return left || t > AIR.over ? 'done' : 'on'; },
    stop() { word?.(); show('shing'); w.looks = null; },
  } as Playing;
};
