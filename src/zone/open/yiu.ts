// Mrs Yiu on her platform in the lift's column (story-v2/bosses-and-zone.md; her rules: src/foes/bosses/yiu.ts). The chains, her lever and the counterweight
// are there with or without her. A place without her mark has no Mrs Yiu: she stands at the lever, and before her lies the platform.
import { Vector3 } from 'three/webgpu';
import crews from '../../../story/crews.json';
import { grips } from '../../foes/bosses/grips';
import { YIU_BODY, yiuThings } from '../../foes/bosses/yiu-body';
import { YiuRig, type RigState } from '../../foes/bosses/yiu-rig';
import { yiuIn, type Yiu } from '../../foes/bosses/yiu';
import { Ropes } from '../../foes/bosses/tsang';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import { throwsUntil } from '../thrown';
import { worldBoss } from '../world-boss';

const ID = 'yiu', LEVELS = [5, 7] as const;
/** from her lever to the middle of the platform; half of it, inside the chains; where on her side of it one comes in (m; the lever itself stands at her left hand) */
const PLACE = { ahead: 2.7, half: 3.75, gate: [0, 2.4] } as const, GONE = 70;
/** m before her: there she has the grip (yiu_lever) */
const REACH = 0.11;
/** the rig as it stands when nobody moves it */
const STILL: RigState = { chains: 0.3, passing: -1 };
const rigs = new WeakMap<object, { rig: YiuRig; of: Yiu | null }>();
export default worldBoss({
  // (she is slight, and there is nobody else to look out for)
  shot: { boom: 0.8, rise: -0.12 },
  id: ID, name: 'Mrs Yiu', body: YIU_BODY, reach: 3, greets: true, floor: [7, 1.1], ring: 7.6, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: 'Chains slack: the floor falls, and your blows bounce off. Chains tight: strike.',
  learns: { hook: 'Turn her hook aside with the blade, then cut while the floor is heavy.', butt: 'She drives the butt of the hook at whoever stands too close: dodge it.', weight: 'When the cable squeals, get away from the open side.', brake: 'While the platform falls, hold the parry until the brake bites.' },
  ground(o, { at, facing }) {
    // (the platform's own +x is the open side, to her right as she looks along it; its -z is the side one comes from)
    const rig = new YiuRig({ x: -0.52, z: PLACE.ahead - REACH }, PLACE.gate), has = { rig, of: null as Yiu | null }; rigs.set(o, has); rig.group.position.set(at.x + Math.sin(facing) * PLACE.ahead, at.y, at.z + Math.cos(facing) * PLACE.ahead); rig.group.rotation.y = facing + Math.PI; o.game.scene.add(rig.group); o.game.light.edge?.on(rig.group);
    return { draw: (dt) => { if ((rig.group.visible = o.near(at, GONE))) rig.draw(dt, has.of ?? STILL, o.game.camera.position); }, end: () => { rigs.delete(o); rig.end(); } };
  },
  stands({ o, mark: { at, facing }, tries, level, parts, nav, beaten }) {
    const { game, fight, input } = o, middle = { x: at.x + Math.sin(facing) * PLACE.ahead, y: at.y, z: at.z + Math.cos(facing) * PLACE.ahead }, yaw = facing + Math.PI, has = rigs.get(o)!; let ropes = new Ropes(fight.phys, middle, yaw, PLACE.half); ropes.end();
    const side = (): { x: number; y: number; z: number } => { const p = ropes.world(PLACE.half, 0); return { x: p.x, y: middle.y + 1, z: p.z }; };
    const { foe, yiu } = yiuIn(fight, level, { ...at }, facing, { ropes, tries, swims: o.visit.won.camps.includes(crews.yiu.pool), lever: { x: 0, z: PLACE.ahead }, knees: () => input.heldFor('parry'), on: (e) => {
      if (e.type === 'lever') game.sound('lever', at); else if (e.type === 'light') game.sound('rattle', middle); else if (e.type === 'falls') { game.sound('lever', at); game.sound('wind_rush', middle); }
      else if (e.type === 'heavy') { has.rig.jolt(); game.sound('clang', middle); game.cam.shake(0.3); } else if (e.type === 'comes') game.sound('squeal', side()); else if (e.type === 'passes') { game.sound('wind_rush', side()); game.cam.shake(0.35); }
      else if (e.type === 'brake') { has.rig.jolt(); game.sound('car-stop', middle); game.cam.shake(0.6); } else if (e.type === 'beaten') { ropes.end(); beaten(); }
    } }, { nav });
    // (from the ring above, off to one side)
    const above = throwsUntil(o, foe, crews.yiu.above, { from: (h) => ({ x: h.x + 2.5, y: h.y + 9, z: h.z + 1.5 }) });
    has.of = yiu; const body = new FoeBody(foe, 'npc', { ...YIU_BODY, holds: true }, parts), palm = new Vector3(), along = new Vector3(); yiuThings(body.body); void headed(body.body, ID);
    // (her hands go to the lever and leave it; while the floor is heavy the other one takes it over the first, where it is nearer to her. Once she is beaten that one has her hook again)
    let on = 0, both = 0; const holds = (dt: number): void => {
      const k = Math.min(1, dt * 9); on += ((yiu.held ? 1 : 0) - on) * k; both += ((yiu.held && yiu.chains > 0 && yiu.look.stance !== 'done' ? 1 : 0) - both) * k;
      if (on > 0.02) { has.rig.grip(palm, along, -0.05 * both); grips(body.body, 'L', palm, along, on); } if (both > 0.02) { has.rig.grip(palm, along, 0.06); grips(body.body, 'R', palm, along, both); }
    };
    return {
      foe, wears: { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); holds(dt); } },
      // (the gate shuts behind him: from now on nobody goes over the side)
      begins() { ropes.end(); ropes = new Ropes(fight.phys, middle, yaw, PLACE.half); (yiu.o as { ropes: Ropes }).ropes = ropes; const { hero } = fight, back = ropes.keeps(hero.pos); if (back) hero.teleport(back); },
      tick(dt) { above.tick(dt); }, draw(dt) { above.draw(dt); },
      end() { above.end(); ropes.end(); if (has.of === yiu) has.of = null; },
    };
  },
});
