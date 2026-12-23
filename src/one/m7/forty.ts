// Mission 7, "Find out who they are": he drops through the hatch into the changing room. Forty people are taking off their hats. He reads the lifts' log, the old man
// speaks to him, he says what he tells them, and boots come up the stair: the woman in green stands in the doorway, and it buys him ten seconds to the hoist.
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { clearWay } from '../../town/clearing';
import { FloorShade } from '../../crowd/floor-shade';
import { Standing as Townsman, type Place } from '../../crowd/gorge';
import { CrowdView } from '../../crowd/view';
import { nightDye, nightRoster } from '../../crowd/wardrobe';
import { beard, GAO_OPEN, PASSENGERS, WOMAN_IN_GREEN } from '../../hero/lift';
import { Cast } from '../m4/cast';
import { painted } from '../m6/furnish';
import type { Goes } from '../plain';
import { headed } from '../standing';
import { calm } from './ride';
import { hook, ROOM } from './room';
import { chat } from './talk';

/** s she holds the door; how near (m) he has to be to read the log, and to be spoken to */
export const HOLDS = { door: 10, reads: 1.3, talks: 1.9 } as const;
/** Where the other thirty-eight are: at their hooks along the wall, on the bench before it, and in twos in the room. Nobody stands between the hatch, the log and the hoist */
export const AT: readonly { at: readonly [number, number]; facing: number; sits?: number; busy: boolean }[] = Array.from({ length: 38 }, (_, i) => {
  const r = (k: number): number => hash2(i, k) - 0.5;
  if (i < 17) return { at: [hook(i)[0] * 1.02 + r(3) * 0.1, 2.72 + r(4) * 0.16], facing: r(5) * 0.7, busy: true };
  if (i < 25) return { at: [-4.2 + (i - 17) * 1.02 + r(3) * 0.2, 2.02 + r(4) * 0.2], facing: Math.PI + r(5), busy: i % 2 === 0 };
  if (i < 33) { const g = Math.floor((i - 25) / 2), e = (i - 25) % 2 ? 1 : -1, x = [-4.4, -2.9, 1.9, 3.2][g]!, z = [1.3, 1.0, 1.15, 0.95][g]!; return { at: [x + e * 0.34, z + r(4) * 0.1], facing: (e > 0 ? -1 : 1) * (Math.PI / 2 + r(5) * 0.4), busy: false }; }
  const k = i - 33; return { at: [-4.45 + k * 0.62, -2.6 + 0.35 * (k % 2)], facing: Math.PI / 2 + r(5), busy: k % 2 === 0 };
});

class Room implements Extra {
  /** they have stopped, and look at him */ still = false; /** whom the lens looks at: nobody of them stands before him */ seen: Vec | null = null; private clock = 0; private over = false; private people: { view: CrowdView; all: Townsman[] } | null = null;
  constructor(readonly game: Game) { rooms.set(game, this); game.extras.add(this); if (painted()) void this.fill().catch((e: unknown) => console.warn('the forty do not come:', e)); }
  private async fill(): Promise<void> {
    const all = AT.map(({ at, facing }, i) => { const p = PASSENGERS[i % PASSENGERS.length]!; return new Townsman({ ...p, wears: p.wears?.map(calm) as unknown as Place['wears'], at, face: (facing * 180) / Math.PI, y: 0 } as Place, 7600 + i * 17, 0); }), { scene, camera } = this.game;
    const view = new CrowdView(scene, camera, { bodies: 14, roster: nightRoster(14), most: AT.length, dye: nightDye, night: true, shade: new FloorShade() }); await view.make(); if (this.over) { view.stop(); return; } this.people = { view, all };
  }
  draw(dt: number): void {
    const { people, game } = this, h = game.hero.pos, at = this.seen ?? h; clearWay(game.camera.position, { x: at.x, y: at.y + 1.2, z: at.z }); if (!people) return; this.clock += dt;
    for (const [i, s] of people.all.entries()) {
      const a = AT[i]!, to = this.still ? Math.atan2(h.x - a.at[0], h.z - a.at[1]) : a.facing; s.facing += Math.atan2(Math.sin(to - s.facing), Math.cos(to - s.facing)) * Math.min(1, dt * (1.6 + (i % 5) * 0.5));
      s.pose = this.still ? null : a.busy ? (i % 3 ? 'up' : 'tells') : i % 2 ? 'listen' : 'talk'; s.look = this.still || (i % 4 === 0 && Math.hypot(h.x - a.at[0], h.z - a.at[1]) < 3) ? { x: h.x, y: h.y + 1.5, z: h.z } : null;
    }
    people.view.draw(dt, this.clock, game.camera.position, people.all, null);
  }
  stop(): void { if (this.over) return; this.over = true; rooms.delete(this.game); this.game.extras.delete(this); clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.people?.view.stop(); }
}
const rooms = new WeakMap<Game, Room>();

export const forty: Beat = ({ game, fresh }) => {
  const { marks, hero } = game, all = rooms.get(game) ?? new Room(game), c = Cast.in(game), { log } = ROOM, exit = marks.hoist.at; if (fresh) game.put('start');
  const gao = c.has('gao') ?? c.put('gao', GAO_OPEN, { ...marks.gao.at, facing: marks.gao.facing }), green = c.has('green') ?? c.put('green', WOMAN_IN_GREEN, { x: -2.6, y: 0, z: -2.1, facing: 0.9 }); gao.bears = 'loose'; green.bears = 'before';
  if (painted() && !gao.body.sockets.gripR.getObjectByName('beard')) { gao.body.sockets.gripR.add(beard(gao.body, false)); void headed(gao.body, 'gao'); void headed(green.body, 'green-woman'); }
  const talk = chat(game, 'forty', { who: { gao, 'woman-in-green': green }, line: (l) => { if (l === 'opened') all.still = true; } }), near = (p: Vec, d: number): boolean => Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < d && hero.pos.y < 0.6;
  let read = false, on = false, told = false, t = 0; const LOG = { x: log.x, y: log.y, z: log.z + 0.3 };
  gao.looks = green.looks = () => (read ? hero.pos : null);
  const reads = (): void => { read = true; game.sound('table_tap', LOG); }, ends = (): void => { on = false; told = true; all.seen = null; talk.stop(); t = 0; all.still = true; green.bears = null; green.goes(-ROOM.x + 0.55, ROOM.stair.z, Math.PI / 2, 2.4); green.looks = null; gao.looks = () => hero.pos; };
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get hands() { return on ? 'none' as const : 'walk' as const; }, get lens() { return on ? talk.lens : undefined; },
    get to() { return on ? null : !read ? { x: log.x, y: 0, z: log.z + 0.9 } : !told ? marks.talk.at : exit; },
    get todo() { return on ? null : !read ? { text: "Read the lifts' log", at: LOG } : !told ? { text: 'Talk to the old man', at: { ...gao.pos, y: gao.pos.y + 1.6 } } : { text: 'Get out by the hoist', at: exit }; },
    use: () => (!read && near({ ...LOG, z: log.z }, HOLDS.reads) ? { at: LOG, word: 'Read', press: reads } : null),
    tick(dt) {
      t += dt; if (read && !told && !on && near(gao.pos, HOLDS.talks)) { on = true; all.seen = gao.pos; }
      if (on) { if (talk.tick(dt) !== 'on') ends(); return 'on'; }
      if (!told) return 'on';
      // (boots on the stair, nearer and nearer; she stands in the doorway with her arms out)
      if (Math.floor(t / 0.42) !== Math.floor((t - dt) / 0.42) && t < HOLDS.door) game.sound('table_tap', { x: -ROOM.x - 3 + 2 * Math.min(1, t / 4), y: -1.5 + 1.5 * Math.min(1, t / 4), z: ROOM.stair.z });
      return near(exit, 0.9) ? 'done' : 'on';
    },
    draw(dt, k) { if (on) talk.draw?.(dt, k); },
    skip() { if (!read) reads(); else if (!told) { if (on) talk.skip?.(); else { game.put('talk'); on = true; } } else game.put('hoist'); },
    stop() { talk.stop(); },
  };
  return playing;
};
