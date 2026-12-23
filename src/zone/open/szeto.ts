// Szeto on her gantry (story-v2/bosses-and-zone.md; her rules: src/foes/bosses/szeto.ts). A place without her mark has no Szeto: she stands beside her forge and
// looks up the deck. The forge, the deck and the beams over it lie as her mark says; the light of what she throws is the district's (szeto-view.ts, glowsOf).
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { SZETO_HEAD_BODY, szetoThings } from '../../foes/bosses/szeto-body';
import { szetoIn } from '../../foes/bosses/szeto';
import { RivetView } from '../../foes/bosses/szeto-view';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import type { Mark } from '../../../pages/one/types';
import { worldBoss } from '../world-boss';

const ID = 'szeto', LEVELS = [14, 16] as const, GONE = 60;
/** m from her mark: the fire behind her; the beams, every 4 m from just behind her on, 3.9 m over the deck, and where on each she stands */
const FIRE = -1.7, BEAMS = { from: -1, every: 4, many: 6, high: 3.9, aside: 1.1 } as const;
/** he has gone through a gap: so far under the deck (m), and then so long in the net (s) before he is up again; and what it costs of his health */
const NET = { under: 1.2, secs: 0.7, costs: 0.06 } as const;
/** what lies round her mark: the fire, and where she stands in the steel */
export function placeOf({ at, facing }: Mark): { forge: Vec; beams: Vec[]; ahead(m: number, aside?: number, up?: number): Vec } {
  const s = Math.sin(facing), c = Math.cos(facing), ahead = (m: number, aside = 0, up = 0): Vec => ({ x: at.x + s * m + c * aside, y: at.y - 0.05 + up, z: at.z + c * m - s * aside });
  return { forge: ahead(FIRE), ahead, beams: Array.from({ length: BEAMS.many }, (_, i) => ahead(BEAMS.from + i * BEAMS.every, i % 2 ? -BEAMS.aside : BEAMS.aside, BEAMS.high)) };
}
const views = new WeakMap<object, { view: RivetView; rivets: Parameters<RivetView['draw']>[1]; fire: number }>();
export default worldBoss({
  learns: { rivet: 'One dot goes up and drops back a little: that is the throw. Slide out of its line.', high: 'Turn the high rivet aside with the blade; it flies where you lean.', low: 'Jump the rivet at your feet.', dark: 'Parry what comes out of the steel, leaning to where you heard her boots.', tongs: 'Close to her come the tongs: parry them, then cut.' },
  id: ID, name: 'Szeto', closed: true, body: SZETO_HEAD_BODY, reach: 3, greets: true, floor: [24, 0.9], near: 45, left: { m: 34, s: 4 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  // her fire burns there with or without her: it has never been out
  ground(o, mark) {
    const has = { view: new RivetView(o.game.scene, placeOf(mark).forge), rivets: [] as Parameters<RivetView['draw']>[1], fire: 1 }; views.set(o, has); o.game.scene.add(has.view.group);
    return { draw: (dt) => { if ((has.view.group.visible = o.near(mark.at, GONE))) has.view.draw(dt, has.rivets, has.fire); }, end: () => { views.delete(o); has.view.end(); } };
  },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const { game, fight } = o, { hero, fighter } = fight, place = placeOf(mark), has = views.get(o)!, deck = mark.at.y - 0.05; let below = 0, safe: Vec = { ...hero.pos }, on = false;
    /** the way his stick points in the world */
    const lean = (): number | null => { const { move } = game.hand; if (Math.hypot(move.x, move.y) < 0.3) return null; const s = Math.sin(fight.look.yaw), c = Math.cos(fight.look.yaw); return Math.atan2(c * move.x - s * move.y, -s * move.x - c * move.y); };
    const { foe, szeto } = szetoIn(fight, level, { ...mark.at }, mark.facing, { forge: place.forge, beams: place.beams, tries, lean, on: (e) => {
      if (e.type === 'dot') game.sound('tell_mark', foe.pos); else if (e.type === 'throws') game.sound('jian_swing', foe.pos); else if (e.type === 'falls') game.sound('hit_metal', e.at); else if (e.type === 'sent') game.sound(e.found ? 'crit' : 'clang', e.at);
      else if (e.type === 'boots') game.sound('step_metal', e.at); else if (e.type === 'up') game.sound('step_metal', foe.pos); else if (e.type === 'down') game.sound('land_heavy', e.at); else if (e.type === 'lid') { game.sound('clang', place.forge); has.fire = 0; } else if (e.type === 'beaten') { has.fire = 1; beaten(); }
    } }, { nav });
    has.rivets = szeto.rivets; has.fire = 1; const body = new FoeBody(foe, 'npc', { ...SZETO_HEAD_BODY, holds: true }, parts), group = new THREE.Group(), things = szetoThings(body.body); group.add(body.body.group); void headed(body.body, ID);
    return {
      // (the rivet in the tongs is the one that flies: the view draws it from the moment it is up)
      foe, wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); things.rivet.visible = !szeto.rivets.some((r) => r.how === 'hand' || r.how === 'flies'); things.heat(szeto.round === 3 ? 0.15 : 1); } },
      begins() { on = true; },
      tick(dt) {
        if (!on || !fighter.alive) return; const { pos } = hero; if (hero.grounded && Math.abs(pos.y - deck) < 0.4) { safe = { ...pos }; below = 0; return; }
        if (pos.y > deck - NET.under || (below += dt) < NET.secs) return;
        // out of the net, to where he last stood, and a step back from the hole
        const h = nav.nearest(safe, 2.5) ?? place.ahead(12); below = 0; hero.teleport({ x: h.x, y: h.y, z: h.z }); fighter.hp = Math.max(1, fighter.hp - fighter.maxHp * NET.costs); game.sound('cloth', h);
      },
      end() { has.rivets = []; has.fire = 1; },
    };
  },
});
