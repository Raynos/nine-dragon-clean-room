// Plays mission 10, 11 or 16 in the running page: the players of its tests think, and their hands are real key events. For the walks tools/walks/gate.mjs,
// count.mjs and windows.mjs, which bring this module into the page (tools/walk.mjs, `brings`). No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { thinks10 } from './m10-player';
import { eight, type Now, plain } from './m10-walks';
import { thinks11 } from './m11-player';
import { thinks16 } from './m16-player';

const CODE: Partial<Record<Action, string>> = { attack: 'KeyC', heavy: 'KeyV', parry: 'KeyX', dodge: 'ShiftLeft', sprint: 'ShiftLeft', jump: 'Space', interact: 'KeyE', grapple: 'KeyQ' }, DT = 1 / 60;
/** what has happened so far: beat by beat how often it was begun and how long it took (s) */
export interface Told { beat: string; phase: string; over: boolean; at: string; hp: number; foes: number; tries: Record<string, number>; took: Record<string, number>; keys: number; broke: string | null; line: string | null }
interface Page { game: Now['g'] & { line: string | null }; playing: Now['p'] | null; veiled: boolean; words: { talking: boolean }; run: { phase: string; over: boolean; beat: { id: string } | null } }

/** From now on he plays, picture by picture. Gives back how to ask him, and how to make him stop */
export function plays(mission: 10 | 11 | 16): { told(): Told; stop(): void } {
  const thinks = ({ 10: thinks10, 11: thinks11, 16: thinks16 }[mission]) as Partial<Record<string, (n: Now) => () => void>>, one = (): Page => (window as unknown as { one: Page }).one, want = new Set<string>(), down = new Set<string>(), taps: string[] = [], tries: Record<string, number> = {}, took: Record<string, number> = {};
  let now: Now | null = null, was: unknown = null, own: Hand | null = null, talk = 0, turn = false, keys = 0, broke: string | null = null, going = true; const code = (a: Action): string => CODE[a] ?? '';
  const hand = { now: 0, move: { x: 0, y: 0 }, press: (a: Action) => { want.add(code(a)); }, release: (a: Action) => { want.delete(code(a)); }, tap: (a: Action) => { taps.push(code(a)); }, isHeld: (a: Action) => want.has(code(a)), heldFor: () => 0, consume: () => false };
  const key = (c: string, on: boolean): void => { if (on === down.has(c)) return; if (on) down.add(c); else down.delete(c); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); keys++; };
  const flush = (): void => { const m = hand.move, all = new Set(want), t = taps.splice(0); const { x, y } = eight(m); if (y > 0) all.add('KeyW'); if (y < 0) all.add('KeyS'); if (x > 0) all.add('KeyD'); if (x < 0) all.add('KeyA'); for (const c of [...down]) if (!all.has(c) || t.includes(c)) key(c, false); for (const c of [...all, ...t]) if (c) key(c, true); };
  const free = (): void => { want.clear(); taps.length = 0; hand.move.x = hand.move.y = 0; flush(); };
  function step(): void {
    const o = one(), g = o?.game, p = o?.playing; if (!g || !p || o.veiled || o.run.phase !== 'on') { free(); return; }
    if (p !== was) {
      was = p; free(); own = null; const id = o.run.beat!.id; tries[id] = (tries[id] ?? 0) + 1;
      // (a player who brings a pad of his own puts it on the game: here it only tells which keys to press)
      const seen = new Proxy(g, { get: (t, k) => (k === 'hand' ? own ?? hand : Reflect.get(t, k, t)), set: (t, k, v) => { if (k === 'hand') { own = v as Hand; return true; } return Reflect.set(t, k, v, t); } });
      now = { id, g: seen, p, t: 0, tries: tries[id] - 1, think: null, pressed: -9, path: [], looked: -9 }; now.think = thinks[id]?.(now) ?? null;
    }
    const n = now!; n.t += DT; hand.now += DT; hand.move.x = hand.move.y = 0; took[n.id] = (took[n.id] ?? 0) + DT;
    if (o.words.talking && (p.hands ?? 'all') !== 'all') { talk += DT; if (talk > 1.6) { talk = 0; taps.push((turn = !turn) ? 'KeyE' : 'Digit1'); /* (a talk that waits for a deed of his takes only its number, and nothing right after another key) */ } } else if (n.think) n.think(); else plain(n);
    if (own) { const q = own as Hand; hand.move.x = q.move.x; hand.move.y = q.move.y; for (const a of ['jump', 'interact'] as const) if (q.isHeld(a)) want.add(code(a)); else want.delete(code(a)); }
    flush();
  }
  const loop = (): void => { if (!going) return; try { step(); } catch (e) { broke = String((e as Error).stack ?? e).slice(0, 500); going = false; free(); return; } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return {
    told() { const { run, game } = one(), p = game?.hero?.pos, f = game?.fight; return { beat: run.beat?.id ?? '', phase: run.phase, over: run.over || run.phase === 'over', at: p ? [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ') : '', hp: f ? Math.round((100 * f.fighter.hp) / f.fighter.maxHp) : 0, foes: f?.foes.filter((q) => q.alive).length ?? 0, tries, took: Object.fromEntries(Object.entries(took).map(([k, v]) => [k, +v.toFixed(1)])), keys, broke, line: game?.line ?? null }; },
    stop() { going = false; free(); },
  };
}
