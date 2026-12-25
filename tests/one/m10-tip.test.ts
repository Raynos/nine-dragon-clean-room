// Zhen as a wall, played to its end on a bare floor: whoever cuts at her guard is told what to do, whoever goes about it well never is, and it goes with the cut that lands.
import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Game, Playing } from '../../pages/one/types';
import { M } from '../../src/metrics';
import type { OneOnOne } from '../../src/duel/one';
import { MARKS } from '../../src/one/m10/gate';
import { wall } from '../../src/one/m10/sister';
import { PastHer, TOLD } from '../../src/one/m10/tip';
import { GATE_YARD } from '../../src/one/m10/where';
import type { Works } from '../../src/one/m10/works';
import { AtDoor } from '../../src/one/m3/where';
import { WeakCuts } from '../../src/play/weak-cuts';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { GridNav } from '../../src/foes/nav';
import { box as floor, rig } from '../bot';
import { Ring } from '../combat/ring';
import { sister, type Hands } from './m10-player';

type How = 'knows' | 'cuts' | 'stands';
async function yard(how: How | 'told', secs: number, seed = 3) {
  const { at, out } = GATE_YARD, place = await rig([floor(at.x, at.y - 0.5, at.z, 28, 0.5, 28)]), nav = new GridNav(place.phys, { min: { x: at.x - 27, y: at.y - 2, z: at.z - 27 }, max: { x: at.x + 27, y: at.y + 8, z: at.z + 27 } }), r = new Ring(new Fight({ level: 12, seed, place, nav, hero: new Mover(place, GATE_YARD.to(0, 0.05, 9)) })), { fight, hero, fighter, hand, look } = r, box = new WeakCuts(fight), nothing = (): void => { /* no picture here */ };
  const city = { fight, hero, hand, scene: new Scene(), extras: new Set(), light: {}, him: undefined, camera: { position: { x: 0, y: 0, z: 0 } }, line: null, put: (m: { at: typeof at; facing: number }) => { hero.teleport(m.at, m.facing); }, sound: nothing, says: () => nothing, wears: nothing } as unknown as Game;
  const { game } = new AtDoor(city, GATE_YARD, MARKS, { id: 'gate' }), p = await (wall as Beat)({ game, fresh: true, tries: 0 } as never) as Playing & { fight: { one: OneOnOne; works: Works } }, { one, works } = p.fight; works.works(true); works.her = () => GATE_YARD.from(one.foe.pos); one.foe.wake(); let t = 0, was: string | null = null; const said: { t: number; say: string }[] = [], lands: number[] = [];
  fight.on((e) => { if (e.type === 'hit' && !e.hit.blocked) { lands.push(t); } });
  const seen = { rng: null, hand, fight, get t() { return t; }, hero: { get pos() { return GATE_YARD.from(hero.pos); } }, look: { get yaw() { return look.yaw - out; }, set yaw(v: number) { look.yaw = v + out; }, pitch: 0 } } as unknown as Hands, foe = { get pos() { return GATE_YARD.from(one.foe.pos); }, get facing() { return one.foe.facing - out; }, get act() { return one.foe.act; } }, plays = sister(seen, { foe: foe as never, her: one.her, yard: works.yard, part: 'wall', offer: () => false });
  let end = 'on'; for (; t < secs && end === 'on'; t += M.tick) {
    fighter.hp = fighter.maxHp; const me = GATE_YARD.from(hero.pos), h = foe.pos, knows = how === 'knows' || (how === 'told' && said.length > 0);
    if (knows) plays(); else { look.yaw = Math.atan2(me.x - h.x, me.z - h.z) + out; hand.move.x = 0; hand.move.y = how === 'stands' || Math.hypot(me.x - h.x, me.z - h.z) < 1.7 ? 0 : 1; if (how !== 'stands' && Math.round(t / M.tick) % 45 === 0) hand.tap('attack'); }
    hand.now += M.tick; fight.tick(hand, look); works.tick(); box.tick(M.tick); end = p.tick(M.tick) as string; const now = box.now; if (now && now.say !== was) said.push({ t, say: now.say }); was = now?.say ?? null; if (now) expect(now.way).toBe('attack');
  }
  const last = box.now; p.stop(); works.works(false); return { said, lands, end, last, box, t };
}
it('says nothing to whoever goes about it well', async () => { const r = await yard('knows', 120); expect(r.end).toBe('done'); expect(r.said).toEqual([]); /* (one from behind the roller, one round the tail of the first pump. She used to look round before he was across, at every pump: 348 s in a rehearsal) */ expect(r.lands).toHaveLength(2); expect(r.t).toBeLessThan(40); }, 30000);
it('tells whoever cuts at her guard, and the first time names the roller', async () => { const r = await yard('cuts', 20); expect(r.said[0]?.say).toBe('Hide behind the roller, then strike from her left'); expect(r.said[0]!.t).toBeLessThan(TOLD.secs); expect(r.last).not.toBeNull(); expect(r.box.now, 'and takes it along when it ends').toBeNull(); }, 30000);
it('tells whoever only stands there, after a quarter of a minute', async () => { const r = await yard('stands', 20); expect(r.said[0]?.t).toBeGreaterThan(TOLD.secs - 0.2); expect(r.said[0]?.t).toBeLessThan(TOLD.secs + 0.5); }, 30000);
it('goes with the cut that lands, and he who does as it says is through', async () => { const r = await yard('told', 150); expect(r.said.length).toBeGreaterThan(0); expect(r.lands.length).toBeGreaterThan(1); expect(r.end).toBe('done'); expect(r.last).toBeNull(); }, 30000);
it('counts no time while there is nothing to hide behind, and starts again after a cut', () => {
  const p = new PastHer(); expect(p.tick(60, false, false)).toBeNull(); expect(p.tick(TOLD.secs - 1, false, true)).toBeNull(); expect(p.tick(1, false, true)?.say).toMatch(/the pump/); expect(p.tick(1, false, false)?.say).toMatch(/next pump/); p.through(); expect(p.tick(1, true, false)).toBeNull(); p.met(); expect(p.tick(0, true, false)).toBeNull(); p.met(); expect(p.tick(0, true, false)?.say).toMatch(/roller/);
});
