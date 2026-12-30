import type { Vec } from '../../src/core/hook';
import type { Found, TileNav } from '../../src/ways/nav';

// Match the arrow's first request (open/road.ts) and the work in a tick
// (ways/wide.ts). A synchronous search for a nearby enemy stops at 20,000
// floors, short of several public stairs. The arrow looks for a walk first.
export function streetWay(nav: TileNav, from: Vec, to: Vec): Found {
  const answer: { path?: Found } = {};
  nav.ask(from, to, path => { answer.path = path; }, true, 200_000);
  for (let tick = 0; tick <= 250 && answer.path === undefined; tick++) nav.work(800);
  if (answer.path === undefined) throw new Error('The walking request never completed');
  return answer.path;
}
