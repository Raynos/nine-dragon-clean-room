// The contract between the headless RPG layer (src/game/**) and the 3D runtime (everything else).
// The RPG layer never imports three.js, Rapier or the DOM (except localStorage inside save.ts).
// The runtime feeds it GameEvents; it answers with state changes and RpgEvents the HUD listens to.

export interface Vec3 { x: number; y: number; z: number; }

// ---------------------------------------------------------------- weapons

export type WeaponId = 'jian' | 'guandao' | 'ropedart' | 'crossbow' | 'firework' | 'thunder';
export type WeaponKind = 'melee' | 'ranged';

/** Balance numbers only. Move sets, timings and FX live in the runtime. */
export interface WeaponDef {
  id: WeaponId;
  name: string;
  zh: string;
  kind: WeaponKind;
  desc: string;
  /** damage of one light hit / one shot at tier 1, player level 1 */
  baseDamage: number;
  /** player level at which the main quest hands it out (jian = 1) */
  unlockLevel: number;
  /** ranged only */
  magSize?: number;
  reloadSec?: number;
  /** seconds between shots */
  fireInterval?: number;
}

// ---------------------------------------------------------------- enemies

/** Visual + AI kinds the runtime knows how to build. Enemy types pick one. */
export type EnemyArchetype =
  | 'thug' // alley brawler with a pipe
  | 'sweeper' // rogue street-sweeper bot, rolls and zaps
  | 'triad_blade' // neon-visored triad, butterfly swords, dodgy
  | 'triad_gunner' // neon-visored triad, needle pistol
  | 'triad_brute' // enforcer with a hammer, armoured
  | 'jiangshi' // cyborg hopping vampire: hops, lunges, drains
  | 'jiangshi_elder' // big one: shockwave hop
  | 'drone' // flying gun drone
  | 'welder' // foundry mech-worker, flame cone
  | 'guard' // porcelain android guard with a spear, blocks
  | 'drowned' // sump ghoul, grabs
  | 'monk' // storm monk, lightning caster
  | 'boss_general' // fort dungeon boss: the drowned general
  | 'boss_madam' // restaurant dungeon boss: fans and knives
  | 'boss_abbot' // pagoda dungeon boss: many-armed abbot of wires
  | 'boss_dragon'; // final boss

export interface EnemyTypeDef {
  id: string;
  archetype: EnemyArchetype;
  name: string;
  zh: string;
  /** level band this type spawns at */
  minLevel: number;
  maxLevel: number;
  /** multipliers on the per-level baseline */
  hpMul: number;
  dmgMul: number;
  /** stagger resistance: 0 = flinches on every hit, 1 = never */
  poise: number;
  xpMul: number;
  /** rare variant: a renamed, recoloured, stronger version with better loot */
  rare?: { name: string; zh: string; hpMul: number; dmgMul: number; tint: string; chance: number };
  elite?: boolean;
  boss?: boolean;
  lootTable: string;
}

/** A concrete rolled enemy the runtime spawns. */
export interface EnemySpec {
  typeId: string;
  archetype: EnemyArchetype;
  name: string;
  zh: string;
  level: number;
  maxHp: number;
  /** damage of a standard attack */
  damage: number;
  poise: number;
  xp: number;
  rare: boolean;
  elite: boolean;
  boss: boolean;
  tint?: string;
  lootTable: string;
}

/** Where a population of enemies lives. The runtime keeps each zone topped up. */
export interface SpawnZoneDef {
  id: string;
  level: number; // city level 1..9
  /** place id from data/places.ts, or 'streets' for anywhere on the level's open streets */
  place: string;
  radius: number;
  types: { typeId: string; weight: number }[];
  /** how many alive at once */
  count: number;
  respawnSec: number;
  /** spawned once, for elites / world bosses */
  once?: boolean;
}

// ---------------------------------------------------------------- items

export type ItemKind = 'consumable' | 'material' | 'quest' | 'collectible' | 'charm' | 'weapon_part';
export interface ItemDef {
  id: string;
  name: string;
  zh?: string;
  kind: ItemKind;
  desc: string;
  /** shop value in copper cash */
  value: number;
  /** consumables: heal fraction of max hp, buff id etc. */
  heal?: number;
  buff?: { stat: 'damage' | 'defense' | 'speed' | 'crit'; mul: number; sec: number };
  /** charms: passive stat bonus while equipped */
  charm?: { stat: 'damage' | 'defense' | 'crit' | 'hp' | 'lifesteal' | 'glide' | 'grapple'; value: number };
  rarity: 0 | 1 | 2 | 3; // common, fine, rare, legendary
  /** collectibles belong to a set */
  set?: string;
}

export interface LootDrop { itemId?: string; cash?: number; count: number; }
/** Rolled once per kill: cash range (scaled by enemy level by the engine) + independent item rolls. */
export interface LootTableDef {
  id: string;
  cash: [number, number];
  rolls: { item: string; chance: number; min?: number; max?: number }[];
}
/** HUD view of a quest. */
export interface QuestView {
  id: string;
  kind: 'main' | 'side' | 'bounty';
  name: string;
  level: number;
  state: 'available' | 'active' | 'done';
  stepIndex: number;
  stepCount: number;
  stepTitle: string;
  hint?: string;
  objectives: { text: string; count: number; of: number; done: boolean }[];
  /** place ids the compass / minimap should point at for the unfinished objectives */
  targets: string[];
}

// ---------------------------------------------------------------- player state

export interface PlayerStats {
  maxHp: number;
  /** flat multiplier applied to weapon damage */
  damageMul: number;
  /** 0..1 fraction of incoming damage removed */
  defense: number;
  critChance: number;
  critMul: number;
  /** max stamina (dodge, sprint, glide) */
  maxStamina: number;
}

export interface QuestProgress {
  /** index of the active step */
  step: number;
  /** objective counters for the active step, same order as step.objectives */
  counts: number[];
  state: 'available' | 'active' | 'done';
}

/**
 * Where the Courier respawns and where a loaded game starts. `id` names a designed spot (a place such as
 * 'square' or 'dock_4'), resolved again in the world of the day; without one the coordinates are a spot
 * the runtime checked was open ground when it was set.
 */
export interface Checkpoint { level: number; x: number; y: number; z: number; id?: string }

export interface GameState {
  version: number;
  level: number;
  xp: number;
  hp: number;
  cash: number;
  /** weapon tiers; 0 = not owned */
  weapons: Record<WeaponId, number>;
  /** the two equipped slots */
  melee: WeaponId;
  ranged: WeaponId | null;
  inventory: Record<string, number>;
  charms: string[]; // equipped charm item ids (max 3)
  quests: Record<string, QuestProgress>;
  trackedQuest: string | null;
  flags: Record<string, boolean | number>;
  /** fast-travel docks unlocked, by city level */
  docks: number[];
  collectibles: string[];
  bountiesDone: string[];
  /** abilities unlocked by the main quest */
  abilities: { grapple: boolean; glide: boolean; dragonLine: boolean };
  /** last safe position, for respawn + save (docs/SAVES.md) */
  checkpoint: Checkpoint;
  playSeconds: number;
  kills: number;
}

// ---------------------------------------------------------------- quests

export type ObjectiveDef =
  | { type: 'kill'; typeId?: string; archetype?: EnemyArchetype; place?: string; cityLevel?: number; count: number; text: string }
  | { type: 'talk'; npc: string; text: string }
  | { type: 'reach'; place: string; text: string }
  | { type: 'interact'; target: string; text: string }
  | { type: 'collect'; item: string; count: number; text: string }
  | { type: 'traverse'; kind: TraverseKind; count: number; text: string }
  | { type: 'dungeon'; dungeon: DungeonId; text: string }
  | { type: 'boss'; typeId: string; text: string }
  | { type: 'level'; cityLevel: number; text: string };

export type TraverseKind = 'grapple' | 'glide' | 'freefall' | 'monorail' | 'cablecar' | 'lift' | 'dragonline' | 'rooftop';
export type DungeonId = 'fort' | 'restaurant' | 'pagoda';

export interface Reward {
  xp?: number;
  cash?: number;
  items?: { id: string; count: number }[];
  weapon?: WeaponId;
  ability?: 'grapple' | 'glide' | 'dragonLine';
}

/** Things a quest step asks the world to do while it is active. */
export interface WorldDirective {
  /** spawn a pack for this step */
  spawn?: { typeId: string; place: string; count: number; level?: number; elite?: boolean }[];
  /** make an interactable usable (levers, seals, doors) */
  enable?: string[];
  /** start a happening */
  happening?: string;
  /** show a cinematic line / banner when the step begins */
  banner?: string;
}

export interface QuestStepDef {
  title: string;
  /** shown in the tracker under the title */
  hint?: string;
  objectives: ObjectiveDef[];
  world?: WorldDirective;
  /** dialogue played when the step completes (speaker npc id or 'narrator') */
  onComplete?: { speaker: string; lines: string[] };
}

export interface QuestDef {
  id: string;
  kind: 'main' | 'side' | 'bounty';
  name: string;
  zh?: string;
  /** recommended player level */
  level: number;
  giver?: string; // npc id; bounties are given by the bounty wall
  summary: string;
  /** quest ids that must be done first */
  requires?: string[];
  minLevel?: number;
  steps: QuestStepDef[];
  reward: Reward;
}

// ---------------------------------------------------------------- npcs / dialogue / world objects

export interface DialogueNode {
  id: string;
  lines: string[]; // spoken one after another
  /** player choices; none = end */
  choices?: { text: string; next?: string; action?: DialogueAction; if?: string }[];
}
export type DialogueAction =
  | { type: 'accept'; quest: string }
  | { type: 'shop'; shop: string }
  | { type: 'upgrade' } // weaponsmith
  | { type: 'heal' }
  | { type: 'travel' } // dragon line
  | { type: 'flag'; flag: string };

export interface NpcDef {
  id: string;
  name: string;
  zh: string;
  title?: string;
  /** place id + offset in metres */
  place: string;
  dx?: number;
  dz?: number;
  /** facing, radians (0 = looking north / -z) */
  facing?: number;
  /** look tag the runtime maps to an outfit */
  look: 'granny' | 'elder' | 'merchant' | 'monk' | 'priest' | 'smith' | 'child' | 'guard' | 'dancer' | 'worker' | 'noble' | 'ferryman' | 'doctor' | 'hooded';
  pose?: 'stand' | 'sit' | 'sweep' | 'pray' | 'hammer' | 'wave';
  dialogue: DialogueNode[]; // first node is the root; quests may swap the root via `rootByQuest`
  /** quest id -> node id to start from while that quest is active / available */
  rootByQuest?: Record<string, string>;
  shop?: string;
}

export interface ShopDef { id: string; name: string; stock: { item: string; price: number; minLevel?: number }[]; }

export interface InteractableDef {
  id: string;
  kind: 'seal' | 'lever' | 'chest' | 'cache' | 'shrine' | 'board' | 'door' | 'dock' | 'scroll' | 'bell' | 'terminal';
  place: string;
  dx?: number;
  dz?: number;
  dy?: number;
  prompt: string;
  /** chests / caches */
  loot?: LootDrop[];
  /** collectible item granted */
  collectible?: string;
  /** needs a WorldDirective.enable (or quest) before it can be used */
  locked?: boolean;
  once?: boolean;
}

export interface HappeningDef {
  id: string;
  name: string;
  zh: string;
  /** city levels it can strike */
  levels: number[];
  desc: string;
  durationSec: number;
  /** world effect the runtime implements */
  effect: 'blackout' | 'typhoon' | 'ghost_procession' | 'market_rush' | 'triad_raid' | 'steam_burst' | 'lantern_festival';
  /** enemies that come with it */
  spawn?: { typeId: string; count: number }[];
  reward: Reward;
  /** objective to clear it early */
  goal?: ObjectiveDef;
}

// ---------------------------------------------------------------- events

/** What the runtime tells the RPG layer. */
export type GameEvent =
  | { type: 'enemy_killed'; spec: EnemySpec; cityLevel: number; place?: string; pos: Vec3; by: WeaponId | 'grapple' | 'fall' | 'other' }
  | { type: 'npc_talked'; npc: string }
  | { type: 'place_entered'; place: string }
  | { type: 'level_entered'; cityLevel: number }
  | { type: 'interacted'; target: string }
  | { type: 'item_collected'; item: string; count: number }
  | { type: 'traversed'; kind: TraverseKind; amount: number }
  | { type: 'dungeon_cleared'; dungeon: DungeonId }
  | { type: 'happening_cleared'; id: string }
  | { type: 'player_died' }
  | { type: 'tick'; dt: number };

/** What the RPG layer tells the HUD / runtime. */
export type RpgEvent =
  | { type: 'xp'; amount: number; total: number; toNext: number }
  | { type: 'level_up'; level: number; stats: PlayerStats }
  | { type: 'cash'; amount: number; total: number }
  | { type: 'loot'; drops: LootDrop[]; pos?: Vec3 }
  | { type: 'item'; item: string; count: number; total: number }
  | { type: 'quest_available'; quest: string }
  | { type: 'quest_started'; quest: string }
  | { type: 'quest_step'; quest: string; step: number }
  | { type: 'objective'; quest: string; step: number; index: number; count: number; of: number }
  | { type: 'quest_done'; quest: string; reward: Reward }
  | { type: 'dialogue'; speaker: string; lines: string[] }
  | { type: 'banner'; text: string; sub?: string }
  | { type: 'ability'; ability: 'grapple' | 'glide' | 'dragonLine' }
  | { type: 'weapon'; weapon: WeaponId; tier: number }
  | { type: 'collectible'; item: string; set: string; have: number; of: number }
  | { type: 'world'; directive: WorldDirective; quest: string }
  | { type: 'saved' };

// ---------------------------------------------------------------- additions (engine side)

/** Bounties may be taken again after they are turned in. Merges into QuestDef above. */
export interface QuestDef {
  repeatable?: boolean;
}

export interface CollectibleSetDef {
  id: string;
  name: string;
  zh: string;
  items: string[];
  reward: Reward;
}

/** Everything the engine reads from src/game/data, injected so tests can use fixtures. */
export interface Content {
  weapons: Record<WeaponId, WeaponDef>;
  enemies: EnemyTypeDef[];
  spawns: SpawnZoneDef[];
  items: ItemDef[];
  sets: CollectibleSetDef[];
  loot: LootTableDef[];
  quests: QuestDef[];
  mainOrder: string[];
  npcs: NpcDef[];
  shops: ShopDef[];
  interactables: InteractableDef[];
  happenings: HappeningDef[];
  /** place id -> city level (only the fields the engine needs) */
  places: { id: string; level: number }[];
  /** material item ids needed for tier 1->2, 2->3, 3->4, 4->5 upgrades; empty = cash only */
  upgradeMaterials: string[];
}
