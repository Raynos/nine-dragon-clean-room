// The hero's body with the lessons on it. The yard's own body does the rest (yard/bodies.ts).
import { WEAPONS } from '../../combat/data';
import { BLOWS, phaseOf } from '../../hero/anim/blows';
import type { Foe } from '../../foes/foe';
import { GANG, type GangRole } from '../../hero/gang';
import type { HeroActionName, HeroState } from '../../hero/state';
import { type FoeBody, HeroBody, SWORD } from '../../yard/bodies';
import { TIMES } from '../../yard/times';
import { CLIP_OF, CLIPS, HIS, type MoveClip } from '../clips';
import { Moves } from '../moves';
import type { HalfStep, Stoop, Swerve } from '../arts/forms';
import { Slide } from '../arts/slide';
import { Stop } from '../arts/stop';
import type { Zhen } from '../zhen';
import { lifted, raise } from './point';

/** the heavy blow of his sword: the Draw is the same one, let go later, and looks as that one looks */
export const HEAVY = WEAPONS.jian.heavy;
const SECS: Record<MoveClip, readonly [number, number, number]> = { inch: [0.1, 0.07, 0.43], wrap: [0.12, 0.06, 0.26], false: [0.1, 0.07, 0.31], slide: [0.12, 0.2, 0.14], stop: [0.1, 0.2, 0.3], short: [0.07, 0.06, 0.31], joint: [0.12, 0.06, 0.34], yoke: [0.24, 0.12, 0.59], wedge: [0.3, 0.08, 0.42], stoop: [0.12, 0.4, 0.3] };
/** the clips where the body looks for them, until its own list takes other people's (the sword's row, P3) */
export function register(): void { Object.assign(BLOWS, CLIPS); Object.assign(SWORD, CLIP_OF, HIS, { draw: SWORD[HEAVY.id] }); Object.assign(TIMES, SECS); Object.assign(GANG, { 'zhen-practice': [ZHEN] }); }

/** A stand-in for Zhen until she has a body of her own: the plum robe of the scenes in grey (film/people.ts), a long sword, no hat */
const PLUM = [0.12, 0.026, 0.075] as const, DARK = [0.03, 0.026, 0.036] as const;
const ZHEN: GangRole = {
  seed: 701, params: { sex: 1, age: 38, height: 1.72, build: -0.35, muscle: 0.5, skin: 0.32, legRatio: 0.3, face: { jawWidth: -0.2, chin: 0.3, cheek: 0.6, brow: 0.2, browTilt: 0.4, fat: -0.5 } },
  outfit: { coat: { col: [...PLUM], trim: [...DARK], hem: 0.3, flare: 0.13, sleeve: 1.8, sash: [...DARK], belt: null }, trousers: [...DARK], boots: { col: [...DARK], top: 1.2, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.012, 0.011, 0.012], style: 'bun' }, held: 'sabre' },
};
/** which of the clips there are each of her blows is (yard/bodies.ts knows only the gangs' own, and takes any other for a shove) */
export const STROKES: Readonly<Record<string, HeroActionName>> = { cut: 'sweep', long: 'thrust', turning: 'backhand', shoulder: 'shove', robe: 'sweep' };
export function dress(foe: Foe, body: FoeBody): FoeBody {
  if (foe.kind.id as string !== 'zhen-practice') return body;
  const { body: hero } = body, update = hero.update.bind(hero);
  hero.update = (dt: number, st: HeroState) => { const name = foe.act && STROKES[foe.act.a.id]; if (name && st.action?.name === 'shove') st.action.name = name; update(dt, st);
    const a = foe.act; raise(hero, a && !a.tell.struck ? lifted((foe.mind as unknown as Zhen).look.tip, a.tell.strikeAt - foe.fight.time) : 0); };
  return body;
}

/** the Draw goes on from where the heavy blow was held: raised, this far through its wind-up */
export const RAISED = phaseOf(HEAVY.commit?.[0] ?? HEAVY.wind, HEAVY.wind, HEAVY.active, HEAVY.end);
/** The moves of a fight, whatever a boss has laid over them (moves/layer.ts); null: he knows none */
export function movesOf(layer: unknown): Moves | null { for (let l = layer as { inner?: unknown; own?: unknown } | null | undefined; l; l = (l.inner ?? l.own) as typeof l) if (l instanceof Moves) return l; return null; }
const artsOf = (m: Moves) => ({ slide: m.arts.find((a) => a.id === 'slide') as Slide, stop: m.arts.find((a) => a.id === 'stop') as Stop, steps: m.arts.filter((a) => a.id === 'half-step' || a.id === 'swerve') as (HalfStep | Swerve)[], stoop: m.arts.find((a) => a.id === 'stoop') as Stoop });
export class MovesBody {
  /** seconds since a blow met the planted blade, and how far into listening he is */
  private met = 9; private low = 0; private up = 0; private was = { x: 0, z: 0 };
  /** somebody else says how he stands (a film, a beat's own body): then nothing is added */ quiet = false;
  /** `now`: his moves. A function where they change, from one place or boss to the next */
  constructor(readonly inner: HeroBody, now: Moves | (() => Moves | null)) {
    const { body } = inner, update = body.update.bind(body), heard = new WeakSet<Moves>(), known = new WeakMap<Moves, ReturnType<typeof artsOf>>();
    const has = (m: Moves): ReturnType<typeof artsOf> => { let all = known.get(m); if (!all) known.set(m, (all = artsOf(m))); if (!heard.has(m)) { heard.add(m); m.on((e) => { if (e.type === 'did' && (e.id === 'stop' || e.id === 'listen')) this.met = 0; }); } return all; };
    const clip = (st: HeroState, name: MoveClip, u: number) => { st.action = null; st.clip = { name: name as never, u }; };
    body.update = (dt: number, st: HeroState) => {
      this.met += dt;
      const m = typeof now === 'function' ? now() : now; if (!m || this.quiet) { this.was = { x: st.pos.x, z: st.pos.z }; update(dt, st); return; }
      const { slide, stop, steps, stoop } = has(m), f = m.fight.fighter, run = slide.run, held = stop.stance !== null || this.met < 0.4;
      this.up = held ? Math.min(1, this.up + dt / 0.09) : 0;
      this.low = stop.stance === 'listen' && this.met > 0.5 ? Math.min(1, this.low + dt / 0.3) : Math.max(0, this.low - dt / 0.08);
      if (run) {
        const u = slide.at, t = u * run.secs, down = 0.12, rise = 0.12;
        clip(st, 'slide', t < down ? t / down : t < run.secs - rise ? 1 + (t - down) / Math.max(0.01, run.secs - rise - down) : 2 + 0.6 * ((t - run.secs + rise) / rise));
        // (his heels go over the floor with him: they are not planted, they slide)
        const k = Math.min(1, t / 0.08);
        for (const foot of [body.anim.feet.L, body.anim.feet.R]) { foot.x += (st.pos.x - this.was.x) * k; foot.z += (st.pos.z - this.was.z) * k; foot.fx += (st.pos.x - this.was.x) * k; foot.fz += (st.pos.z - this.was.z) * k; }
      } else if (held && !f.act && !f.down) clip(st, 'stop', this.met < 0.4 ? 1 + 0.6 * Math.sin(Math.PI * Math.min(1, this.met / 0.4) ** 0.6) : this.up < 1 ? this.up : 1 + this.low);
      if (steps.some((a) => a.round.busy)) st.mode = 'dodge';
      if (stoop.run) clip(st, 'stoop', stoop.run.struck === undefined ? Math.min(2, stoop.run.t / 0.12) : 2 + Math.min(1, stoop.run.struck / 0.12));
      if (st.clip && f.act?.move.id === 'draw' && st.clip.u < 1) st.clip.u = RAISED + (1 - RAISED) * st.clip.u;
      this.was = { x: st.pos.x, z: st.pos.z };
      update(dt, st);
    };
  }
}
