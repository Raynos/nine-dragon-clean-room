// Mission 1, three of its beats (pages/one/README.md): out of the car through its hatch, over to the other car, and back in time.
import { Sprite, SpriteNodeMaterial } from 'three/webgpu';
import type { Beat, Playing } from '../../pages/one/types';
import type { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { brakeGuard } from '../foes/m1';
import { HANDLE, twoCars } from './gap';
import { hookPicture } from './sight';

/** a button at a thing: the page asks once a tick, shows it, and calls `press` when he does */
export interface Use { at: Vec; word: string; press(): void }
/** the lens looks from the other car to his own */
const HOME = Math.PI / 2;
type Move = Playing & { use?(): Use | null };

/** The lens comes round to `to` by itself, as long as he leaves it alone and stands: whoever turns it, or walks, has it at once and for good */
function comes(cam: SpringCamera, to: number, still: () => boolean): (dt: number) => void {
  let last = cam.yaw, on = true;
  return (dt) => {
    const d = angDiff(cam.yaw, to); if (!on || Math.abs(angDiff(last, cam.yaw)) > 0.02 || !still() || Math.abs(d) < 0.02) { on = false; return; }
    last = cam.yaw += d * (1 - Math.exp(-5 * dt));
  };
}

/** From his seat: a jump, another in the air, the edge, and up. Done when he stands on the roof; the hatch is shut then, and holds him */
export const hatch: Beat = ({ game, fresh }): Move => {
  const { hero } = game, deck = game.deck!; let stood = 0;
  if (fresh) { deck.ride.lidKept = false; game.put('seat'); }
  return {
    hands: 'walk',
    tick(dt) { stood = hero.grounded && deck.on(hero.pos) ? stood + dt : 0; if (stood < 0.2) return 'on'; deck.ride.lidKept = true; return 'done'; },
    stop() { /* nothing of it stays behind */ },
  };
};

/** Over to the lamp of the other car, a hard landing, the man at the brake; done when the handle goes over */
export const gap: Beat = ({ game, fresh }): Move => {
  const two = twoCars(game), { hero, fight } = game; let pulled = false, called = false, turn: ((dt: number) => void) | null = null, t = 0;
  // (the man at the brake is beaten: where the handle is, to be seen from anywhere on that roof)
  let mark: Sprite | null = null;
  two.sends = (at, facing) => brakeGuard(game, two.far, at, facing);
  if (fresh) { two.set(); game.put('roof'); } else two.brake(); // (does nothing if the line has stopped already)
  two.on = (e) => { if (e === 'handle') { pulled = true; turn = comes(game.cam, HOME, () => Math.hypot(hero.vel.x, hero.vel.z) < 1.5); } if (e === 'over') { game.sound('land-hard', hero.pos); game.cam.shake(0.5); } };
  return {
    use: () => { const at = two.prompt; return at && { at: { ...at, y: at.y + HANDLE.high }, word: 'Pull', press: () => { two.use(); } }; },
    tick(dt) {
      two.tick(); turn?.(dt);
      // ("Come on, then!", as soon as the plank is gone and there is nobody left to do it for him)
      if (!called && two.state === 'stands' && !two.plank) { called = true; game.cue('brake-guard'); }
      // (over the edge he only falls, and is put back on the roof)
      if (fight.fighter.down && !hero.dead) return 'lost';
      return pulled && two.state === 'apart' ? 'done' : 'on';
    },
    draw(dt) {
      const shows = two.state === 'stands' && two.guardDown && two.over && !pulled; t += dt; if (mark) mark.visible = shows; if (!shows) return;
      if (!mark) { mark = new Sprite(new SpriteNodeMaterial({ map: hookPicture(), color: 0xffc46b, transparent: true, depthTest: false, depthWrite: false, fog: false })); mark.renderOrder = 19; game.scene.add(mark); }
      const p = two.far.point(HANDLE.x, HANDLE.z), d = Math.hypot(p.x - game.cam.eye.x, p.z - game.cam.eye.z); mark.position.set(p.x, p.y + HANDLE.high, p.z); mark.scale.setScalar(Math.max(0.34, d * 0.05) * (1 + 0.12 * Math.sin(t * 5)));
    },
    stop() { two.on = null; if (mark) { mark.removeFromParent(); mark.material.map?.dispose(); mark.material.dispose(); } },
  };
};

/** The cars run apart: back with the hook, or, too late, hard against the end of his own car. Done when he stands on its roof */
export const over: Beat = ({ game, fresh }): Move => {
  const two = twoCars(game), { hero, fight } = game, turn = comes(game.cam, HOME, () => Math.hypot(hero.vel.x, hero.vel.z) < 1.5); let home = false;
  if (fresh) { two.set(true); game.put({ at: two.far.point(HANDLE.x, HANDLE.z - 1), facing: -Math.PI / 2 }); }
  two.on = (e) => { if (e === 'home') home = true; if (e === 'slammed') { game.sound('land-hard', hero.pos); game.cam.shake(0.8); } };
  return {
    tick(dt) { two.tick(); turn(dt); return fight.fighter.down || hero.dead ? 'lost' : home ? 'done' : 'on'; },
    stop() { two.on = null; },
  };
};
