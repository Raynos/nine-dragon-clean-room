// Plays mission 7 in the running page: a player who knows the way thinks, and his hands are real key events. For the walk tools/walks/mission-7.mjs, which brings
// this module into the page (tools/walk.mjs, `brings`). No test is in here.
import { Bot, ORDINARY } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Digger } from '../../src/kit/bouts/heap';
import { KitPad } from '../../src/kit/pad';
import { heapIn } from '../../src/one/m7/inside';
import { rideIn, STAND } from '../../src/one/m7/ride';
import { slabs } from '../../src/one/m7/slabs';
import type { Game, Playing } from '../../pages/one/types';

interface Look { yaw: number; pitch: number }
interface Hands { move: { x: number; y: number }; pressed: ReadonlyMap<Action, number>; isHeld(a: Action): boolean }
interface Page { game: Game | null; playing: Playing | null; veiled: boolean; words: { talking: boolean }; events: { type: string; id?: string }[]; input: { update(t: number): void }; run: { phase: string; beat: { id: string } | null }; mission: { id: string } }
export interface Told { mission: string; beat: string; phase: string; over: boolean; city: boolean; at: string; hp: number; foes: string; took: Record<string, number>; events: string[]; said: string; broke: string | null }

const KEY: Partial<Record<Action, string>> = { attack: 'KeyC', parry: 'KeyX', jump: 'Space', grapple: 'KeyQ', dodge: 'ShiftLeft', heavy: 'KeyV', interact: 'KeyE' }, ACTS = Object.keys(KEY) as Action[], DT = 1 / 60;

/** From now on he plays, picture by picture. Gives back how to ask him, and how to make him stop */
export function plays(): { told(): Told; stop(): void } {
  const one = (): Page => (window as unknown as { one: Page }).one, isDown = new Set<string>(), tapped = new Map<string, number>(), had = new Map<Action, number>(), down = new Map<Action, number>(), took: Record<string, number> = {};
  let going = true, broke: string | null = null, hooked: Page['input'] | null = null, was: Playing | null = null, bot: Bot | null = null, dig: Digger | null = null, pad: KitPad | null = null, look: Look = { yaw: 0, pitch: 0 }, key = 0, still = 0, picks = 0;
  const send = (code: string, on: boolean): void => { if (isDown.has(code) === on) return; if (on) isDown.add(code); else isDown.delete(code); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };
  const act = (a: Action, on: boolean): void => send(KEY[a]!, on), tap = (code: string, t: number): void => { send(code, true); tapped.set(code, t); };
  const steer = (x: number, y: number): void => { send('KeyW', y > .38); send('KeyS', y < -.38); send('KeyD', x > .38); send('KeyA', x < -.38); };
  const letGo = (): void => { for (const c of [...isDown]) send(c, false); had.clear(); down.clear(); tapped.clear(); };
  /** the eye turns at a person's speed, and he walks as that eye sees it */
  const hands = (g: Game, h: Hands, l: Look, t: number): void => {
    const c = g.cam; c.yaw += Math.atan2(Math.sin(l.yaw - c.yaw), Math.cos(l.yaw - c.yaw)) * .2; c.pitch += (l.pitch - c.pitch) * .2; const a = l.yaw - c.yaw, { x, y } = h.move; steer(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
    for (const k of ACTS) { const p = h.pressed.get(k); if (p !== undefined && p !== had.get(k)) { had.set(k, p); if (down.has(k)) act(k, false); act(k, true); down.set(k, t); } else if (down.has(k) && !h.isHeld(k) && t - down.get(k)! > .03) { act(k, false); down.delete(k); } }
  };
  function thinks(t: number): void {
    for (const [k, q] of tapped) if (t - q > .05) { send(k, false); tapped.delete(k); }
    const o = one(), g = o.game, p = o.playing; if (!g || !p || o.veiled || o.run.phase !== 'on') { letGo(); return; }
    const id = o.run.beat?.id ?? ''; took[id] = (took[id] ?? 0) + DT;
    if (p !== was || !pad) { was = p; bot = null; dig = null; letGo(); still = 0; pad = new KitPad(); look = { yaw: g.cam.yaw, pitch: g.cam.pitch }; } pad.now = t; pad.move.x = pad.move.y = 0;
    if (o.words.talking) {
      steer(0, 0); const real = performance.now() / 1000; // (an answer is held by the wall clock)
      if ([...document.querySelectorAll('button')].some((b) => b.getClientRects().length && /Hold/.test(b.innerText))) { picks ||= real; const q = (real - picks) % 5; send('Digit1', q > 1 && q < 4.6); key = t; return; }
      picks = 0; send('Digit1', false); /* (he reads each line) */ if (t - key > 2.4) { key = t; tap('KeyE', t); } return;
    }
    send('Digit1', false); const { hero, fight } = g, at = hero.pos, to = (p as { to?: { x: number; z: number } | null }).to, use = p.use?.(), own = pad, free = (p.hands ?? 'all') !== 'none', press = (gap = .5): void => { if (t - key > gap) { key = t; tap('KeyE', t); } };
    const go = (x: number, z: number, near = .5): void => { look.yaw = Math.atan2(x - at.x, z - at.z) + Math.PI; look.pitch = -.15; own.to(at, x, z, look, near); }, heap = heapIn(g), ride = rideIn(g);
    if (heap) { dig ??= new Digger(heap, { fight, hero, place: fight.place }, 'well'); dig.think(); hands(g, dig.hand as unknown as Hands, dig.look, t); return; }
    if (id === 'book') { if (free && to) { const low = at.z > 16.8 && Math.abs(at.x - 5) > .4, up = !low && at.z > 11; go(low || up ? 5 : to.x, low ? 18 : up ? 10.6 : to.z); } }
    else if (id === 'slabs') { if (use) press(use.word === 'Take hold' ? .5 : .35); else if (slabs.next === 0 && p.hands === 'walk' && to) go(to.x, to.z); }
    else if (id === 'glide') { if (to) go(to.x, to.z, .6); still = hero.grounded && Math.hypot(hero.vel.x, hero.vel.z) < 1 ? still + DT : 0; if (hero.st === 'move' && (hero.grounded ? still > .3 : hero.vel.y < 1)) own.press('jump'); else own.release('jump'); }
    else if (ride && !ride.aboard) { go(0, -1.6, .4); if (hero.grounded && at.z > -5.3) own.tap('jump'); }
    else if (ride && id === 'faces' && !ride.up.length) { const d = (q: readonly number[]): number => Math.hypot(q[0] - at.x, q[1] - at.z), next = STAND.filter((_, i) => !ride.seen.has(i)).sort((a, b) => d(a.at) - d(b.at))[0]; if (next) go(next.at[0] * .8, next.at[1] * .7, .4); }
    else if (ride) { bot ??= new Bot(fight, ORDINARY, 5, { ranged: true, hook: true, heavy: true }); bot.think(); hands(g, bot.hand as unknown as Hands, bot.look, t); return; }
    else if (use) press(); else if (free && to) go(to.x, to.z);
    hands(g, own as unknown as Hands, look, t);
  }
  const loop = (): void => {
    if (!going) return; const input = one()?.input as Page['input'] | undefined;
    if (input && input !== hooked) { hooked = input; const up = input.update.bind(input); input.update = (t): void => { if (going) try { thinks(t); } catch (e) { broke = String((e as Error).stack ?? e).slice(0, 500); going = false; letGo(); } up(t); }; }
    requestAnimationFrame(loop);
  }; loop();
  return {
    told() { const { run, game: g, mission, events } = one(), p = g?.hero.pos; return { mission: mission.id, beat: run.beat?.id ?? '', phase: run.phase, /* (then the city has the page, and its own events) */ over: mission.id !== 'm7' || events.some((e) => e.type === 'over'), city: document.body.classList.contains('mmo-on'), at: p ? [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ') : '', hp: g ? Math.round(g.fight.fighter.hp) : 0, foes: g?.fight.foes.filter((f) => f.alive).map((f) => `${f.kind.id} ${Math.round(f.hp)}`).join() ?? '', took: Object.fromEntries(Object.entries(took).map(([k, v]) => [k, Math.round(v)])), events: events.filter((e) => ['lost', 'again', 'broken', 'over'].includes(e.type)).map((e) => `${e.type} ${e.id ?? ''}`), said: String((g as unknown as { line?: string | null } | null)?.line ?? ''), broke }; },
    stop() { going = false; letGo(); },
  };
}
