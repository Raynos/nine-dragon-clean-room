// Whoever plays a mission in a test, in the running page: he thinks as there, and what his hands do goes out as real key events. For the walks in tools/walks,
// which bring him into the page (tools/walk.mjs, `brings`). No test is in here.
import type { Playing } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { fingers } from './by-fingers';
import type { Bare } from './m12-bare';

/** One beat while it is played. `hand` and `look` are his; what he does with them goes to the fight (tests) or to the keys (the page) */
export interface Now { id: string; g: Bare; p: Playing; t: number; tries: number; hand: Hand; look: { yaw: number; pitch: number }; pressed: number; /** his own way of playing this beat, tick by tick; null: he goes where `acts` sends him */ think: (() => void) | null }
/** The beat that is on, itself: what a player sees of it (where the lamp's line falls, who is still up). In the city one thing is played for all beats of a mission, and shows it as `now`
 *  (src/zone/stories/beats.ts). Hands ask that and no module of the game: the public page gives none out, and a copy of one knows nothing of the game that runs */
export const itself = <T>(n: Pick<Now, 'p'>): Partial<T> => ((n.p as { now?: Partial<T> | null }).now ?? n.p) as Partial<T>;
export interface Plays { /** a beat has begun */ begins(n: Now): void; /** one tick of it: `hand` and `look` are set afterwards */ acts(n: Now): void }
export const now = (id: string, g: Bare, p: Playing, tries: number, look: Now['look']): Now => ({ id, g, p, t: 0, tries, hand: new Hand(), look, pressed: -9, think: null });

const CODE: Partial<Record<Action, string>> = { attack: 'KeyC', heavy: 'KeyV', parry: 'KeyX', dodge: 'ShiftLeft', sprint: 'ShiftLeft', jump: 'Space', interact: 'KeyE', grapple: 'KeyQ' }, DT = 1 / 60;
/** which beat he is in, for a mission that plays inside the city and not on a page of its own */ export type Where = () => { id: string; on: boolean; over: boolean };
interface Page { game: Bare & { line: string | null }; playing: Playing | null; veiled: boolean; words: { talking: boolean }; run: { phase: string; over: boolean; beat: { id: string } | null } }
export interface Told { beat: string; phase: string; over: boolean; at: string; hp: number; foes: number; tries: Record<string, number>; took: Record<string, number>; keys: number; broke: string | null; /** choices he held for 10 s and that did not go */ unmade?: string[]; /** on a phone: what he wanted to press and could not, and how often */ missed?: Record<string, number> }

/** He holds the first answer of a choice until the choice is gone, 10 s at most; then he lets go, it is written down, and he begins again. The game counts at most 0.1 s of holding between two pictures, and a walk whose
 *  clock is held draws in bursts: 1.8 s of holding counted as 0.96, where 1.5 were wanted, and he stood in Hum Street for 217 s in mission 19 (25 December 2026) */
export const HOLDS = 10, FIRST = 0.6;
export function holder(): { /** the choices that did not go */ unmade: string[]; /** `choice`: the answers that stand there, null: none. True: the key is down */ tick(dt: number, choice: string | null): boolean } {
  const unmade: string[] = []; let was: string | null = null, s = 0;
  return { unmade, tick(dt, choice) { if (choice !== was) { was = choice; s = 0; } if (choice === null) return false; if ((s += dt) <= FIRST) return false; if (s <= FIRST + HOLDS) return true; unmade.push(choice); s = 0; return false; } };
}

/** From now on he plays, picture by picture. Gives back how to ask him, and how to make him stop */
export function byKeys(who: Plays, where: Where = () => { const { run } = (window as unknown as { one: Page }).one; return { id: run.beat?.id ?? '', on: run.phase === 'on', over: run.over || run.phase === 'over' }; }): { told(): Told; stop(): void } {
  /** (on a phone every press is a finger where a thumb finds it, and the lens is turned by one: by-fingers.ts) */ const glass = matchMedia('(pointer: coarse)').matches ? fingers() : null;
  const sends = glass?.sends ?? ((c: string, on: boolean): void => {
    // Browser keys originate at the current focus. The title's recovery
    // handler checks whether the target belongs to its own button group.
    const target = document.activeElement ?? document.body;
    target.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true, cancelable: true }));
  });
  const turns = glass?.turns ?? ((cam: { yaw: number; pitch: number }, yaw: number, pitch: number): void => { cam.yaw += yaw; cam.pitch += pitch; });
  const one = (): Page => (window as unknown as { one: Page }).one, down = new Set<string>(), had = new Map<string, number>(), since = new Map<string, number>(), tries: Record<string, number> = {}, took: Record<string, number> = {}; let n: Now | null = null, was: unknown = null, wasIn = '', talk = 0, keys = 0, t = 0, broke: string | null = null, going = true; const choice = holder();
  const key = (c: string, on: boolean): void => { if (on === down.has(c)) return; if (on) down.add(c); else down.delete(c); sends(c, on); keys++; };
  const free = (): void => { for (const c of [...down]) key(c, false); had.clear(); since.clear(); };
  /** his stick is said for where he looks; the keys go by where the lens looks, and that comes round after him */
  const flush = (h: Hand, look: Now['look']): void => {
    const c = one().game.cam, off = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)); turns(c, off(look.yaw - c.yaw) * 0.2, (look.pitch - c.pitch) * 0.2);
    const a = look.yaw - c.yaw, x = h.move.x * Math.cos(a) - h.move.y * Math.sin(a), y = h.move.x * Math.sin(a) + h.move.y * Math.cos(a); key('KeyW', y > 0.38); key('KeyS', y < -0.38); key('KeyD', x > 0.38); key('KeyA', x < -0.38);
    for (const [act, code] of Object.entries(CODE)) {
      const at = (h as unknown as { pressed: Map<string, number> }).pressed.get(act), held = h.isHeld(act as Action);
      if (at !== undefined && at !== had.get(act)) { had.set(act, at); key(code, false); key(code, true); since.set(act, t); } else if (since.has(act) && !held && t - since.get(act)! > 0.05) { key(code, false); since.delete(act); }
    }
  };
  function step(): void {
    t += DT; const o = one(), g = o?.game, p = o?.playing; if (!g || !p || o.veiled || document.hidden || !where().on) { free(); return; }
    // (the beat has its name before it is there: while its files come, `now` is null. Whoever began then found no fight, and stood beside Brother Shek for 200 s, going only where he was led. 24 December 2026)
    if ('now' in p && (p as { now?: unknown }).now === null) { free(); return; }
    const { id } = where(); if (p !== was || id !== wasIn) { was = p; wasIn = id; free(); tries[id] = (tries[id] ?? 0) + 1; n = now(id, g, p, tries[id]! - 1, { yaw: g.cam.yaw, pitch: g.cam.pitch }); who.begins(n); }
    const m = n!; m.t += DT; took[m.id] = (took[m.id] ?? 0) + DT;
    // (a choice: the first answer, and he holds it till it is made, for some want that)
    const answers = [...document.querySelectorAll('.asks .talk-reply')], asked = answers.length ? answers.map((e) => e.textContent).join(' / ') : null; key('Digit1', choice.tick(DT, asked)); if (asked !== null) { talk = 0; return; }
    if (o.words.talking) { free(); if ((talk += DT) > 0.8) { talk = 0; key('KeyE', true); } return; }
    who.acts(m); flush(m.hand, m.look);
  }
  const loop = (): void => { if (!going) return; try { step(); } catch (e) { broke = String((e as Error).stack ?? e).slice(0, 500); going = false; free(); return; } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return {
    told() { const { game } = one(), is = where(), p = game?.hero?.pos, f = game?.fight; return { beat: is.id, phase: is.on ? 'on' : is.over ? 'over' : 'off', over: is.over, at: p ? [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ') : '', hp: f ? Math.round((100 * f.fighter.hp) / f.fighter.maxHp) : 0, foes: f?.foes.filter((q) => q.alive).length ?? 0, tries, took: Object.fromEntries(Object.entries(took).map(([k, v]) => [k, +v.toFixed(1)])), keys, broke, unmade: choice.unmade, ...(glass && { missed: glass.missed }) }; },
    stop() { going = false; free(); },
  };
}
