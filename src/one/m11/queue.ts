// Behind the gate: he picks up the lamp, his boots find bags and feet, and then a hundred and ninety-one people stand up in the dark, in the right order. Mrs Au
// writes him down, and the flame leans away from the hole in the kerb.
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { films } from '../../game/talk-view';
import { says } from '../cabin';
import { Crowd4, type Sits } from '../m4/crowd';
import { flat, once, shot } from '../m2/talks';
import { Standing } from '../standing';
import { carried } from './flame';
import { KIT, MRS_AU } from './people';
import { RIVER, V } from './river';

/** somebody in a talk of several */
export interface Voice { readonly pos: Vec; /** how high his eyes are over his feet (m) */ eyes: number; looks?: (() => Vec | null) | null; speaks?: (() => boolean) | null }
/** A talk of several: whoever has the word is in the picture, from beside the one he speaks to. `them`: by their names in the talk */
export function among(game: Game, id: string, them: Readonly<Record<string, Voice>>, o: { /** the one he turns to when nobody else has spoken yet */ first: string; /** another picture for that line */ lens?(line: string): Lens | null; line?(now: string): void; /** how much of the talk's lamp there is in that line, and how high over their eyes it hangs; `on`: somebody else's face than the speaker's */ light?(line: string | null, who: string): { much: number; up?: number; on?: string } | null }): Playing {
  const talk = game.talk(`m11/${id}`), quest = `m11/${id}`, his: Voice = { pos: game.hero.pos, eyes: 1.6 }; let last = o.first, other = o.first, was: string | null = null;
  for (const [name, v] of Object.entries(them)) { v.looks = () => (last === name ? game.hero.pos : (them[last] ?? his).pos); v.speaks = () => last === name && !!game.line; }
  const lit = (l: Lens): Lens => { if (!o.light) return l; const k = o.light(was, last), a = them[k?.on ?? last] ?? { ...his, pos: game.hero.pos }; films(k && { eye: l.eye, faces: [{ x: a.pos.x, y: a.pos.y + a.eyes, z: a.pos.z }], much: k.much, ...(k.up === undefined ? {} : { up: k.up }) }, game); return l; };
  return {
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, k) => talk.draw?.(dt, k),
    tick(dt) {
      const who = says(quest, game.line); if (who && who !== last) { last = who; if (them[who]) other = who; } if (game.line !== was) { was = game.line; if (was) o.line?.(was); }
      const h = game.hero, p = them[other].pos, to = Math.atan2(p.x - h.pos.x, p.z - h.pos.z), off = Math.atan2(Math.sin(to - h.facing), Math.cos(to - h.facing)); h.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); return talk.tick(dt);
    },
    lens() {
      const own = was ? o.lens?.(was) : null; if (own) return lit(own); const a = them[last] ?? his, b = a === his ? them[other] : his, d = Math.max(0.8, flat(a.pos, b.pos)), x = (b.pos.x - a.pos.x) / d, z = (b.pos.z - a.pos.z) / d, far = Math.max(1.5, Math.min(2.1, d * 0.85));
      return lit(shot(V(a.pos.x + x * far + z * 0.6, a.pos.y + a.eyes + 0.1, a.pos.z + z * far - x * 0.6), V(a.pos.x, a.pos.y + a.eyes - 0.1, a.pos.z), game.camera.aspect < 1 ? 48 : 40));
    },
    stop() { if (o.light) films(null); talk.stop(); for (const v of Object.values(them)) v.looks = v.speaks = null; },
  };
}
export const voice = (s: Standing, eyes: number): Voice => ({ pos: s.pos, eyes, set looks(f: Voice['looks']) { s.looks = f ?? null; }, get looks() { return s.looks; }, set speaks(f: Voice['speaks']) { s.speaks = f ?? null; }, get speaks() { return s.speaks; } });

/** where they sit, the first row at the front */
export const PLACES: readonly Sits[] = Array.from({ length: RIVER.rows.n * RIVER.rows.x.length }, (_, i) => { const { rows } = RIVER, x = rows.x[i % rows.x.length], z = rows.z - Math.floor(i / rows.x.length) * rows.step; return { at: V(x, 0, z), facing: (hash2(i, 7) - 0.5) * 0.7, seat: 0.42, child: hash2(i, 9) < 0.12 }; });
/** the queue of this place, once for all beats */
export const queued = once((game: Game) => {
  const rows = new Crowd4(game, PLACES, false), au = new Standing(game.scene, MRS_AU, { ...RIVER.au, facing: 0 }), kit = new Standing(game.scene, KIT, { ...RIVER.kit, facing: 0 }); for (const e of [rows, au, kit]) game.extras.add(e); for (const s of [au, kit]) game.light.edge?.on(s.body.group); let up = false;
  return { rows, au, kit, talk: { 'mrs-au': voice(au, 1.42), kit: voice(kit, 1.16) }, get up() { return up; }, /** they stand up, all of them */ stands(): void { if (up) return; up = true; for (const p of rows.people) p.job = null; } };
});

/** Black, and one lamp on its side that still turns. He takes it, and follows its light along bags and feet until they all stand up */
export const dark: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const c = carried(game), q = queued(game), at = RIVER.lamp; let took = false, turns = 1, t = 0; c.down = V(at.x, 0.36, at.z); c.lamp.light(); q.rows.sees = null;
  return {
    get hands() { return 'walk' as const; }, get to() { return took ? RIVER.au : at; }, use: () => (!took && flat(game.hero.pos, at) < 1.7 ? { at: V(at.x, 0.5, at.z), word: 'Pick up the lamp', press() { took = true; c.down = null; c.side = 0; game.sound('pickup', at); } } : null), skip() { took = true; c.down = null; c.side = 0; t = 99; },
    tick(dt) { if (!took) { turns = Math.max(0.02, turns - dt * 0.3); c.side += dt * turns * 1.6 + 1e-4; } const d = flat(game.hero.pos, RIVER.au); if (took && d < 6.5) q.stands(); if (q.up) t += dt; return took && (t > 90 || (t > 1.2 && d < 2.9)) ? 'done' : 'on'; },
    stop() { c.down = null; c.side = 0; q.stands(); },
  } as Playing;
};
/** Mrs Au writes him down: a hundred and ninety-two */
export const queue: Beat = ({ game, fresh }) => {
  /* (he may have walked right up to her: then the lens would stand in her hat) */ if (fresh || [RIVER.au, RIVER.kit].some((p) => flat(game.hero.pos, p) < 2)) game.put('queue'); const c = carried(game), q = queued(game); c.lamp.light(); q.stands(); let number = false;
  const talk = among(game, 'queue', q.talk, { first: 'mrs-au', line(l) { if (l === 'name') number = true; }, lens: (l) => (l === 'day' ? shot(V(-4.6, 1.7, 7.4), V(-9.5, 0.9, 5), 50) : l === 'washing' || l === 'air' ? shot(V(-0.6, 1.2, 2.6), V(-3.4, 1.15, 6), 50) : null) });
  return Object.assign(Object.create(null, Object.getOwnPropertyDescriptors(talk)) as Playing, { get count() { return number ? '192' : null; } });
};
/** Down the road beside them, where the flame blows from, to the rim of the pit */
export const way: Beat = ({ game, fresh }) => {
  if (fresh) game.put('queue'); const c = carried(game), q = queued(game); c.lamp.light(); q.stands(); let over = false;
  return { hands: 'walk', count: '192', to: V(1.2, 0, -14), skip() { over = true; }, tick: () => (over || (game.hero.pos.z < -13.4 && game.hero.grounded) ? 'done' : 'on'), stop() {} } as Playing;
};
