// The show's furniture. Half of it is balsa and half of it oak, and both are painted the same. Balsa flies to pieces under any blow, his or theirs, and
// under his feet; oak takes the blow and bears him. Who looks can tell them apart: in a gust the balsa rocks, the oak stands still.
// Broken pieces are replaced while nobody looks. Balsa stands in his way as one of the district's softs, which can be taken away and put back.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { Smash } from '../../kit/smash';
import { Shape, type Paint } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import type { Soft } from '../../move/catches';
import { wind } from './blown';
import { row } from './sort';
import { DECK, MID } from './where';

type Kind = 'chair' | 'table' | 'crate' | 'chest';
export interface Piece { id: string; kind: Kind; wood: 'balsa' | 'oak'; x: number; q: number; turn: number }
/** width, height, depth (m) */
export const SIZE: Readonly<Record<Kind, readonly [number, number, number]>> = { chair: [.52, 1.02, .52], table: [1.25, .82, .8], crate: [.86, .86, .86], chest: [1.02, .62, .6] };
const one = (id: string, kind: Kind, wood: Piece['wood'], x: number, q: number, turn: number): Piece => ({ id, kind, wood, x, q, turn });
/** The eight in the wind of the gap, two and two of a kind. Their wood is dealt anew at every round (sort.ts); this is how they stand before the first */
export const ROW: readonly Piece[] = [
  one('r1', 'crate', 'oak', -47, 3.9, 4), one('r2', 'chair', 'balsa', -44.3, 3.7, -20), one('r3', 'table', 'oak', -41.4, 3.9, 6), one('r4', 'chest', 'balsa', -38.4, 3.7, -8),
  one('r5', 'chair', 'oak', -46.2, 6.9, 150), one('r6', 'table', 'balsa', -43.3, 7, -5), one('r7', 'chest', 'oak', -40.3, 6.8, 12), one('r8', 'crate', 'balsa', -37.6, 6.6, -10),
];
export const FURNITURE: readonly Piece[] = [
  ...ROW,
  // on the way to the great door, in the lee of the north side of the gap: two of each, one of either wood
  one('g1', 'crate', 'oak', -42.6, -7.9, 8), one('g2', 'crate', 'balsa', -41.5, -8.1, -6), one('g3', 'chair', 'balsa', -42.3, -6.4, 40), one('g4', 'chest', 'oak', -40, -7.4, 95),
  // where the blades have settled, against the stalls on both sides
  one('c1', 'table', 'balsa', 18.6, 2.75, 4), one('c2', 'chair', 'oak', 19.8, 2.6, -30), one('c3', 'crate', 'oak', 21.4, -2.8, 12), one('c4', 'crate', 'balsa', 22.5, -2.95, -5), one('c5', 'table', 'oak', 26.6, -2.8, 88), one('c6', 'chair', 'balsa', 21.2, 2.85, 200), one('c7', 'chest', 'balsa', 26.45, 2.95, 4),
];
const LACQUER: Paint = p('wood-planks', [1, .16, .08], { grime: .4, wet: .45 }), DARK: Paint = p('wood-dark', [1.1, .4, .26], { grime: .4, wet: .4 }), GILT: Paint = p('metal-flaking', [1.25, .88, .36], { grime: .3 });
/** its foot at 0; nothing in it says of what wood it is */
export function drawn(kind: Kind): Shape {
  const s = new Shape(), [w, h, d] = SIZE[kind], x = w / 2, z = d / 2;
  if (kind === 'chair') {
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([a * (x - .03) - .025, 0, b * (z - .03) - .025], [a * (x - .03) + .025, b < 0 ? h : .46, b * (z - .03) + .025], DARK, { bevel: .008 });
    s.box([-x, .44, -z], [x, .49, z], LACQUER, { bevel: .012 }); s.box([-x + .04, h - .16, -z + .005], [x - .04, h, -z + .05], LACQUER, { bevel: .015 }); s.box([-.09, .49, -z + .015], [.09, h - .16, -z + .04], LACQUER, { bevel: .006 }); s.box([-.055, .66, -z + .036], [.055, .78, -z + .048], GILT, { bevel: .004 });
    for (const a of [-1, 1]) s.box([a * (x - .03) - .016, .16, -z + .03], [a * (x - .03) + .016, .2, z - .03], DARK);
  } else if (kind === 'table') {
    s.box([-x, h - .055, -z], [x, h, z], LACQUER, { bevel: .014 }); s.box([-x + .05, h - .16, -z + .05], [x - .05, h - .055, z - .05], DARK, { bevel: .008 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([a * (x - .08) - .035, 0, b * (z - .08) - .035], [a * (x - .08) + .035, h - .055, b * (z - .08) + .035], LACQUER, { bevel: .01 });
    for (const b of [-1, 1]) for (let i = -2; i <= 2; i++) s.box([i * .2 - .06, h - .135, b * (z - .046) - .008], [i * .2 + .06, h - .085, b * (z - .046) + .008], GILT, { bevel: .004 });
  } else {
    const n = kind === 'crate' ? 5 : 3; for (let i = 0; i < n; i++) s.box([-x + .015, h * i / n + .006, -z + .015], [x - .015, h * (i + 1) / n - .006, z - .015], LACQUER, { bevel: .008 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([a * (x - .04) - .045, 0, b * (z - .04) - .045], [a * (x - .04) + .045, h, b * (z - .04) + .045], DARK, { bevel: .01 });
    s.box([-x + .02, h - .03, -z + .02], [x - .02, h, z - .02], DARK, { bevel: .01 }); for (const b of [-1, 1]) s.box([-.1, h * .52, b * z - .012], [.1, h * .74, b * z + .012], GILT, { bevel: .006 });
  }
  return s;
}
const RAD = Math.PI / 180, box = ({ kind, x, q, turn }: Piece): Omit<Solid, 'tone'> => { const [w, h, d] = SIZE[kind], a = turn * RAD; return { x, y: DECK + h / 2, z: MID + q, hx: w / 2, hy: h / 2, hz: d / 2, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; };
const nameOf = (f: Piece): string => `goodnight-bridge ${f.id}`;
const ours = new Set(ROW.map((f) => f.id));
/** what it is of now */
export const woodOf = (f: Piece): Piece['wood'] => row.wood.get(f.id) ?? f.wood;
/** oak is simply solid. (Any of the row may be balsa in the next round, so all eight of it can be taken away) */
export const oak = (): Solid[] => FURNITURE.filter((f) => f.wood === 'oak' && !ours.has(f.id)).map((f) => ({ ...box(f), tone: 'wall' }));
export const balsa = (): Soft[] => FURNITURE.filter((f) => f.wood === 'balsa' || ours.has(f.id)).map((f) => ({ ...box(f), id: nameOf(f), kind: 'awning' }));

/** m from the one who strikes to the piece's middle, beside half its width; how wide the blow goes (cosine); s he may stand on balsa; s until it is
 *  replaced, and how far away he is then (m) */
const RULES = { reach: 1.9, wide: .25, bears: .18, back: 75, far: 16 } as const;
/** Which of them a blow from `at` towards (dx, dz) meets */
export const struck = (at: Vec, dx: number, dz: number, all: readonly Piece[] = FURNITURE): Piece[] => all.filter(({ kind, x, q }) => { const [w, h, d] = SIZE[kind], a = x - at.x, b = MID + q - at.z, l = Math.hypot(a, b); return at.y > DECK - .6 && at.y < DECK + h + .5 && l < RULES.reach + Math.max(w, d) / 2 && (l < .7 || (a * dx + b * dz) / l > RULES.wide); });
/** Which one he stands on */
export const under = ({ x: X, y, z }: Vec, all: readonly Piece[] = FURNITURE): Piece | null => all.find(({ kind, x, q, turn }) => { const [w, h, d] = SIZE[kind], a = turn * RAD, dx = X - x, dz = z - MID - q; return Math.abs(y - DECK - h) < .14 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < w / 2 + .2 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < d / 2 + .2; }) ?? null;

interface State { broken: number; shaken: number }
export interface Set { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; draw(dt: number): void; begin(game: Game): Extra; readonly states: ReadonlyMap<string, State> }
export function furniture(): Set {
  const states = new Map(FURNITURE.map((f) => [f.id, { broken: 0, shaken: 0 } as State])), turn = new THREE.Euler(); let smash: Smash | null = null;
  return {
    states,
    movers: FURNITURE.map((f, i) => ({ shape: drawn(f.kind), at: (s, m) => {
      const is = states.get(f.id)!; if (is.broken > 0) { m.makeTranslation(f.x, DECK - 400, MID + f.q); return; }
      // balsa: a gust gets under it, and it knocks from one foot to the other. Oak only shivers when it is struck
      const gust = woodOf(f) === 'balsa' ? Math.max(0, wind(s, f.x) - .5) * 2.2 : 0, rock = gust * (ours.has(f.id) ? .05 : .028) * Math.sin(s * 9 + i * 2) + is.shaken * .03 * Math.sin(s * 70), half = SIZE[f.kind][0] / 2;
      m.makeRotationFromEuler(turn.set(0, f.turn * RAD, rock, 'YXZ')).setPosition(f.x, DECK + .015 + Math.abs(rock) * half, MID + f.q);
    } })),
    draw(dt) { smash?.draw(dt); },
    begin(game) {
      const { fight, hero } = game, dust = smash = new Smash(); game.scene.add(dust.group); let over = false, stood = 0, on: string | null = null;
      const soft = (f: Piece) => hero.catches.softs.find((x) => x.s.id === nameOf(f)), at = (f: Piece): Vec => ({ x: f.x, y: DECK + .02, z: MID + f.q });
      const breaks = (f: Piece, dx: number, dz: number): void => { const is = states.get(f.id)!; if (is.broken > 0) return; is.broken = RULES.back; const s = soft(f); if (s) hero.catches.breakIt(s.s); const [w, , d] = SIZE[f.kind]; dust.wood(at(f), { x: dx, z: dz }, w / 2, d / 2, f.turn * RAD, 'fish'); game.sound('step_wood', at(f)); };
      // (in a round one blow counts for one piece, the nearest: two that stand side by side are two decisions)
      const near = (from: Vec, all: Piece[]): Piece[] => { const far = (f: Piece): number => Math.hypot(f.x - from.x, MID + f.q - from.z), mine = all.filter((f) => ours.has(f.id) && !states.get(f.id)!.broken).sort((a, b) => far(a) - far(b)); return row.struck ? mine.slice(0, 1) : all; };
      const blow = (from: Vec, dx: number, dz: number, his: boolean): void => { for (const f of near(from, struck(from, dx, dz))) if (his && ours.has(f.id)) { row.struck?.(f.id); hits(f, dx, dz); } else hits(f, dx, dz); };
      const hits = (f: Piece, dx: number, dz: number): void => { if (woodOf(f) === 'balsa') breaks(f, dx, dz); else { const is = states.get(f.id)!; if (is.shaken < .2) game.sound('table_tap', at(f)); is.shaken = 1; } };
      // (an ear cannot be taken off again: once he has gone it hears nothing more)
      fight.on((e) => { if (over) return; if (e.type === 'swing') blow(hero.pos, Math.sin(hero.facing), Math.cos(hero.facing), true); else if (e.type === 'strike' && !e.tell.spot) blow(e.tell.foe.pos, Math.sin(e.tell.yaw), Math.cos(e.tell.yaw), false); });
      const whole = (g: Piece): void => { states.get(g.id)!.broken = 0; const s = soft(g); if (s) { s.broken = false; for (let i = 0; i < s.body.numColliders(); i++) s.body.collider(i).setEnabled(true); } };
      const mends = row.mend = (): void => { for (const f of ROW) whole(f); dust.clear(); };
      return {
        tick(dt) {
          const f = under(hero.pos); if (f && woodOf(f) === 'balsa' && !states.get(f.id)!.broken) { stood = on === f.id ? stood + dt : 0; on = f.id; if (stood > RULES.bears && !(row.struck && ours.has(f.id))) breaks(f, 0, 0); } else on = null;
          for (const g of FURNITURE) { const is = states.get(g.id)!; is.shaken = Math.max(0, is.shaken - dt * 3.5); if (!is.broken) continue; is.broken = Math.max(.01, is.broken - dt); if (is.broken > .01 || Math.hypot(hero.pos.x - g.x, hero.pos.z - MID - g.q) < RULES.far) continue; whole(g); }
        },
        stop() { over = true; if (row.mend === mends) row.mend = null; for (const is of states.values()) is.broken = is.shaken = 0; dust.clear(); game.scene.remove(dust.group); if (smash === dust) smash = null; },
      };
    },
  };
}
