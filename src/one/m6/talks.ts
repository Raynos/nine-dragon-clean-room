// The talks of mission 6 on the terrace: who has a part in one stands or sits there, whoever has the word is in the picture, and some lines have a picture of
// their own. Everything is said in marks of the place (terrace.ts).
import type { Beat, Extra, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { M } from '../../metrics';
import { says } from '../cabin';
import { shot, type Standing } from '../standing';
import { Cast, type Who } from './cast';
import { painted } from '../../look/terrace/furnish';

/** a stool's height; where a mouth and eyes are (m over the ground), and how much lower on a stool */
const SEAT = 0.46, EYES = { tao: 1.52, kang: 1.6, yun: 1.48, fei: 1.42, zhen: 1.5 } as Readonly<Record<string, number>>, LOWER = 0.3;
const near = (a: Vec, b: Vec, r: number, up: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < up;

/** Somebody who only stands or sits there and looks at him, or at whoever has the word. Up from under the floor with the first tick (cast.ts) */
export class Stands implements Extra {
  private s: Standing | null = null; sees: (() => Vec | null) | null = null;
  constructor(private readonly game: Game, readonly who: Who, readonly at: { at: Vec; facing: number }, readonly sits = false) { game.extras.add(this); if (Cast.of(game).shown(who)) this.comes(); }
  private comes(): void {
    const { game, at } = this, s = (this.s = Cast.of(game).take(this.who, this, { ...at.at, facing: at.facing })); s.st.mode = this.sits ? 'sit' : 'move'; s.st.seat = this.sits ? SEAT : undefined;
    s.looks = () => (this.sees ? this.sees() : near(game.hero.pos, s.pos, 9, 4) ? game.hero.pos : null); s.speaks = () => (this.sees ? this.word : game.line?.includes(this.who) ?? false);
  }
  tick(): void { if (!this.s && painted()) this.comes(); }
  draw(dt: number): void { this.s?.tick(dt); this.s?.draw(dt); }
  /** has the word now */ word = false;
  stop(): void { if (this.s) Cast.of(this.game).give(this.who, this); this.s = null; this.game.extras.delete(this); }
}
/** a picture: from which mark's place to which, `up` over each, and moved to its right (m) */
export interface Cut { eye: string; at: string; up: readonly [eye: number, at: number]; fov?: number }
export interface Told { id: string; who: readonly (readonly [who: string, mark: string])[]; /** these sit, him too if he is among them ('tao') */ sits?: readonly string[]; cuts?: Readonly<Record<string, Cut>>; /** the middle they sit round, and `<round>-eye` a free place at the table: whoever sits is seen from that, whoever stands from the middle. Left out: from him */ round?: string; line?(game: Game, line: string | null): void }

/** The talk itself, with everybody in it there already (`all`; whoever has a body of another kind is only named in `who`) */
export function tells(game: Game, o: Told, all: readonly Stands[]): Playing {
  const talk = game.talk(o.id), quest = `m6/${o.id}`, him = (): Vec => game.hero.pos, sat = !!o.sits?.includes('tao'); let last: string = o.who[0][0], line: string | null = null;
  const of = (name: string): Vec => (name === 'tao' ? him() : all.find((s) => s.who === name)?.at.at ?? game.marks[o.who.find((w) => w[0] === name)?.[1] ?? '']?.at ?? him()), high = (name: string): number => (EYES[name] ?? 1.5) - (o.sits?.includes(name) ? LOWER : 0), eyes = (name: string): Vec => { const p = of(name); return { x: p.x, y: p.y + high(name) - 1.5, z: p.z }; };
  // (those who listen look at whoever speaks; whoever speaks, at him, and he at whom he answers)
  let heard = last; for (const s of all) s.sees = () => (last === s.who ? eyes(heard === s.who ? 'tao' : heard) : eyes(last));
  return {
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, k) => talk.draw?.(dt, k), stop() { for (const s of all) { s.sees = null; s.word = false; } talk.stop(); },
    tick(dt) {
      const word = says(quest, game.line); if (game.line) line = game.line; if (word && word !== last) { heard = last; last = word; } for (const s of all) s.word = word === s.who; o.line?.(game, game.line);
      if (!sat) { const h = game.hero, to = of(last === 'tao' ? heard : last), off = angDiff(h.facing, Math.atan2(to.x - h.pos.x, to.z - h.pos.z)); h.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); } return talk.tick(dt);
    },
    body() { const p = him(), at = eyes(last === 'tao' ? (heard === 'tao' ? o.who[0][0] : heard) : last); return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: game.hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: sat ? 'sit' : 'move', ...(sat && { seat: SEAT }), armed: false, action: null, clip: null, blow: null, lookAt: { x: at.x, y: at.y + 1.5, z: at.z } }; },
    lens(): Lens {
      const { marks, camera } = game, cut = line === null ? undefined : o.cuts?.[line]; if (cut) { const e = marks[cut.eye].at, a = marks[cut.at].at; return shot({ x: e.x, y: e.y + cut.up[0], z: e.z }, { x: a.x, y: a.y + cut.up[1], z: a.z }, cut.fov ?? 42, camera.aspect); }
      const a = of(last), sits = !!o.round && !!o.sits?.includes(last), b = o.round ? marks[sits ? `${o.round}-eye` : o.round].at : of(last === 'tao' ? (heard === 'tao' ? o.who[0][0] : heard) : 'tao'), d = Math.max(0.4, Math.hypot(b.x - a.x, b.z - a.z)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, y = a.y + high(last), far = sits ? d : o.round ? 1.7 : Math.min(1.85, d * 0.8), side = sits ? 0 : 0.5;
      // (whoever looks down at him from a step is seen from lower, or a cap hides the eyes)
      const low = Math.max(0, Math.min(0.45, (a.y - b.y) * 0.6));
      return shot({ x: a.x + x * far + z * side, y: y + (sits ? 0.2 : 0.05) - low, z: a.z + z * far - x * side }, { x: a.x, y: y - 0.13, z: a.z }, 38, Math.max(camera.aspect, 0.75));
    },
  };
}
/** he is put there, and they talk */
export const told = (from: string, of: () => Told): Beat => ({ game }) => { const o = of(); game.put(from); o.line?.(game, null); const all = o.who.map(([w, m]) => new Stands(game, w as Who, game.marks[m], o.sits?.includes(w))), t = tells(game, o, all); return { ...t, stop() { t.stop(); for (const s of all) s.stop(); } }; };
