// The real game content, gathered for the engine. The only engine module that imports src/game/data.

import { pickUpgradeMaterials } from './balance';
import { COLLECTIBLE_SETS, ITEMS } from './data/items';
import { ENEMY_TYPES } from './data/enemies';
import { HAPPENINGS } from './data/happenings';
import { INTERACTABLES } from './data/interactables';
import { LOOT_TABLES } from './data/loot';
import { NPCS } from './data/npcs';
import { PLACES } from './data/places';
import { MAIN_QUEST_ORDER, QUESTS } from './data/quests';
import { SHOPS } from './data/shops';
import { SPAWN_ZONES } from './data/spawns';
import { UPGRADE_MATERIALS, WEAPONS } from './data/weapons';
import { Rpg, type RpgOptions } from './rpg';
import { loadGame } from './save';
import type { Content, GameState } from './types';

export function loadContent(): Content {
  return {
    weapons: WEAPONS,
    enemies: ENEMY_TYPES,
    spawns: SPAWN_ZONES,
    items: ITEMS,
    sets: COLLECTIBLE_SETS,
    loot: LOOT_TABLES,
    quests: QUESTS,
    mainOrder: MAIN_QUEST_ORDER,
    npcs: NPCS,
    shops: SHOPS,
    interactables: INTERACTABLES,
    happenings: HAPPENINGS,
    places: PLACES.map((p) => ({ id: p.id, level: p.level })),
    upgradeMaterials: UPGRADE_MATERIALS.every((id) => ITEMS.some((i) => i.id === id)) ? UPGRADE_MATERIALS : pickUpgradeMaterials(ITEMS),
  };
}

/** The runtime's entry point: real content + the saved game from localStorage (or a new game). */
export function createRpg(saved: GameState | null = loadGame(), rng?: () => number, opts?: RpgOptions): Rpg {
  return new Rpg(loadContent(), saved, rng, opts);
}
