// Mission 19, the four quick pictures under Fei's plan (missions/m16-m20.md, M19, A): Doctor Lin teaches a row of nurses to squeeze a bag, a line is ruled under 11:30 in a
// timetable, Master Lo lets the furnace down, and the man from the dye works has his hand on a grey box. Nobody goes there: four closed rooms in the free air where the valve
// hall lies later the same day, and only one of the two is ever seen. While a picture is up the city isn't drawn, and that room's own lamps burn (src/zone/city/indoors.ts).
//
// Metres, y up: the rooms stand side by side along x, each looked at from +z.
import * as THREE from 'three/webgpu';
import type { Game, Lens } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LIN_BODY } from '../../foes/bosses/lin-body';
import { LO_BODY } from '../../foes/bosses/lo-body';
import { Set4 } from '../../look/hall/build';
import { type Paint, P } from '../../look/hall/paints';
import { roundOf } from '../../look/light/round';
import { indoors } from '../../zone/city/now';
import type { Tools } from '../../zone/stories/story';
import { AtDoor } from '../m3/where';
import { Cast } from '../m4/cast';
import { PUBLIC } from '../m5-folk';
import { WHO } from '../m14/ring';
import { shot, type Standing } from '../standing';
import { board } from './boards';
import { VALVES_AT } from './room';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
/** the rooms' middles; half a room */
const AT = [-15, -5, 5, 15] as const, [WARD, LINE, FORGE, DYE] = AT, HX = 4, HZ = 3, HIGH = 3.4;
type Lit = { readonly at: readonly [number, number, number]; readonly colour: readonly [number, number, number]; readonly power: number };
/** what burns in each */
const LAMPS: readonly (readonly Lit[])[] = [
  [{ at: [WARD - 1.4, 2.8, 0.6], colour: [0.85, 0.96, 1], power: 11 }, { at: [WARD + 1.6, 2.8, 0.4], colour: [0.85, 0.96, 1], power: 11 }],
  [{ at: [LINE + 0.9, 2.5, -1.4], colour: [1, 0.8, 0.5], power: 7 }],
  [{ at: [FORGE, 1.1, -1.6], colour: [1, 0.42, 0.14], power: 13 }, { at: [FORGE + 2.6, 2.7, 0.4], colour: [1, 0.74, 0.46], power: 4 }],
  [{ at: [DYE - 0.6, 2.7, -1], colour: [1, 0.76, 0.46], power: 9 }],
];
/** nothing hangs in the way of a lamp in so small a room */ const OPEN = roundOf(() => 9);
const WALL: Paint = { scan: 'plaster-teal', tint: [0.6, 0.72, 0.7], wet: 0.1, grime: 0.5 }, DARK: Paint = { scan: 'concrete-dark', tint: [0.8, 0.76, 0.72], wet: 0.2, grime: 0.8 }, STEEL: Paint = { scan: 'metal-sheet', tint: [0.42, 0.44, 0.45], wet: 0.2, grime: 0.4 };

function draws(s: Set4): void {
  const { shape } = s; AT.forEach((x, i) => {
    const p = i === 0 ? WALL : i === 1 ? { ...WALL, scan: 'tile-worn' } : DARK; s.floor(x - HX, x + HX, 0, -HZ, HZ, i ? P.stone : P.tile); s.box(x - HX, x + HX, HIGH, HIGH + 0.2, -HZ, HZ, DARK);
    for (const k of [-1, 1]) { s.box(k < 0 ? x - HX - 0.2 : x + HX, k < 0 ? x - HX : x + HX + 0.2, 0, HIGH, -HZ, HZ, p); s.box(x - HX, x + HX, 0, HIGH, k < 0 ? -HZ - 0.2 : HZ, k < 0 ? -HZ : HZ + 0.2, p); }
    for (const { at: [a, b, c], colour } of LAMPS[i]!) if (i !== 2 || a !== FORGE) shape.box([a - 0.09, b, c - 0.09], [a + 0.09, b + 0.24, c + 0.09], plain([...colour] as [number, number, number], { glow: 0.75 }), { bevel: 0.04 });
  });
  // a ward: the table they stand at. The station: only its wall
  s.box(WARD - 3, WARD + 3, 0.68, 0.78, -0.95, -0.2, { ...P.cloth, tint: [0.62, 0.62, 0.58] }, { bevel: 0.03 }); for (const x of [-2.9, 0, 2.9]) shape.box([WARD + x - 0.04, 0, -0.6], [WARD + x + 0.04, 0.68, -0.52], STEEL);
  // the foundry: the furnace's mouth, and the lever that lets it down
  shape.box([FORGE - 1.7, 0, -2.99], [FORGE + 1.7, 2.6, -2.2], P.brick, { bevel: 0.04 }); shape.box([FORGE - 0.8, 0.5, -2.2], [FORGE + 0.8, 1.55, -2.17], plain([0.02, 0.015, 0.012])); shape.tube([[FORGE + 1.35, 0.4, -2.1], [FORGE + 1.35, 1.35, -1.75]], 0.03, P.iron, 8); shape.tube([[FORGE + 1.35, 1.3, -1.78], [FORGE + 1.35, 1.5, -1.69]], 0.045, plain([0.45, 0.06, 0.04]), 10, true);
  // the dye works: a grey box on the wall, and two vats
  s.box(DYE + 0.1, DYE + 1.15, 0.85, 2.05, -2.98, -2.6, STEEL, { bevel: 0.02 }); for (const y of [1.05, 1.2]) shape.box([DYE + 0.3, y, -2.6], [DYE + 0.95, y + 0.03, -2.592], plain([0.05, 0.05, 0.05])); shape.tube([[DYE + 0.6, 2.05, -2.8], [DYE + 0.6, HIGH, -2.8]], 0.05, P.iron, 8);
  for (const [x, c] of [[-2.6, [0.07, 0.12, 0.34]], [-1.6, [0.34, 0.05, 0.05]]] as const) shape.tube([[DYE + x, 0, -2.1], [DYE + x, 0.9, -2.1]], 0.42, plain([...c] as [number, number, number], { wet: 0.6 }), 20, true);
}
/** the timetable of the 6:10, and the ruler under half past eleven */
function timetable(): THREE.Object3D[] {
  const table = board(1.5, 1.9, 420, (g, w, h) => {
    g.fillStyle = '#e2d8bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#25405a'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = '#efe7cf'; g.font = `700 ${h * 0.075}px "Noto Serif TC", "Songti TC", serif`; g.textAlign = 'center'; g.fillText('時間表', w / 2, h * 0.09); g.fillStyle = '#1c1a16'; g.font = `600 ${h * 0.072}px Georgia, serif`;
    ['9:50', '10:10', '10:30', '10:50', '11:10', '11:30', '11:50', '12:10'].forEach((t, i) => { const y = h * (0.21 + i * 0.1); g.fillText(t, w * 0.27, y); g.fillText(t.replace(/:(\d)0/, (_m, d: string) => `:${d}5`), w * 0.73, y); g.fillStyle = 'rgba(30,26,20,.35)'; g.fillRect(w * 0.06, y + h * 0.025, w * 0.88, 2); g.fillStyle = '#1c1a16'; });
    g.fillStyle = '#b3201a'; g.fillRect(w * 0.05, h * 0.737, w * 0.9, h * 0.012);
  }); table.position.set(LINE, 1.6, -2.97);
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.012), new THREE.MeshStandardNodeMaterial({ color: 0xa8792f, roughness: 0.4, metalness: 0.7 })); ruler.position.set(LINE + 0.05, 1.095, -2.95); return [table, ruler];
}

export class Rooms19 {
  readonly at: AtDoor; private readonly shell: THREE.Object3D; private readonly bags: THREE.Mesh[]; private readonly coals = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3, 0.9, 0.2) }); private folk: { nurses: Standing[]; lin: Standing; lo: Standing; man: Standing } | null = null; private now = -1; private t = 0; private since = 0; private made: Promise<void> | null = null;
  constructor(private readonly t19: Tools, city: Game) {
    this.at = new AtDoor(city, VALVES_AT, {}, { id: 'four rooms' }); const { group } = this.at; this.shell = t19.props.add((s) => { draws(new Set4(s)); }, VALVES_AT.at, VALVES_AT.out);
    const rubber = new THREE.MeshStandardNodeMaterial({ color: 0x121214, roughness: 0.5 }); this.bags = Array.from({ length: 5 }, () => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12), rubber); b.name = 'a bag'; b.castShadow = true; return b; });
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), this.coals); fire.position.set(FORGE, 0.8, -2.16); group.add(...this.bags, fire, ...timetable()); group.visible = this.shell.visible = false;
  }
  private crew(): NonNullable<Rooms19['folk']> {
    if (this.folk) return this.folk; const c = Cast.in(this.at.game), nurses = [0, 1, 2, 3].map((i) => c.put(`nurse ${i}`, { ...WHO.sister, seed: 1940 + i }, { x: WARD - 1.8 + i * 1.2, z: -1.2, facing: 0 }));
    const lin = c.put('lin', LIN_BODY, { x: WARD + 0.1, z: 0.35, facing: PI }), lo = c.put('lo', LO_BODY, { x: FORGE + 1.1, z: -1.25, facing: PI + 0.2 }), man = c.put('dye works', { ...PUBLIC[2]!, seed: 1950 }, { x: DYE - 0.05, z: -2, facing: PI + 0.55 });
    man.looks = () => V(DYE + 0.6, 0, -2.7); for (const n of nurses) n.looks = () => lin.pos; return (this.folk = { nurses, lin, lo, man });
  }
  /** its people and its shaders, while nobody looks */
  readies(): Promise<void> { return (this.made ??= (async () => { this.crew(); await Cast.ready(); await this.t19.props.makes(this.at.group); })()); }
  /** that picture is up, 0 to 3; -1: none, and the city is there again */
  shows(which: number): void {
    if (which === this.now) return; this.now = which; this.since = 0; this.at.group.visible = this.shell.visible = which >= 0; if (which < 0) { indoors(null); return; } this.crew();
    indoors(LAMPS[which]!.map(({ at, colour, power }) => { const p = VALVES_AT.to(...at); return { at: [p.x, p.y, p.z] as const, colour, power, shade: OPEN }; }), true, { sky: [0.05, 0.05, 0.055], ground: [0.035, 0.032, 0.03] });
  }
  draw(dt: number): void {
    if (this.now < 0 || !this.folk) return; this.at.follow(); this.t += dt; this.since += dt; const { nurses, lin, lo, man } = this.folk, { bags, t } = this, press = (late: number): number => Math.max(0, Math.sin(t * 2.4 - late)) ** 2;
    nurses.forEach((n, i) => { this.squeezes(n, bags[i]!, press(0.5 + 0.12 * i)); }); this.squeezes(lin, bags[4]!, press(0)); const k = this.now === 2 ? Math.min(1, this.since / 1.6) : 0; this.coals.color.setRGB(3 - 2.5 * k, 0.9 - 0.8 * k, 0.2 - 0.18 * k);
    lo.st.contact = { weight: 1, right: { x: FORGE + 1.35, y: 1.42 - 0.22 * k, z: -1.72, curl: 0.9 } }; man.st.contact = { weight: 1, right: { x: DYE + 0.42, y: 1.42, z: -2.58, palm: { fingers: [0, 1, 0], back: [0, 0, 1] }, curl: 0.05 } };
  }
  /** two hands round a bag before them, pressed so far */
  private squeezes(s: Standing, b: THREE.Mesh, k: number): void {
    const w = 0.1 - 0.04 * k, d = Math.cos(s.facing) * 0.42, m = V(s.pos.x, 1.05, s.pos.z + d), e = Math.sign(d); b.position.set(m.x, m.y, m.z); b.scale.set(1 - 0.35 * k, 0.8, 1.35);
    s.st.contact = { weight: 1, left: { x: m.x + e * w, y: m.y, z: m.z, curl: 0.5 }, right: { x: m.x - e * w, y: m.y, z: m.z, curl: 0.5 } };
  }
  /** from where that picture is taken, `secs` after it came up. In the door's metres of whoever asks: `from` turns the city's into them */
  lens(which: number, secs: number, from: (at: Vec) => Vec = (at) => at): Lens {
    const k = secs * 0.05, [eye, at, fov] = which === 0 ? [V(WARD - 2.9 + k, 1.75, 1.7), V(WARD + 0.1, 1.05, -0.7), 46] as const : which === 1 ? [V(LINE + 0.5 - k, 1.35, -1.55 - k), V(LINE + 0.05, 1.22, -2.97), 36] as const : which === 2 ? [V(FORGE - 1.5 + k, 1.5, 0.6), V(FORGE + 0.5, 1.1, -2), 44] as const : [V(DYE + 1.7 - k, 1.55, -1), V(DYE + 0.2, 1.35, -2.5), 42] as const;
    const city = (p: Vec): Vec => VALVES_AT.to(p.x, p.y, p.z); return shot(from(city(eye)), from(city(at)), fov);
  }
  /** they have no part any more */ empties(): void { this.shows(-1); this.folk = null; this.made = null; Cast.in(this.at.game).stop(); }
  stop(): void { this.empties(); this.at.stop(); }
}
