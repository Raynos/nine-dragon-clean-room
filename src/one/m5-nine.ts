// Nine o'clock (missions/m01-m05.md, M5, "9. Nine o'clock"): the New Tower goes dark from its fortieth floor to its first in four seconds, and at
// ten past one window comes back, because Fei's thumb has moved. `Show` is what happens and when, pure time, hung on the lines of the talk; it
// stands when they are tapped through fast, and it plays by itself in eight seconds when the talk is skipped. `Nine` puts it on the screen.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { films } from '../game/talk-view';
import { M } from '../metrics';
import { shot } from './m2/talks';
import { Cast } from './m4/cast';
import { says } from './cabin';
import { FEI, YUN } from './m5-folk';
import { drawnFirst } from './m5-hall';
import { TOWER as RING } from '../districts/new-tower/plan';
import { floorOf, TOWER, Windows } from './m5-roof';
import { PARAPET, ROOF } from './m5-where';

export const NINE = {
  /** s from "Watch." to the first floor that goes; from the first to the last; and how long one floor takes */ waits: 1.5, sweep: 4, floor: 0.22,
  /** into the silence at ten past (s): her thumb, and the window; without a word, after a skip, from the last floor on */ thumb: 1.2, window: 1.9, alone: 1.6,
  /** how long he may still look (s) */ stays: 4.5,
} as const;

/** how much of the talk's lamp they have before them at the wall, and how high it hangs: he wears the hat */
const FACES = { tao: { much: 0.6, up: 0 }, fei: { much: 0.6 } } as const;
const COLS = Math.ceil(TOWER.wide / 4);

/** low behind the three of them, who are dark before the lit tower: she on the left of it, the two others on the right */
const MIDDLE = PARAPET.from({ x: RING.x, y: 310, z: RING.z }), behind = (): Lens => shot({ x: -1.35, y: 1.35, z: ROOF.edge + 1.8 }, { x: MIDDLE.x, y: MIDDLE.y, z: MIDDLE.z }, 78);

export class Show {
  /** how much of the tower is lit, 1 to 0: it is their light too */
  get tower(): number { return this.out < 0 ? 1 : clamp(1 - this.out / NINE.sweep, 0, 1); }
  /** since the tower began to go; since her thumb moved; since the window came back (s). Below 0: not yet */
  out = -1; thumb = -1; lit = -1;
  private watched = 0; private quiet = -1; private readonly said = new Set<string>();
  /** `line`: on the screen now, null in a silence. `over`: the talk has ended, or was skipped */
  tick(dt: number, line: string | null, over = false): void {
    if (this.out >= 0) this.out += dt; if (this.thumb >= 0) this.thumb += dt; if (this.lit >= 0) this.lit += dt;
    if (line) this.said.add(line); const past = (id: string): boolean => over || (this.said.has(id) && line !== id);
    if (this.said.has('watch') && this.watched < NINE.waits) this.watched += dt;
    if (this.out < 0 && (this.watched >= NINE.waits || past('watch'))) this.out = 0;
    // (nobody lights a window while the tower is still going out: her line waits for that by itself, a fast thumb does not)
    if (this.thumb < 0 && past('ten-past') && this.dark) { this.quiet = Math.max(0, this.quiet) + dt; if (this.quiet >= (over ? NINE.alone : NINE.thumb)) this.thumb = 0; }
    // "Ha! There he is." is not said to a dark tower
    if (this.said.has('there') && this.lit < 0) { if (this.out < NINE.sweep) this.out = NINE.sweep + NINE.floor; this.thumb = Math.max(this.thumb, 0); this.lit = 0; }
    if (this.lit < 0 && this.thumb >= NINE.window - NINE.thumb) this.lit = 0;
  }
  /** the last floor has gone */
  get dark(): boolean { return this.out >= NINE.sweep; }
  get over(): boolean { return this.lit >= NINE.stays; }
  /** how much of its light a window has, 0 to 1 */
  at(floor: number, window: number): number {
    if (floor > TOWER.lit) return 0; if (floor === TOWER.lit && window === TOWER.his && this.lit >= 0) return clamp(this.lit / 0.12, 0, 1);
    if (this.out < 0) return 1; const at = ((TOWER.lit - floor) / (TOWER.lit - 1)) * (NINE.sweep - NINE.floor); return clamp(1 - (this.out - at) / NINE.floor, 0, 1);
  }
}

/** the three of them, the phone and the tower */
class Nine implements Extra {
  readonly show = new Show(); readonly cast: Cast; private readonly phone: THREE.Mesh; /** the tower's panes, in the city's metres */ readonly windows = new Windows(); private readonly cells: THREE.InstancedMesh; private readonly was = new Float32Array(TOWER.rows * TOWER.wide).fill(-1); private waves = -1;
  private constructor(readonly game: Game, private readonly city: Game) {
    const { marks } = game, cast = this.cast = Cast.in(game), look = (id: string) => () => says('m5/sixth-window', game.line) === id;
    const y = marks.yun, yun = cast.put('yun', YUN, { ...y.at, facing: y.facing }), f = marks.fei, fei = cast.put('fei', FEI, { ...f.at, facing: f.facing });
    yun.st.mode = 'sit'; yun.st.seat = 0.42; yun.looks = () => this.up; yun.speaks = look('yun'); fei.speaks = look('fei'); fei.looks = () => (this.show.out < 1.6 ? this.up : { x: f.at.x - 0.2, y: f.at.y - 0.7, z: f.at.z - 0.7 });
    // her phone, with the plan of the tower on it: forty floors, orange, and of every four windows one, his among them
    this.phone = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.16, 0.009), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.02, 0.022, 0.03) }));
    this.cells = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.0062, 0.0027), new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), TOWER.lit * COLS); const m = new THREE.Matrix4();
    for (let k = 0; k < TOWER.lit * COLS; k++) { const n = Math.floor(k / COLS), w = k % COLS; this.cells.setMatrixAt(k, m.makeTranslation((w - (COLS - 1) / 2) * 0.0076, (n - 19.5) * 0.0036, 0.0052)); this.cells.setColorAt(k, new THREE.Color(2, 0.8, 0.2)); }
    this.phone.add(this.cells); /* (it leans on the parapet before her, so that all three can see it) */ this.phone.position.set(f.at.x - 0.16, ROOF.high + 0.075, ROOF.edge + 0.12); this.phone.rotation.x = -0.7; game.scene.add(this.phone); this.city.scene.add(this.windows.mesh); game.extras.add(this); this.paint();
  }
  private static readonly all = new WeakMap<Game, Nine>();
  /** `city`: whoever makes it says which that is */
  static of(game: Game, city?: Game): Nine { let n = Nine.all.get(game); if (!n) Nine.all.set(game, (n = new Nine(game, city ?? game))); return n; }
  /** where they all look (a Standing looks 1.5 m over what he is given) */
  private get up(): Vec { const w = this.window; return { ...w, y: w.y - 1.5 }; }
  get window(): Vec { return PARAPET.from(Windows.at(TOWER.storeys - 1, TOWER.his)); }
  /** what has changed since the last picture */
  private paint(): void {
    const { windows: t, cells } = this, c = new THREE.Color(); let any = false;
    for (let f = 0; f < TOWER.rows; f++) for (let w = 1; w <= TOWER.wide; w++) { const i = f * TOWER.wide + w - 1, k = this.show.at(floorOf(f), w); if (k === this.was[i]) continue; this.was[i] = k; any = true; t.set(f, w, k); }
    if (any) for (let f = 1; f <= TOWER.lit; f++) for (let w = 1; w <= TOWER.wide; w++) if (w % 4 === TOWER.his % 4) { const k = this.show.at(f, w); cells.setColorAt((f - 1) * COLS + Math.floor((w - 1) / 4), c.setRGB(0.05 + 1.95 * k, 0.05 + 0.75 * k, 0.07 + 0.13 * k)); }
    if (any) { t.paint(); this.cells.instanceColor!.needsUpdate = true; }
  }
  /** where the lens was left when the picture became his again; null: he has looked elsewhere since */ private left: number | null = null;
  looksUp(): void { /* (his own lens is the city's, and so are its metres) */ const { cam, hero } = this.city, w = Windows.at(TOWER.storeys - 1, TOWER.his); cam.yaw = Math.atan2(hero.pos.x - w.x, hero.pos.z - w.z); this.left = cam.pitch = 0.5; }
  tick(dt: number): void {
    if (this.waves >= 0) this.waves += dt;
    // (it stays with the window until he turns it himself, or goes)
    const { cam, hero } = this.city; if (this.left !== null) { if (Math.abs(cam.pitch - this.left) > 0.03 || Math.hypot(hero.vel.x, hero.vel.z) > 0.5) this.left = null; else cam.pitch = this.left; }
  }
  draw(): void {
    this.paint(); const fei = this.cast.has('fei')!, yun = this.cast.has('yun')!, { thumb } = this.show;
    fei.st.action = thumb >= 0 && thumb < 0.7 ? { name: 'nod', t: thumb } : null; if (this.waves < 0 && this.show.over) this.waves = 0; yun.st.action = this.waves >= 0 && this.waves < 3 ? { name: 'beckon', t: this.waves % 1.5 } : null;
  }
  /** Low behind them, with the tower over them; her face; Fei with the phone; and the one window, very near */
  lens(line: string | null): Lens {
    const l = this.shows(line), who = says('m5/sixth-window', line), p = who === 'fei' ? this.game.marks.fei.at : this.game.hero.pos;
    /* (the tower's light is behind whoever turns to the others: some of it comes back to them off the wall they stand at) */ films((who === 'tao' || who === 'fei') && this.near ? { eye: l.eye, faces: [{ x: p.x, y: p.y + 1.45, z: p.z }], ...FACES[who] } : null, this.game); return l;
  }
  /** the picture is one of a face */ private near = false;
  private shows(line: string | null): Lens {
    const { show, game } = this, { marks } = game, yun = marks.yun.at, tao = game.hero.pos, fei = marks.fei.at, w = this.window, who = says('m5/sixth-window', line);
    const wide = (): Lens => behind(), her = (): Lens => shot({ x: yun.x + 1.35, y: yun.y + 1.25, z: yun.z - 1.15 }, { x: yun.x, y: yun.y + 1.1, z: yun.z }, 38); this.near = false;
    if (show.lit >= 0 && show.lit < 1.7) return shot({ x: 2.6, y: 2, z: -12 }, w, 9 + 1.2 * show.lit);
    if (show.thumb >= 0 && show.lit < 0) { const q = this.phone.position; return shot({ x: q.x - 0.1, y: q.y + 0.36, z: q.z + 0.4 }, { x: q.x, y: q.y, z: q.z }, 30); }
    if (show.out >= 0 && !show.dark) return wide();
    if (line === 'brother' || line === 'watch') return line === 'watch' && show.out < 0 ? her() : wide();
    this.near = true; if (who === 'tao') return shot({ x: tao.x + 0.5, y: tao.y + 1.42, z: tao.z - 1.5 }, { x: tao.x, y: tao.y + 1.52, z: tao.z }, 36);
    if (who === 'fei') return shot({ x: fei.x - 1.1, y: fei.y + 1.45, z: fei.z - 1.25 }, { x: fei.x, y: fei.y + 1.36, z: fei.z }, 34); this.near = false;
    if (line === 'ten-past' || line === 'there' || (show.dark && show.thumb < 0)) return her();
    return wide();
  }
  stop(): void { films(null); this.game.extras.delete(this); Nine.all.delete(this.game); this.phone.removeFromParent(); this.windows.mesh.removeFromParent(); }
}
export const nineOf = (game: Game, city?: Game): Nine => Nine.of(game, city);

/** The talk on the parapet. Tapped through or skipped, the tower goes dark all the same, and the one window comes back */
export const nine: Beat = ({ game, fresh }) => {
  const n = Nine.of(game); game.put(fresh ? 'talk' : { at: game.marks.tao.at, facing: game.marks.tao.facing }); if (fresh) game.put('tao'); const talk = game.talk('sixth-window'); let over = false, his = false, yaw = 0, pitch = 0;
  // (no `skip` of its own: the talk has its button, and the film's ring would stand behind it)
  const p: Playing = {
    get hands() { return over ? 'walk' as const : 'none' as const; },
    tick(dt) { if (!over && talk.tick(dt) !== 'on') { over = true; /* (as soon as he moves or looks round the picture is his again, and it still looks up at the window) */ n.looksUp(); yaw = game.cam.yaw; pitch = game.cam.pitch; }
      if (over && !his) his = Math.hypot(game.hero.vel.x, game.hero.vel.z) > 0.5 || Math.abs(game.cam.yaw - yaw) > 0.03 || Math.abs(game.cam.pitch - pitch) > 0.03; const was = n.show.lit; n.show.tick(dt, over ? null : game.line, over); if (was < 0 && n.show.lit >= 0) game.sound('lantern_pop', n.window); return over && n.show.over ? 'done' : 'on'; },
    draw(dt, between) { if (!over) talk.draw?.(dt, between); }, 
    // (Skipped, the talk is over before the tower is dark: the film goes on till he takes the picture himself. The lens behind his back had Fei right before it)
    lens: () => (his ? null : n.lens(over ? null : game.line)),
    // (he looks up at it as well, but for his own line, which is said to her)
    body() { const p = game.hero.pos, yun = game.marks.yun.at; return over ? null : { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: game.marks.tao.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: game.line === 'tell' ? { x: yun.x, y: yun.y + 1.1, z: yun.z } : n.window }; }, stop() { talk.stop(); },
  };
  return fresh ? drawnFirst(game, p, n.cast.has('yun')!, n.cast.has('fei')!) : p;
};
