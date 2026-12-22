// A clip as a strip of pictures: the same body, ten moments of it side by side, from the side, from in front and from over
// his shoulder. For a person to look at: a number cannot say that a cut looks right.
//   ?strip=cut               one clip, or several: cut,back,thrust (each goes on from the last, as they are fought)
//   ?at=0,0.3,0.5,1,1.5,2    the moments, as phases     ?views=side,front,play     ?gap=1.7 how far off the man stands
import { COURIER_OUTFIT } from '../hero/garments';
import { GANG } from '../hero/gang';
import { create } from '../hero/hero';
import type { HeroState } from '../hero/state';
import { BLOWS, type BlowName } from '../hero/anim/blows';
import { M } from '../metrics';
import { TIMES } from './times';
import type { Stage } from './stage';

const VIEWS: Record<string, { eye: [number, number, number]; to: [number, number, number]; fov: number }> = {
  side: { eye: [-6, 1.3, 0.75], to: [0, 1.05, 0.75], fov: 25 }, left: { eye: [6, 1.3, 0.75], to: [0, 1.05, 0.75], fov: 25 },
  front: { eye: [2.2, 1.7, 5.6], to: [0, 1.05, 0.3], fov: 25 }, play: { eye: [-0.75, 2.05, -3.5], to: [-0.1, 1.15, 1.2], fov: 50 }, top: { eye: [0, 6, 0.6], to: [0, 0, 0.61], fov: 36 },
};

export async function strip(stage: Stage, q: URLSearchParams, out: HTMLElement): Promise<void> {
  const names = (q.get('strip') || 'cut').split(',') as BlowName[], views = (q.get('views') ?? 'side,front,play').split(',');
  const at = (q.get('at') ?? '0.25,0.5,0.75,0.9,1,1.25,1.6,2,2.5,3').split(',').map(Number), gap = Number(q.get('gap') ?? 1.75);
  const W = Number(q.get('w') ?? 260), H = Number(q.get('h') ?? 300);
  const hero = create({}, 1, 'hero', { outfit: COURIER_OUTFIT }), role = GANG.cleaver_boy[0], man = create(role.params, role.seed, 'npc', { outfit: role.outfit });
  stage.scene.add(hero.group, man.group);
  if (q.get('man') === '0') man.group.visible = false;
  stage.size(W, H, 2);
  const sheet = document.createElement('canvas'), pen = sheet.getContext('2d')!;
  sheet.width = W * 2 * at.length; sheet.height = H * 2 * views.length * names.length;
  sheet.style.width = '100%'; out.append(sheet);
  const st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true };
  const foe: HeroState = { pos: { x: 0, y: 0, z: gap }, facing: Math.PI, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true };
  for (let i = 0; i < 90; i++) { hero.update(M.tick, st); man.update(M.tick, foe); }
  for (const [row, name] of names.entries()) {
    if (!BLOWS[name]) throw new Error('no such clip: ' + name);
    // (each part at its own pace, in ticks a quarter as long, so that a picture is of the moment asked for)
    const T = TIMES[name], dt = M.tick / 4;
    let u = 0, next = 0;
    const walk = () => { const [wind, active, rest] = T; u += dt / (u < 1 ? wind : u < 2 ? active : rest); };
    while (next < at.length) {
      while (u < at[next] - 1e-6) { walk(); st.clip = { name, u: Math.min(u, at[next]) }; hero.update(dt, st); man.update(dt, foe); }
      // (a skeleton goes to the card once a browser's frame, however often it is drawn in it)
      await new Promise(requestAnimationFrame);
      views.forEach((v, k) => {
        const c = VIEWS[v];
        stage.camera.position.set(...c.eye); stage.camera.fov = c.fov; stage.camera.lookAt(...c.to); stage.camera.updateProjectionMatrix();
        stage.draw();
        const x = next * W * 2, y = (row * views.length + k) * H * 2;
        pen.drawImage(stage.canvas, x, y, W * 2, H * 2);
        pen.font = '22px system-ui'; pen.fillStyle = Math.abs(at[next] - 1) < 1e-6 ? '#ff9d6c' : '#e9e4da';
        pen.fillText(`${name} ${at[next]}`, x + 10, y + 26);
      });
      next++;
    }
  }
}
