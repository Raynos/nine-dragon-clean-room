// Mission 1, step 8, up to the moment before the light goes: the rules of wreck.ts in the market hall of the page (pages/one), with the
// hall's own stalls and roofs, the crew's bodies, the market's forty, and what flies when something breaks.
//
//   wreck     the beat. It is done when he stands with his back to the pillar and the forty have halted (where: stairPlaces, wreck-hall.ts)
//
// Its cost on the page is not measured yet.
import type { Beat, Game, Lens } from '../../pages/one/types';
import { angDiff } from '../core/rng';
import { CREW, SERGEANT } from '../foes/clips/crew';
import type { Foe } from '../foes/foe';
import { marketOf } from '../one/fong';
import { bleeds } from './bled';
import type { Awning } from './brought';
import { limps } from './limp';
import { Smash, type Sold } from './smash';
import { Wreck, type Again } from './wreck';
import { FoeBody } from '../yard/bodies';
import { partsOf } from '../yard/parts';
import { HALL, hallAt, lay } from './wreck-hall';

/** The bodies of the four and the sergeant, and what flies. A body takes a fifth of a second to make, which nobody is to feel when a
 *  guard comes in: so all of them are made as the market opens, one after the other, and wait under its floor until their man is there */
interface Made { readonly crew: readonly FoeBody[]; readonly chief: FoeBody; readonly smash: Smash }
const made = new WeakMap<Game, Promise<Made>>();
export function readies(game: Game): Promise<Made> {
  const had = made.get(game); if (had) return had;
  const one = async (kind: string, role: (typeof CREW)[number]): Promise<FoeBody> => {
    const parts = await partsOf(role);
    // (one a picture, never two in the same one)
    await new Promise<unknown>((r) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(r)); else setTimeout(r); }); const b = new FoeBody({ kind: { id: kind }, id: 0 } as Foe, 'npc', role, parts); b.body.group.position.y = lay(game.marks).y - 60;
    // (the thin cold edge of the light: it changes the shaders, so here and never in the fight)
    (game.light as { edge?: { on(o: object): void } }).edge?.on(b.body.group); game.scene.add(b.body.group); return b;
  };
  const all = (async (): Promise<Made> => {
    bleeds(game.him);
    const crew: FoeBody[] = []; for (const role of CREW.slice(0, HALL.guards.length)) crew.push(await one('baton', role));
    const chief = await one('sergeant', SERGEANT), smash = new Smash(); game.scene.add(smash.group); return { crew, chief, smash };
  })();
  made.set(game, all); return all;
}
/** where he begins after he was beaten */
const again = new WeakMap<Game, Again>();
/** the hall's pillars (look/market/hall.ts), about where he lies */
const PILLARS = [-5, 5, 15].map((z) => ({ x: 4.5, z }));

/** he gets that body */
function wears(game: Game, f: Foe, body: FoeBody): void { Object.assign(body, { foe: f, last: null }); game.wears(f, { group: body.body.group, draw: (dt, him) => body.draw(dt, him, '') }); }

/** what lies on a stall that is not of the mixed fruit most of them sell, by its number */
const SOLD: Readonly<Record<number, Sold>> = { 5: 'greens', 6: 'fish' };

/** The last picture: past his shoulder, clear of the pillar at his back, to the men on the stair. `eye` from where he stands (m) */
const LAST = { eye: { x: -0.4, y: 1.62, z: 1.7 }, yaw: Math.atan2(-0.67, 0.74), pitch: -0.02, fov: 45, comes: 1.5 } as const;

export const wreck: Beat = async ({ game }) => {
  const { fight, cam } = game, [market, { crew, chief, smash }] = await Promise.all([marketOf(game), readies(game)]), worn = new WeakSet<Foe>();
  // (the page counts the seconds before it shows a button)
  const by = lay(game.marks), plan = hallAt(by), from = again.get(game) ?? null, w = new Wreck(game, plan, 0, from), { forty } = market; let men = 0, last = 0, slid = 0;
  // (whoever still lies there after three seconds is told how to get up, until he is up: an offer would come once and go)
  const stays = (): boolean => !!w.offer?.now || (w.part === 'lies' && w.t > 3);
  w.stalls.forEach((q, i) => game.show(`stall ${i + 1}`, q.broken ? 'broken' : 'whole')); for (const r of plan.roofs) game.show(`roof ${r.id}`, from?.roofs.includes(r.id) ? 'down' : 'up'); game.show('grille', 'up');
  limps(game.him); bleeds(game.him).value = 1; forty.gone(); if (!from) market.falls(HALL.lies.at); smash.clear(); cam.yaw = plan.lies.facing + Math.PI; cam.pitch = -0.1; cam.cut();
  w.on((e) => {
    if (e.type === 'boots') { game.sound('boots', e.at); return; }
    if (e.type !== 'breaks') return;
    const { stall: q } = e; game.show(`stall ${w.stalls.indexOf(q) + 1}`, 'broken'); game.sound('stall', q.at); smash.wood(q.at, { x: q.dx, z: q.dz }, q.hx, q.hz, q.yaw, SOLD[w.stalls.indexOf(q) + 1]);
  });
  w.brought.onFell((e) => {
    if (e.how === 'loose') { game.show(`roof ${e.id}`, 'down'); game.sound('grapple_hit', e.at); }
    if (e.how === 'down') { game.sound('sign-fall', e.at); const { at, hz } = (w.brought.get(e.id) as Awning).o; for (const s of [-1, 0, 1]) smash.dust({ x: at.x, y: at.y, z: at.z + s * hz * 0.8 }, 6); }
  });
  // (tools read `rules`)
  return Object.defineProperties({
    tick(): 'on' | 'done' | 'lost' {
      w.tick(game.hand, cam);
      for (const f of fight.foes) if (!worn.has(f)) { worn.add(f); wears(game, f, f === w.boss ? chief : crew[men++ % crew.length]); }
      /* (the crowd is told in the hall's own metres) */ if (w.forty.length) forty.stands(w.forty.map((p) => ({ ...p, x: p.x - by.x, y: p.y - by.y, z: p.z - by.z })));
      return w.ended === 'failed' ? 'lost' : w.ended === 'done' ? 'done' : 'on';
    },
    draw(dt: number) {
      smash.draw(fight.frozen ? 0 : fight.slowed(dt));
      // the men on the stair: the lens turns to them by itself while he leaves it alone, and stands lower and farther off
      // a pillar close before the lens and beside him: the lens goes past it on the other side, and nearer to him
      let near = 0; const s = Math.sin(cam.look.yaw), c = Math.cos(cam.look.yaw);
      for (const p of PILLARS) { const x = p.x + by.x - cam.eye.x, z = p.z + by.z - cam.eye.z, ahead = -x * s - z * c, beside = x * c - z * s; if (ahead > -0.4 && ahead < 4 && Math.abs(beside) < ahead * 0.8 + 1.3) near = Math.sign(beside || 1) * Math.min(1, (4 - ahead) / 1.6); }
      slid += (near - slid) * (1 - Math.exp(-3.5 * dt)); if (!w.shot) { cam.shot.side = -0.95 * slid; cam.shot.boom = 1 - 0.3 * Math.abs(slid); }
      const to = { tilt: 0, boom: 1, rise: 0, side: 0, ...w.shot }; if (w.shot) for (const a of ['tilt', 'boom', 'rise', 'side'] as const) cam.shot[a] += (to[a] - cam.shot[a]) * (1 - Math.exp(-3 * dt));
      if (w.lookFrom !== undefined && cam.handsOff > 0.8) cam.ease(angDiff(cam.yaw, w.lookFrom) * (1 - Math.exp(-2.2 * dt)));
    },
    lens(dt: number): Lens | null {
      if (w.part !== 'pillar') return null; const at = plan.pillar.at;
      // (something solid stands between: then it is a cut, and not a way through a pillar)
      if (!last) { const e = cam.eye, x = at.x + LAST.eye.x - e.x, y = at.y + LAST.eye.y - e.y, z = at.z + LAST.eye.z - e.z, far = Math.hypot(x, y, z); if (far > 0.05 && fight.phys.sweepBall(0.2, e.x, e.y, e.z, x / far, y / far, z / far, far) < far - 0.01) last = 1; }
      last = Math.min(1, last + dt / LAST.comes); const k = last * last * (3 - 2 * last), m = (a: number, b: number): number => a + (b - a) * k;
      return { eye: { x: m(cam.eye.x, at.x + LAST.eye.x), y: m(cam.eye.y, at.y + LAST.eye.y), z: m(cam.eye.z, at.z + LAST.eye.z) }, look: { yaw: cam.look.yaw + angDiff(cam.look.yaw, LAST.yaw) * k, pitch: m(cam.look.pitch, LAST.pitch) }, roll: 0, fov: m(cam.fov, LAST.fov), near: cam.near, hero: true };
    },
    // (what lies on the floor stays there, and so do the forty, till somebody tries again)
    stop() { const at = w.again; if (at && w.ended !== 'done') again.set(game, at); else again.delete(game); w.end(); for (const f of [...fight.foes]) if (!f.gone && (w.ended !== 'done' || f.alive)) fight.remove(f); },
    rules: w,
  }, {
    // (nothing to hook and nobody to cut before he is up; his presses are read all the same)
    hands: { get: () => (w.part === 'lies' ? 'none' : 'all') }, offer: { get: () => (stays() ? null : w.offer) }, prompt: { get: () => (stays() ? w.offer : null) },
  });
};
