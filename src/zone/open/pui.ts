// Pui's fire watch in the Night Market (story-v2/bosses-and-zone.md; their rules: src/foes/bosses/pui.ts): four people in one line, their hose, a canvas that fills with its water, and a stove.
// The fight knows one of them, the one in front; the other three are drawn here where the rules say they stand. A place without his mark has no fire watch.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import crews from '../../../story/crews.json';
import { between } from '../../core/breath';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { puiIn, type Ground, type Place, type Watch } from '../../foes/bosses/pui';
import { PUI_WATCH, watchThing } from '../../foes/bosses/pui-body';
import { FoeBody } from '../../yard/bodies';
import { partsOf } from '../../yard/parts';
import watchPart from '../parts/watch';
import { throwsUntil } from '../thrown';
import { worldBoss } from '../world-boss';
import { PuiThings } from '../../yard/pui-things';

const ID = 'pui', LEVELS = [3, 5] as const, CREWS = crews.pui, ALL = ['pui', 'chung', 'hoi', 'wai'] as const;
/** their ground round his mark, he looking out of it: to his left and right (x), and before him and behind (z), in metres. More of it is to his right: on his left stand the stalls */
export const groundOf = ({ at, facing }: Mark): Ground => {
  const s = Math.sin(facing), c = Math.cos(facing), on = (left: number, ahead: number): Vec => ({ x: at.x + c * left + s * ahead, y: at.y, z: at.z - s * left + c * ahead });
  return { mid: on(-1.7, -0.9), half: [5.6, 3], hose: [on(3.8, -3.5), on(1.6, -2.1), on(-1.2, -2.6), on(-3.8, -0.6), on(-7, -2.8)], canvas: { at: on(-5, 0.1), rope: on(-7.4, 2.2) }, stove: on(3, 1.6) };
};
let parts: Partial<Record<Watch, Awaited<ReturnType<typeof partsOf>>>> = {};
/** their bodies, made before they stand up */ const ahead: Partial<Record<Watch, FoeBody>> = {};
/** one of the three behind: he stands, walks and looks as the rules say, and nobody can hit him there */
function shown(foe: Foe): { is: Foe; at(p: Place, stance: string): void } {
  const pos = { ...foe.pos }, vel = { x: 0, y: 0, z: 0 }, look = { stance: '' }, is = Object.create(foe) as Foe, own = (o: Record<string, unknown>): void => { for (const [k, value] of Object.entries(o)) Object.defineProperty(is, k, { value, writable: true, configurable: true }); };
  own({ pos, vel, facing: foe.facing, act: null, st: 'fight', stT: 9, struck: null, hurtAt: -Infinity, grounded: true, wade: 1, broken: false, line: null, awake: true, mind: { look } });
  return { is, at(p, stance) { Object.assign(pos, p.pos); vel.x = p.vel.x; vel.z = p.vel.z; (is as { facing: number }).facing = p.facing; look.stance = stance; } };
}

export default worldBoss({
  id: ID, name: 'Pui', body: PUI_WATCH.pui, reach: 3.2, near: 34, floor: [7.5, 3], left: { m: 13, s: 4 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  open: (o) => o.visit.quests.behind(CREWS.after),
  last: (o) => (o.visit.file.mine.get(watchPart).how === 'hit' ? 'after-hit' : 'after'),
  rule: 'The one in front hardly feels it. Two taps on his shoulder, and he leaves: hit him then.',
  learns: { bar: 'Parry the bar.', axe: 'Step aside from the axe.', hook: 'Parry the long hook.', nozzle: 'Parry her nozzle.' },
  /* (their bodies too, piece by piece, while he is still on his way: all four made as they stood up held one picture for 80 ms) */
  load: async () => { parts = Object.fromEntries(await Promise.all(ALL.map(async (w) => [w, await partsOf(PUI_WATCH[w], 'npc')]))); for (const w of ALL) ahead[w] ??= await between(FoeBody.making({ kind: { id: 'pui' }, id: 0, gone: true, struck: null } as unknown as Foe, 'npc', { ...PUI_WATCH[w], holds: true }, parts[w])); },
  stands({ o, mark, tries, level, nav, beaten, presses }) {
    const { game, fight, visit } = o, has = (id: string): boolean => visit.won.camps.includes(id), ground = groundOf(mark), things = new PuiThings(ground), group = new THREE.Group(), says = (text: string): void => { o.mmo.note({ type: 'say', text }); }; let on = false, offered = '', told = false;
    const { foe, watch } = puiIn(fight, level, { ...mark.at }, mark.facing, { ground, tries, half: has(CREWS.pump), roof: !has(CREWS.roof), on: (e) => {
      if (e.type === 'tap') game.sound('table_tap', foe.pos); else if (e.type === 'caught') game.sound('jian_hit', foe.chest); else if (e.type === 'aims') game.sound('lever', watch.nozzle); else if (e.type === 'jet') game.sound('wind_rush', watch.nozzle);
      else if (e.type === 'dry') { game.sound('squeal', watch.nozzle); if (!told) { told = true; says('It swells under your foot. Wait, then step off.'); } } else if (e.type === 'burst') { game.sound('water_comes', watch.nozzle); things.bursts(); } else if (e.type === 'full') says('The canvas is full. Cut its rope when they stand under it.');
      else if (e.type === 'cut') { game.sound('grapple_release', ground.canvas.at); game.sound('water_comes', ground.canvas.at); things.falls(); } else if (e.type === 'part') { if (e.part === 2) says('Wai has the hose now. Stand on it, and no water comes.'); else { game.sound('flame_burst', ground.stove); says('A stove has gone over. All four turn their backs on you.'); } }
      else if (e.type === 'beaten') { on = false; presses([]); visit.file.mine.get(watchPart).how = e.how; if (e.how === 'hose') { game.sound('water_comes', ground.stove); } beaten(); }
    } }, { nav });
    // (Hoi, up on the canvas while his ladder man is there; and somebody of the company behind the last stall, for whom this is none of his business)
    const roof = throwsUntil(o, foe, CREWS.roof, { from: (h) => ({ x: h.x + 2, y: h.y + 7, z: h.z + 1.5 }) }), joins = throwsUntil(o, foe, CREWS.joins, { straight: true, from: () => ({ x: ground.stove.x, y: mark.at.y + 1.3, z: ground.stove.z - 1 }) });
    const bodies = Object.fromEntries(ALL.map((w) => { const body = ahead[w]?.takes(foe) ?? new FoeBody(foe, 'npc', { ...PUI_WATCH[w], holds: true }, parts[w]), as = shown(foe); delete ahead[w]; group.add(body.body.group); return [w, { body, as, thing: watchThing(body.body, w), front: true }]; })) as unknown as Record<Watch, { body: FoeBody; as: ReturnType<typeof shown>; thing: THREE.Group; front: boolean }>;
    game.scene.add(things.group); const tip = new THREE.Vector3();
    return {
      foe,
      wears: { group, draw: (dt, him) => { for (const w of ALL) {
        const b = bodies[w], p = watch.place(w), front = !p; if (front !== b.front) { b.front = front; b.body.takes(front ? foe : b.as.is); }
        if (p) b.as.at(p, p.does === 'over' ? 'wet' : p.does === 'taps' ? 'taps' : p.does === 'fire' ? (Math.hypot(p.pos.x - ground.stove.x, p.pos.z - ground.stove.z) < 1.5 ? 'fire' : w) : p.does === 'hose' || p.does === 'aims' || p.does === 'jet' ? 'hose' : watch.open > 0 ? 'wet' : w); b.body.body.group.visible = p?.does !== 'roof'; b.body.draw(dt, him, '');
      } } },
      begins() { on = true; },
      tick(dt) {
        if (!on) return; if (watch.part === 1) joins.tick(dt); else if (watch.part === 2) roof.tick(dt); const it = watch.offer(); if ((it ?? '') === offered) return; offered = it ?? '';
        presses(it === 'canvas' ? [{ id: 'canvas', at: ground.canvas.rope, reach: 1.6, word: 'Cut the rope', press: () => { watch.does('canvas'); offered = '-'; } }] : it === 'hose' ? [{ id: 'hose', at: watch.nozzle, reach: 2, word: 'Take the end of the hose', press: () => { watch.does('hose'); offered = '-'; } }] : []);
      },
      draw(dt) { const wai = bodies.wai; let at: Vec | null = null; if (watch.place('wai') && watch.part === 2) { wai.thing.updateWorldMatrix(true, false); tip.set(0, 0.3, 0).applyMatrix4(wai.thing.matrixWorld); at = tip; } things.draw(dt, watch, at); joins.draw(dt); roof.draw(dt); },
      count: () => (watch.part === 3 ? 'The stove burns' : watch.part === 2 ? (watch.stands ? 'No water comes' : watch.water >= 1 ? 'The canvas is full' : null) : null),
      end() { on = false; joins.end(); roof.end(); things.end(); },
    };
  },
});
