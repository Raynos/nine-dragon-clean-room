import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { Bot } from '../bot';

export function step(agent: Bot, to: Vec, tolerance = .155): void {
  const p = agent.hero.pos;
  for (let k = 0; k < 8 / M.tick; k++) {
    const x = to.x - p.x, z = to.z - p.z, d = Math.hypot(x, z);
    if (d < tolerance) {
      agent.stick(0, 0); agent.run(.21);
      if (!agent.hero.grounded || Math.abs(p.y - to.y) > .29) throw new Error('No landing ' + JSON.stringify(p));
      return;
    }
    const gain = Math.min(.62 / d, 1.18);
    agent.stick(x * gain, z * gain);
    agent.tick();
  }
  throw new Error('Blocked at ' + JSON.stringify(p) + ' going to ' + JSON.stringify(to));
}
