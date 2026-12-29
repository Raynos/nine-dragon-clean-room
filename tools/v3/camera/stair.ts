// Two flights, a low lintel and a landing, walked by the real capsule.
// This staged pass records every picture. walk.mjs separately checks
// the renderer, the current input bindings and the live camera.
import { SpringCamera } from '../../../src/actors/camera';
import type { Vec } from '../../../src/core/hook';
import type { Place } from '../../../src/core/place';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD } from '../../../src/core/physics';
import { STAIR_X } from '../../../src/districts/first-station/where';
import { M } from '../../../src/metrics';
import { FallCam } from '../../../src/move/fall-cam';
import { Hands } from '../../../tests/move/hands';
import { Watch } from '../../../tests/steady/watch';

const MASK = G_WORLD | G_PLATFORM | G_SHELL | G_VEIL;
const xyz = ({ x, y, z }: Vec) => [x, y, z].map(n => +n.toFixed(4));
export function stairs(place: Place, aspect: number, hz: number, offset: number) {
  const { phys } = place, cam = new SpringCamera(phys), watch = new Watch(cam);
  const h = new Hands(place, { x: STAIR_X + offset, y: 7.25, z: 4.5 }, undefined, 0);
  const { hero } = h, fall = new FallCam(hero, cam), dt = 1 / hz;
  cam.yaw = Math.PI; cam.pitch = -.1;
  const points = (feet: Vec, up: number) => {
    const p = { ...feet, y: feet.y + up };
    const { yaw, pitch } = cam.look;
    const x = p.x - cam.eye.x, y = p.y - cam.eye.y, z = p.z - cam.eye.z;
    const across = x * Math.cos(yaw) - z * Math.sin(yaw), along = -x * Math.sin(yaw) - z * Math.cos(yaw);
    const high = y * Math.cos(pitch) - along * Math.sin(pitch), depth = along * Math.cos(pitch) + y * Math.sin(pitch);
    const half = depth * Math.tan(cam.fov * Math.PI / 360);
    const visible = depth > cam.near && Math.abs(high) < half && Math.abs(across) < half * aspect;
    const origin = cam.begins(p), d = Math.hypot(p.x - origin.x, p.y - origin.y, p.z - origin.z);
    const hidden = d > M.bodyRadius && !!phys.cast(origin.x, origin.y, origin.z,
      (p.x - origin.x) / d, (p.y - origin.y) / d, (p.z - origin.z) / d, d - M.bodyRadius, MASK);
    return { visible, hidden, y: high / half };
  };
  const rows = [];
  let up = false, turned = 0, back = false;
  try {
    for (let frame = 0; frame < 16 * hz; frame++) {
      const feet = hero.pos;
      if (!up && feet.z > 29) up = true;
      if (up && !back && feet.z < 5) back = true;
      const turn = up && turned < hz;
      if (turn) { cam.turn(Math.PI / hz, 0); turned++; }
      h.look.yaw = cam.yaw; h.look.pitch = cam.pitch;
      h.stick(0, turn || back ? 0 : up ? -1 : 1);
      for (let tick = 0; tick < Math.round(dt / M.tick); tick++) h.tick();
      fall.update(dt, aspect);
      cam.update(dt, feet, aspect, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, fall.steers(h.pad.move));
      fall.over();
      watch.see(dt, cam.hub, turn ? 'turn' : up ? 'down' : 'up', phys);
      const side = (cam.shoulder.x - cam.hub.x) * Math.cos(cam.yaw) - (cam.shoulder.z - cam.hub.z) * Math.sin(cam.yaw);
      const head = points(feet, 1.6), chest = points(feet, 1.2), sole = points(feet, .04);
      rows.push({ frame, leg: turn ? 'turn' : up ? 'down' : 'up', feet: xyz(feet), grounded: hero.grounded,
        eye: xyz(cam.eye), yaw: cam.look.yaw, pitch: cam.look.pitch, hub: xyz(cam.hub), shoulder: xyz(cam.shoulder),
        arm: cam.arm, wanted: cam.boom(aspect), side, behind: cam.behind, near: cam.near,
        contact: phys.holds(M.lensRadius - .005, cam.shoulder, MASK),
        drawn: cam.heroShown, sees: cam.sees(feet, aspect), head, chest, sole });
      if (hero.dead || (back && hero.grounded && Math.hypot(hero.vel.x, hero.vel.z) < .01)) break;
    }
    const summary = { aspect, hz, offset, up, back, dead: hero.dead, frames: rows.length, cuts: watch.cuts, through: watch.through,
      inside: watch.inside, contact: rows.filter(p => p.contact).length, outOfFrame: rows.filter(p => !p.head.visible || !p.chest.visible).length,
      blocked: rows.filter(p => p.head.hidden || p.chest.hidden).length, absent: rows.filter(p => !p.drawn).length,
      onFloor: rows.filter(p => p.grounded).length, feetSeen: rows.filter(p => p.grounded && !p.sole.hidden && p.sole.visible).length };
    return { summary, rows };
  } finally { h.remove(); }
}
