// Mission 10, The Gate (missions/m06-m10.md, M10), for the page that plays missions (?m=10). So far Master Lo's room, her fight and how it ends, and
// Zhen at the gate in three parts. The floor of the foundry with its two torch men is not built: a line says so, and the mission goes on.
import type { Beat, Extra, Game, Mission, Playing } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import type { HeroBody } from '../../yard/bodies';
import { expectedTier } from '../../combat/balance';
import { HazardView } from '../../kit/hazard-view';
import { LessBody } from '../../kit/less-body';
import type { Todo } from '../../mmo/page';
import { unbuilt } from '../m8/staged';
import { M10, type M10Beat } from './beats';
import { LoFight } from './lo';
import { LoBody } from './lo-view';
import { GOOD, ROOM, room } from './room';
import { gate } from './gate';
import { before, cheek, comes, herself, pump, wall, yard } from './sister';
import { lip, under } from './under';
import { bench, Ends, Enters, smith } from './staged';

const LEVEL = 10;
/** Hers. She is a head smaller than the picture of him: his lens stands a little higher and to the side, so that he never hides her blade */
const lo: Beat = ({ game, fresh, tries }) => {
  if (fresh || !tries) game.put('fight'); smith(game).away(); const { him, scene } = game; let over = 0, body: LoBody | null = null;
  const before = new Set(scene.children), fight = new LoFight(game.fight, { ...ROOM, tries, level: LEVEL, on: (e) => body?.hears(e) }); const lady = (body = new LoBody(fight, game)); game.wears(fight.foe as Foe, lady);
  const plates = new HazardView(fight.floor, scene, game.fight), seen: Extra = { draw: (dt) => plates.draw(dt, game.hero.pos, game.camera), stop() { /* the beat takes it away */ } }; game.extras.add(seen);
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
    stop() { ends?.over(); fight.stop(); game.extras.delete(seen); lady.end(); if (update) him.update = update; else delete (him as { update?: unknown }).update; for (const o of more) scene.remove(o); if (him.sword) him.sword.visible = true; const good = scene.getObjectByName(GOOD); if (good) good.visible = !ends; },
  };
  return Object.assign(playing, { lo: fight });
};

const starts: Record<M10Beat, Beat> = {
  floor: unbuilt('The floor of the foundry.'), bench, lo, yard, before, wall, pump, comes, lip, cheek, under,
};
export const mission: Mission = {
  id: 'm10', beats: M10, starts, places: { foundry: { build: room }, gate: { build: gate } }, scenes: { lo: 'entrance', yard: null }, retry: { wall: 'again', comes: 'again', cheek: 'again' }, armed: ['lo', 'wall', 'comes', 'cheek'], plain: M10.map((b) => b.id),
  async opened(game: Game) { game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'foundry') smith(game).away(); if (game.id === 'gate') await herself(game); },
};
