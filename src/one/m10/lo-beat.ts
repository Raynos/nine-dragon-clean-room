// The fight with Master Lo as a beat of the tenth mission: rules in lo.ts, how she looks in lo-view.ts, how she comes and ends in staged.ts. The room thinks in its own metres;
// her fight, and all that is drawn of it, are the city's (`city`).
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import { GridNav } from '../../foes/nav';
import { HazardView } from '../../kit/hazard-view';
import { LessBody } from '../../kit/less-body';
import type { Todo } from '../../mmo/page';
import type { HeroBody } from '../../yard/bodies';
import { LoFight } from './lo';
import { LoBody } from './lo-view';
import { GOOD, THERE, WALKS } from './room';
import { Ends, Enters, smith } from './staged';

/** Hers. She is a head smaller than the picture of him: his lens stands a little higher and to the side, so that he never hides her blade */
export const lo = (city: Game): Beat => ({ game, fresh, tries }) => {
  if (fresh || !tries) game.put('fight'); smith(game).away(); const { him, scene } = city; let over = 0, body: LoBody | null = null;
  const before = new Set(scene.children), fight = new LoFight(city.fight, { ...THERE, nav: new GridNav(city.fight.phys, WALKS), tries, level: city.fight.fighter.level, on: (e) => body?.hears(e) }); const lady = (body = new LoBody(fight, city)); city.wears(fight.foe as Foe, lady);
  const plates = new HazardView(fight.floor, scene, city.fight, { heat: 0.55 }), seen: Extra = { draw: (dt) => plates.draw(dt, city.hero.pos, city.camera), stop() { /* the beat takes it away */ } }; city.extras.add(seen);
  const update = Object.hasOwn(him, 'update') ? him.update : null; new LessBody({ body: him, edge: () => null } as unknown as HeroBody, fight.less, scene); const more = scene.children.filter((o) => !before.has(o) && o !== lady.group);
  let comes = tries ? null : new Enters(game, fight), ends: Ends | null = null;
  const playing: Playing & { readonly todo: Todo | null } = {
    get shot() { return game.camera.aspect < 1 ? { tilt: 0.1, rise: 0.5 } : { rise: 0.25, tilt: 0.05 }; },
    duel: true, get hands() { return comes || ends ? 'none' as const : 'all' as const; }, skip() { if (comes) { comes.over(); comes = null; } else if (ends) ends.t = 9; }, lens: () => comes?.lens() ?? ends?.lens() ?? null,
    get prompt() { return comes || ends ? null : fight.offer; }, get todo() { return null; }, draw() { ends?.draw(); },
    tick(dt) {
      if (comes) { fight.floor.tick(dt, []); if (comes.tick(dt)) { comes.over(); comes = null; } return 'on'; }
      if (fight.state === 'on') { fight.tick(); return 'on'; } if (fight.state === 'lost') return 'lost';
      fight.tick(); if ((over += dt) < 0.4) return 'on'; ends ??= new Ends(game, fight); return ends.tick(dt) ? 'done' : 'on';
    },
    stop() { ends?.over(); fight.stop(); city.extras.delete(seen); lady.end(); if (update) him.update = update; else delete (him as { update?: unknown }).update; for (const o of more) scene.remove(o); if (him.sword) him.sword.visible = true; const good = scene.getObjectByName(GOOD); if (good) good.visible = !ends; },
  };
  return Object.assign(playing, { fight });
};
